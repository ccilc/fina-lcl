<template>
  <section class="section">
    <div class="container">
      <div class="dashboard-header">
        <div>
          <p class="eyebrow">{{ t("common.brand") }}</p>
          <h1>{{ t("dashboard.clientTitle") }}</h1>
          <p class="hero__subtitle">{{ t("dashboard.welcome") }}, {{ user?.fullName }}.</p>
        </div>
        <div class="field currency-field">
          <label>{{ t("simulator.currencyLabel") }}</label>
          <select v-model="currency">
            <option v-for="code in CURRENCIES" :key="code" :value="code">{{ code }}</option>
          </select>
        </div>
      </div>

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

      <!-- ===================== ONGLET COMPTES ===================== -->
      <div v-if="activeTab === 'comptes'">
        <p v-if="accounts.length === 0" class="hero__subtitle">{{ t("dashboard.noAccounts") }}</p>

        <div class="grid grid--3" v-else>
          <div class="card account-card" v-for="account in accounts" :key="account.id">
            <p class="eyebrow">{{ productLabel(account.productType) }}</p>
            <h3>{{ formatAmount(account.balance, currency) }}</h3>
            <p class="account-meta">{{ t("dashboard.accountNumber") }} : {{ account.accountNumber }}</p>
            <p class="account-meta">IBAN : {{ account.iban }}</p>
            <p class="account-meta">{{ t("dashboard.interestRate") }} : {{ account.interestRate }} %</p>
            <p class="account-meta" v-if="account.lockEndDate">
              {{ t("dashboard.lockEndDate") }} : {{ formatDate(account.lockEndDate) }}
            </p>
            <div class="account-actions">
              <button class="btn btn--outline btn--sm" @click="onDownloadRib(account)">
                {{ t("dashboard.downloadRib") }}
              </button>
              <button class="btn btn--outline btn--sm" @click="onDownloadStatement(account)">
                {{ t("dashboard.downloadStatement") }}
              </button>
            </div>
          </div>
        </div>

        <div class="shortcut-links">
          <router-link class="btn btn--primary" to="/comptes-epargne">
            {{ t("dashboard.shortcutOpenAccount") }}
          </router-link>
        </div>
      </div>

      <!-- ===================== ONGLET VIREMENTS ===================== -->
      <div v-if="activeTab === 'virements'">
        <div class="card form-card" v-if="accounts.length > 0">
          <h2>{{ t("dashboard.transferTitle") }}</h2>

          <form @submit.prevent="onSubmitTransfer">
            <div class="field">
              <label>{{ t("accounts.accountType") }}</label>
              <select v-model="transferForm.bankAccountId" required>
                <option v-for="account in accounts" :key="account.id" :value="account.id">
                  {{ account.accountNumber }} — {{ formatAmount(account.balance, currency) }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.transferAmount") }}</label>
              <input v-model.number="transferForm.amount" type="number" min="1" required />
            </div>
            <div class="field" v-if="beneficiaries.length > 0">
              <label>{{ t("dashboard.useSavedBeneficiary") }}</label>
              <select v-model="selectedBeneficiaryId" @change="onPickBeneficiary">
                <option value="">{{ t("dashboard.enterManually") }}</option>
                <option v-for="b in beneficiaries" :key="b.id" :value="b.id">
                  {{ b.fullName }} — {{ b.iban }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.transferBank") }}</label>
              <input v-model="transferForm.beneficiaryBankName" type="text" required />
            </div>
            <div class="field">
              <label>{{ t("dashboard.transferIban") }}</label>
              <input v-model="transferForm.beneficiaryIban" type="text" required />
            </div>

            <button class="btn btn--primary" type="submit" :disabled="transferLoading || progress.active">
              {{ transferLoading ? t("common.loading") : t("dashboard.transferSubmit") }}
            </button>

            <div v-if="progress.active" class="progress-wrap">
              <div class="progress-bar">
                <div class="progress-bar__fill" :style="{ width: progress.value + '%' }"></div>
              </div>
              <p class="progress-label">{{ progress.value }} %</p>
            </div>

            <FormAlert :message="transferSuccess" type="success" />
            <FormAlert :message="transferError" type="error" />
          </form>
        </div>
        <p v-else class="hero__subtitle">{{ t("dashboard.noAccounts") }}</p>

        <div class="card" style="margin-top: 1.5rem" v-if="transfers.length > 0">
          <h2>{{ t("dashboard.transferHistory") }}</h2>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{{ t("dashboard.transferAmount") }}</th>
                  <th>{{ t("dashboard.transferBank") }}</th>
                  <th>{{ t("myRequests.status") }}</th>
                  <th>{{ t("myRequests.date") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="transfer in transfers" :key="transfer.id">
                  <td>{{ formatAmount(transfer.amount, currency) }}</td>
                  <td>{{ transfer.beneficiaryBankName }}</td>
                  <td>{{ transfer.status }}</td>
                  <td>{{ formatDate(transfer.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card form-card" style="margin-top: 1.5rem">
          <h2>{{ t("dashboard.addBeneficiaryTitle") }}</h2>
          <form @submit.prevent="onAddBeneficiary" class="inline-form">
            <div class="field">
              <label>{{ t("dashboard.transferBank").replace('banque', 'bénéficiaire') }} — {{ t("personalLoan.fullName") }}</label>
              <input v-model="beneficiaryForm.fullName" type="text" required />
            </div>
            <div class="field">
              <label>{{ t("dashboard.transferIban") }}</label>
              <input v-model="beneficiaryForm.iban" type="text" required />
            </div>
            <button class="btn btn--outline" type="submit" :disabled="beneficiaryLoading">
              {{ t("dashboard.addBeneficiaryButton") }}
            </button>
          </form>
          <FormAlert :message="beneficiarySuccess" type="success" />

          <ul class="beneficiary-list" v-if="beneficiaries.length > 0">
            <li v-for="b in beneficiaries" :key="b.id">
              {{ b.fullName }} — {{ b.iban }}
              <button class="link-button" @click="onDeleteBeneficiary(b.id)">{{ t("common.delete") }}</button>
            </li>
          </ul>
        </div>
      </div>

      <!-- ===================== ONGLET BOURSE ===================== -->
      <div v-if="activeTab === 'bourse'">
        <div class="card form-card">
          <h2>{{ t("dashboard.stockOrderTitle") }}</h2>
          <form @submit.prevent="onSubmitStockOrder">
            <div class="field">
              <label>{{ t("dashboard.stockSide") }}</label>
              <select v-model="stockForm.side">
                <option value="achat">{{ t("dashboard.stockBuy") }}</option>
                <option value="vente">{{ t("dashboard.stockSell") }}</option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.stockAsset") }}</label>
              <input v-model="stockForm.assetQuery" type="text" :placeholder="t('dashboard.stockAssetPlaceholder')" required />
            </div>
            <div class="field">
              <label>{{ t("dashboard.stockQuantity") }}</label>
              <input v-model.number="stockForm.quantity" type="number" min="1" required />
            </div>
            <div class="field">
              <label>{{ t("dashboard.stockOrderType") }}</label>
              <select v-model="stockForm.orderType">
                <option value="marche">{{ t("dashboard.stockMarket") }}</option>
                <option value="limite">{{ t("dashboard.stockLimit") }}</option>
              </select>
            </div>
            <button class="btn btn--primary" type="submit" :disabled="stockLoading">
              {{ stockLoading ? t("common.loading") : t("dashboard.stockSubmit") }}
            </button>
            <FormAlert :message="stockSuccess" type="success" />
            <FormAlert :message="stockError" type="error" />
          </form>
        </div>

        <MyRequestsList
          :endpoint="'/stock-orders'"
          :title="t('dashboard.stockOrderTitle')"
          :columns="[
            { key: 'side', label: t('dashboard.stockSide') },
            { key: 'assetQuery', label: t('dashboard.stockAsset') },
            { key: 'quantity', label: t('dashboard.stockQuantity') },
          ]"
        />
      </div>

      <!-- ===================== ONGLET PRETS & CREDITS ===================== -->
      <div v-if="activeTab === 'prets'">
        <p v-if="myLoans.length === 0" class="hero__subtitle">{{ t("dashboard.noLoans") }}</p>

        <div class="card form-card" v-else>
          <h2>{{ t("dashboard.modulationTitle") }}</h2>
          <form @submit.prevent="onSubmitModulation">
            <div class="field">
              <label>{{ t("dashboard.selectLoan") }}</label>
              <select v-model="modulationForm.loanRef" required>
                <option v-for="loan in myLoans" :key="loan.kind + loan.id" :value="loan.kind + ':' + loan.id">
                  {{ loan.label }} — {{ formatAmount(loan.loanAmount, currency) }}
                </option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.modulationAction") }}</label>
              <select v-model="modulationForm.action">
                <option value="diminuer">{{ t("dashboard.modulationDecrease") }}</option>
                <option value="augmenter">{{ t("dashboard.modulationIncrease") }}</option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.modulationNewAmount") }}</label>
              <input v-model.number="modulationForm.requestedMonthlyPayment" type="number" min="1" required />
              <small class="field-hint">{{ t("dashboard.modulationHint") }}</small>
            </div>
            <button class="btn btn--primary" type="submit" :disabled="modulationLoading">
              {{ modulationLoading ? t("common.loading") : t("dashboard.modulationSubmit") }}
            </button>
            <FormAlert :message="modulationSuccess" type="success" />
            <FormAlert :message="modulationError" type="error" />
          </form>
        </div>

        <MyRequestsList
          :endpoint="'/loan-modulations'"
          :title="t('dashboard.modulationTitle')"
          :columns="[
            { key: 'action', label: t('dashboard.modulationAction') },
            { key: 'requestedMonthlyPayment', label: t('dashboard.modulationNewAmount'), format: (v) => formatAmount(v, currency) },
          ]"
        />
      </div>

      <!-- ===================== ONGLET ASSISTANCE & SECURITE ===================== -->
      <div v-if="activeTab === 'securite'">
        <div class="card form-card">
          <h2>{{ t("dashboard.oppositionTitle") }}</h2>
          <p class="hero__subtitle">{{ t("dashboard.oppositionText") }}</p>
          <form @submit.prevent="onSubmitOpposition">
            <div class="field">
              <label>{{ t("dashboard.oppositionItemType") }}</label>
              <select v-model="oppositionForm.itemType">
                <option value="carte">{{ t("dashboard.oppositionCard") }}</option>
                <option value="chequier">{{ t("dashboard.oppositionChequebook") }}</option>
              </select>
            </div>
            <div class="field">
              <label>{{ t("dashboard.oppositionReason") }}</label>
              <select v-model="oppositionForm.reason">
                <option value="vol">{{ t("dashboard.reasonTheft") }}</option>
                <option value="perte">{{ t("dashboard.reasonLoss") }}</option>
                <option value="fraude_internet">{{ t("dashboard.reasonFraud") }}</option>
              </select>
            </div>
            <div class="field checkbox-field">
              <input id="permanentBlock" v-model="oppositionForm.permanentBlock" type="checkbox" />
              <label for="permanentBlock">{{ t("dashboard.oppositionPermanent") }}</label>
            </div>
            <button class="btn btn--primary" type="submit" :disabled="oppositionLoading">
              {{ oppositionLoading ? t("common.loading") : t("dashboard.oppositionSubmit") }}
            </button>
            <FormAlert :message="oppositionSuccess" type="success" />
            <FormAlert :message="oppositionError" type="error" />
          </form>
        </div>

        <div class="card form-card" style="margin-top: 1.5rem">
          <h2>{{ t("dashboard.messageTitle") }}</h2>
          <p class="hero__subtitle">{{ t("dashboard.messageText") }}</p>
          <router-link class="btn btn--outline" to="/contact">{{ t("nav.contact") }}</router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import FormAlert from "@/components/FormAlert.vue";
import MyRequestsList from "@/components/MyRequestsList.vue";
import { useAuth } from "@/composables/useAuth";
import {
  getMyBankAccounts,
  createTransferRequest,
  getMyTransferRequests,
} from "@/services/bankServices";
import {
  addBeneficiary as addBeneficiaryApi,
  getMyBeneficiaries,
  deleteBeneficiary as deleteBeneficiaryApi,
  submitCardOpposition,
  submitStockOrder,
  submitLoanModulation,
  downloadRib as downloadRibApi,
  downloadStatement as downloadStatementApi,
} from "@/services/dashboardServices";
import api from "@/services/api";
import { CURRENCIES, formatAmount, type CurrencyCode } from "@/utils/currency";
import type {
  BankAccount,
  TransferRequestItem,
  Beneficiary,
  CardOppositionForm,
  StockOrderForm,
} from "@/types/api";

const { t } = useI18n();
const { user } = useAuth();

const currency = ref<CurrencyCode>("EUR");

const tabs = [
  { key: "comptes", label: "Mes comptes" },
  { key: "virements", label: "Virements" },
  { key: "bourse", label: "Bourse" },
  { key: "prets", label: "Prêts & crédits" },
  { key: "securite", label: "Assistance & sécurité" },
];
const activeTab = ref("comptes");

function productLabel(type: string) {
  if (type === "epargne_bloquee") return t("accounts.productEpargneBloquee");
  if (type === "epargne_libre") return t("accounts.productEpargneLibre");
  return t("accounts.productCourant");
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString();
}

// --- Comptes ---
const accounts = ref<BankAccount[]>([]);

async function onDownloadRib(account: BankAccount) {
  await downloadRibApi(account.id, account.accountNumber);
}
async function onDownloadStatement(account: BankAccount) {
  await downloadStatementApi(account.id, account.accountNumber);
}

// --- Virements ---
const transfers = ref<TransferRequestItem[]>([]);
const beneficiaries = ref<Beneficiary[]>([]);
const selectedBeneficiaryId = ref("");

const transferForm = reactive({
  bankAccountId: "",
  amount: 0,
  beneficiaryBankName: "",
  beneficiaryIban: "",
});
const transferLoading = ref(false);
const transferSuccess = ref("");
const transferError = ref("");

const progress = reactive({ active: false, value: 0 });

function onPickBeneficiary() {
  const found = beneficiaries.value.find((b) => b.id === selectedBeneficiaryId.value);
  if (found) {
    transferForm.beneficiaryBankName = found.fullName;
    transferForm.beneficiaryIban = found.iban;
  }
}

function runProgressAnimation(): Promise<void> {
  return new Promise((resolve) => {
    progress.active = true;
    progress.value = 1;
    const interval = setInterval(() => {
      progress.value += Math.ceil(Math.random() * 12) + 3;
      if (progress.value >= 100) {
        progress.value = 100;
        clearInterval(interval);
        setTimeout(() => {
          progress.active = false;
          resolve();
        }, 400);
      }
    }, 150);
  });
}

async function onSubmitTransfer() {
  transferLoading.value = true;
  transferSuccess.value = "";
  transferError.value = "";
  try {
    await createTransferRequest(transferForm);
    await runProgressAnimation();
    transferSuccess.value = t("dashboard.transferFinalized");
    transferForm.amount = 0;
    transferForm.beneficiaryBankName = "";
    transferForm.beneficiaryIban = "";
    selectedBeneficiaryId.value = "";
    transfers.value = await getMyTransferRequests();
  } catch (err: any) {
    transferError.value = err?.response?.data?.message || t("common.error");
  } finally {
    transferLoading.value = false;
  }
}

// --- Bénéficiaires ---
const beneficiaryForm = reactive({ fullName: "", iban: "" });
const beneficiaryLoading = ref(false);
const beneficiarySuccess = ref("");

async function onAddBeneficiary() {
  beneficiaryLoading.value = true;
  beneficiarySuccess.value = "";
  try {
    await addBeneficiaryApi(beneficiaryForm);
    beneficiarySuccess.value = t("dashboard.addBeneficiarySuccess");
    beneficiaryForm.fullName = "";
    beneficiaryForm.iban = "";
    beneficiaries.value = await getMyBeneficiaries();
  } finally {
    beneficiaryLoading.value = false;
  }
}

async function onDeleteBeneficiary(id: string) {
  await deleteBeneficiaryApi(id);
  beneficiaries.value = beneficiaries.value.filter((b) => b.id !== id);
}

// --- Bourse ---
const stockForm = reactive<StockOrderForm>({
  side: "achat",
  assetQuery: "",
  quantity: 1,
  orderType: "marche",
});
const stockLoading = ref(false);
const stockSuccess = ref("");
const stockError = ref("");

async function onSubmitStockOrder() {
  stockLoading.value = true;
  stockSuccess.value = "";
  stockError.value = "";
  try {
    const res = await submitStockOrder(stockForm);
    stockSuccess.value = res.message;
    stockForm.assetQuery = "";
    stockForm.quantity = 1;
  } catch (err: any) {
    stockError.value = err?.response?.data?.message || t("common.error");
  } finally {
    stockLoading.value = false;
  }
}

// --- Prêts & modulation ---
interface MyLoan {
  kind: "personnel" | "professionnel";
  id: string;
  label: string;
  loanAmount: number;
}
const myLoans = ref<MyLoan[]>([]);

const modulationForm = reactive({
  loanRef: "",
  action: "diminuer" as "augmenter" | "diminuer",
  requestedMonthlyPayment: 0,
});
const modulationLoading = ref(false);
const modulationSuccess = ref("");
const modulationError = ref("");

async function onSubmitModulation() {
  const [loanKind, loanId] = modulationForm.loanRef.split(":") as ["personnel" | "professionnel", string];
  modulationLoading.value = true;
  modulationSuccess.value = "";
  modulationError.value = "";
  try {
    await submitLoanModulation({
      loanKind,
      loanId,
      action: modulationForm.action,
      requestedMonthlyPayment: modulationForm.requestedMonthlyPayment,
    });
    modulationSuccess.value = t("dashboard.modulationSuccess");
  } catch (err: any) {
    modulationError.value = err?.response?.data?.message || t("common.error");
  } finally {
    modulationLoading.value = false;
  }
}

// --- Opposition / sécurité ---
const oppositionForm = reactive<CardOppositionForm>({
  itemType: "carte",
  reason: "vol",
  permanentBlock: false,
});
const oppositionLoading = ref(false);
const oppositionSuccess = ref("");
const oppositionError = ref("");

async function onSubmitOpposition() {
  oppositionLoading.value = true;
  oppositionSuccess.value = "";
  oppositionError.value = "";
  try {
    const res = await submitCardOpposition(oppositionForm);
    oppositionSuccess.value = res.message;
  } catch (err: any) {
    oppositionError.value = err?.response?.data?.message || t("common.error");
  } finally {
    oppositionLoading.value = false;
  }
}

async function loadData() {
  accounts.value = await getMyBankAccounts();
  transfers.value = await getMyTransferRequests();
  beneficiaries.value = await getMyBeneficiaries();
  if (accounts.value.length > 0) {
    transferForm.bankAccountId = accounts.value[0].id;
  }

  const [personal, professional] = await Promise.all([
    api.get("/loans/personal").then((r) => r.data).catch(() => []),
    api.get("/loans/professional").then((r) => r.data).catch(() => []),
  ]);
  myLoans.value = [
    ...personal.map((l: any) => ({
      kind: "personnel" as const,
      id: l.id,
      label: `Prêt personnel (${l.loanPurpose})`,
      loanAmount: Number(l.loanAmount),
    })),
    ...professional.map((l: any) => ({
      kind: "professionnel" as const,
      id: l.id,
      label: `Prêt professionnel (${l.companyName})`,
      loanAmount: Number(l.loanAmount),
    })),
  ];
}

onMounted(loadData);
</script>

<style scoped>
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.currency-field {
  min-width: 140px;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1.5rem 0 2rem;
}

.tab-button {
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 999px;
  padding: 0.5rem 1.1rem;
  font-size: 0.88rem;
  cursor: pointer;
}

.tab-button--active {
  background: var(--color-primary);
  color: #fff;
  border-color: var(--color-primary);
}

.account-card h3 {
  margin: 0.25rem 0 0.75rem;
  color: var(--color-primary);
}

.account-meta {
  font-size: 0.85rem;
  color: var(--color-text-muted);
  margin: 0.15rem 0;
}

.account-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
  flex-wrap: wrap;
}

.shortcut-links {
  margin-top: 2rem;
}

.table-wrap {
  overflow-x: auto;
}

.btn--sm {
  padding: 0.4rem 0.9rem;
  font-size: 0.8rem;
}

.progress-wrap {
  margin-top: 1rem;
}

.progress-bar {
  height: 10px;
  border-radius: 999px;
  background: var(--color-border);
  overflow: hidden;
}

.progress-bar__fill {
  height: 100%;
  background: var(--color-primary);
  transition: width 0.15s ease;
}

.progress-label {
  margin-top: 0.4rem;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.inline-form {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 1rem;
  align-items: end;
}

@media (max-width: 900px) {
  .inline-form {
    grid-template-columns: 1fr;
  }
}

.beneficiary-list {
  margin-top: 1rem;
  padding-left: 0;
  list-style: none;
}

.beneficiary-list li {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--color-border);
  font-size: 0.9rem;
}

.link-button {
  background: none;
  border: none;
  color: var(--color-error);
  cursor: pointer;
  font-size: 0.85rem;
  text-decoration: underline;
}

.field-hint {
  color: var(--color-text-muted);
  font-size: 0.8rem;
}
</style>
