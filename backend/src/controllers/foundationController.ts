import { Response } from "express";
import { AppDataSource } from "../data-source";
import { ProjectApplication } from "../entities/ProjectApplication";
import { AuthenticatedRequest } from "../middleware/auth";

const MAX_INNOVATION_AGE = 65;

function computeAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function generateReference(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `FDN-${year}-${random}`;
}

// POST /api/foundation-projects (multipart/form-data, champs: budgetFile, presentationFile)
export async function submitProjectApplication(req: AuthenticatedRequest, res: Response) {
  const {
    referentFullName,
    birthDate,
    organizationName,
    email,
    phone,
    category,
    innovationDomain,
    projectTitle,
    summary,
    measurableImpact,
  } = req.body as Record<string, string>;

  if (!referentFullName || !birthDate || !email || !phone || !category || !projectTitle || !summary) {
    return res.status(400).json({ message: "Merci de remplir tous les champs obligatoires." });
  }

  if (category === "novateur") {
    if (!innovationDomain) {
      return res.status(400).json({
        message: "Veuillez préciser le domaine d'application de votre projet novateur.",
      });
    }
    if (computeAge(birthDate) >= MAX_INNOVATION_AGE) {
      return res.status(400).json({
        message:
          "Le volet d'innovation et d'autonomie économique de cet appel à projets est réservé aux porteurs de projets âgés de moins de 65 ans.",
      });
    }
  }

  const files = req.files as { [field: string]: Express.Multer.File[] } | undefined;
  const budgetFile = files?.budgetFile?.[0];
  const presentationFile = files?.presentationFile?.[0];

  const repo = AppDataSource.getRepository(ProjectApplication);
  const application = repo.create({
    referentFullName,
    birthDate,
    organizationName,
    email,
    phone,
    category: category as any,
    innovationDomain: (innovationDomain as any) || undefined,
    projectTitle,
    summary,
    measurableImpact,
    budgetFileData: budgetFile?.buffer,
    budgetFileName: budgetFile?.originalname,
    budgetFileMime: budgetFile?.mimetype,
    presentationFileData: presentationFile?.buffer,
    presentationFileName: presentationFile?.originalname,
    presentationFileMime: presentationFile?.mimetype,
    reference: generateReference(),
    userId: req.user?.id ?? null,
  });

  const saved = await repo.save(application);

  res.status(201).json({
    message: `Votre dossier a bien été reçu sous la référence ${saved.reference}. Notre comité l'examinera sous 4 semaines.`,
    reference: saved.reference,
    id: saved.id,
  });
}

// GET /api/foundation-projects — client : ses candidatures ; admin/gérant : toutes
export async function listProjectApplications(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(ProjectApplication);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  const items = await repo.find({
    where: isStaff ? {} : { userId: req.user!.id },
    order: { createdAt: "DESC" },
    select: [
      "id",
      "referentFullName",
      "email",
      "category",
      "innovationDomain",
      "projectTitle",
      "reference",
      "status",
      "createdAt",
      "userId",
      "budgetFileName",
      "presentationFileName",
    ],
  });
  res.json(items);
}

// GET /api/foundation-projects/:id/file/:field — téléchargement d'une pièce jointe
// (field = budgetFile | presentationFile), réservé à l'admin/gérant ou au déposant
export async function downloadProjectFile(req: AuthenticatedRequest, res: Response) {
  const { id, field } = req.params;
  if (field !== "budgetFile" && field !== "presentationFile") {
    return res.status(400).json({ message: "Pièce jointe inconnue." });
  }

  const repo = AppDataSource.getRepository(ProjectApplication);
  const application = await repo.findOne({ where: { id } });
  if (!application) return res.status(404).json({ message: "Candidature introuvable." });

  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  if (!isStaff && application.userId !== req.user!.id) {
    return res.status(403).json({ message: "Accès refusé à cette candidature." });
  }

  const data = field === "budgetFile" ? application.budgetFileData : application.presentationFileData;
  const name = field === "budgetFile" ? application.budgetFileName : application.presentationFileName;
  const mime = field === "budgetFile" ? application.budgetFileMime : application.presentationFileMime;

  if (!data) return res.status(404).json({ message: "Aucun fichier joint." });

  res.setHeader("Content-Type", mime || "application/octet-stream");
  res.setHeader("Content-Disposition", `attachment; filename="${name || "document"}"`);
  res.send(data);
}

// PATCH /api/admin/foundation-projects/:id/approve
export async function approveProjectApplication(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(ProjectApplication);
  const application = await repo.findOne({ where: { id: req.params.id } });
  if (!application) return res.status(404).json({ message: "Candidature introuvable." });
  application.status = "approuve";
  await repo.save(application);
  res.json({ message: "Candidature approuvée.", id: application.id });
}

// PATCH /api/admin/foundation-projects/:id/reject
export async function rejectProjectApplication(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(ProjectApplication);
  const application = await repo.findOne({ where: { id: req.params.id } });
  if (!application) return res.status(404).json({ message: "Candidature introuvable." });
  application.status = "refuse";
  await repo.save(application);
  res.json({ message: "Candidature refusée.", id: application.id });
}
