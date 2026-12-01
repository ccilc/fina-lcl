<template>
  <section class="section">
    <div class="container">
      <p class="eyebrow">{{ t("nav.foundation") }}</p>
      <h1>{{ t("foundation.title") }}</h1>
      <div class="card" style="max-width: 780px; margin-top: 2rem">
        <p>{{ t("foundation.text1") }}</p>
        <p>{{ t("foundation.text2") }}</p>
        <p>{{ t("foundation.text3") }}</p>
      </div>

      <div class="card form-card" style="margin-top: 2.5rem">
        <h2>{{ t("foundation.callTitle") }}</h2>
        <p class="hero__subtitle">{{ t("foundation.callSubtitle") }}</p>
        <p class="budget-note">{{ t("foundation.budgetNote") }}</p>

        <form v-if="!submittedReference" @submit.prevent="onSubmit">
          <div class="grid grid--2">
            <div class="field">
              <label>{{ t("foundation.referentFullName") }}</label>
              <input v-model="form.referentFullName" type="text" required />
            </div>
            <div class="field">
              <label>{{ t("foundation.birthDate") }}</label>
              <input v-model="form.birthDate" type="date" required />
            </div>
            <div class="field">
              <label>{{ t("foundation.organizationName") }}</label>
              <input v-model="form.organizationName" type="text" />
            </div>
            <div class="field">
              <label>{{ t("foundation.email") }}</label>
              <input v-model="form.email" type="email" required />
            </div>
            <div class="field">
              <label>{{ t("foundation.phone") }}</label>
              <input v-model="form.phone" type="tel" required />
            </div>
            <div class="field">
              <label>{{ t("foundation.category") }}</label>
              <select v-model="form.category" required>
                <option value="humanitaire">{{ t("foundation.categoryHumanitarian") }}</option>
                <option value="novateur">{{ t("foundation.categoryInnovation") }}</option>
              </select>
            </div>
            <div class="field" v-if="form.category === 'novateur'">
              <label>{{ t("foundation.innovationDomain") }}</label>
              <select v-model="form.innovationDomain" required>
                <option value="sante">{{ t("foundation.domainHealth") }}</option>
                <option value="bien_etre_mental">{{ t("foundation.domainMentalHealth") }}</option>
                <option value="agr">{{ t("foundation.domainAgr") }}</option>
              </select>
              <small class="field-hint">{{ t("foundation.ageRule") }}</small>
            </div>
          </div>

          <div class="field">
            <label>{{ t("foundation.projectTitle") }}</label>
            <input v-model="form.projectTitle" type="text" required />
          </div>
          <div class="field">
            <label>{{ t("foundation.summary") }}</label>
            <textarea v-model="form.summary" rows="5" required maxlength="4000"></textarea>
            <small class="field-hint">{{ t("foundation.summaryHint") }}</small>
          </div>
          <div class="field">
            <label>{{ t("foundation.measurableImpact") }}</label>
            <textarea v-model="form.measurableImpact" rows="3"></textarea>
          </div>

          <div class="grid grid--2">
            <div class="field">
              <label>{{ t("foundation.budgetFile") }}</label>
              <input type="file" accept=".pdf,.doc,.docx" @change="onFileChange($event, 'budgetFile')" />
            </div>
            <div class="field">
              <label>{{ t("foundation.presentationFile") }}</label>
              <input type="file" accept=".pdf,.doc,.docx" @change="onFileChange($event, 'presentationFile')" />
            </div>
          </div>
          <small class="field-hint">{{ t("foundation.fileHint") }}</small>

          <button class="btn btn--primary" type="submit" :disabled="loading" style="margin-top: 1.5rem">
            {{ loading ? t("common.loading") : t("foundation.submitButton") }}
          </button>

          <FormAlert :message="errorMessage" type="error" />
        </form>

        <FormAlert
          v-else
          :message="t('foundation.confirmation', { reference: submittedReference })"
          type="success"
        />
      </div>

      <MyRequestsList
        :endpoint="'/foundation-projects'"
        :title="t('foundation.callTitle')"
        :columns="[
          { key: 'reference', label: 'Référence' },
          { key: 'projectTitle', label: t('foundation.projectTitle') },
          { key: 'category', label: t('foundation.category') },
        ]"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
import FormAlert from "@/components/FormAlert.vue";
import MyRequestsList from "@/components/MyRequestsList.vue";
import { submitProjectApplication } from "@/services/foundationService";
import type { ProjectApplicationForm } from "@/types/api";

const { t } = useI18n();

const form = reactive<ProjectApplicationForm>({
  referentFullName: "",
  birthDate: "",
  organizationName: "",
  email: "",
  phone: "",
  category: "humanitaire",
  innovationDomain: undefined,
  projectTitle: "",
  summary: "",
  measurableImpact: "",
  budgetFile: null,
  presentationFile: null,
});

const loading = ref(false);
const errorMessage = ref("");
const submittedReference = ref("");

function onFileChange(event: Event, field: "budgetFile" | "presentationFile") {
  const target = event.target as HTMLInputElement;
  form[field] = target.files?.[0] ?? null;
}

async function onSubmit() {
  loading.value = true;
  errorMessage.value = "";
  try {
    const res = await submitProjectApplication(form);
    submittedReference.value = res.reference;
  } catch (err: any) {
    errorMessage.value = err?.response?.data?.message || t("common.error");
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.form-card {
  max-width: 900px;
}

.budget-note {
  font-size: 0.85rem;
  color: var(--color-text-muted);
  background: var(--color-bg);
  border-radius: 8px;
  padding: 0.6rem 0.9rem;
  margin-bottom: 1.5rem;
}

.field-hint {
  color: var(--color-text-muted);
  font-size: 0.8rem;
}
</style>
