// Règles du duel de chefs : aucun dessin ici. Camp 0 = rouge (gauche), camp 1 = bleu (droite).
const TROUPES = {
  1: { nom: 'soldat', cout: 30, vie: 160, coup: 12, portee: 46, vitesse: 187, bat: 2, fort: 2, delai: 2.5 },
  2: { nom: 'archer', cout: 45, vie: 40, coup: 11, portee: 170, vitesse: 112, bat: 3, fort: 3, delai: 2.5 },
  3: { nom: 'géant', cout: 100, vie: 200, coup: 22, portee: 62, vitesse: 72, bat: 1, fort: 2, delai: 4 },
};
const AGES = [{ nom: 'Préhistoire', force: 1, prix: 1, or: 13, troupes: ['Massue', 'Lanceur', 'Dinosaure'], tour: 'Lance-pierre', bonus: 'Météorites' }, { nom: 'Moyen Âge', force: 1.7, prix: 1.5, or: 17, cout: 150, troupes: ['Épéiste', 'Archer', 'Chevalier'], tour: 'Canon', bonus: 'Pluie de flèches' }, { nom: 'Futur', force: 2.8, prix: 2.3, or: 23, cout: 350, troupes: ['Sabre laser', 'Tireur volant', 'Robot'], tour: 'Tourelle laser', bonus: 'Laser de l’espace' }];
const BASES = [110, 1810], VIE_CHATEAU = 700, DUREE = 180, FINAL = 45, MAX_TROUPES = 8;
// Armes sur la maison (elles évoluent avec l'âge) et bonus gratuit qui se charge avec le temps.
const TOURS = { couts: [120, 200], coup: 11, portee: 320, rythme: 1.1 }, BONUS = { charge: 50, vagues: 3, coup: 32 };

// Plus l'âge avance, plus les troupes et les armes sont fortes et chères (prix arrondis à 5).
const arrondi = (x) => Math.round(x / 5) * 5;
const prixTroupe = (type, age) => arrondi(TROUPES[type].cout * AGES[age].prix);
const prixTour = (n, age) => (n < TOURS.couts.length ? arrondi(TOURS.couts[n] * AGES[age].prix) : 0);

class Duel {
  constructor(rouges, bleus, hasard = Math.random) {
    this.hasard = hasard;
    this.temps = DUREE; this.front = 960; this.gagnant = null; this.unites = []; this.effets = [];
    this.camps = [rouges, bleus].map((noms) => ({ vie: VIE_CHATEAU, age: 0, tours: [], charge: 0, pluie: null }));
    this.joueurs = [rouges, bleus].flatMap((noms, camp) => noms.map((nom) => ({ nom, camp, or: 60, part: noms.length > 1 ? 0.6 : 1, file: [], attente: 0 })));
  }
  // Un message du chat ; renvoie true s'il a servi à quelque chose.
  message(nom, texte) {
    if (this.gagnant !== null) return false;
    const t = texte.trim().toLowerCase(), j = this.joueurs.find((x) => x.nom === nom);
    if (!j) return false; // seuls ceux qui jouent peuvent agir
    // Twitch refuse deux messages identiques en moins de 30 s : « 111 » ou « 1 1 3 » envoie plusieurs ordres d'un coup.
    if (/^[1-6][1-6 ]+$/.test(t)) return [...t.replaceAll(' ', '')].slice(0, 6).map((x) => this.message(nom, x)).some(Boolean);
    const c = this.camps[j.camp];
    if (t === '4') {
      const cout = prixTour(c.tours.length, c.age);
      if (!cout || j.or < cout) return false;
      j.or -= cout; c.tours.push({ nom, recharge: 0, frappe: 0 });
      this.effets.push({ type: 'pose', camp: j.camp });
      return true;
    }
    if (t === '5') {
      if (c.charge < 1) return false;
      c.charge = 0; c.pluie = { nom, reste: BONUS.vagues, dans: 0.6, age: c.age };
      this.effets.push({ type: 'bonus', camp: j.camp, age: c.age, nom });
      return true;
    }
    if (t === '6' || t === '!age') {
      const suite = AGES[c.age + 1];
      if (!suite || j.or < suite.cout) return false;
      j.or -= suite.cout; c.age++;
      this.effets.push({ type: 'age', camp: j.camp });
      return true;
    }
    const T = TROUPES[t];
    if (!T || j.or < prixTroupe(t, c.age) || j.file.length >= 4) return false;
    j.or -= prixTroupe(t, c.age); if (!j.file.length && j.attente <= 0) j.attente = T.delai;
    j.file.push({ type: +t, age: c.age }); // temps de fabrication, puis elle sort ; l'âge payé est l'âge reçu
    return true;
  }
  avancer(dt) {
    if (this.gagnant !== null) return;
    this.temps -= dt;
    const vif = this.temps < FINAL ? 2 : 1;
    for (const j of this.joueurs) {
      j.or = Math.min(800, j.or + AGES[this.camps[j.camp].age].or * j.part * vif * dt);
      j.attente -= dt;
      if (j.file.length && j.attente <= 0 && this.unites.filter((u) => u.camp === j.camp).length < MAX_TROUPES) { const f = j.file.shift(); this.sortir(j, f.type, f.age); j.attente = j.file.length ? TROUPES[j.file[0].type].delai : 0; }
    }
    const coups = [];
    for (const u of this.unites) {
      u.recharge -= dt; u.frappe = Math.max(0, u.frappe - dt); u.touche = Math.max(0, u.touche - dt);
      const T = TROUPES[u.type], sens = u.camp ? -1 : 1;
      let cible = null, ecart = Infinity, devant = Infinity;
      for (const v of this.unites) {
        const d = (v.x - u.x) * sens;
        if (v.camp !== u.camp) { if (d > -30 && d < ecart) { ecart = d; cible = v; } }
        else if (v !== u && (d > 0 || (d === 0 && v.id < u.id))) devant = Math.min(devant, d);
      }
      const mur = (BASES[1 - u.camp] - u.x) * sens - 60;
      if (ecart <= T.portee || mur <= T.portee) {
        u.marche = false;
        if (u.recharge <= 0) {
          u.recharge = 0.8; u.frappe = 0.5;
          const surUnite = ecart <= T.portee;
          coups.push({ u, cible: surUnite ? cible : null, degats: T.coup * u.force * (surUnite && cible.type === T.bat ? T.fort : 1) });
          if (u.type === 3 && surUnite) { // le géant balaie : un ennemi de plus
            const autres = this.unites.filter((v) => { const d = (v.x - u.x) * sens; return v !== cible && v.camp !== u.camp && d > -30 && d <= T.portee + 60; });
            for (const v of autres.slice(0, 1)) coups.push({ u, cible: v, degats: T.coup * u.force * (v.type === T.bat ? T.fort : 1) });
          }
          if (u.type === 2) this.effets.push({ type: 'tir', x: u.x, vers: surUnite ? cible.x : BASES[1 - u.camp], camp: u.camp, age: u.age });
        }
      } else {
        u.marche = devant > (u.type === 3 ? 78 : 44);
        if (u.marche) u.x += T.vitesse * sens * dt;
      }
    }
    for (const { u, cible, degats } of coups) {
      if (cible) { cible.vie -= degats; cible.touche = 0.12; cible.tueur = u.nom; }
      else { this.camps[1 - u.camp].vie -= degats * (this.temps < FINAL ? 7.5 : this.temps > DUREE - 60 ? 1 : 2.5); this.effets.push({ type: 'mur', camp: 1 - u.camp }); }
    }
    this.camps.forEach((c, i) => {
      const ennemis = this.unites.filter((u) => u.camp !== i), { force } = AGES[c.age];
      c.charge = Math.min(1, c.charge + dt * vif / BONUS.charge);
      for (const [n, tour] of c.tours.entries()) {
        tour.recharge -= dt; tour.frappe = Math.max(0, tour.frappe - dt);
        const proche = ennemis.filter((u) => u.vie > 0).sort((a, b) => Math.abs(a.x - BASES[i]) - Math.abs(b.x - BASES[i]))[0];
        if (tour.recharge > 0 || !proche || Math.abs(proche.x - BASES[i]) > TOURS.portee) continue;
        tour.recharge = TOURS.rythme; tour.frappe = 0.25;
        proche.vie -= TOURS.coup * force; proche.touche = 0.12; proche.tueur = tour.nom;
        this.effets.push({ type: 'tour', camp: i, n, vers: proche.x, age: c.age });
      }
      if (c.pluie && (c.pluie.dans -= dt) <= 0) {
        for (const u of ennemis) { u.vie -= BONUS.coup * AGES[c.pluie.age].force; u.touche = 0.2; u.tueur = c.pluie.nom; }
        this.effets.push({ type: 'pluie', camp: i, age: c.pluie.age, cibles: ennemis.map((u) => u.x) });
        c.pluie.dans = 0.6;
        if (--c.pluie.reste === 0) c.pluie = null;
      }
    });
    for (const u of this.unites) {
      if (u.vie > 0) continue;
      const j = this.joueurs.find((x) => x.nom === u.tueur), prime = Math.round(prixTroupe(u.type, u.age) * 0.35);
      j.or += prime;
      this.effets.push({ type: 'mort', x: u.x, camp: u.camp, prime, perso: u.type, age: u.age });
    }
    this.unites = this.unites.filter((u) => u.vie > 0);
    // Front : point de rencontre des deux armées, il départage deux maisons à égalité.
    const rouge = Math.max(BASES[0], ...this.unites.filter((u) => !u.camp).map((u) => u.x));
    const bleu = Math.min(BASES[1], ...this.unites.filter((u) => u.camp).map((u) => u.x));
    this.front = (rouge + bleu) / 2;
    const [a, b] = this.camps;
    if (a.vie <= 0 || b.vie <= 0 || this.temps <= 0) {
      a.vie = Math.max(0, a.vie); b.vie = Math.max(0, b.vie); this.temps = Math.max(0, this.temps);
      this.gagnant = a.vie !== b.vie ? (a.vie > b.vie ? 0 : 1) : Math.abs(this.front - 960) < 1 ? -1 : this.front > 960 ? 0 : 1; // -1 : égalité parfaite
    }
  }
  sortir(j, type, age = this.camps[j.camp].age) {
    const { force } = AGES[age], vie = TROUPES[type].vie * force;
    this.unites.push({ id: this.id = (this.id || 0) + 1, nom: j.nom, camp: j.camp, type, age, force, vie, max: vie, x: BASES[j.camp] + (j.camp ? -40 : 40), recharge: 0, frappe: 0, touche: 0, marche: true });
  }
  // Faux joueur pour la démo : contre souvent la troupe adverse la plus proche.
  idee(j) {
    const c = this.camps[j.camp], suite = AGES[c.age + 1];
    const ennemis = this.unites.filter((u) => u.camp !== j.camp).length, recule = j.camp ? this.front > 1060 : this.front < 860;
    if (c.charge >= 1 && ennemis >= 4) return '5';
    if (j.or >= (prixTour(c.tours.length, c.age) || Infinity) && this.hasard() < (recule ? 0.5 : 0.15)) return '4';
    if (suite && j.or >= suite.cout) return '6';
    if (suite && this.hasard() < 0.35) return null; // il économise
    const face = this.unites.filter((u) => u.camp !== j.camp).sort((a, b) => Math.abs(a.x - BASES[j.camp]) - Math.abs(b.x - BASES[j.camp]))[0];
    let choix = 1 + Math.floor(this.hasard() * 3);
    if (face && this.hasard() < 0.7) choix = [1, 2, 3].find((t) => TROUPES[t].bat === face.type);
    return j.or >= prixTroupe(choix, c.age) ? String(choix) : null;
  }
}
if (typeof module !== 'undefined') module.exports = { Duel, TROUPES, AGES, TOURS, BONUS, VIE_CHATEAU, prixTroupe, prixTour };
