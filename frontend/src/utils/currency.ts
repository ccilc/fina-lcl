// Taux de conversion indicatifs, par rapport à l'EUR (devise de référence du site).
// À ajuster manuellement si besoin ; une vraie banque utiliserait un taux du jour
// fourni par une API de change, mais aucune n'a été demandée ici.
export const CURRENCIES = ["EUR", "USD", "XOF"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

const RATES_FROM_EUR: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.08,
  XOF: 655.96,
};

const SYMBOLS: Record<CurrencyCode, string> = {
  EUR: "€",
  USD: "$",
  XOF: "FCFA",
};

/** Convertit un montant exprimé en EUR vers la devise choisie. */
export function convertFromEur(amountEur: number, currency: CurrencyCode): number {
  return amountEur * RATES_FROM_EUR[currency];
}

/** Formate un montant (déjà dans la bonne devise) avec son symbole. */
export function formatAmount(amount: number, currency: CurrencyCode): string {
  const decimals = currency === "XOF" ? 0 : 2;
  const formatted = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
  return currency === "USD" ? `${SYMBOLS[currency]}${formatted}` : `${formatted} ${SYMBOLS[currency]}`;
}

/** Convertit un montant EUR puis le formate directement dans la devise choisie. */
export function formatFromEur(amountEur: number, currency: CurrencyCode): string {
  return formatAmount(convertFromEur(amountEur, currency), currency);
}
