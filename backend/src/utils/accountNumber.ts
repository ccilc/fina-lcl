export function generateAccountNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000); // 6 chiffres
  return `ALTIS-${year}-${random}`;
}

/**
 * Génère un IBAN fictif à usage d'affichage uniquement (RIB, formulaires).
 * Ce n'est pas un IBAN réel émis par un établissement bancaire agréé.
 */
export function generateFakeIban(): string {
  const digits = () => Math.floor(Math.random() * 10);
  const block = (n: number) => Array.from({ length: n }, digits).join("");
  return `FR76 ${block(4)} ${block(4)} ${block(4)} ${block(4)} ${block(4)} ${block(3)}`;
}
