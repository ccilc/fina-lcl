import api from "./api";
import type { ProjectApplicationForm } from "@/types/api";

export async function submitProjectApplication(
  payload: ProjectApplicationForm
): Promise<{ message: string; reference: string; id: string }> {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (value instanceof File) {
      formData.append(key, value);
    } else {
      formData.append(key, String(value));
    }
  });

  const { data } = await api.post("/foundation-projects", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
