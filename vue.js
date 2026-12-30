// Dessin de la bande du duel (1920 x 205, fond transparent). Personnages et maisons : images 3D fabriquées par atelier/fabriquer.py.
const COUL = [{ clair: '#FF7A5C', vif: '#E63B2E', nuit: '#7A1420' }, { clair: '#6FC3FF', vif: '#2F7DE1', nuit: '#14306E' }];
const TRAIT = '#160D26', OR = '#FFC93C', SOL = 180, HAUT = 205;
const IMG = {};
// largeur, hauteur, et point posé au sol dans chaque image
const CADRES = { homme: [132, 119, 58, 108], geant: [218, 145, 103, 131], maison: [145, 172, 73, 158], arme: [58, 50, 24, 42] };
const PLACES = [[[30, -74], [-14, -90]], [[47, -73], [8, -63]], [[42, -52], [-8, -80]]]; // armes sur la maison, par âge
function chargerImages() {
  const noms = [];
  for (const a of [0, 1, 2]) for (const c of [0, 1]) noms.push(`maison${a}_${c}`, `arme${a}_${c}`, ...[1, 2, 3].map((t) => `a${a}t${t}_${c}`));
  return Promise.all(noms.map((n) => { const i = new Image(); i.src = `images/${n}.webp`; IMG[n] = i; return i.decode(); }));
}
const liberer = () => { for (const n in IMG) delete IMG[n]; }; // rien en mémoire entre deux duels
// Boucle à 30 images par seconde ; elle s'arrête dès que « faire » renvoie false.
function boucler(faire) {
  let avant = performance.now();
  requestAnimationFrame(function image(t) {
    if (t - avant < 31) return requestAnimationFrame(image);
    const dt = Math.min(0.1, (t - avant) / 1000); avant = t;
    if (faire(dt) !== false) requestAnimationFrame(image);
  });
}
class Vue {
  constructor(toile) { this.c = toile.getContext('2d'); this.t = 0; this.annonce = null; this.volants = []; this.secousse = [0, 0]; }
  dessiner(duel, dt) {
    const c = this.c; this.t += dt;
    if (this.annonce && (this.annonce.reste -= dt) <= 0) this.annonce = null;
    for (const e of duel.effets.splice(0)) this.ajouter(e);
    c.clearRect(0, 0, 1920, HAUT);
    c.lineJoin = c.lineCap = 'round';
    this.sol();
    // ligne de front : montre qui tient le milieu
    c.fillStyle = COUL[0].vif; c.fillRect(200, SOL + 12, duel.front - 200, 6);
    c.fillStyle = COUL[1].vif; c.fillRect(duel.front, SOL + 12, 1720 - duel.front, 6);
    c.fillStyle = OR; c.fillRect(957, SOL + 8, 6, 14);
    duel.camps.forEach((camp, i) => this.chateau(i, camp));
    for (const u of [...duel.unites].sort((a, b) => b.type - a.type || a.id - b.id)) this.unite(u);
    this.effets(dt);
    // Textes et jauges : calque à part, refait 5 fois par seconde seulement (c'est ce qui coûte le plus).
    if (!this.calque) { this.calque = document.createElement('canvas'); this.calque.width = 1920; this.calque.height = 110; this.refaire = 0; }
    if ((this.refaire -= dt) <= 0) {
      this.refaire = 0.2; this.c = this.calque.getContext('2d'); this.c.clearRect(0, 0, 1920, 110); this.c.lineJoin = 'round';
      duel.camps.forEach((camp, i) => this.panneau(duel, i)); this.centre(duel); this.c = c;
    }
    c.drawImage(this.calque, 0, 0);
  }
  forme(couleur, trace, trait = 3.5) { const c = this.c; c.beginPath(); trace(c); c.fillStyle = couleur; c.fill(); c.lineWidth = trait; c.strokeStyle = TRAIT; c.stroke(); }
  ligne(couleur, l, ...p) { const c = this.c; for (const [k, e] of [[TRAIT, l + 5], [couleur, l]]) { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = k; c.lineWidth = e; c.stroke(); } }
  texte(t, x, y, taille, couleur = '#FFF3DF', aligne = 'center') {
    const c = this.c; c.font = `700 ${taille}px Bahnschrift, "Arial Narrow", sans-serif`; c.textAlign = aligne; c.textBaseline = 'middle';
    c.lineWidth = Math.max(4, taille / 4.5); c.strokeStyle = TRAIT; c.strokeText(t, x, y); c.fillStyle = couleur; c.fillText(t, x, y);
  }
  sol() { // herbe et terre, dessinées une seule fois
    if (!this.fond) {
      const t = this.fond = document.createElement('canvas'); t.width = 1920; t.height = HAUT; const c = t.getContext('2d'), h = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
      const g = c.createLinearGradient(0, SOL - 8, 0, HAUT); g.addColorStop(0, '#8A5C3A'); g.addColorStop(1, '#4A2F26');
      c.beginPath(); c.roundRect(6, SOL - 8, 1908, 40, 12); c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = TRAIT; c.stroke(); c.save(); c.clip();
      for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? '#6B4530' : '#A98463'; c.beginPath(); c.ellipse(h(i) * 1920, SOL + 9 + h(i + 200) * 16, 4 + h(i + 9) * 7, 2.5 + h(i + 5) * 3, 0, 0, 7); c.fill(); }
      c.fillStyle = '#4E8F34'; c.beginPath(); c.moveTo(0, SOL - 10); for (let x = 0; x <= 1920; x += 12) c.lineTo(x, SOL + 3 + h(x) * 6); c.lineTo(1920, SOL - 10); c.fill(); c.fillStyle = '#7CC24C'; c.fillRect(0, SOL - 8, 1920, 6); c.restore();
      for (let i = 0; i < 170; i++) { const x = 16 + h(i + 50) * 1888, l = 5 + h(i) * 6; c.strokeStyle = i % 2 ? '#7CC24C' : '#4E8F34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, SOL - 5); c.lineTo(x + (h(i + 7) - 0.5) * 7, SOL - 5 - l); c.stroke(); }
    }
    this.c.drawImage(this.fond, 0, 0);
  }
  image(nom, cadre, n = 0) { const [l, h, x, y] = CADRES[cadre]; this.c.drawImage(IMG[nom], n * l, 0, l, h, -x, -y, l, h); } // déjà à la bonne taille : rien à redimensionner
  ombre(l) { const c = this.c; c.fillStyle = 'rgba(15,8,25,.38)'; c.beginPath(); c.ellipse(0, -1, l, 5, 0, 0, 7); c.fill(); }
  chateau(i, camp) {
    const c = this.c; this.secousse[i] = Math.max(0, this.secousse[i] - 0.3);
    c.save(); c.translate(i ? 1828 : 92, SOL); if (i) c.scale(-1, 1);
    this.ombre(74); c.translate(Math.sin(this.t * 60) * this.secousse[i], 0);
    this.image(`maison${camp.age}_${i}`, 'maison');
    camp.tours.forEach((tour, n) => { const [x, y] = PLACES[camp.age][n]; c.save(); c.translate(x - tour.frappe * 26, y); this.image(`arme${camp.age}_${i}`, 'arme'); c.restore(); });
    this.degats(camp.vie / VIE_CHATEAU);
    c.restore();
  }
  unite(u) {
    const c = this.c, gros = u.type === 3, n = u.marche ? Math.floor(this.t * (gros ? 10 : 14) + u.id * 3) % 8 : u.recharge > 0 || u.frappe > 0 ? 8 + (u.frappe > 0 ? Math.min(5, Math.floor((1 - u.frappe / 0.5) * 6)) : 0) : 0;
    c.save(); c.translate(Math.round(u.x), SOL); if (u.camp) c.scale(-1, 1);
    this.ombre(gros ? 40 : 19); if (u.touche > 0) c.translate(-4, 0);
    this.image(`a${u.age}t${u.type}_${u.camp}`, gros ? 'geant' : 'homme', n); c.restore();
    if (u.vie >= u.max) return; // barre de vie seulement si blessé
    const h = gros ? 118 : u.type === 2 && u.age === 2 ? 108 : 96, l = gros ? 54 : 34;
    c.fillStyle = TRAIT; c.beginPath(); c.roundRect(u.x - l / 2 - 2, SOL - h - 2, l + 4, 9, 3); c.fill();
    c.fillStyle = COUL[u.camp].clair; c.fillRect(u.x - l / 2, SOL - h, l * Math.max(0, u.vie / u.max), 5);
  }
  ajouter(e) {
    const f = (o) => this.volants.push({ age: 0, ...o });
    if (e.type === 'tir') f({ genre: 'tir', x: e.x, vers: e.vers, camp: e.camp, ere: e.age, duree: 0.22 });
    if (e.type === 'mur') this.secousse[e.camp] = 3;
    if (e.type === 'mort') { f({ genre: 'corps', x: e.x, camp: e.camp, perso: e.perso, ere: e.age, duree: 0.55 }); f({ genre: 'mot', texte: `+${e.prime}`, x: e.x, y: SOL - 60, couleur: OR, duree: 0.9 }); for (let k = 0; k < 7; k++) f({ genre: 'bout', x: e.x, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 90, camp: e.camp, duree: 0.6 }); }
    if (e.type === 'tour') { const [tx, ty] = PLACES[e.age][e.n]; f({ genre: 'obus', x: e.camp ? 1828 - tx : 92 + tx, y: SOL + ty - 18, vers: e.vers, camp: e.camp, ere: e.age, duree: e.age === 2 ? 0.14 : 0.3 }); }
    if (e.type === 'bonus') this.annonce = { texte: `${AGES[e.age].bonus} !`, camp: e.camp, reste: 2.4 };
    if (e.type === 'pluie') {
      const xs = [...e.cibles]; while (xs.length < 9) xs.push(250 + Math.random() * 1420);
      for (const x of xs) f({ genre: 'ciel', x: x + (Math.random() - 0.5) * 30, camp: e.camp, ere: e.age, age: -Math.random() * 0.25, duree: 0.45 });
    }
    if (e.type === 'age' || e.type === 'pose') f({ genre: 'halo', camp: e.camp, duree: 1 });
  }
  effets(dt) {
    const c = this.c;
    for (const v of this.volants) {
      v.age += dt; const p = Math.min(1, v.age / v.duree), x = v.x + (v.vers - v.x) * p;
      if (v.genre === 'tir') { const s = v.camp ? -1 : 1, y = SOL - (v.ere === 2 ? 53 : 42) - (v.ere < 2 ? Math.sin(p * Math.PI) * 14 : 0); this.ligne(v.ere === 2 ? COUL[v.camp].clair : '#FFF3DF', 3, [x - 9 * s, y], [x + 9 * s, y]); }
      if (v.genre === 'corps') { c.save(); c.translate(v.x - p * 26 * (v.camp ? -1 : 1), SOL - Math.sin(p * Math.PI) * 20); if (v.camp) c.scale(-1, 1); c.rotate(-p * 1.5); c.globalAlpha = 1 - p * p; this.image(`a${v.ere}t${v.perso}_${v.camp}`, v.perso === 3 ? 'geant' : 'homme'); c.restore(); }
      if (v.genre === 'obus') this.obus(v, x, p);
      if (v.genre === 'ciel' && v.age > 0) this.ciel(v, p);
      if (v.genre === 'mot') this.texte(v.texte, v.x, v.y - p * 24, 20, v.couleur);
      if (v.genre === 'bout') { c.fillStyle = COUL[v.camp].clair; c.fillRect(v.x + v.vx * v.age, SOL - 24 + v.vy * v.age + 260 * v.age ** 2, 7, 7); }
      if (v.genre === 'halo') { c.beginPath(); c.arc(v.camp ? 1828 : 90, SOL - 50, 30 + p * 110, 0, 7); c.strokeStyle = OR; c.globalAlpha = 1 - p; c.lineWidth = 12; c.stroke(); c.globalAlpha = 1; }
    }
    this.volants = this.volants.filter((v) => v.age < v.duree);
  }
  panneau(duel, i) {
    const c = this.c, camp = duel.camps[i], x = (v) => (i ? 1920 - v : v), al = i ? 'right' : 'left', l = 300;
    c.fillStyle = TRAIT; c.beginPath(); c.roundRect(i ? 1920 - 196 - l : 196, 4, l, 26, 9); c.fill();
    const plein = (l - 8) * camp.vie / VIE_CHATEAU;
    if (plein > 0) { c.fillStyle = COUL[i].vif; c.beginPath(); c.roundRect(i ? 1920 - 200 - plein : 200, 8, plein, 18, 6); c.fill(); }
    this.texte(String(Math.ceil(camp.vie)), x(196 + l / 2), 18, 18);
    // prix du moment : dorés si quelqu'un de l'équipe peut payer
    const equipe = duel.joueurs.filter((j) => j.camp === i), or = Math.max(...equipe.map((j) => j.or));
    const prix = [...[1, 2, 3].map((n) => [n, prixTroupe(n, camp.age)]), [4, prixTour(camp.tours.length, camp.age)], [6, AGES[camp.age + 1]?.cout]].filter(([, p]) => p);
    prix.forEach(([n, p], k) => { const px = i ? 1920 - 792 + k * 59 : 508 + k * 59; this.texte(n, px, 18, 19, or >= p ? OR : '#CFC9DC', 'left'); this.texte(p, px + 14, 19, 15, or >= p ? '#FFF3DF' : '#CFC9DC', 'left'); });
    const pret = camp.charge >= 1, lb = 142, bx = i ? 1920 - 650 - lb : 650;
    c.fillStyle = TRAIT; c.beginPath(); c.roundRect(bx, 34, lb, 24, 8); c.fill();
    c.fillStyle = pret ? (this.t % 0.6 < 0.3 ? '#FFF3DF' : OR) : '#8A5BE0'; c.beginPath(); c.roundRect(bx + 3, 37, Math.max(8, (lb - 6) * camp.charge), 18, 6); c.fill();
    this.texte(pret ? '5 : BONUS !' : 'bonus', bx + lb / 2, 47, 17);
    duel.joueurs.filter((j) => j.camp === i).forEach((j, k) => {
      const y = x(200 + k * 225); this.texte(j.nom, y, 46, 23, '#FFF3DF', al);
      const lg = c.measureText(j.nom).width + 12; this.texte(`${Math.floor(j.or)} or`, i ? y - lg : y + lg, 46, 20, OR, al);
      if (j.file.length) { // troupe en fabrication, et combien attendent derrière
        const n = j.file[0].type, p = 1 - Math.max(0, j.attente) / TROUPES[n].delai, bx = i ? y - 120 : y;
        c.fillStyle = TRAIT; c.beginPath(); c.roundRect(bx, 61, 120, 12, 5); c.fill();
        c.fillStyle = COUL[i].clair; c.beginPath(); c.roundRect(bx + 2, 63, Math.max(6, 116 * p), 8, 4); c.fill();
        this.texte(j.file.map((x) => x.type).join(' '), i ? bx - 8 : bx + 128, 68, 16, '#FFF3DF', i ? 'right' : 'left');
      }
    });
  }
  centre(duel) {
    if (duel.gagnant !== null) {
      const g = duel.gagnant, noms = duel.joueurs.filter((j) => j.camp === g).map((j) => j.nom).join(' et ');
      this.texte(g < 0 ? 'Égalité !' : `${noms} ${noms.includes(' et ') ? 'gagnent' : 'gagne'} !`, 960, 76, 52, OR); return;
    }
    const s = Math.ceil(duel.temps); this.texte(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 960, 20, 32, s <= FINAL ? OR : '#FFF3DF');
    this.texte(s <= FINAL ? 'Final : or et dégâts x2 !' : this.t % 12 < 8 ? '1 2 3 troupes · 4 arme · 5 bonus · 6 âge' : '111 = trois troupes d’un coup', 960, 48, 17);
    if (this.annonce) this.texte(this.annonce.texte, 960, 82, 36, COUL[this.annonce.camp].clair);
  }
}
