import api from "./api";
import type {
  Beneficiary,
  BeneficiaryForm,
  CardOppositionForm,
  StockOrderForm,
  LoanModulationForm,
  ApiMessage,
} from "@/types/api";

// --- Bénéficiaires ---
export async function addBeneficiary(payload: BeneficiaryForm): Promise<ApiMessage> {
  const { data } = await api.post<ApiMessage>("/beneficiaries", payload);
  return data;
}

export async function getMyBeneficiaries(): Promise<Beneficiary[]> {
  const { data } = await api.get<Beneficiary[]>("/beneficiaries");
  return data;
}

export async function deleteBeneficiary(id: string): Promise<ApiMessage> {
  const { data } = await api.delete<ApiMessage>(`/beneficiaries/${id}`);
  return data;
}

// --- Opposition carte / chéquier ---
export async function submitCardOpposition(payload: CardOppositionForm): Promise<ApiMessage> {
  const { data } = await api.post<ApiMessage>("/card-oppositions", payload);
  return data;
}

// --- Ordres de bourse ---
export async function submitStockOrder(payload: StockOrderForm): Promise<ApiMessage> {
  const { data } = await api.post<ApiMessage>("/stock-orders", payload);
  return data;
}

// --- Modulation de crédit ---
export async function submitLoanModulation(
  payload: LoanModulationForm
): Promise<ApiMessage & { originalMonthlyPayment: number }> {
  const { data } = await api.post("/loan-modulations", payload);
  return data;
}

// --- RIB / relevé (téléchargements) ---
// Ces routes exigent une authentification : un simple lien <a href> ne
// transmettrait pas le jeton. On récupère donc le fichier via axios (qui
// ajoute automatiquement l'en-tête Authorization), puis on déclenche le
// téléchargement via une URL temporaire.
async function downloadBlob(path: string, fallbackFilename: string, openInNewTab = false) {
  const response = await api.get(path, { responseType: "blob" });
  const blobUrl = window.URL.createObjectURL(response.data as Blob);

  if (openInNewTab) {
    window.open(blobUrl, "_blank");
    return;
  }

  const disposition = response.headers["content-disposition"] as string | undefined;
  const match = disposition?.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : fallbackFilename;

  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export function downloadRib(accountId: string, accountNumber: string) {
  return downloadBlob(`/bank-accounts/${accountId}/rib`, `rib-${accountNumber}.html`, true);
}

export function downloadStatement(accountId: string, accountNumber: string) {
  return downloadBlob(`/bank-accounts/${accountId}/statement`, `releve-${accountNumber}.csv`);
}
