import { Response } from "express";
import { AppDataSource } from "../data-source";
import { CardOpposition } from "../entities/CardOpposition";
import { AuthenticatedRequest } from "../middleware/auth";

// POST /api/card-oppositions
export async function submitCardOpposition(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(CardOpposition);
  const entity = repo.create({ ...req.body, userId: req.user!.id });
  const saved = await repo.save(entity);
  res.status(201).json({
    message:
      "Votre déclaration a été enregistrée. Le blocage est en cours de traitement par notre service sécurité.",
    id: (saved as any).id,
  });
}

// GET /api/card-oppositions — client : les siennes ; admin/gérant : toutes
export async function listCardOppositions(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(CardOpposition);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  const items = await repo.find({
    where: isStaff ? {} : { userId: req.user!.id },
    order: { createdAt: "DESC" },
  });
  res.json(items);
}

// PATCH /api/admin/card-oppositions/:id/treat
export async function treatCardOpposition(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(CardOpposition);
  const item = await repo.findOne({ where: { id: req.params.id } });
  if (!item) return res.status(404).json({ message: "Déclaration introuvable." });
  item.status = "traitee";
  await repo.save(item);
  res.json({ message: "Déclaration marquée comme traitée.", id: item.id });
}
