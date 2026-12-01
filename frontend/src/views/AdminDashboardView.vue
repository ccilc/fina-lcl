<template>
  <section class="section">
    <div class="container">
      <p class="eyebrow">{{ t("common.brand") }}</p>
      <h1>{{ t("dashboard.adminTitle") }}</h1>
      <p class="hero__subtitle">{{ t("dashboard.welcome") }}, {{ user?.fullName }}.</p>

      <div class="card" style="margin-top: 2rem">
        <h2>{{ t("dashboard.pendingClients") }}</h2>
        <p v-if="pendingClients.length === 0" class="hero__subtitle">
          {{ t("dashboard.noPendingClients") }}
        </p>
        <div class="table-wrap" v-else>
          <table>
            <thead>
              <tr>
                <th>{{ t("auth.fullName") }}</th>
                <th>{{ t("auth.email") }}</th>
                <th>{{ t("auth.phone") }}</th>
                <th>{{ t("myRequests.date") }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="client in pendingClients" :key="client.id">
                <td>{{ client.fullName }}</td>
                <td>{{ client.email }}</td>
                <td>{{ client.phone || "—" }}</td>
                <td>{{ formatDate(client.createdAt) }}</td>
                <td class="actions">
                  <button class="btn btn--primary btn--sm" @click="onApproveClient(client.id)">
                    {{ t("dashboard.approve") }}
                  </button>
                  <button class="btn btn--outline btn--sm" @click="onRejectClient(client.id)">
                    {{ t("dashboard.reject") }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="margin-top: 2rem">
        <h2>{{ t("dashboard.manualDepositTitle") }}</h2>
        <p class="hero__subtitle">{{ t("dashboard.manualDepositText") }}</p>

        <form @submit.prevent="onSubmitDeposit" class="deposit-form">
          <div class="field">
            <label>{{ t("dashboard.selectAccount") }}</label>
            <select v-model="depositForm.accountId" required>
              <option v-for="acc in bankAccounts" :key="acc.id" :value="acc.id">
                {{ acc.ownerName }} — {{ acc.accountNumber }} ({{ formatAccountBalance(acc.balance) }})
              </option>
            </select>
          </div>
          <div class="field">
            <label>{{ t("dashboard.depositAmount") }}</label>
            <input v-model.number="depositForm.amount" type="number" min="1" required />
          </div>
          <div class="field">
            <label>{{ t("dashboard.depositReason") }}</label>
            <select v-model="depositForm.reason">
              <option value="Dépôt test">{{ t("dashboard.reasonTest") }}</option>
              <option value="Dépôt chèque">{{ t("dashboard.reasonCheque") }}</option>
              <option value="Dépôt espèces">{{ t("dashboard.reasonCash") }}</option>
              <option value="Autre">{{ t("dashboard.reasonOther") }}</option>
            </select>
          </div>
          <button class="btn btn--primary" type="submit" :disabled="depositLoading || bankAccounts.length === 0">
            {{ depositLoading ? t("common.loading") : t("dashboard.depositSubmit") }}
          </button>
        </form>

        <p v-if="bankAccounts.length === 0" class="hero__subtitle">{{ t("dashboard.noClientAccounts") }}</p>
        <FormAlert :message="depositSuccess" type="success" />
        <FormAlert :message="depositError" type="error" />
      </div>

      <div class="card" style="margin-top: 2rem">
        <h2>{{ t("dashboard.allRequestsTitle") }}</h2>

        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="tab-button"
            :class="{ 'tab-button--active': activeTab === tab.key }"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>

        <p v-if="loadingTab">{{ t("common.loading") }}</p>
        <div class="table-wrap" v-else-if="currentItems.length > 0">
          <table>
            <thead>
              <tr>
                <th v-for="col in currentTab.columns" :key="col.key">{{ col.label }}</th>
                <th v-if="currentTab.downloadableFields">Pièces jointes</th>
                <th>{{ t("myRequests.status") }}</th>
                <th>{{ t("myRequests.date") }}</th>
                <th v-if="currentTab.approvable"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in currentItems" :key="item.id">
                <td v-for="col in currentTab.columns" :key="col.key">
                  {{ col.format ? col.format(item[col.key]) : item[col.key] }}
                </td>
                <td v-if="currentTab.downloadableFields" class="actions">
                  <button
                    v-for="field in currentTab.downloadableFields"
                    :key="field"
                    v-show="item[field + 'Name']"
                    class="btn btn--outline btn--sm"
                    @click="onDownloadAttachment(item.id, field, item[field + 'Name'])"
                  >
                    {{ item[field + "Name"] }}
                  </button>
                </td>
                <td>{{ item.status }}</td>
                <td>{{ formatDate(item.createdAt) }}</td>
                <td v-if="currentTab.approvable" class="actions">
                  <button
                    v-if="isPending(item.status)"
                    class="btn btn--primary btn--sm"
                    @click="onApproveItem(item.id)"
                  >
                    {{ currentTab.approvable === "card-opposition" ? "Traiter" : t("dashboard.approve") }}
                  </button>
                  <button
                    v-if="isPending(item.status) && currentTab.approvable !== 'card-opposition'"
                    class="btn btn--outline btn--sm"
                    @click="onRejectItem(item.id)"
                  >
                    {{ t("dashboard.reject") }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="empty">{{ t("myRequests.empty") }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useAuth } from "@/composables/useAuth";
import api from "@/services/api";
import * as adminService from "@/services/adminService";
import FormAlert from "@/components/FormAlert.vue";
import type { ClientSummary } from "@/types/api";
import type { BankAccountWithOwner } from "@/services/adminService";

const { t } = useI18n();
const { user } = useAuth();

const pendingClients = ref<ClientSummary[]>([]);

// --- Dépôt manuel sur un compte client ---
const bankAccounts = ref<BankAccountWithOwner[]>([]);
const depositForm = reactive({ accountId: "", amount: 0, reason: "Dépôt test" });
const depositLoading = ref(false);
const depositSuccess = ref("");
const depositError = ref("");

function formatAccountBalance(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value) + " €";
}

async function loadBankAccounts() {
  bankAccounts.value = await adminService.listAllBankAccounts();
  if (bankAccounts.value.length > 0 && !depositForm.accountId) {
    depositForm.accountId = bankAccounts.value[0].id;
  }
}

async function onSubmitDeposit() {
  depositLoading.value = true;
  depositSuccess.value = "";
  depositError.value = "";
  try {
    await adminService.depositToAccount(depositForm.accountId, depositForm.amount, depositForm.reason);
    depositSuccess.value = t("dashboard.depositSuccess");
    depositForm.amount = 0;
    await loadBankAccounts();
  } catch (err: any) {
    depositError.value = err?.response?.data?.message || t("common.error");
  } finally {
    depositLoading.value = false;
  }
}

interface TabColumn {
  key: string;
  label: string;
  format?: (v: any) => string;
}
interface TabDef {
  key: string;
  label: string;
  endpoint: string;
  columns: TabColumn[];
  approvable?:
    | "personal-loan"
    | "professional-loan"
    | "account-request"
    | "transfer"
    | "card-opposition"
    | "stock-order"
    | "loan-modulation"
    | "foundation-project";
  downloadableFields?: string[]; // ex : ["budgetFile", "presentationFile"]
}

const currency = (v: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(v) + " €";

const tabs: TabDef[] = [
  {
    key: "personal-loans",
    label: "Prêts personnels",
    endpoint: "/loans/personal",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "loanAmount", label: "Montant", format: currency },
      { key: "loanDurationMonths", label: "Durée (mois)" },
    ],
    approvable: "personal-loan",
  },
  {
    key: "professional-loans",
    label: "Prêts professionnels",
    endpoint: "/loans/professional",
    columns: [
      { key: "companyName", label: "Entreprise" },
      { key: "loanAmount", label: "Montant", format: currency },
      { key: "loanDurationMonths", label: "Durée (mois)" },
    ],
    approvable: "professional-loan",
  },
  {
    key: "account-requests",
    label: "Demandes de compte",
    endpoint: "/accounts",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "productType", label: "Produit" },
    ],
    approvable: "account-request",
  },
  {
    key: "cards",
    label: "Cartes bancaires",
    endpoint: "/cards",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "cardType", label: "Type" },
    ],
  },
  {
    key: "investments",
    label: "Investissements",
    endpoint: "/investments/accounts",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "riskProfile", label: "Profil" },
    ],
  },
  {
    key: "webinars",
    label: "Webinaires",
    endpoint: "/investments/webinars",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "webinarDate", label: "Date" },
    ],
  },
  {
    key: "contact",
    label: "Contact",
    endpoint: "/contact",
    columns: [
      { key: "fullName", label: "Nom" },
      { key: "subject", label: "Sujet" },
    ],
  },
  {
    key: "transfers",
    label: "Virements",
    endpoint: "/transfers",
    columns: [
      { key: "amount", label: "Montant", format: currency },
      { key: "beneficiaryBankName", label: "Banque bénéficiaire" },
      { key: "beneficiaryIban", label: "IBAN" },
    ],
    approvable: "transfer",
  },
  {
    key: "card-oppositions",
    label: "Oppositions / fraude",
    endpoint: "/card-oppositions",
    columns: [
      { key: "itemType", label: "Élément" },
      { key: "reason", label: "Motif" },
      { key: "permanentBlock", label: "Blocage définitif", format: (v) => (v ? "Oui" : "Non") },
    ],
    approvable: "card-opposition",
  },
  {
    key: "stock-orders",
    label: "Ordres de bourse",
    endpoint: "/stock-orders",
    columns: [
      { key: "side", label: "Sens" },
      { key: "assetQuery", label: "Valeur" },
      { key: "quantity", label: "Quantité" },
      { key: "orderType", label: "Type" },
    ],
    approvable: "stock-order",
  },
  {
    key: "loan-modulations",
    label: "Modulations de crédit",
    endpoint: "/loan-modulations",
    columns: [
      { key: "loanKind", label: "Type de prêt" },
      { key: "action", label: "Action" },
      { key: "originalMonthlyPayment", label: "Mensualité d'origine", format: currency },
      { key: "requestedMonthlyPayment", label: "Mensualité demandée", format: currency },
    ],
    approvable: "loan-modulation",
  },
  {
    key: "foundation-projects",
    label: "Candidatures Fondation",
    endpoint: "/foundation-projects",
    columns: [
      { key: "reference", label: "Référence" },
      { key: "referentFullName", label: "Porteur de projet" },
      { key: "category", label: "Catégorie" },
      { key: "projectTitle", label: "Titre du projet" },
    ],
    approvable: "foundation-project",
    downloadableFields: ["budgetFile", "presentationFile"],
  },
];

const activeTab = ref(tabs[0].key);
const currentTab = computed(() => tabs.find((tItem) => tItem.key === activeTab.value)!);
const currentItems = ref<any[]>([]);
const loadingTab = ref(false);

async function loadTab() {
  loadingTab.value = true;
  try {
    const { data } = await api.get(currentTab.value.endpoint);
    currentItems.value = data;
  } catch {
    currentItems.value = [];
  } finally {
    loadingTab.value = false;
  }
}

function isPending(status: string) {
  return status === "nouveau" || status === "en_attente";
}

async function onApproveItem(id: string) {
  const kind = currentTab.value.approvable;
  if (kind === "personal-loan") await adminService.approvePersonalLoan(id);
  else if (kind === "professional-loan") await adminService.approveProfessionalLoan(id);
  else if (kind === "account-request") await adminService.approveAccountRequest(id);
  else if (kind === "transfer") await adminService.approveTransfer(id);
  else if (kind === "card-opposition") await api.patch(`/admin/card-oppositions/${id}/treat`);
  else if (kind === "stock-order") await api.patch(`/admin/stock-orders/${id}/approve`);
  else if (kind === "loan-modulation") await api.patch(`/admin/loan-modulations/${id}/approve`);
  else if (kind === "foundation-project") await api.patch(`/admin/foundation-projects/${id}/approve`);
  await loadTab();
}

async function onRejectItem(id: string) {
  const kind = currentTab.value.approvable;
  if (kind === "personal-loan") await adminService.rejectPersonalLoan(id);
  else if (kind === "professional-loan") await adminService.rejectProfessionalLoan(id);
  else if (kind === "account-request") await adminService.rejectAccountRequest(id);
  else if (kind === "transfer") await adminService.rejectTransfer(id);
  else if (kind === "stock-order") await api.patch(`/admin/stock-orders/${id}/reject`);
  else if (kind === "loan-modulation") await api.patch(`/admin/loan-modulations/${id}/reject`);
  else if (kind === "foundation-project") await api.patch(`/admin/foundation-projects/${id}/reject`);
  await loadTab();
}

async function onDownloadAttachment(itemId: string, field: string, filename: string) {
  const response = await api.get(`/foundation-projects/${itemId}/file/${field}`, {
    responseType: "blob",
  });
  const blobUrl = window.URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename || "document";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

async function onApproveClient(id: string) {
  await adminService.approveClient(id);
  pendingClients.value = pendingClients.value.filter((c) => c.id !== id);
}

async function onRejectClient(id: string) {
  await adminService.rejectClient(id);
  pendingClients.value = pendingClients.value.filter((c) => c.id !== id);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

watch(activeTab, loadTab);

onMounted(async () => {
  pendingClients.value = await adminService.listClients("en_attente");
  await loadBankAccounts();
  await loadTab();
});
</script>

<style scoped>
.deposit-form {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr auto;
  gap: 1rem;
  align-items: end;
}

@media (max-width: 900px) {
  .deposit-form {
    grid-template-columns: 1fr;
  }
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1.25rem 0;
}

.tab-button {
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 999px;
  padding: 0.4rem 1rem;
  font-size: 0.85rem;
  cursor: pointer;
}

.tab-button--active {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.table-wrap {
  overflow-x: auto;
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.btn--sm {
  padding: 0.4rem 0.9rem;
  font-size: 0.8rem;
}

.empty {
  color: var(--color-text-muted);
}
</style>
