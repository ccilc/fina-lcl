import { Response } from "express";
import { AppDataSource } from "../data-source";
import { StockOrder } from "../entities/StockOrder";
import { AuthenticatedRequest } from "../middleware/auth";

// POST /api/stock-orders
export async function submitStockOrder(req: AuthenticatedRequest, res: Response) {
  const { side, assetQuery, quantity, orderType } = req.body as {
    side: "achat" | "vente";
    assetQuery: string;
    quantity: number;
    orderType: "marche" | "limite";
  };

  if (!side || !assetQuery || !quantity || !orderType) {
    return res.status(400).json({ message: "Tous les champs de l'ordre sont obligatoires." });
  }

  const repo = AppDataSource.getRepository(StockOrder);
  const order = repo.create({ userId: req.user!.id, side, assetQuery, quantity, orderType });
  const saved = await repo.save(order);

  res.status(201).json({
    message:
      "Votre ordre a été transmis à notre équipe de marché pour exécution. Vous serez notifié une fois l'ordre traité.",
    id: saved.id,
  });
}

// GET /api/stock-orders — client : les siens ; admin/gérant : tous
export async function listStockOrders(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(StockOrder);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  const items = await repo.find({
    where: isStaff ? {} : { userId: req.user!.id },
    order: { createdAt: "DESC" },
  });
  res.json(items);
}

// PATCH /api/admin/stock-orders/:id/approve
export async function approveStockOrder(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(StockOrder);
  const order = await repo.findOne({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ message: "Ordre introuvable." });
  order.status = "approuve";
  await repo.save(order);
  res.json({ message: "Ordre marqué comme exécuté.", id: order.id });
}

// PATCH /api/admin/stock-orders/:id/reject
export async function rejectStockOrder(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(StockOrder);
  const order = await repo.findOne({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ message: "Ordre introuvable." });
  order.status = "refuse";
  await repo.save(order);
  res.json({ message: "Ordre refusé.", id: order.id });
}
