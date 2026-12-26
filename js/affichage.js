/* Bouton « A+ Grand affichage » : agrandit le texte de toutes les pages et garde le réglage.
   Bouton « Menu » : sur téléphone, ouvre et ferme le menu du haut. Sans JavaScript, le menu reste affiché en entier. */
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
  racine.classList.add('menu-repli'); // le menu se replie sur téléphone (css/site.css)
  appliquer(lire()); // avant l'affichage, pour éviter un saut de taille
  document.addEventListener('DOMContentLoaded', function () {
    var barre = document.querySelector('header.site .wrap');
    if (!barre) return;
    bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'grand-btn';
    bouton.innerHTML = '<b aria-hidden="true">A+</b> <span class="grand-txt">Grand affichage</span>';
    bouton.addEventListener('click', function () {
      appliquer(!actif);
      try { localStorage.setItem(CLE, actif ? '1' : '0'); } catch (e) {}
    });
    barre.appendChild(bouton);
    appliquer(actif);
    menu(barre);
  });
  function menu(barre) {
    var nav = barre.querySelector('nav.menu'), b = document.createElement('button'), petit = window.matchMedia('(max-width: 759px)');
    if (!nav) return;
    nav.id = 'menu-principal';
    b.type = 'button';
    b.className = 'menu-btn';
    b.setAttribute('aria-controls', nav.id);
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path class="m-o" d="M4 6h16M4 12h16M4 18h16"/><path class="m-f" d="M6 6l12 12M18 6L6 18"/></svg> Menu';
    function ouvrir(v) { nav.classList.toggle('ouvert', v); b.setAttribute('aria-expanded', v ? 'true' : 'false'); }
    /* l'ordre au clavier suit l'ordre à l'écran : A+ avant Menu sur téléphone, après le menu sur ordinateur */
    function placer() { if (petit.matches) barre.insertBefore(bouton, b); else { ouvrir(false); barre.appendChild(bouton); } }
    barre.insertBefore(b, nav);
    ouvrir(false);
    placer();
    if (petit.addEventListener) petit.addEventListener('change', placer); else petit.addListener(placer);
    b.addEventListener('click', function () { ouvrir(!nav.classList.contains('ouvert')); });
    barre.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('ouvert')) { ouvrir(false); b.focus(); } });
  }
  window.addEventListener('storage', function (e) { if (e.key === CLE) appliquer(lire()); });
})();
