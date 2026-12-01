import "reflect-metadata";
import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { AppDataSource } from "./data-source";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

import authRoutes from "./routes/authRoutes";
import loanRoutes from "./routes/loanRoutes";
import cardRoutes from "./routes/cardRoutes";
import accountRoutes from "./routes/accountRoutes";
import investmentRoutes from "./routes/investmentRoutes";
import contactRoutes from "./routes/contactRoutes";
import faqRoutes from "./routes/faqRoutes";
import adminRoutes from "./routes/adminRoutes";
import bankAccountRoutes from "./routes/bankAccountRoutes";
import transferRoutes from "./routes/transferRoutes";
import beneficiaryRoutes from "./routes/beneficiaryRoutes";
import cardOppositionRoutes from "./routes/cardOppositionRoutes";
import stockOrderRoutes from "./routes/stockOrderRoutes";
import loanModulationRoutes from "./routes/loanModulationRoutes";
import foundationRoutes from "./routes/foundationRoutes";

async function bootstrap() {
  await AppDataSource.initialize();
  console.log("✅ Connexion à la base de données MySQL établie.");

  const app = express();

  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "altis-bank-backend" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/loans", loanRoutes);
  app.use("/api/cards", cardRoutes);
  app.use("/api/accounts", accountRoutes);
  app.use("/api/investments", investmentRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/faq", faqRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/bank-accounts", bankAccountRoutes);
  app.use("/api/transfers", transferRoutes);
  app.use("/api/beneficiaries", beneficiaryRoutes);
  app.use("/api/card-oppositions", cardOppositionRoutes);
  app.use("/api/stock-orders", stockOrderRoutes);
  app.use("/api/loan-modulations", loanModulationRoutes);
  app.use("/api/foundation-projects", foundationRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(env.port, () => {
    console.log(`🚀 ALTIS BANK API démarrée sur http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error("❌ Échec du démarrage du serveur :", err);
  process.exit(1);
});
