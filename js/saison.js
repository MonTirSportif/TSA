/* Accueil : affiche l'encadré du mois en cours. ?mois=9 permet de voir un autre mois. */
(function () {
  var m = Number(new URLSearchParams(location.search).get('mois')) || new Date().getMonth() + 1;
  document.querySelectorAll('[data-mois]').forEach(function (e) {
    e.hidden = e.dataset.mois.split(' ').indexOf(String(m)) < 0;
  });
})();
