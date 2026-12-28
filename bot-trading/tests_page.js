// Compare le moteur du navigateur au moteur Python, avec les mêmes fausses réponses.
//   python3 lancer.py simulation && python3 page.py && node tests_page.js
const M = require('./page/moteur.js'), fs = require('fs'), assert = require('assert');
const lire = f => JSON.parse(fs.readFileSync(__dirname + '/' + f));
const lignes = lire('page/marche.json'), base = lire('page/base.json'), sim = lire('resultats/simulation.json');
const proche = (a, b, m) => assert(Math.abs(a - b) < 0.02, `${m} : ${a} au lieu de ${b}`);

// 1. Versions B, D et E : mêmes gains, ordres et frais que Python, pour les trois niveaux de frais.
const journal = {};
for (const j of sim.journal) journal[j.version + j.produit + j.t] = j;
const latences = [4, 10, 25, 120];
for (const f of Object.keys(sim.frais)) {
  const seul = M.jouer(lignes.map(l => [...l.slice(0, 6), -1]), ['B'], +f).bilans.B;
  proche(seul.gain, sim.frais[f].B.gain, 'B ' + f);
  for (let k = 0; k < 4; k++) {
    const avis = (v, h) => {
      const m = base.moments[h], j = journal[v + m.produit + m.t];
      return j ? M.resultat(j.etapes.slice(0, k + 1).map(e => ({ ...e, latence: latences[e.niveau] }))) : ['attendre', 0, 0];
    };
    const { bilans } = M.jouer(lignes, ['D', 'E'], +f, avis);
    proche(bilans.D.gain, sim.frais[f].D.gain, 'D ' + f);
    proche(bilans.E.gain, sim.frais[f].etages[k], `E niveau ${k} ` + f);
    if (k === 3) for (const v of 'DE') {
      assert.equal(bilans[v].ordres, sim.frais[f][v].ordres);
      proche(bilans[v].frais, sim.frais[f][v].frais, 'frais'); assert(Math.abs(bilans[v].creux - sim.frais[f][v].creux) < 0.01);
    }
  }
}
// 2. La position envoyée à l'IA est la même que dans Python.
const vues = {};
M.jouer(lignes, ['E'], 0.0005, (v, h, c) => {
  const m = base.moments[h], j = journal['E' + m.produit + m.t];
  assert.equal(Math.round(100 * c.part()), j.position); vues[h] = 1;
  return M.resultat(j.etapes.map(e => ({ ...e, latence: latences[e.niveau] })));
});
// 3. Réponses invalides refusées.
const ok = { action: 'attendre', taille_pct: 0, confiance: 50, raison: 'x' };
assert(M.verifier(JSON.stringify(ok), 0)); assert(M.verifier('```json\n' + JSON.stringify(ok) + '\n```', 0));
for (const x of [null, '', 'bonjour', '[]', '{}', { action: 'shorter' }, { taille_pct: 101 }, { taille_pct: 5.5 }, { taille_pct: '5' }, { confiance: -1 }, { raison: '' }, { extra: 1 }])
  assert.equal(M.verifier(x && typeof x === 'object' ? JSON.stringify({ ...ok, ...x }) : x, 0), null);
assert.equal(M.verifier(JSON.stringify({ ...ok, action: 'escalader' }), 3), null);
// 4. Plafond atteint : le bot attend, sans rien demander.
assert.equal(M.resultat(M.decider('q', 3, () => null, () => 'plafond'))[0], 'attendre');
console.log('Moteur du navigateur = moteur Python :', Object.keys(vues).length, 'décisions comparées, tout est bon.');
