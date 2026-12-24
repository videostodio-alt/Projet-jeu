// CHEF D'ORCHESTRE : écran de départ, onglets, doigt et boucle d'animation.
const App = { scene: null, message: null };
(() => {
  const $ = id => document.getElementById(id);
  const SCENES = [SceneEau, SceneBilles, SceneCoffre, SceneOrbes, SceneLabo];
  const zone = $('zone'), toile = $('toile'), c = toile.getContext('2d');
  const doigt = { pose: false, x: 0, y: 0, dx: 0, dy: 0 };
  // Sur claude.ai seulement : préparé dès maintenant, car iOS exige une réponse rapide après le clic
  let permissions = null;
  if (window.claude && claude.use) claude.use('permissions').then(p => { permissions = p; }).catch(() => {});
  let W = 0, H = 0, avant = 0, poignee, minuteur, lance = false;

  App.message = texte => {
    $('message').textContent = texte; $('message').hidden = false;
    clearTimeout(minuteur); minuteur = setTimeout(() => { $('message').hidden = true; }, 5000);
  };

  function redimensionner() {
    const w = zone.clientWidth, h = zone.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    toile.width = W * d; toile.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    SCENES.forEach(s => s.taille && s.taille(W, H));
  }

  function choisir(s) {
    if (App.scene && App.scene.sortir) App.scene.sortir();
    Haptique.arreter();
    App.scene = s; doigt.pose = false;
    if (s.entrer) s.entrer();
    zone.hidden = !!s.html; $('labo').hidden = !s.html;
    Haptique.activerZone(s.html ? null : poignee);
    document.body.dataset.scene = s.nom;
    $('titre').textContent = s.nom; $('aide').textContent = s.aide;
    $('recentrer').hidden = !s.recentrer;
    document.querySelectorAll('nav button').forEach((b, i) => b.setAttribute('aria-pressed', SCENES[i] === s));
    entete();
  }
  function entete() {
    const s = App.scene;
    document.body.style.setProperty('--encre', s.texte || '#fff');
    $('action').hidden = !s.action;
    if (s.libelle && $('action').firstChild.data !== s.libelle()) $('action').firstChild.data = s.libelle();
  }

  // --- Doigt ---
  const place = e => {
    const r = zone.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (doigt.pose) { doigt.dx += x - doigt.x; doigt.dy += y - doigt.y; }
    doigt.x = x; doigt.y = y;
    if (doigt.pose) Capteurs.simuler(x / W * 2 - 1, y / H * 2 - 1);
  };
  zone.addEventListener('pointerdown', e => { place(e); doigt.pose = true; $('astuce').hidden = true; });
  zone.addEventListener('pointermove', place);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => zone.addEventListener(n, () => { doigt.pose = false; }));
  zone.addEventListener('contextmenu', e => e.preventDefault());

  // --- Boucle : environ 60 fois par seconde ---
  function boucle(t) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.033, (t - avant) / 1000 || 0.016), s = App.scene;
    avant = t;
    if (s.html || document.hidden) return;
    s.maj(dt, Capteurs.etat, doigt);
    s.dessiner(c, W, H, Capteurs.etat);
    doigt.dx = doigt.dy = 0;
    entete();
  }

  // --- Démarrage ---
  async function demarrer() {
    if (lance) return;
    lance = true;
    Haptique.demarrer();
    // Sur claude.ai, la page doit d'abord demander l'accès aux mouvements
    if (permissions) try { await permissions.request(['motion']); } catch (e) {}
    const ok = await Capteurs.demarrer();
    if (App.scene.entrer) App.scene.entrer();
    $('accueil').hidden = true;
    $('astuce').hidden = false;
    $('astuce').textContent = ok ? 'Fais bouger un doigt ici pour sentir les vibrations' : 'Glisse ton doigt pour jouer';
    if (!ok) App.message('Capteurs indisponibles : ouvre le lien dans Safari et autorise les mouvements.');
  }

  poignee = Haptique.preparerZone(zone);
  SceneLabo.construire($('labo'));
  Haptique.surCoup(f => SceneLabo.surCoup(f));
  $('onglets').innerHTML = SCENES.map(s => `<button type="button">${s.nom}</button>`).join('');
  document.querySelectorAll('nav button').forEach((b, i) => b.addEventListener('click', () => choisir(SCENES[i])));
  $('action').addEventListener('click', () => App.scene.action());
  $('recentrer').addEventListener('click', () => App.scene.recentrer());
  $('basses').addEventListener('click', () => {
    const on = Haptique.basculerBasses();
    $('basses').firstChild.data = on ? 'Basses : oui' : 'Basses : non';
    $('basses').setAttribute('aria-pressed', on);
  });
  $('demarrer').addEventListener('click', demarrer);
  document.querySelectorAll('nav button, header button').forEach(Haptique.bouton);
  document.addEventListener('visibilitychange', () => { if (document.hidden) Haptique.arreter(); else if (lance) Haptique.demarrer(); });
  window.addEventListener('resize', redimensionner);
  redimensionner();
  choisir(SceneEau);
  requestAnimationFrame(boucle);
})();
