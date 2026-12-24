/* Calendrier du club.
   - [data-prochains] : les prochains rendez-vous, lus dans data/calendrier.json (mis à jour chaque nuit depuis les agendas Google) ;
   - [data-fermeture] : annonce une fermeture en cours ou dans les 10 jours ;
   - #agenda : choix de l'agenda et de la vue (liste ou mois).
   ?jour=2027-01-04 permet de voir la page à une autre date. */
document.addEventListener('DOMContentLoaded', function () {
  var zones = document.querySelectorAll('[data-prochains]'), avis = document.querySelectorAll('[data-fermeture]');
  function d(s) { return new Date(s + 'T12:00:00'); }
  function iso(x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
  function le(s, o) { return d(s).toLocaleDateString('fr-FR', o).replace(/(^|\s)1(?=\s)/, '$11er'); }
  function h(t) { return t.replace(/^0/, '').replace(':00', ' h').replace(':', ' h '); }
  function quand(e) {
    var j = { weekday: 'long', day: 'numeric', month: 'long' };
    if (e.debut !== e.fin) return 'Du ' + le(e.debut, { day: 'numeric', month: 'long' }) + ' au ' + le(e.fin, { day: 'numeric', month: 'long' });
    var t = le(e.debut, j); t = t.charAt(0).toUpperCase() + t.slice(1);
    return e.de ? t + ', ' + h(e.de) + ' à ' + h(e.a) : t;
  }
  var auj = new URLSearchParams(location.search).get('jour') || iso(new Date());
  if (zones.length || avis.length) fetch('data/calendrier.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (c) {
    var suite = c.evenements.filter(function (e) { return e.fin >= auj; });
    var dix = d(auj); dix.setDate(dix.getDate() + 10);
    var f = suite.filter(function (e) { return e.genre === 'ferme' && e.debut <= iso(dix); })[0];
    if (f) avis.forEach(function (z) {
      var b = document.createElement('strong'); b.textContent = 'Le club est fermé ' + (f.debut === f.fin ? 'le ' + le(f.debut, { weekday: 'long', day: 'numeric', month: 'long' }) : quand(f).replace(/^Du/, 'du')) + ' inclus.';
      if (f.debut === f.fin) b.textContent = b.textContent.replace(' inclus', '');
      z.textContent = ''; z.appendChild(b); z.hidden = false;
    });
    zones.forEach(function (z) {
      var l = suite.filter(function (e) { return e.genre !== 'ferme'; }).slice(0, Number(z.dataset.prochains) || 3);
      if (!l.length) return;
      var ul = z.querySelector('ul'); ul.textContent = '';
      l.forEach(function (e) {
        var li = document.createElement('li'), b = document.createElement('strong'); b.textContent = quand(e);
        li.appendChild(b); li.appendChild(document.createTextNode(' : ' + e.titre + (e.lieu && e.titre.toLowerCase().indexOf(e.lieu.toLowerCase()) < 0 ? ', ' + e.lieu : '')));
        ul.appendChild(li);
      });
      z.hidden = false;
    });
  }).catch(function () {});

  var cadre = document.getElementById('agenda'), choix = document.querySelectorAll('[data-agenda]'), vues = document.querySelectorAll('[data-vue]');
  if (!cadre) return;
  var tous = cadre.src.match(/src=[^&]+/g), ag = '', vue = 'AGENDA';
  function presse(l, a, v) { l.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset[a] === v ? 'true' : 'false'); }); }
  function montrer() {
    var s = 'https://calendar.google.com/calendar/embed?' + (ag ? ['src=' + ag + '%40group.calendar.google.com'] : tous).join('&') + '&ctz=Europe%2FParis&hl=fr&mode=' + vue;
    cadre.contentWindow.location.replace(s); presse(choix, 'agenda', ag); presse(vues, 'vue', vue);
  }
  choix.forEach(function (b) { b.addEventListener('click', function () { ag = b.dataset.agenda; montrer(); }); });
  vues.forEach(function (b) { b.addEventListener('click', function () { vue = b.dataset.vue; montrer(); }); });
  document.querySelector('.agenda-choix').hidden = false;
});
