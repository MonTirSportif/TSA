/* Bouton « A+ Grand affichage » : agrandit le texte de toutes les pages et garde le réglage. */
(function () {
  var CLE = 'mts-big', racine = document.documentElement, bouton, actif = false;
  function lire() { try { return localStorage.getItem(CLE) === '1'; } catch (e) { return false; } }
  function appliquer(v) {
    actif = v;
    racine.classList.toggle('grand', v);
    if (bouton) {
      bouton.setAttribute('aria-pressed', v ? 'true' : 'false');
      bouton.title = v ? 'Revenir à l’affichage normal' : 'Grand affichage : texte et boutons plus grands';
    }
  }
  appliquer(lire()); // avant l'affichage, pour éviter un saut de taille
  document.addEventListener('DOMContentLoaded', function () {
    var barre = document.querySelector('header.site .wrap');
    if (!barre) return;
    bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'grand-btn';
    bouton.innerHTML = '<b aria-hidden="true">A+</b> Grand affichage';
    bouton.addEventListener('click', function () {
      appliquer(!actif);
      try { localStorage.setItem(CLE, actif ? '1' : '0'); } catch (e) {}
    });
    barre.appendChild(bouton);
    appliquer(actif);
  });
  window.addEventListener('storage', function (e) { if (e.key === CLE) appliquer(lire()); });
})();
