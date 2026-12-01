import { Response } from "express";
import { In } from "typeorm";
import { AppDataSource } from "../data-source";
import { BankAccount } from "../entities/BankAccount";
import { AccountTransaction } from "../entities/AccountTransaction";
import { User } from "../entities/User";
import { AuthenticatedRequest } from "../middleware/auth";

async function getOwnedAccount(accountId: string, req: AuthenticatedRequest) {
  const accountRepo = AppDataSource.getRepository(BankAccount);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";
  const account = await accountRepo.findOne({ where: { id: accountId } });
  if (!account) return { account: null, forbidden: false };
  if (!isStaff && account.userId !== req.user!.id) return { account: null, forbidden: true };
  return { account, forbidden: false };
}

// GET /api/bank-accounts — client : ses comptes ; admin/gérant : tous les comptes
export async function listBankAccounts(req: AuthenticatedRequest, res: Response) {
  const repo = AppDataSource.getRepository(BankAccount);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";

  const accounts = await repo.find({
    where: isStaff ? {} : { userId: req.user!.id },
    order: { createdAt: "DESC" },
  });

  res.json(accounts);
}

// GET /api/bank-accounts/:id/transactions — historique des mouvements
// (le client ne peut consulter que ses propres comptes)
export async function getAccountTransactions(req: AuthenticatedRequest, res: Response) {
  const accountRepo = AppDataSource.getRepository(BankAccount);
  const txRepo = AppDataSource.getRepository(AccountTransaction);
  const isStaff = req.user!.role === "admin" || req.user!.role === "advisor";

  const account = await accountRepo.findOne({ where: { id: req.params.id } });
  if (!account) return res.status(404).json({ message: "Compte introuvable." });

  if (!isStaff && account.userId !== req.user!.id) {
    return res.status(403).json({ message: "Accès refusé à ce compte." });
  }

  const transactions = await txRepo.find({
    where: { bankAccountId: account.id },
    order: { createdAt: "DESC" },
  });

  res.json({ account, transactions });
}

// GET /api/bank-accounts/:id/rib — relevé d'identité bancaire imprimable (HTML)
export async function downloadRib(req: AuthenticatedRequest, res: Response) {
  const { account, forbidden } = await getOwnedAccount(req.params.id, req);
  if (forbidden) return res.status(403).json({ message: "Accès refusé à ce compte." });
  if (!account) return res.status(404).json({ message: "Compte introuvable." });

  const userRepo = AppDataSource.getRepository(User);
  const holder = await userRepo.findOne({ where: { id: account.userId } });

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8" />
<title>RIB - ${account.accountNumber}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #16232f; }
  h1 { color: #0c2340; font-size: 20px; }
  table { border-collapse: collapse; width: 100%; margin-top: 20px; }
  td, th { border: 1px solid #cbd5e1; padding: 10px 14px; text-align: left; }
  th { background: #f1f5f9; width: 220px; }
  .footer { margin-top: 30px; font-size: 12px; color: #64748b; }
</style>
</head>
<body>
  <h1>Relevé d'Identité Bancaire (RIB)</h1>
  <table>
    <tr><th>Titulaire du compte</th><td>${holder?.fullName ?? ""}</td></tr>
    <tr><th>IBAN</th><td>${account.iban}</td></tr>
    <tr><th>BIC</th><td>ALTIFRPPXXX</td></tr>
    <tr><th>Numéro de compte interne</th><td>${account.accountNumber}</td></tr>
    <tr><th>Type de compte</th><td>${account.productType}</td></tr>
    <tr><th>Banque</th><td>ALTIS BANK</td></tr>
  </table>
  <p class="footer">Document généré automatiquement — à usage de domiciliation bancaire.</p>
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(html);
}

// GET /api/bank-accounts/:id/statement — relevé de compte au format CSV
export async function downloadStatement(req: AuthenticatedRequest, res: Response) {
  const { account, forbidden } = await getOwnedAccount(req.params.id, req);
  if (forbidden) return res.status(403).json({ message: "Accès refusé à ce compte." });
  if (!account) return res.status(404).json({ message: "Compte introuvable." });

  const txRepo = AppDataSource.getRepository(AccountTransaction);
  const transactions = await txRepo.find({
    where: { bankAccountId: account.id },
    order: { createdAt: "ASC" },
  });

  const rows = [
    ["Date", "Type", "Description", "Montant", "Solde après opération"],
    ...transactions.map((t) => [
      new Date(t.createdAt).toLocaleDateString("fr-FR"),
      t.type,
      t.description ?? "",
      String(t.amount),
      String(t.balanceAfter),
    ]),
  ];
  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="releve-${account.accountNumber}.csv"`
  );
  res.send("\uFEFF" + csv); // BOM pour un bon affichage des accents dans Excel
}

// GET /api/admin/bank-accounts — liste tous les comptes, avec le nom du titulaire
// (réservé admin/gérant — utilisé pour choisir un compte à créditer manuellement)
export async function listAllBankAccountsWithOwner(req: AuthenticatedRequest, res: Response) {
  const accountRepo = AppDataSource.getRepository(BankAccount);
  const userRepo = AppDataSource.getRepository(User);

  const accounts = await accountRepo.find({ order: { createdAt: "DESC" } });
  const userIds = [...new Set(accounts.map((a) => a.userId))];
  const users = userIds.length > 0 ? await userRepo.find({ where: { id: In(userIds) } }) : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  res.json(
    accounts.map((a) => ({
      ...a,
      ownerName: userMap.get(a.userId)?.fullName ?? "—",
      ownerEmail: userMap.get(a.userId)?.email ?? "—",
    }))
  );
}

// POST /api/admin/bank-accounts/:id/deposit — crédit manuel d'un compte
// (dépôt test, chèque, espèces...). Geste bancaire courant, distinct du
// crédit automatique d'un prêt approuvé.
export async function depositToAccount(req: AuthenticatedRequest, res: Response) {
  const { amount, reason } = req.body as { amount: number; reason?: string };

  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Le montant du dépôt doit être positif." });
  }

  const accountRepo = AppDataSource.getRepository(BankAccount);
  const txRepo = AppDataSource.getRepository(AccountTransaction);

  const account = await accountRepo.findOne({ where: { id: req.params.id } });
  if (!account) return res.status(404).json({ message: "Compte introuvable." });

  account.balance = Number(account.balance) + Number(amount);
  await accountRepo.save(account);

  await txRepo.save(
    txRepo.create({
      bankAccountId: account.id,
      type: "depot",
      amount: Number(amount),
      description: reason || "Dépôt manuel",
      balanceAfter: account.balance,
    })
  );

  res.json({
    message: "Dépôt effectué avec succès.",
    account,
  });
}
