/* QCM du règlement intérieur */
(function () {
  var Z = document.getElementById('qcm'), Q = window.QCM_QUESTIONS;
  if (!Z || !Q) return;
  var T = { 1: 'Dispositions générales', 2: 'Règles de sécurité', 3: 'Tirs contrôlés et surveillance', 5: 'Droits, devoirs et comportement', 6: 'Accès au stand de tir', 7: 'Pas de tir 10 m', 8: 'Pas de tir 25 m', 9: 'Pas de tir 50 m', 10: 'Discipline et sanctions', 11: 'Annexe de 2017' };
  var serie = [], n = 0, bonnes = 0, erreurs = [];
  function el(b, props, enfants) {
    var e = document.createElement(b);
    Object.keys(props || {}).forEach(function (k) { if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); });
    (enfants || []).forEach(function (c) { e.append(c); });
    return e;
  }
  function melange(l) {
    l = l.slice();
    for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; }
    return l;
  }
  function affiche(enfants, cible) {
    Z.replaceChildren.apply(Z, enfants);
    if (cible) { cible.tabIndex = -1; cible.focus({ preventScroll: true }); Z.scrollIntoView({ block: 'start' }); }
  }
  function lien(q) {
    var a = el('a', { href: 'reglement-interieur.html#' + (q.t === 11 ? 'annexe' : 'titre-' + q.t), target: '_blank', rel: 'noopener' }, [q.t === 11 ? 'Annexe de 2017' : 'Titre ' + q.t + (q.a ? ', article ' + q.a : '')]);
    a.append(el('span', { className: 'visually-hidden' }, [' (ouvre un nouvel onglet)']));
    return a;
  }
  function lance(l) { serie = melange(l); n = 0; bonnes = 0; erreurs = []; question(); }
  function accueil(focus) {
    var theme = el('select', { id: 'qcm-theme' }, [el('option', { value: '0' }, ['Tout le règlement'])]);
    Object.keys(T).forEach(function (k) {
      var c = Q.filter(function (q) { return q.t == k; }).length;
      theme.append(el('option', { value: k }, [T[k] + ' (' + c + ' question' + (c > 1 ? 's' : '') + ')']));
    });
    var nb = el('select', { id: 'qcm-nb' });
    function nombres() {
      var max = Q.filter(function (q) { return theme.value === '0' || q.t == theme.value; }).length;
      nb.replaceChildren();
      [10, 20, 50].filter(function (x) { return x < max; }).concat([max]).forEach(function (x) {
        nb.append(el('option', { value: String(x) }, [x === max ? 'Toutes (' + max + ')' : x + ' questions']));
      });
    }
    theme.addEventListener('change', nombres); nombres();
    var f = el('form', {}, [
      el('p', {}, [el('label', { htmlFor: 'qcm-theme' }, ['Thème']), theme]),
      el('p', {}, [el('label', { htmlFor: 'qcm-nb' }, ['Nombre de questions']), nb]),
      el('button', { type: 'submit', className: 'bouton' }, ['Commencer le QCM'])
    ]);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      lance(melange(Q.filter(function (q) { return theme.value === '0' || q.t == theme.value; })).slice(0, +nb.value));
    });
    var h = el('p', { className: 'qcm-titre' }, ['Choisissez votre QCM']);
    affiche([h, f], focus && h);
  }
  function question() {
    var q = serie[n], fini = n === serie.length - 1;
    var titre = el('legend', {}, [q.q]);
    var champ = el('fieldset', {}, [titre]);
    melange([0, 1, 2]).forEach(function (i) {
      var r = el('input', { type: 'radio', name: 'rep', value: String(i) });
      r.required = true;
      champ.append(el('label', { className: 'qcm-rep' }, [r, el('span', {}, [q.r[i]])]));
    });
    var retour = el('div', { role: 'status' });
    var b = el('button', { type: 'submit', className: 'bouton' }, ['Valider']);
    var f = el('form', {}, [champ, retour, b]), repondu = false;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (repondu) { n++; if (fini) resultat(); else question(); return; }
      var c = f.querySelector('input:checked');
      if (!c) return;
      repondu = true;
      var juste = c.value === '0';
      if (juste) bonnes++; else erreurs.push(q);
      f.querySelectorAll('input').forEach(function (r) {
        r.disabled = true;
        if (r.value === '0') { r.parentNode.classList.add('juste'); r.parentNode.append(el('strong', {}, ['Bonne réponse'])); }
        else if (r.checked) { r.parentNode.classList.add('faux'); r.parentNode.append(el('strong', {}, ['Votre réponse'])); }
      });
      retour.append(el('p', {}, [el('strong', {}, [juste ? 'C’est juste. ' : 'Ce n’est pas la bonne réponse. ']), q.e, ' Source : ', lien(q), '.']));
      b.textContent = fini ? 'Voir le résultat' : 'Question suivante';
    });
    var p = el('progress', { max: serie.length, value: n + 1 });
    p.setAttribute('aria-hidden', 'true');
    var h = el('p', { className: 'qcm-titre' }, ['Question ' + (n + 1) + ' sur ' + serie.length]);
    var stop = el('button', { type: 'button', className: 'qcm-lien' }, ['Arrêter et revenir au choix']);
    stop.addEventListener('click', function () { accueil(true); });
    affiche([h, p, f, stop], h);
  }
  function resultat() {
    var h = el('p', { className: 'qcm-titre' }, ['Résultat : ' + bonnes + ' sur ' + serie.length]);
    var l = [h];
    if (!erreurs.length) l.push(el('p', {}, ['Aucune erreur, bravo.']));
    else {
      l.push(el('p', {}, ['À revoir :']));
      l.push(el('ul', { className: 'liste' }, erreurs.map(function (q) { return el('li', {}, [q.q, el('br'), el('strong', {}, [q.r[0]]), ' (', lien(q), ')']); })));
      var r = el('button', { type: 'button', className: 'bouton' }, ['Refaire mes erreurs']), e = erreurs;
      r.addEventListener('click', function () { lance(e); });
      l.push(el('p', {}, [r]));
    }
    var a = el('button', { type: 'button', className: erreurs.length ? 'qcm-lien' : 'bouton' }, ['Faire un autre QCM']);
    a.addEventListener('click', function () { accueil(true); });
    l.push(a);
    affiche(l, h);
  }
  accueil(false);
})();
