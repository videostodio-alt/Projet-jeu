// LABO : les modes de vibration purs. On garde le doigt sur une touche pour la jouer.
const SceneLabo = (() => {
  const suite = (n, ecart, f) => Array.from({ length: n }, (_, i) => [i * ecart, ...f(i, i / (n - 1 || 1))]);
  // Chaque note : [instant en ms, force, fréquence en Hz, durée en s]
  const MODES = [
    { nom: 'Clic', periode: 600, notes: () => [[0, 0.4, 260, 0.03]] },
    { nom: 'Double clic', periode: 800, notes: () => [[0, 0.4, 260, 0.03], [120, 0.55, 230, 0.04]] },
    { nom: 'Fin', periode: 140, notes: () => [[0, 0.12, 340, 0.02]] },
    { nom: 'Fort', periode: 420, notes: () => [[0, 1, 95, 0.24]] },
    { nom: 'Impact', periode: 1300, notes: () => [[0, 1, 48, 0.5], [170, 0.3, 80, 0.15], [280, 0.15, 90, 0.1]] },
    { nom: 'Cœur', periode: 950, notes: () => [[0, 0.75, 62, 0.13], [190, 0.5, 52, 0.17]] },
    { nom: 'Rafale', periode: 760, notes: () => suite(9, 58, () => [0.6, 165, 0.045]) },
    { nom: 'Moteur', periode: 400, notes: () => suite(9, 44, i => [i % 3 ? 0.3 : 0.55, 74, 0.05]) },
    { nom: 'Pluie', periode: 900, notes: () => Array.from({ length: 11 }, () => [Math.random() * 880, 0.08 + Math.random() * 0.3, 240 + Math.random() * 180, 0.025]) },
    { nom: 'Montée', periode: 1700, notes: () => suite(20, 68, (i, p) => [0.08 + p * 0.85, 80 + p * 170, 0.06]) },
    { nom: 'Rebond', periode: 1700, notes: () => [0, 420, 720, 930, 1075, 1175, 1245].map((t, i) => [t, 0.95 * 0.72 ** i, 105 + i * 18, 0.09]) },
    { nom: 'Ronron', periode: 1300, notes: () => suite(20, 62, (i, p) => [0.12 + Math.sin(p * Math.PI) * 0.28, 58, 0.07]) }
  ];
  let active = null;

  // Le dessin de chaque touche est le vrai rythme de sa vibration
  function dessin(m) {
    const notes = m.notes(), bas = Math.max(m.periode, 700);
    return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${notes.map(([t, f]) =>
      `<rect x="${3 + t / bas * 90}" y="${20 - f * 19}" width="3.4" height="${f * 38}" rx="1.7"/>`).join('')}</svg>`;
  }

  function construire(boite) {
    boite.innerHTML = MODES.map((m, i) => `<div class="touche" role="button" tabindex="0" data-i="${i}">${dessin(m)}<b>${m.nom}</b></div>`).join('');
    boite.querySelectorAll('.touche').forEach(el => {
      const m = MODES[el.dataset.i], zone = Haptique.preparerZone(el);
      const debut = () => {
        Haptique.demarrer();
        if (active) active.classList.remove('active');
        active = el; el.classList.add('active');
        Haptique.activerZone(zone);
        Haptique.jouer(m, true);
      };
      const stop = () => { if (active !== el) return; active = null; el.classList.remove('active'); Haptique.arreter(); };
      el.addEventListener('pointerdown', debut);
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, stop));
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('keydown', e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); debut(); } });
      el.addEventListener('keyup', stop);
      el.addEventListener('blur', stop);
    });
  }

  // La touche active grossit un peu à chaque coup
  function surCoup(force) {
    if (active && active.animate) active.animate([{ transform: `scale(${1 - force * 0.09})` }, { transform: 'scale(1)' }], { duration: 160 });
  }
  return { nom: 'Labo', aide: 'Appuie sur une touche et bouge un peu le doigt', texte: '#2a0f4a', html: true, construire, surCoup };
})();
