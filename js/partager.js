/* Bouton « Partager » sous le fil d'Ariane : ouvre le partage de l'appareil, sinon copie le lien. */
document.addEventListener('DOMContentLoaded', function () {
  var fil = document.querySelector('nav.fil');
  if (!fil) return;
  var adresse = location.origin + location.pathname, minuterie;
  var zone = document.createElement('div'), bouton = document.createElement('button'), etat = document.createElement('span');
  zone.className = 'partager';
  bouton.type = 'button';
  bouton.className = 'partager-btn';
  bouton.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg> Partager';
  etat.setAttribute('role', 'status');
  function dire(texte) {
    etat.textContent = texte;
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { etat.textContent = ''; }, 6000);
  }
  function copier() {
    if (!navigator.clipboard) { window.prompt('Copiez le lien de la page :', adresse); return; }
    navigator.clipboard.writeText(adresse).then(function () { dire('Lien copié'); }, function () { window.prompt('Copiez le lien de la page :', adresse); });
  }
  bouton.addEventListener('click', function () {
    if (!navigator.share) { copier(); return; }
    navigator.share({ title: document.title, url: adresse }).catch(function (e) { if (e.name !== 'AbortError') copier(); });
  });
  zone.appendChild(bouton);
  zone.appendChild(etat);
  fil.insertAdjacentElement('afterend', zone);
});
