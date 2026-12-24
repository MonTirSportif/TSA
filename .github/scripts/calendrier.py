"""Prochains rendez-vous du club : lit les agendas Google publics et écrit data/calendrier.json.
Lancé chaque nuit par .github/workflows/calendrier.yml. L'agenda reste la seule source : rien n'est saisi ici.
Les permanences ne sont pas reprises, ni les prénoms des séances de tirs contrôlés."""
import datetime, json, re, sys, urllib.request
from zoneinfo import ZoneInfo
import icalendar, recurring_ical_events

AGENDAS = {
    "info": "tsa-apt.com_1t7pai0ar58t9kblhhaqj4ham8",
    "tir": "tsa-apt.com_a0qhit8vpmndn1p3db1acqlgqs",
    "match": "tsa-apt.com_hhvpjbiejtu1dvpfufietvinak",
}
URL = "https://calendar.google.com/calendar/ical/{}%40group.calendar.google.com/public/basic.ics"
PARIS = ZoneInfo("Europe/Paris")
JOURS = 300


def lire(ident):
    with urllib.request.urlopen(URL.format(ident), timeout=60) as r:
        return icalendar.Calendar.from_ical(r.read())


def evenement(e, genre):
    d = e["DTSTART"].dt
    f = e["DTEND"].dt if "DTEND" in e else d
    titre = re.sub(r"\s+", " ", str(e.get("SUMMARY", ""))).strip()
    if not titre or str(e.get("STATUS", "")) == "CANCELLED":
        return None
    if genre == "info":
        if re.search(r"permanence", titre, re.I):
            return None
        genre = "ferme" if re.search(r"ferm", titre, re.I) else "club"
    if genre == "tir":
        titre = "Tirs contrôlés"
    o = {"genre": genre, "titre": titre}
    if isinstance(d, datetime.datetime):
        d, f = d.astimezone(PARIS), f.astimezone(PARIS)
        o.update(debut=d.date().isoformat(), fin=f.date().isoformat(), de=d.strftime("%H:%M"), a=f.strftime("%H:%M"))
    else:  # journée entière : la date de fin de l'agenda est exclue
        f = max(d, f - datetime.timedelta(days=1))
        o.update(debut=d.isoformat(), fin=f.isoformat())
    lieu = str(e.get("LOCATION", "")).strip()
    if lieu:
        o["lieu"] = re.sub(r"\s+", " ", lieu)
    return o


def main():
    jour = datetime.datetime.now(PARIS).date()
    liste = []
    for genre, ident in AGENDAS.items():
        cal = lire(ident)  # une erreur arrête tout : l'ancien fichier est gardé
        for e in recurring_ical_events.of(cal).between(jour, jour + datetime.timedelta(days=JOURS)):
            o = evenement(e, genre)
            if o:
                liste.append(o)
    liste.sort(key=lambda o: (o["debut"], o.get("de", ""), o["titre"]))
    ancien = {}
    try:
        ancien = json.load(open("data/calendrier.json", encoding="utf-8"))
    except (OSError, ValueError):
        pass
    if ancien.get("evenements") == liste:
        print("Aucun changement."); return
    with open("data/calendrier.json", "w", encoding="utf-8") as s:
        json.dump({"maj": jour.isoformat(), "evenements": liste}, s, ensure_ascii=False, indent=1)
        s.write("\n")
    print(len(liste), "événements")


if __name__ == "__main__":
    main()
