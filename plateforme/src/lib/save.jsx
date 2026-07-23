let choixD = null;
let choixA = null;

export function setChoixD(d) {
  choixD = d;
  // NOUVEAU : on notifie immédiatement tous les composants qui écoutent,
  // même si aucune remontée de composant n'a lieu (ex: router.push vers la même route)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('choixD-changed', { detail: d }));
  }
}

export function getChoixD() {
  return choixD;
}

export function setChoixA(a) {
  choixA = a;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('choixA-changed', { detail: a }));
  }
}

export function getChoixA() {
  return choixA;
}