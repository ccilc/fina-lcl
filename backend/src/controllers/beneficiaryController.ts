import { Response } from "express";
import { AppDataSource } from "../data-source";
import { Beneficiary } from "../entities/Beneficiary";
import { AuthenticatedRequest } from "../middleware/auth";

// POST /api/beneficiaries
export async function addBeneficiary(req: AuthenticatedRequest, res: Response) {
  const { fullName, iban, currency } = req.body as {
    fullName: string;
    iban: string;
    currency?: string;
  };

  if (!fullName || !iban) {
    return res.status(400).json({ message: "Le nom et l'IBAN du bénéficiaire sont obligatoires." });
  }

  const repo = AppDataSource.getRepository(Beneficiary);
  const beneficiary = repo.create({
    userId: req.user!.id,
    fullName,
    iban,
    currency: currency || "EUR",
  });
  const saved = await repo.save(beneficiary);

  res.status(201).json({ message: "Bénéficiaire ajouté avec succès.", beneficiary: saved });
}

// GET /api/beneficiaries — toujours limité au client connecté (ne concerne que lui)
export async function listMyBeneficiaries(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(Beneficiary);
  const items = await repo.find({
    where: { userId: req.user!.id },
    order: { createdAt: "DESC" },
  });
  res.json(items);
}

// DELETE /api/beneficiaries/:id
export async function deleteBeneficiary(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(Beneficiary);
  const beneficiary = await repo.findOne({ where: { id: req.params.id } });

  if (!beneficiary || beneficiary.userId !== req.user!.id) {
    return res.status(403).json({ message: "Ce bénéficiaire ne vous appartient pas." });
  }

  await repo.remove(beneficiary);
  res.json({ message: "Bénéficiaire supprimé." });
}
