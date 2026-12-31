"""La chaîne d'escalade, les plafonds, le calcul du coût réel et la mémoire sur disque.
C'est ce code qui appelle le niveau suivant : un modèle ne peut que le demander."""
import hashlib
import json
import os
import time

from question import avec_avis, consigne, schema, verifier
from reglages import BUDGET_MAX, NIVEAUX


class ErreurAppel(Exception):
    """L'appel a échoué. facture=True si l'appel a pu être facturé (délai dépassé par exemple)."""
    def __init__(self, message, facture=False):
        super().__init__(message)
        self.facture = facture


class ArretFatal(Exception):
    """Clé refusée, crédit épuisé, requête mal formée : inutile de continuer."""


def cout(niv, u):
    """Coût réel en dollars, à partir des tokens comptés par l'API.
    (Nous n'utilisons pas le cache de l'API ; ses multiplicateurs sont là par prudence.)"""
    entree = u.get("input_tokens", 0) + 1.25 * u.get("cache_creation_input_tokens", 0) \
        + 0.1 * u.get("cache_read_input_tokens", 0)
    return (entree * niv["prix_entree"] + u.get("output_tokens", 0) * niv["prix_sortie"]) / 1e6


def cout_maximum(niv, texte):
    """Pire cas AVANT l'appel : 1 token par caractère (large) et la réponse la plus longue permise."""
    return ((len(texte) + 1000) * niv["prix_entree"] + niv["max_tokens"] * niv["prix_sortie"]) / 1e6


class Chaine:
    def __init__(self, appeler, dossier, niveaux=NIVEAUX, budget=BUDGET_MAX):
        self.appeler, self.niveaux, self.budget = appeler, niveaux, budget
        dossier.mkdir(parents=True, exist_ok=True)
        self.f_reponses = dossier / "reponses.jsonl"   # chaque réponse, pour ne jamais repayer
        self.f_compte = dossier / "depenses.jsonl"     # chaque appel : réservation puis coût réel
        self.memoire = {r["cle"]: r for r in self._lire(self.f_reponses)}
        self.appels, self.depenses = [0] * len(niveaux), {}
        self.erreurs_de_suite = 0
        for l in self._lire(self.f_compte):            # reprise : les plafonds survivent à un redémarrage
            if l["type"] == "reservation":
                self.appels[l["niveau"]] += 1
            self.depenses[l["id"]] = l["cout"]

    @staticmethod
    def _lire(f):
        return [json.loads(l) for l in f.read_text().splitlines()] if f.exists() else []

    @staticmethod
    def _ecrire(f, ligne):
        with f.open("a") as h:
            h.write(json.dumps(ligne, ensure_ascii=False) + "\n")
            h.flush()
            os.fsync(h.fileno())

    @property
    def total(self):
        return sum(self.depenses.values())

    def poser(self, k, texte):
        """Pose la question au niveau k. Renvoie dict(reponse|None, erreur, cout, latence, tokens...)."""
        niv, sys = self.niveaux[k], consigne(k)
        sch = schema(k)
        cle = hashlib.sha256(json.dumps([niv["modele"], niv["effort"], sys, texte, sch]).encode()).hexdigest()[:24]
        if cle in self.memoire:
            return self.memoire[cle]
        rien = dict(cle=cle, niveau=k, reponse=None, cout=0.0, latence=0.0, usage={})
        if self.appels[k] >= niv["max_appels"]:
            return dict(rien, erreur="plafond d'appels atteint")
        pire = cout_maximum(niv, sys + texte)
        if self.total + pire > self.budget:
            return dict(rien, erreur="plafond de dépense atteint")
        # On réserve le pire cas sur disque AVANT d'appeler : même un plantage reste compté.
        ident = f"{sum(self.appels)}-{cle}"
        self.appels[k] += 1
        self.depenses[ident] = pire
        self._ecrire(self.f_compte, dict(type="reservation", id=ident, niveau=k, cout=pire))
        try:
            r = self.appeler(niv, sys, texte, sch)
        except ErreurAppel as e:
            reel = pire if e.facture else 0.0
            self.depenses[ident] = reel
            self._ecrire(self.f_compte, dict(type="reel", id=ident, niveau=k, cout=reel, erreur=str(e)))
            res = dict(rien, erreur=str(e), cout=reel)
            if e.facture:                 # peut-être payée : on ne la repose pas
                self._garder(res)
            self.erreurs_de_suite += 1
            if self.erreurs_de_suite >= 3:   # panne générale : inutile de brûler les 200 appels
                raise ArretFatal(f"3 erreurs de suite, dernière : {e}") from e
            return res
        except ArretFatal:
            self.depenses[ident] = 0.0
            self._ecrire(self.f_compte, dict(type="reel", id=ident, niveau=k, cout=0.0, erreur="arrêt"))
            raise
        self.erreurs_de_suite = 0
        reel = cout(niv, r["usage"])
        self.depenses[ident] = reel
        self._ecrire(self.f_compte, dict(type="reel", id=ident, niveau=k, cout=reel))
        rep = verifier(r["texte"], k) if r["arret"] == "end_turn" else None
        res = dict(rien, reponse=rep, cout=reel, latence=r["latence"], usage=r["usage"],
                   erreur=None if rep else f"réponse invalide ({r['arret']})")
        if not rep:
            res["brut"] = (r["texte"] or "")[:500]
        self._garder(res)
        return res

    def _garder(self, res):
        self.memoire[res["cle"]] = res
        self._ecrire(self.f_reponses, res)

    def decider(self, texte, dernier_niveau):
        """Monte la chaîne jusqu'à `dernier_niveau`. Au moindre problème : attendre."""
        avis, etapes = [], []
        for k in range(dernier_niveau + 1):
            r = self.poser(k, avec_avis(texte, avis))
            etapes.append(dict(r, niveau=k))
            if r["reponse"] is None or r["reponse"]["action"] != "escalader":
                break
            avis.append(r["reponse"])
        return resultat(etapes)


def resultat(etapes):
    """Transforme les réponses de la chaîne en ordre : (action, part de 0 à 1, délai total, étapes)."""
    delai = sum(e["latence"] for e in etapes)
    r = etapes[-1]["reponse"]
    if r is None or r["action"] not in ("acheter", "vendre"):
        return "attendre", 0.0, delai, etapes      # invalide, plafond, ou escalade sans personne au-dessus
    return r["action"], r["taille_pct"] / 100, delai, etapes


def client_reel():
    """Appels réels. La clé est ajoutée par le réseau sécurisé : ce programme ne la voit jamais."""
    import anthropic
    cle = os.environ.get("ANTHROPIC_API_KEY", "cle-factice-remplacee-par-le-reseau-securise")
    client = anthropic.Anthropic(api_key=cle, max_retries=0)   # 0 nouvel essai : chaque appel est compté

    def appeler(niv, sys, texte, sch):
        debut = time.monotonic()
        try:
            with client.messages.stream(
                model=niv["modele"], max_tokens=niv["max_tokens"], system=sys, timeout=niv["delai"],
                thinking={"type": "adaptive"},
                output_config={"effort": niv["effort"], "format": {"type": "json_schema", "schema": sch}},
                messages=[{"role": "user", "content": texte}],
            ) as flux:
                for _ in flux:
                    if time.monotonic() - debut > niv["delai"]:
                        raise ErreurAppel("délai dépassé", facture=True)
                m = flux.get_final_message()
        except anthropic.APITimeoutError as e:
            raise ErreurAppel("délai dépassé", facture=True) from e
        except (anthropic.AuthenticationError, anthropic.PermissionDeniedError,
                anthropic.BadRequestError, anthropic.NotFoundError) as e:
            raise ArretFatal(f"{type(e).__name__} : {e}") from e
        except anthropic.APIStatusError as e:
            if e.status_code == 402:
                raise ArretFatal(f"crédit insuffisant : {e}") from e
            raise ErreurAppel(f"erreur serveur {e.status_code}") from e
        except anthropic.APIConnectionError as e:
            raise ErreurAppel("connexion coupée", facture=True) from e
        u = m.usage.model_dump()
        blocs = [b.text for b in m.content if b.type == "text"]
        return dict(texte=blocs[-1] if blocs else None, arret=m.stop_reason,
                    latence=round(time.monotonic() - debut, 2),
                    usage={k: v for k, v in u.items() if k.endswith("_tokens") and isinstance(v, int)})
    return appeler
