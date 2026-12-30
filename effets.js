// Effets du duel : maisons abîmées, tirs des armes, bonus venus du ciel.
const FER = '#CBD2E0';
Object.assign(Vue.prototype, {
  rond(couleur, x, y, rx, ry = rx, trait = 3) { this.forme(couleur, (p) => p.ellipse(x, y, rx, ry, 0, 0, 7), trait); },
  poly(couleur, trait, ...pts) { this.forme(couleur, (p) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); }, trait); },
  // Maison abîmée : fumée, puis feu.
  degats(vie) {
    const c = this.c;
    if (vie < 0.6) for (let k = 0; k < 4; k++) { const p = (this.t * 0.5 + k / 4) % 1; c.globalAlpha = (1 - p) * 0.55; c.fillStyle = '#3A3344'; c.beginPath(); c.arc(-30 - p * 22, -66 - p * 62, 6 + p * 15, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (vie < 0.33) for (const [x, y, d] of [[-50, -34, 0], [-26, -66, 2], [28, -56, 4]]) { const h = 21 + Math.sin(this.t * 13 + d) * 5; this.poly('#F2541B', 2.5, [x - 10, y], [x - 7, y - h * 0.6], [x - 1, y - h], [x + 4, y - h * 0.5], [x + 10, y]); this.poly('#FFD36B', 0.1, [x - 5, y - 1], [x, y - h * 0.55], [x + 5, y - 1]); }
  },
  obus(v, x, p) {
    const y = v.y + (SOL - 26 - v.y) * p - (v.ere < 2 ? Math.sin(p * Math.PI) * 16 : 0);
    if (v.ere === 2) this.ligne(COUL[v.camp].clair, 5, [x - 22, y], [x, y]); else this.rond(v.ere ? '#2B2B38' : '#8D8794', x, y, 6, 6, 2.5);
  },
  // Bonus : météorites, flèches ou laser venus du ciel.
  ciel(v, p) {
    const c = this.c, q = Math.min(1, p / 0.6), choc = Math.max(0, (p - 0.6) / 0.4);
    if (v.ere === 2) { c.globalAlpha = 1 - p; c.fillStyle = COUL[v.camp].clair; c.fillRect(v.x - 13 * (1 - p), 0, 26 * (1 - p), SOL); c.fillStyle = '#FFF'; c.fillRect(v.x - 5 * (1 - p), 0, 10 * (1 - p), SOL); c.globalAlpha = 1; }
    else if (q < 1) {
      const x = v.x - (1 - q) * 60 * (v.camp ? -1 : 1), y = q * SOL, s = v.camp ? -1 : 1;
      if (v.ere) { this.ligne('#FFF3DF', 3, [x - 12 * s, y - 30], [x, y]); this.poly(FER, 2, [x - 6, y - 4], [x + 6, y - 4], [x + 2 * s, y + 8]); }
      else { this.poly('#F2541B', 0.1, [x - 11, y - 3], [x - 30 * s, y - 52], [x + 11, y - 3]); this.poly('#FFD36B', 0.1, [x - 6, y - 3], [x - 18 * s, y - 32], [x + 6, y - 3]); this.rond('#5B4038', x, y, 12, 12, 3); }
    }
    if (choc > 0 && v.ere !== 1) { c.globalAlpha = 1 - choc; this.rond('#FFB224', v.x, SOL - 8, 12 + choc * 26, 9 + choc * 18, 0.1); this.rond('#FFF3DF', v.x, SOL - 8, 7 + choc * 11, 5 + choc * 9, 0.1); c.globalAlpha = 1; }
  },
});
