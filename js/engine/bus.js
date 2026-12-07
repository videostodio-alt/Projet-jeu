// Bus d'événements minimal : les modules s'abonnent sans se connaître.
const ecouteurs = new Map();
export const bus = {
  on(nom, fn) { (ecouteurs.get(nom) ?? ecouteurs.set(nom, []).get(nom)).push(fn); return () => this.off(nom, fn); },
  off(nom, fn) { const l = ecouteurs.get(nom); if (l) l.splice(l.indexOf(fn) >>> 0, 1); },
  emit(nom, data) { for (const fn of ecouteurs.get(nom) ?? []) fn(data); },
};
