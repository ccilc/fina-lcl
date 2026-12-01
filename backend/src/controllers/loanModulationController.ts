import { Response } from "express";
import { AppDataSource } from "../data-source";
import { LoanModulationRequest } from "../entities/LoanModulationRequest";
import { PersonalLoanApplication } from "../entities/PersonalLoanApplication";
import { ProfessionalLoanApplication } from "../entities/ProfessionalLoanApplication";
import { computeMonthlyPayment, estimateIndicativeRate } from "../utils/loanCalculator";
import { AuthenticatedRequest } from "../middleware/auth";

const MAX_DECREASE_RATIO = 0.3; // La baisse ne peut pas dépasser 30% de la mensualité d'origine

async function findOwnedLoan(loanKind: "personnel" | "professionnel", loanId: string, userId: string) {
  if (loanKind === "personnel") {
    const repo = AppDataSource.getRepository(PersonalLoanApplication);
    return repo.findOne({ where: { id: loanId, userId } });
  }
  const repo = AppDataSource.getRepository(ProfessionalLoanApplication);
  return repo.findOne({ where: { id: loanId, userId } });
}

// POST /api/loan-modulations
export async function submitLoanModulation(req: AuthenticatedRequest, res: Response) {
  const { loanKind, loanId, action, requestedMonthlyPayment } = req.body as {
    loanKind: "personnel" | "professionnel";
    loanId: string;
    action: "augmenter" | "diminuer";
    requestedMonthlyPayment: number;
  };

  if (!loanKind || !loanId || !action || !requestedMonthlyPayment) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires." });
  }

  const loan = await findOwnedLoan(loanKind, loanId, req.user!.id);
  if (!loan) {
    return res.status(404).json({ message: "Prêt introuvable ou ne vous appartenant pas." });
  }

  const rate = estimateIndicativeRate(loanKind);
  const originalMonthlyPayment = computeMonthlyPayment(
    Number((loan as any).loanAmount),
    rate,
    (loan as any).loanDurationMonths
  );

  if (action === "diminuer") {
    const minAllowed = originalMonthlyPayment * (1 - MAX_DECREASE_RATIO);
    if (requestedMonthlyPayment < minAllowed) {
      return res.status(400).json({
        message:
          "La baisse demandée dépasse la limite contractuelle autorisée de 30% de la mensualité d'origine.",
      });
    }
  }

  const repo = AppDataSource.getRepository(LoanModulationRequest);
  const modulation = repo.create({
    userId: req.user!.id,
    loanKind,
    loanId,
    action,
    originalMonthlyPayment,
    requestedMonthlyPayment,
  });
  const saved = await repo.save(modulation);

  res.status(201).json({
    message: "Votre demande de modulation a été enregistrée et transmise à votre conseiller.",
    id: saved.id,
    originalMonthlyPayment,
  });
}

// GET /api/loan-modulations — client : les siennes ; admin/gérant : toutes
export async function listLoanModulations(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(LoanModulationRequest);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  const items = await repo.find({
    where: isStaff ? {} : { userId: req.user!.id },
    order: { createdAt: "DESC" },
  });
  res.json(items);
}

// PATCH /api/admin/loan-modulations/:id/approve
export async function approveLoanModulation(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(LoanModulationRequest);
  const item = await repo.findOne({ where: { id: req.params.id } });
  if (!item) return res.status(404).json({ message: "Demande introuvable." });
  item.status = "approuve";
  await repo.save(item);
  res.json({ message: "Modulation approuvée.", id: item.id });
}

// PATCH /api/admin/loan-modulations/:id/reject
export async function rejectLoanModulation(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(LoanModulationRequest);
  const item = await repo.findOne({ where: { id: req.params.id } });
  if (!item) return res.status(404).json({ message: "Demande introuvable." });
  item.status = "refuse";
  await repo.save(item);
  res.json({ message: "Modulation refusée.", id: item.id });
}
