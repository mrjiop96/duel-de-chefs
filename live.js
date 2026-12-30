// Version stream : invisible et à l'arrêt tant que personne ne tape !duel ou !2v2.
// live.html?essai : faux tchat à l'écran ; ?chaine=pseudo : lit un autre tchat que celui de Psykerz_.
(() => {
  const $ = (i) => document.getElementById(i), options = new URLSearchParams(location.search), essai = options.has('essai'), chaine = options.get('chaine') || 'psykerz_';
  const salle = new Salle(essai ? { pause: 5 } : {});
  if (essai) salle.connus.set('robot', 'Robot');
  let vue = null, tourne = false, pret = false, phrase = '', robot = 0;
  const ajuster = () => { $('ecran').style.transform = `scale(${innerWidth / 1920})`; };
  addEventListener('resize', ajuster); ajuster();

  function message(m) {
    if (essai) { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = m.nom; p.append(b, ` : ${m.texte}`); $('journal').append(p); while ($('journal').children.length > 9) $('journal').firstChild.remove(); }
    salle.message(m);
    if (salle.active && !tourne) demarrer();
  }
  // Prévient l'écran du stream (stream-psykerz) : la roue et les cartes montent pour laisser la place.
  const prevenir = (duel) => { if (parent !== window) parent.postMessage({ duel }, location.origin); };
  function demarrer() {
    tourne = true; prevenir(true); vue = new Vue($('duel'));
    if (!pret) chargerImages().then(() => { pret = true; }).catch(() => { liberer(); salle.liberer(0); }); // pendant l'invitation, pour être prêt au combat
    boucler(image);
  }
  function image(dt) {
    if (salle.etat !== 'combat' || pret) salle.avancer(dt);
    if (essai) jouerRobot(dt);
    if (salle.duel && pret) vue.dessiner(salle.duel, dt); else vue.c.clearRect(0, 0, 1920, HAUT);
    if (salle.bandeau !== phrase) { phrase = $('bandeau').textContent = salle.bandeau; $('bandeau').className = salle.duel ? 'haut' : ''; }
    if (salle.active) return true;
    liberer(); pret = tourne = false; vue = null; prevenir(false); // plus rien ne tourne jusqu'au prochain !duel
    return false;
  }
  function jouerRobot(dt) {
    if ((robot -= dt) > 0) return; robot = 1.6 + Math.random() * 2;
    if (salle.etat === 'invitation' && salle.cible === 'robot') return message({ nom: 'Robot', texte: '!ok' });
    const j = salle.etat === 'combat' && salle.duel.joueurs.find((x) => x.nom === 'Robot'), o = j && salle.duel.idee(j);
    if (o) message({ nom: 'Robot', texte: o }); else if (j) salle.vus[j.camp] = 0;
  }
  if (essai) {
    $('essai').hidden = false; document.body.style.background = 'linear-gradient(#3f78b8, #a9c4d8 45%, #7c9a5e 46%, #3d5a34)';
    $('saisie').onkeydown = (e) => { if (e.key !== 'Enter' || !e.target.value.trim()) return; const m = /^(\w+)\s*:\s*(.+)$/.exec(e.target.value) || [0, 'Toi', e.target.value]; e.target.value = ''; message({ nom: m[1], texte: m[2].trim(), modo: m[1].toLowerCase() === 'psykerz_' }); };
  }
  if (!essai || options.has('chaine')) ecouterChat(chaine, message, (ok) => { $('etat').textContent = ok ? `Connecté au tchat de ${chaine}` : 'Tchat déconnecté, nouvel essai…'; });
  window.duelLive = { salle, message, etat: () => ({ tourne, pret, images: Object.keys(IMG).length }) };
})();
