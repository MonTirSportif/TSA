/* GoatCounter : compte les pages vues, sans cookies ni donnée personnelle.
   Même compte que les autres sites MonTirSportif ; chaque page est notée domaine + chemin
   (tsa.montirsportif.com/index.html). Ce site n'a pas le pied de page commun, qui charge
   ce compteur ailleurs : ne pas l'ajouter une deuxième fois. */
(function () {
  if (window.top !== window.self) return;
  if (!/(^|\.)montirsportif\.com$/.test(location.hostname)) return;
  if (document.querySelector('script[data-goatcounter]')) return;
  window.goatcounter = window.goatcounter || { path: function (p) { return location.host + p; } };
  var s = document.createElement('script');
  s.async = true;
  s.setAttribute('data-goatcounter', 'https://montirsportif.goatcounter.com/count');
  s.src = 'https://gc.zgo.at/count.js';
  document.head.appendChild(s);
})();
