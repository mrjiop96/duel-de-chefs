// Qui joue contre qui : invitations, équipes, abandon, pause entre deux duels. Aucun dessin ici.
// États : libre -> invitation (1VS1) ou equipes (2VS2) -> combat -> fin -> libre
if (typeof module !== 'undefined') globalThis.Duel = require('./regles.js').Duel;
const REGLES_SALLE = { invitation: 60, equipes: 90, fin: 9, pause: 60, silence: 45 };

class Salle {
  constructor(reglages = {}) { this.R = { ...REGLES_SALLE, ...reglages }; this.etat = 'libre'; this.pause = 0; this.avis = null; this.serie = null; this.connus = new Map(); }
  get active() { return this.etat !== 'libre' || !!this.avis; }
  message({ nom, id = nom.toLowerCase(), texte, modo = false }) {
    for (const k of [id, nom.toLowerCase()]) this.connus.set(k, nom);
    const mots = texte.trim().toLowerCase().split(/\s+/), [ordre, suite = ''] = mots;
    if (modo && ordre === '!duel' && suite === 'stop') { this.liberer(0); return; }
    if (this.etat === 'libre' && (ordre === '!duel' || ordre === '!2v2')) {
      if (this.pause > 0 && !modo) { this.avis = { texte: `Prochain duel dans ${Math.ceil(this.pause)} s`, reste: 4 }; return; }
      const cible = suite.replace(/^@/, '');
      // Seulement quelqu'un qui a déjà écrit : sinon n'importe quel mot (une insulte) s'afficherait en grand sur le live.
      if (ordre === '!duel' && cible && !this.connus.has(cible)) { this.avis = { texte: 'Ton adversaire doit d’abord écrire dans le tchat', reste: 5 }; return; }
      if (ordre === '!2v2') { this.camps = [[nom], []]; this.passer('equipes'); } else if (cible !== id && cible !== nom.toLowerCase()) { this.de = nom; this.cible = cible; this.passer('invitation'); }
    } else if (this.etat === 'invitation') {
      const vise = nom !== this.de && (!this.cible || [id, nom.toLowerCase()].includes(this.cible));
      if (ordre === '!ok' && vise) this.lancer([this.de], [nom]);
      if (ordre === '!non' && (nom === this.de || (this.cible && vise))) { this.liberer(0); this.avis = { texte: 'Duel annulé', reste: 4 }; }
    } else if (this.etat === 'equipes') {
      const camp = ['!rouge', '!bleu'].indexOf(ordre);
      if (camp < 0 || this.camps[camp].includes(nom) || this.camps[camp].length > 1) return;
      this.camps = this.camps.map((c) => c.filter((n) => n !== nom)); this.camps[camp].push(nom);
      if (this.camps.every((c) => c.length === 2)) this.lancer(...this.camps);
    } else if (this.etat === 'combat') {
      this.duel.message(nom, texte);
      const j = this.duel.joueurs.find((x) => x.nom === nom);
      if (j && /^([1-6 ]+|!age)$/.test(texte.trim().toLowerCase())) this.vus[j.camp] = 0;
    }
  }
  passer(etat) { this.etat = etat; this.reste = this.R[etat]; this.avis = null; }
  lancer(rouges, bleus) { this.duel = new Duel(rouges, bleus); this.vus = [0, 0]; this.passer('combat'); }
  liberer(pause) { this.etat = 'libre'; this.duel = null; this.pause = pause; this.avis = null; }
  avancer(dt) {
    this.pause = Math.max(0, this.pause - dt);
    if (this.avis && (this.avis.reste -= dt) <= 0) this.avis = null;
    if (this.etat === 'combat') {
      this.duel.avancer(dt);
      this.vus = this.vus.map((v) => v + dt);
      const parti = this.vus.findIndex((v) => v > this.R.silence); // un camp qui n'écrit plus abandonne : l'écran ne reste pas bloqué
      if (parti >= 0 && this.duel.gagnant === null) { this.duel.gagnant = 1 - parti; this.abandon = true; }
      if (this.duel.gagnant !== null) {
        const g = this.duel.gagnant, noms = this.duel.joueurs.filter((j) => j.camp === g).map((j) => j.nom).sort().join(' et ');
        this.serie = g < 0 ? null : { noms, n: this.serie?.noms === noms ? this.serie.n + 1 : 1 };
        this.passer('fin');
      }
    } else if (this.etat !== 'libre' && (this.reste -= dt) <= 0) {
      if (this.etat === 'equipes' && this.camps.every((c) => c.length)) this.lancer(...this.camps);
      else if (this.etat === 'fin') this.liberer(this.R.pause);
      else { this.liberer(0); this.avis = { texte: 'Personne n’a répondu : duel annulé', reste: 5 }; }
    }
  }
  // Phrase à afficher au-dessus de la bande (rien pendant le combat).
  get bandeau() {
    const s = Math.ceil(this.reste);
    if (this.avis) return this.avis.texte;
    if (this.etat === 'invitation') return this.cible ? `${this.de} défie ${this.connus.get(this.cible)} ! Réponds !ok ou !non (${s})` : `${this.de} cherche un adversaire ! Tape !ok pour l’affronter (${s})`;
    if (this.etat === 'equipes') return `2VS2 ! Tape !rouge (${this.camps[0].join(', ') || 'personne'}) ou !bleu (${this.camps[1].join(', ') || 'personne'}) (${s})`;
    if (this.etat === 'fin' && this.serie) return this.serie.n > 1 ? `${this.serie.n} victoires de suite pour ${this.serie.noms} ! Qui ose ? !duel` : `Bravo ${this.serie.noms} ! À qui le tour ? !duel`;
    return '';
  }
}
if (typeof module !== 'undefined') module.exports = { Salle };
