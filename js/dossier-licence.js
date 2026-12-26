/* Mon dossier de licence : chaque bouton n'imprime que sa liste. */
document.querySelectorAll('[data-imprimer]').forEach(function (b) {
  b.hidden = false;
  b.addEventListener('click', function () {
    var s = b.closest('.dossier');
    s.classList.add('choisi');
    document.documentElement.classList.add('impression-liste');
    window.print();
  });
});
window.addEventListener('afterprint', function () {
  document.documentElement.classList.remove('impression-liste');
  document.querySelectorAll('.dossier.choisi').forEach(function (s) { s.classList.remove('choisi'); });
});
