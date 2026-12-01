import multer from "multer";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// Stockage en mémoire (pas sur disque) : les fichiers sont ensuite écrits
// directement dans des colonnes longblob en base de données, pour survivre
// aux redémarrages d'un hébergement gratuit au disque éphémère.
export const projectFilesUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 Mo, comme annoncé sur la page Fondation
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Formats acceptés : PDF ou DOCX uniquement."));
    }
  },
}).fields([
  { name: "budgetFile", maxCount: 1 },
  { name: "presentationFile", maxCount: 1 },
]);
