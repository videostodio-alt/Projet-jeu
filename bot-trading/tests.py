"""Tests gratuits (aucun appel réel) :  python3 tests.py -v"""
import json
import tempfile
import unittest
from pathlib import Path

import reglages
from bot import GRILLE, confiance, decisions, hesitations, indicateurs
from donnees import Bougie, nettoyer
from ia import ArretFatal, Chaine, ErreurAppel, cout
from moteur import Compte, acheter_garder, jouer
from question import consigne, question, schema, verifier
from reglages import NIVEAUX


def rep(action="attendre", taille=0, **k):
    return json.dumps(dict(dict(action=action, taille_pct=taille, confiance=50, raison="test"), **k))


class Faux:
    """Fausse API : renvoie des textes choisis à l'avance, niveau par niveau."""
    def __init__(self, *textes, arret="end_turn", usage=(1000, 1000)):
        self.textes, self.arret, self.usage, self.vus = textes, arret, usage, []

    def __call__(self, niv, sys, texte, sch):
        k = [n["nom"] for n in NIVEAUX].index(niv["nom"])
        self.vus.append((k, texte))
        t = self.textes[k]
        if isinstance(t, Exception):
            raise t
        return dict(texte=t, arret=self.arret, latence=10.0,
                    usage=dict(input_tokens=self.usage[0], output_tokens=self.usage[1]))


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.d = Path(self.tmp.name)


ESC = rep("escalader")


class TestEscalade(Base):
    def test_un_seul_niveau_si_haiku_tranche(self):
        f = Faux(rep("acheter", 50), ESC, ESC, ESC)
        self.assertEqual(Chaine(f, self.d).decider("q", 3)[:3], ("acheter", 0.5, 10.0))
        self.assertEqual([k for k, _ in f.vus], [0])

    def test_chaine_complete_et_avis_transmis(self):
        f = Faux(rep("escalader", raison="doute-un"), rep("escalader", raison="doute-deux"), ESC, rep("vendre", 100))
        a, part, delai, etapes = Chaine(f, self.d).decider("LA-QUESTION", 3)
        self.assertEqual((a, part, delai, len(etapes)), ("vendre", 1.0, 40.0, 4))
        self.assertTrue(all(t.startswith("LA-QUESTION") for _, t in f.vus))     # mêmes données
        self.assertNotIn("doute-un", f.vus[0][1])
        self.assertIn("doute-un", f.vus[1][1])
        self.assertIn("doute-deux", f.vus[3][1])

    def test_version_D_attend_si_haiku_escalade(self):
        f = Faux(ESC, ESC, ESC, ESC)
        self.assertEqual(Chaine(f, self.d).decider("q", 0)[0], "attendre")
        self.assertEqual(len(f.vus), 1)

    def test_dernier_niveau_ne_peut_pas_escalader(self):
        self.assertNotIn("escalader", schema(3)["properties"]["action"]["enum"])
        self.assertEqual(Chaine(Faux(ESC, ESC, ESC, ESC), self.d).decider("q", 3)[0], "attendre")


class TestReponses(Base):
    def test_reponses_invalides(self):
        for mauvais in (None, "", "bonjour", "[]", "{}", rep("shorter"), rep(taille=101), rep(taille=-1), rep(taille=5.5),
                        rep(taille="50"), rep(taille=True), rep(confiance=200), rep(raison=""), rep(extra=1),
                        "```json\n" + rep() + "\n```"):
            self.assertIsNone(verifier(mauvais, 0), mauvais)
        self.assertIsNotNone(verifier(rep(), 0))

    def test_invalide_le_bot_attend_et_on_ne_repaie_pas(self):
        f = Faux("n'importe quoi", None, None, None)
        c = Chaine(f, self.d)
        self.assertEqual(c.decider("q", 3)[0], "attendre")
        c.decider("q", 3)
        self.assertEqual(len(f.vus), 1)

    def test_reponse_coupee_ou_refusee(self):
        for arret in ("max_tokens", "refusal", "schema_enforcement_failed"):
            with tempfile.TemporaryDirectory() as d:
                self.assertEqual(Chaine(Faux(rep("acheter", 9), arret=arret), Path(d)).decider("q", 0)[0], "attendre")

    def test_erreurs(self):
        c = Chaine(Faux(ErreurAppel("délai dépassé", True)), self.d)
        self.assertEqual(c.decider("q", 3)[0], "attendre")
        self.assertGreater(c.total, 0)          # peut-être facturé : compté au pire cas
        with tempfile.TemporaryDirectory() as d:
            c = Chaine(Faux(ErreurAppel("erreur 529")), Path(d))
            self.assertEqual(c.decider("a", 3)[0], "attendre")
            c.decider("b", 3)
            self.assertRaises(ArretFatal, c.decider, "c", 3)   # 3 de suite : on arrête


class TestPlafonds(Base):
    def test_plafond_de_chaque_niveau(self):
        f = Faux(ESC, ESC, ESC, rep("acheter", 10), usage=(10, 10))
        c = Chaine(f, self.d)
        for n in range(260):
            r = c.decider(f"q{n}", 3)
        self.assertEqual(c.appels, [200, 40, 10, 3])
        self.assertEqual(len(f.vus), 253)
        self.assertEqual(r[0], "attendre")

    def test_budget_jamais_depasse(self):
        for budget in (0.01, 0.3, 1.0):
            with tempfile.TemporaryDirectory() as d:
                # chaque appel coûte presque le maximum possible
                f = lambda niv, s, t, sch: dict(texte=ESC, arret="end_turn", latence=1,
                                                usage=dict(input_tokens=len(s + t), output_tokens=niv["max_tokens"]))
                c = Chaine(f, Path(d), budget=budget)
                for n in range(300):
                    c.decider(f"q{n}", 3)
                    self.assertLessEqual(c.total, budget)

    def test_plafonds_apres_redemarrage(self):
        f = Faux(rep())
        c = Chaine(f, self.d)
        for n in range(150):
            c.decider(f"q{n}", 0)
        c2 = Chaine(f, self.d)
        self.assertEqual((c2.appels, round(c2.total, 9)), (c.appels, round(c.total, 9)))
        for n in range(300):
            c2.decider(f"q{n}", 0)
        self.assertEqual(c2.appels[0], 200)
        self.assertEqual(len(f.vus), 200)       # les 150 premières viennent du disque

    def test_plantage_pendant_un_appel_reste_compte(self):
        def plante(*a):
            raise RuntimeError("panne")
        c = Chaine(plante, self.d)
        self.assertRaises(RuntimeError, c.decider, "q", 0)
        c2 = Chaine(Faux(rep()), self.d)
        self.assertEqual(c2.appels[0], 1)
        self.assertGreater(c2.total, 0)

    def test_calcul_du_cout(self):
        u = dict(input_tokens=2000, output_tokens=1000)
        # Haiku 2000*0,10/1M + 1000*0,50/1M ; Sonnet 0,004+0,010 ; Opus 0,008+0,020
        for n, attendu in zip(NIVEAUX, (0.0007, 0.014, 0.028, 0.028)):
            self.assertAlmostEqual(cout(n, u), attendu)


def bougies(*prix, t0=0):
    """prix = (ouverture, clôture) de chaque bougie."""
    return [Bougie(t0 + 300 * i, o, max(o, c), min(o, c), c) for i, (o, c) in enumerate(prix)]


def scene(b, ordres, hesite=()):
    dec = {i: (*ordres.get(i, ("attendre", 0.0)), 100, {}) for i in range(len(b))}
    return {"X": dict(bougies=b, plage=range(len(b)), dec=dec, hesite=set(hesite))}


class TestMoteurALaMain(unittest.TestCase):
    def test_achat_vente_avec_frais(self):
        # Achat 50 % décidé à la clôture 0 -> ouverture 1 à 100. Vente décidée à la clôture 2 -> ouverture 3 à 110.
        # Frais 1 %. Montant 5000 frais compris : 5000/1,01 = 4950,4950 investis = 49,504950 parts.
        # Vente : 49,504950 x 110 = 5445,5446, moins 1 % = 5391,0891. Total 5000 + 5391,0891 = 10391,0891.
        b = bougies((90, 90), (100, 101), (101, 102), (110, 111))
        c = Compte(0.01)
        jouer(scene(b, {0: ("acheter", 0.5), 2: ("vendre", 1.0)}), {("B", "X"): c})
        self.assertAlmostEqual(c.valeur(), 10391.0891, 3)
        self.assertEqual(c.ordres, 2)

    def test_delai_de_l_ia(self):
        # Réponse en 10 s : l'ouverture 1 (100) est déjà passée, l'ordre passe à l'ouverture 2 (200).
        # Réponse en 301 s : ouverture 3 (400). Réponse instantanée : ouverture 1.
        b = bougies((50, 50), (100, 100), (200, 200), (400, 400), (400, 400))
        for delai, prix in ((0, 100), (10, 200), (301, 400)):
            c = Compte(0.0)
            jouer(scene(b, {}, [0]), {("E", "X"): c}, lambda *a: ("acheter", 0.5, delai))
            self.assertAlmostEqual(c.qte, 5000 / prix)

    def test_taille_maximum_imposee(self):
        b = bougies((100, 100), (100, 100), (100, 100), (100, 100), (100, 100))
        c = Compte(0.0)
        jouer(scene(b, {}, [0, 2]), {("E", "X"): c}, lambda *a: ("acheter", 1.0, 0))
        self.assertAlmostEqual(c.part_investie(), 0.80)

    def test_perte_du_jour_imposee(self):
        # 80 % investis à 100, prix à 96 : compte -3,2 % -> vente à l'ouverture suivante (95), achats bloqués.
        # 80 parts x 95 = 7600, plus 2000 = 9600. L'IA veut acheter à chaque bougie : refusé.
        b = bougies((100, 100), (100, 100), (100, 96), (95, 95), (95, 120), (120, 120))
        c = Compte(0.0)
        jouer(scene(b, {}, range(6)), {("E", "X"): c}, lambda *a: ("acheter", 1.0, 0))
        self.assertAlmostEqual(c.valeur(), 9600)
        self.assertEqual(c.qte, 0)
        c.ouverture(Bougie(86400, 120, 120, 120, 120))      # le lendemain, on a de nouveau le droit
        self.assertFalse(c.bloque)

    def test_acheter_garder(self):
        # 10000/1,001 investis à 100, prix final 90 -> 8991,0090
        b = bougies((100, 100), (100, 95), (95, 90))
        c = acheter_garder(b, range(3), 0.001)
        jouer(scene(b, {}), {("A", "X"): c})
        self.assertAlmostEqual(c.valeur(), 8991.0090, 3)

    def test_hesitation_remplace_l_ordre_du_bot(self):
        b = bougies((100, 100), (100, 100), (100, 100))
        s = scene(b, {0: ("acheter", 0.8)}, [0])
        ia, seul = Compte(0.0), Compte(0.0)
        jouer(s, {("E", "X"): ia, ("B", "X"): seul}, lambda *a: ("attendre", 0, 5))
        self.assertEqual((ia.qte, seul.qte), (0, 80))


class TestPasDeTriche(unittest.TestCase):
    def setUp(self):
        import random
        r, p, self.b = random.Random(1), 48000.0, []
        for i in range(1500):
            q = p * (1 + r.gauss(0, 0.002))
            self.b.append(Bougie(1796414400 + 300 * i, p, max(p, q), min(p, q), q))
            p = q

    def test_le_futur_ne_change_rien(self):
        i, g = 1000, GRILLE[3]
        faux = self.b[:i + 1] + [Bougie(x.t, 1, 1, 1, 1) for x in self.b[i + 1:]]
        res = []
        for b in (self.b, faux):
            ind = indicateurs(b, g)
            dec = decisions(ind, range(500, 1500))
            hes = {j for j in hesitations(dec, 70, 12) if j <= i}
            res.append((question(b, ind, i, dec[i], 0.4), {j: dec[j] for j in dec if j <= i}, hes))
        self.assertEqual(*res)

    def test_aucun_indice_dans_la_question(self):
        ind = indicateurs(self.b, GRILLE[3])
        dec = decisions(ind, range(500, 1500))
        q = question(self.b, ind, 1000, dec[1000], 0.4)
        # Même marché à un autre prix et une autre date : la question doit être identique.
        autre = [Bougie(x.t + 9e6, *(v * 4 for v in x[1:])) for x in self.b]
        ind2 = indicateurs(autre, GRILLE[3])
        self.assertEqual(q, question(autre, ind2, 1000, decisions(ind2, range(500, 1500))[1000], 0.4))
        for k in range(4):
            for mot in ("BTC", "ETH", "SPY", "NVDA", "bitcoin", "crypto", "2026", "décembre", "action américaine"):
                self.assertNotIn(mot.lower(), (consigne(k) + q).lower())

    def test_confiance(self):
        self.assertEqual(confiance((1, 1, 0), 1, 0)[0], 100)
        self.assertEqual(confiance((1, 0, -1), 3, 0.8)[0], 0)
        self.assertEqual(confiance((1, 1, -1), 2, 0.4)[0], 100 - 20 - 15 - 15)

    def test_prix_manquants_supprimes(self):
        brut = {"chart": {"result": [{"meta": {"regularMarketTime": 1290}, "timestamp": [0, 300, 600, 900, 1200],
                "indicators": {"quote": [{k: [1, None, 3, 4, 5] for k in ("open", "high", "low", "close")}]}}]}}
        self.assertEqual([b.t for b in nettoyer(brut)], [0, 600, 900])


class TestOracle(unittest.TestCase):
    """L'oracle doit égaler la meilleure de TOUTES les suites d'ordres possibles, essayées une par une."""
    def test_contre_toutes_les_combinaisons(self):
        import random
        from itertools import product
        from oracle import jouer_oracle, prix
        r = random.Random(3)
        for essai in range(60):
            p, b = 100.0, []
            for i in range(10):
                q = p * (1 + r.gauss(0, 0.004))
                b.append(Bougie(300 * i, p, max(p, q) * 1.001, min(p, q) * 0.999, q))
                p = q * (1 + r.gauss(0, 0.001))
            for mode in ("ouverture", "extremes"):
                for frais in (0.0005, 0.002):
                    record = 0
                    for plan in product((False, True), repeat=9):
                        cash, qte = 1.0, 0.0
                        for x, veut in zip(b[1:], plan):
                            achat, vente = prix(x, mode)
                            if veut and not qte:
                                cash, qte = 0.0, cash / (1 + frais) / achat
                            elif qte and not veut:
                                cash, qte = qte * vente * (1 - frais), 0.0
                        record = max(record, cash + qte * b[-1].c)
                    # voir toute la période, de deux façons : plan complet, et fenêtre glissante assez longue
                    self.assertAlmostEqual(jouer_oracle(b, 99, frais, mode)[0], record, 10)
                    self.assertAlmostEqual(jouer_oracle(b, 9, frais, mode)[0], record, 10)
                    self.assertLessEqual(jouer_oracle(b, 3, frais, mode)[0], record + 1e-12)

    def test_ne_voit_pas_plus_loin_que_permis(self):
        from oracle import premier_geste
        # Le bond est à la 8e bougie. La 2e et la 3e sont un peu moins chères : c'est là qu'il faut acheter.
        b = bougies((100, 100), (99.99, 99.99), (99.99, 100), *[(100, 100)] * 4, (100, 200))
        self.assertFalse(premier_geste(b[1:7], False, 0.0005, "ouverture"))     # invisible à 6 bougies
        self.assertTrue(premier_geste(b[2:8], False, 0.0005, "ouverture"))


if __name__ == "__main__":
    unittest.main()
