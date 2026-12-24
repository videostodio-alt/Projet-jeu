// MOTEUR HAPTIQUE : tout ce qui fait vibrer le téléphone passe par ici.
// Trois sources selon l'appareil :
//  1. iPhone : le Taptic Engine, via ios-haptics. Il faut un doigt sur l'écran, et sans doute qu'il bouge.
//  2. Android : navigator.vibrate().
//  3. Partout : des basses dans le haut-parleur, qui font trembler la coque.
const Haptique = (() => {
  const ios = window.iosHaptics;
  let ctx, sortie, bruit, grondement, volGrondement, filtre;
  let basses = true;
  let surface = null;      // zone tactile active (poignée renvoyée par hapticDrag)
  let dernierTic = 0;
  let minuteurs = [];
  let auCoup = null;       // fonction prévenue à chaque coup (pour les animations)

  // À appeler dans un clic : iOS refuse de lancer le son autrement.
  function demarrer() {
    if (ctx) { ctx.resume(); return; }
    // "playback" : le son passe même avec le bouton silencieux de l'iPhone.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    sortie = ctx.createDynamicsCompressor();
    sortie.connect(ctx.destination);

    // Une seconde de bruit blanc, réutilisée pour l'eau et les frottements
    bruit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = bruit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Grondement continu : tourne tout le temps, on ne change que son volume
    grondement = ctx.createOscillator();
    grondement.type = 'triangle';
    filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 260;
    volGrondement = ctx.createGain();
    volGrondement.gain.value = 0;
    grondement.connect(filtre).connect(volGrondement).connect(sortie);
    grondement.start();
    ctx.resume();
  }

  // Petit tic physique, sans son
  function tic(force) {
    const t = performance.now();
    if (t - dernierTic < 32) return;   // au-delà, les tics se mélangent
    dernierTic = t;
    if (surface) surface.trigger();
    else if (navigator.vibrate) navigator.vibrate(Math.round(6 + force * 34));
  }

  // Coup : force de 0 à 1, freq en Hz (grave = lourd), duree en secondes
  function coup(force, freq = 150, duree = 0.09) {
    force = Math.max(0, Math.min(1, force));
    if (force < 0.03) return;
    tic(force);
    // Le tic Apple a une puissance fixe : on en enchaîne plusieurs pour faire "fort"
    if (surface && force > 0.65) plusTard(() => tic(force), 45);
    if (surface && force > 0.88) plusTard(() => tic(force), 90);
    if (auCoup) auCoup(force);
    if (!ctx || !basses) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(freq * 1.8, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.025);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(force, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(sortie);
    o.start(t);
    o.stop(t + duree + 0.02);
  }

  // Bruit filtré : éclaboussure, goutte, frottement
  function souffle(force, freq = 900, duree = 0.3) {
    if (!ctx || !basses || force < 0.02) return;
    const t = ctx.currentTime, s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruit;
    f.type = 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq * 0.4, t + duree);
    g.gain.setValueAtTime(Math.min(0.6, force), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f).connect(g).connect(sortie);
    s.start(t, Math.random() * 0.5, duree);
  }

  // Vibration continue : niveau 0 = silence
  function gronder(niveau, freq = 110) {
    if (!ctx) return;
    const n = basses ? Math.max(0, Math.min(1, niveau)) : 0;
    volGrondement.gain.setTargetAtTime(n, ctx.currentTime, 0.04);
    grondement.frequency.setTargetAtTime(freq, ctx.currentTime, 0.04);
  }

  function plusTard(f, ms) { minuteurs.push(setTimeout(f, ms)); }

  // Joue une liste [instant en ms, force, fréquence, durée], en boucle si besoin
  function jouer(motif, boucle) {
    arreter();
    const tour = () => {
      motif.notes().forEach(([t, ...c]) => plusTard(() => coup(...c), t));
      if (boucle) plusTard(tour, motif.periode);
    };
    tour();
  }

  function arreter() {
    minuteurs.forEach(clearTimeout);
    minuteurs = [];
    gronder(0);
  }

  return {
    demarrer, tic, coup, souffle, gronder, jouer, arreter,
    // Rend une zone capable de vibrer tant qu'un doigt est dessus
    preparerZone: el => {
      const z = ios.hapticDrag(el);
      return el.querySelector('[data-haptic-drag]') ? z : null;
    },
    activerZone: z => { surface = z; },
    // Un bouton normal qui fait "tic" quand on le touche
    bouton: el => ios.hapticTrigger(el),
    surCoup: f => { auCoup = f; },
    basculerBasses: () => { basses = !basses; if (!basses) gronder(0); return basses; }
  };
})();
