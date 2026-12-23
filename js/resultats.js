/* Résultats du club, lus en direct dans la base « Matchs en Provence » (vue publique resultats_publics).
   Un nouveau match saisi dans la base apparaît ici tout seul. */
(function () {
  var CLUB = 'TIR SPORTIF APTESIEN', PROV = 'https://prov.montirsportif.com/';
  var BASE = 'https://jxubyokjdhvrdthnpaze.supabase.co/rest/v1/';
  var KEY = 'sb_publishable_K7MWp9iGclMyA-8Yn6VYOg_p5vDq3f7'; // clé publique, lecture seule
  var zD = document.getElementById('diplomes-liste'), zM = document.getElementById('matchs-liste');
  if (!zD || !zM) return;

  function get(q) {
    return fetch(BASE + q, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function el(b, props, enfants) {
    var e = document.createElement(b);
    Object.keys(props || {}).forEach(function (k) { if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); });
    (enfants || []).forEach(function (c) { if (c !== null && c !== '') e.append(c); });
    return e;
  }
  function cap(s) { return (s || '').trim().toLowerCase().replace(/(^|[\s-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function sansAccent(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function complet(r) { return cap(r.prenom) + ' ' + (r.nom || '').trim().toUpperCase(); }
  // Jeunes tireurs (Poussins à Juniors) : prénom et initiale du nom dans les listes
  function affiche(r) { return /^[PBMCJ][GF]$/.test(r.categorie) ? cap(r.prenom) + ' ' + (r.nom || '').trim().charAt(0).toUpperCase() + '.' : complet(r); }
  function place(n) { return n === 1 ? '1re' : n + 'e'; }
  function s(n) { return n > 1 ? 's' : ''; }
  function points(r) { return Number(r.total).toLocaleString('fr-FR', { minimumFractionDigits: r.discipline === '104' ? 1 : 0 }); }
  function dates(m) {
    var o = { day: 'numeric', month: 'long', year: 'numeric' }, a = new Date(m.date_debut + 'T12:00:00'), b = m.date_fin && m.date_fin !== m.date_debut ? new Date(m.date_fin + 'T12:00:00') : null;
    var f = b ? b.toLocaleDateString('fr-FR', o) : a.toLocaleDateString('fr-FR', o);
    f = f.replace(/^1 /, '1er ');
    if (!b) return 'le ' + f;
    var memeMois = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
    return 'du ' + (memeMois ? a.getDate() : a.toLocaleDateString('fr-FR', a.getFullYear() === b.getFullYear() ? { day: 'numeric', month: 'long' } : o)).toString().replace(/^1(?= |$)/, '1er') + ' au ' + f;
  }

  /* Mêmes règles de classement que le site Prov : place officielle si elle existe,
     sinon rang au total ; HM et autres ligues sont hors match. */
  function classer(lignes) {
    var g = {};
    lignes.forEach(function (r) { var k = r.discipline + '|' + r.categorie; (g[k] = g[k] || []).push(r); });
    Object.keys(g).forEach(function (k) {
      var n = 0, av = null;
      function pl(r) { return /^\d+$/.test(r.place || '') ? +r.place : 9999; }
      g[k].sort(function (a, b) { return b.total - a.total || pl(a) - pl(b); }).forEach(function (r) {
        if (r.place) { r.rang = pl(r) === 9999 ? 0 : pl(r); return; }
        if (r.ligue !== 'PRO') { r.rang = 0; return; }
        n++; r.rang = av && av.total === r.total ? av.rang : n; av = r;
      });
      var classes = g[k].filter(function (r) { return r.rang; }).length;
      g[k].forEach(function (r) { r.sur = classes; });
    });
  }

  Promise.all([
    get('resultats_publics?select=tournoi&total=gt.0&club=eq.' + encodeURIComponent(CLUB)),
    get('matchs?select=tournoi,titre,date_debut,date_fin,ville,page,saison&order=date_debut.desc'),
    get('categories?select=code,libelle'),
    get('disciplines?select=code,nom')
  ]).then(function (x) {
    var ici = {}; x[0].forEach(function (r) { ici[r.tournoi] = 1; });
    var M = x[1].filter(function (m) { return ici[m.tournoi]; }).sort(function (a, b) { return a.date_debut < b.date_debut ? 1 : -1; });
    var cat = {}, disc = {};
    x[2].forEach(function (c) { cat[c.code] = c.libelle; });
    x[3].forEach(function (d) { disc[d.code] = d.nom; });
    return Promise.all(M.map(function (m) {
      return get('resultats_publics?select=nom,prenom,club,discipline,categorie,total,ligue,place&total=gt.0&tournoi=eq.' + encodeURIComponent(m.tournoi)).then(function (l) {
        l.forEach(function (r) { r.total = Number(r.total); });
        classer(l);
        m.nous = l.filter(function (r) { return r.club === CLUB; });
        m.nous.forEach(function (r) { r.match = m; r.epreuve = (disc[r.discipline] || r.discipline) + ', ' + (cat[r.categorie] || r.categorie); });
        m.nous.sort(function (a, b) { return (a.rang || 9999) - (b.rang || 9999) || a.epreuve.localeCompare(b.epreuve, 'fr'); });
      });
    })).then(function () { dessine(M); });
  }).catch(function () {
    var texte = 'Les résultats ne se chargent pas pour le moment. ';
    [zD, zM].forEach(function (z) {
      z.replaceChildren(el('p', {}, [texte, el('a', { href: PROV + 'resultats.html', target: '_blank', rel: 'noopener' }, ['Voir les résultats sur Matchs en Provence', nouvelOnglet()]), '.']));
    });
  });

  function nouvelOnglet() { return el('span', { className: 'visually-hidden' }, [' (ouvre un nouvel onglet)']); }
  function pastille(r) { return el('span', { className: 'rang' + (r.rang && r.rang <= 3 ? ' rang-' + r.rang : ''), 'aria-hidden': 'true' }, [r.rang ? String(r.rang) : 'HM']); }
  function phrase(r) { return (r.rang ? place(r.rang) + ' place' + (r.sur > 1 ? ' sur ' + r.sur : ', sans autre tireur classé') : 'Hors match') + ', ' + points(r) + ' points'; }

  function dessine(M) {
    var tous = [].concat.apply([], M.map(function (m) { return m.nous; }));
    var pods = tous.filter(function (r) { return r.rang && r.rang <= 3; });

    // Diplômes : regroupés par tireur
    var T = {};
    pods.forEach(function (r) {
      var k = sansAccent(complet(r)), t = T[k] = T[k] || { l: [] };
      if (!t.r || sansAccent(r.prenom).length && /[^\x00-\x7f]/.test(r.prenom)) t.r = r;
      t.l.push(r);
    });
    var L = Object.keys(T).map(function (k) { return T[k]; }).sort(function (a, b) {
      function n(t, x) { return t.l.filter(function (r) { return r.rang === x; }).length; }
      return b.l.length - a.l.length || n(b, 1) - n(a, 1) || complet(a.r).localeCompare(complet(b.r), 'fr');
    });
    if (!L.length) zD.replaceChildren(el('p', {}, ['Pas encore de podium cette saison.']));
    else zD.replaceChildren.apply(zD, [el('p', {}, [el('strong', {}, [pods.length + ' podium' + s(pods.length)]), ' pour ' + L.length + ' tireur' + s(L.length) + ' du club cette saison. Choisissez un tireur pour voir et imprimer ses diplômes.'])].concat(L.map(function (t) {
      return el('details', { className: 'res' }, [
        el('summary', {}, [el('span', {}, [el('strong', {}, [affiche(t.r)]), ' : ' + t.l.length + ' podium' + s(t.l.length)])]),
        el('ul', { className: 'res-liste' }, t.l.map(function (r) {
          var b = el('button', { type: 'button', className: 'dip-btn' }, ['Diplôme', el('span', { className: 'visually-hidden' }, [', ' + affiche(t.r) + ', ' + r.match.titre + ', ' + r.epreuve])]);
          b.addEventListener('click', function () { ouvre(r, complet(t.r)); });
          return el('li', {}, [pastille(r), el('div', {}, [el('strong', {}, [r.match.titre]), el('br'), r.epreuve + '. ' + phrase(r) + '.']), b]);
        }))
      ]);
    })));

    // Matchs : du plus récent au plus ancien
    zM.replaceChildren.apply(zM, M.map(function (m, i) {
      var p = m.nous.filter(function (r) { return r.rang && r.rang <= 3; }).length;
      var d = el('details', { className: 'res' }, [
        el('summary', {}, [el('span', {}, [el('strong', {}, [m.titre]), el('br'), dates(m).replace(/^./, function (c) { return c.toUpperCase(); }) + (m.ville ? ', ' + m.ville : '') + ' · ' + m.nous.length + ' résultat' + s(m.nous.length) + (p ? ', ' + p + ' podium' + s(p) : '')])]),
        el('ul', { className: 'res-liste' }, m.nous.map(function (r) {
          return el('li', {}, [pastille(r), el('div', {}, [el('strong', {}, [affiche(r)]), el('br'), r.epreuve + '. ' + phrase(r) + '.'])]);
        })),
        /^[a-z0-9-]+\.html$/.test(m.page || '') ? el('p', {}, [el('a', { href: PROV + m.page, target: '_blank', rel: 'noopener' }, ['Tous les résultats de ce match', nouvelOnglet()])]) : null
      ]);
      if (!i) d.open = true;
      return d;
    }));
  }

  /* Diplôme : aperçu, puis impression (ou PDF) sur une page A4 en paysage */
  function ouvre(r, nom) {
    var m = r.match;
    var feuille = el('div', { className: 'diplome' }, [
      el('img', { src: 'img/tsa-logo.png', alt: 'Tir Sportif Aptésien' }),
      el('p', { className: 'dip-titre' }, ['Diplôme']),
      el('p', {}, ['Le Tir Sportif Aptésien félicite']),
      el('p', { className: 'dip-nom' }, [nom]),
      el('p', { className: 'dip-place' }, [place(r.rang) + ' place']),
      el('p', { className: 'dip-epreuve' }, [r.epreuve]),
      el('p', {}, [m.titre]),
      el('p', {}, [dates(m).replace(/^./, function (c) { return c.toUpperCase(); }) + (m.ville ? ', ' + m.ville : '') + ' – ' + points(r) + ' points']),
      el('p', { className: 'dip-note' }, ['Diplôme du club, établi d’après les résultats publiés sur Matchs en Provence.'])
    ]);
    var imp = el('button', { type: 'button', className: 'bouton' }, ['Imprimer ou enregistrer en PDF']);
    var fer = el('button', { type: 'button', className: 'qcm-lien' }, ['Fermer']);
    var d = el('dialog', { className: 'dip-fenetre', 'aria-label': 'Diplôme de ' + nom }, [feuille, el('div', { className: 'dip-actions' }, [imp, fer])]);
    fer.addEventListener('click', function () { d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    imp.addEventListener('click', function () {
      var copie = feuille.cloneNode(true), titre = document.title;
      copie.classList.add('a-imprimer');
      document.body.append(copie);
      document.documentElement.classList.add('impression-diplome');
      document.title = 'Diplome ' + nom;
      window.addEventListener('afterprint', function () {
        copie.remove(); document.documentElement.classList.remove('impression-diplome'); document.title = titre;
      }, { once: true });
      window.print();
    });
    document.body.append(d);
    d.showModal();
  }
})();
