/* Bouton « Lire la page » : lecture à voix haute par la synthèse vocale de l'appareil.
   Pour l'ajouter à une page : <script src="js/lire.js" defer></script>. Le lecteur se place sous le titre et le sommaire. */
(function () {
  'use strict';
  var ok = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var synth = ok ? window.speechSynthesis : null, CLE = 'mts-lis-rate';
  var zone = document.querySelector('main .txt') || document.querySelector('main');
  if (!zone || !zone.querySelector('h1')) return;
  var file = [], pos = 0, etat = 'arret', vitesse = 1, tour = 0, courant = null, garde = null;
  try { vitesse = parseFloat(localStorage.getItem(CLE)) || 1; } catch (e) {}

  /* ---------- texte à lire ---------- */
  function prononcer(t) {
    return t.replace(/\bF\.\s?F\.\s?Tir\b|\bFFTir\b/gi, 'Fédération Française de Tir').replace(/\bn°\s*/gi, 'numéro ')
      .replace(/\.?\b22\s?L\.?R\b/gi, '22 long rifle')
      .replace(/(?:[A-Z]\.){2,}/g, function (s) { return s.replace(/\./g, ' '); }) // I.S.S.F. se lit I S S F
      .replace(/(\d)\s?mm(?![\wÀ-ÿ])/g, '$1 millimètres').replace(/(\d)\s?m(?![\wÀ-ÿ])/g, '$1 mètres').replace(/(\d)\s?mètres/g, '$1 mètres')
      .replace(/(\d)\s?h\s?(\d\d)?(?![\wÀ-ÿ])/g, '$1 heures $2').replace(/(\d)x(\d)/g, '$1 fois $2')
      .replace(/\s\.(\d{2,3})\b/g, ' $1').replace(/^(\d)-(\d) /, '$1 point $2, ')
      .replace(/[«»]/g, '').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim();
  }
  function phrases(t) { // des morceaux courts : certaines voix s'arrêtent sur un texte long
    var sortie = [];
    (t.match(/[^.!?;]+(?:[.!?;]+(?=\s|$)|[.!?;]+|$)/g) || [t]).forEach(function (p) {
      p = p.trim();
      while (p.length > 200) { var k = p.lastIndexOf(',', 200); if (k < 60) k = p.lastIndexOf(' ', 200); if (k < 1) k = 200; sortie.push(p.slice(0, k + 1).trim()); p = p.slice(k + 1).trim(); }
      if (/[\wÀ-ÿ]/.test(p)) sortie.push(p);
    });
    return sortie;
  }
  function preparer() {
    file = [];
    zone.querySelectorAll('h1,h2,h3,h4,p,li,th,td,figcaption').forEach(function (el) {
      if (el.closest('nav,.lecteur') || el.querySelector('a.bouton') || el.querySelector('p')) return;
      if (el.matches('p') && el.closest('li,td')) return;
      var c = el.cloneNode(true);
      c.querySelectorAll('.visually-hidden,ul,ol,[aria-hidden="true"]').forEach(function (x) { x.remove(); });
      c.querySelectorAll('br').forEach(function (x) { x.replaceWith(' '); });
      phrases(prononcer(c.textContent)).forEach(function (t) { file.push({ el: el, t: t }); });
    });
  }

  /* ---------- lecture ---------- */
  function voix() { // une voix française installée sur l'appareil d'abord : rien n'est alors envoyé
    var v = synth.getVoices().filter(function (x) { return /^fr/i.test(x.lang); });
    function note(x) { return (x.localService ? 4 : 0) + (/fr[-_]FR/i.test(x.lang) ? 2 : 0) + (/natural|premium|enhanced|amélie|audrey|thomas|denise|henri/i.test(x.name) ? 1 : 0); }
    return v.sort(function (a, b) { return note(b) - note(a); })[0] || null;
  }
  function montrer(el) {
    if (courant === el) return;
    if (courant) courant.classList.remove('lu');
    courant = el;
    if (!el) return;
    el.classList.add('lu');
    var r = el.getBoundingClientRect();
    if (r.top < 130 || r.bottom > innerHeight - 40) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function dire() {
    var n = ++tour;
    if (etat !== 'lecture') return;
    if (pos >= file.length) { arreter(); return; }
    var b = file[pos], u = new SpeechSynthesisUtterance(b.t), v = voix();
    u.lang = 'fr-FR'; if (v) u.voice = v; u.rate = vitesse;
    u.onend = function () { if (n === tour && etat === 'lecture') { pos++; dire(); } };
    u.onerror = function (e) {
      if (n !== tour || etat !== 'lecture') return;
      if (e.error === 'interrupted' || e.error === 'canceled') { pause(); return; }
      arreter(); dit('La lecture n’a pas pu démarrer : aucune voix ne répond sur cet appareil. Tout le texte reste à l’écran.');
    };
    garde = u; // garde l'objet en mémoire, sinon certains navigateurs oublient la fin de phrase
    montrer(b.el); synth.speak(u);
  }
  function couper() { tour++; synth.cancel(); }
  function lire() {
    if (!ok) { dit('Ce navigateur ne propose pas de voix. Tout le texte reste à l’écran.'); return; }
    dit(''); couper(); preparer(); pos = 0;
    var id = depuis.value;
    if (id) { var h = document.getElementById(id); for (var i = 0; i < file.length; i++) if (file[i].el === h) { pos = i; break; } }
    etat = 'lecture'; afficher(); dire();
  }
  function pause() { etat = 'pause'; couper(); afficher(); }
  function reprendre() { etat = 'lecture'; afficher(); dire(); }
  function arreter() { etat = 'arret'; couper(); montrer(null); afficher(); }

  /* ---------- boutons ---------- */
  function el(nom, attrs, texte) { var e = document.createElement(nom); for (var a in attrs) e.setAttribute(a, attrs[a]); if (texte) e.textContent = texte; return e; }
  function choix(titre, options, valeur) {
    var l = el('label', {}, titre + ' '), s = el('select', {});
    options.forEach(function (o) { s.appendChild(el('option', { value: o[0] }, o[1])); });
    s.value = valeur; if (s.selectedIndex < 0) s.selectedIndex = 0;
    l.appendChild(s); barre.appendChild(l); return s;
  }
  function dit(t) { info.textContent = t; info.hidden = !t; }
  function afficher() {
    var a = etat === 'arret';
    principal.innerHTML = a ? '<span aria-hidden="true">🔊</span> Lire la page' : etat === 'lecture' ? '<span aria-hidden="true">❚❚</span> Pause' : '<span aria-hidden="true">▶</span> Reprendre';
    stop.hidden = a; barre.classList.toggle('actif', !a);
  }
  var barre = el('div', { 'class': 'lecteur', role: 'group', 'aria-label': 'Lecture à voix haute' });
  var principal = el('button', { type: 'button', 'class': 'bouton' }), stop = el('button', { type: 'button', 'class': 'bouton stop' }), info = el('p', { role: 'status' });
  stop.innerHTML = '<span aria-hidden="true">■</span> Arrêter'; info.hidden = true;
  barre.appendChild(principal); barre.appendChild(stop);
  var parties = [['', 'Début de la page']];
  zone.querySelectorAll('h2[id]').forEach(function (h) { parties.push([h.id, h.textContent.trim()]); });
  var depuis = choix('À partir de', parties, '');
  var allure = choix('Vitesse', [['0.8', 'Lente'], ['1', 'Normale'], ['1.25', 'Rapide'], ['1.5', 'Très rapide']], String(vitesse));
  barre.appendChild(info);
  principal.addEventListener('click', function () { if (etat === 'arret') lire(); else if (etat === 'lecture') pause(); else reprendre(); });
  stop.addEventListener('click', function () { arreter(); principal.focus({ preventScroll: true }); });
  depuis.addEventListener('change', function () { if (etat !== 'arret') lire(); });
  allure.addEventListener('change', function () {
    vitesse = parseFloat(allure.value) || 1;
    try { localStorage.setItem(CLE, allure.value); } catch (e) {}
    if (etat === 'lecture') { couper(); dire(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && etat !== 'arret') arreter(); });
  window.addEventListener('pagehide', function () { if (etat !== 'arret') arreter(); });
  if (ok) synth.getVoices(); // demande la liste des voix dès l'ouverture
  afficher();
  zone.insertBefore(barre, zone.querySelector('h1').nextSibling);
})();
