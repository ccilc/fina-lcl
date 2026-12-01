import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { ApplicationStatus } from "./enums";

export type ProjectCategory = "humanitaire" | "novateur";
export type InnovationDomain = "sante" | "bien_etre_mental" | "agr";

/**
 * Candidature à l'appel à projets de la Fondation. Le volet "novateur" est
 * réservé aux porteurs de projet de moins de 65 ans (vérifié côté serveur
 * à partir de la date de naissance).
 */
@Entity({ name: "project_applications" })
export class ProjectApplication {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  referentFullName!: string;

  @Column({ type: "date" })
  birthDate!: string;

  @Column({ nullable: true })
  organizationName?: string;

  @Column()
  email!: string;

  @Column()
  phone!: string;

  @Column({ type: "varchar" })
  category!: ProjectCategory;

  @Column({ type: "varchar", nullable: true })
  innovationDomain?: InnovationDomain;

  @Column()
  projectTitle!: string;

  @Column({ type: "text" })
  summary!: string;

  @Column({ type: "text", nullable: true })
  measurableImpact?: string;

  // Fichiers stockés directement en base (et non sur disque) : le disque de
  // l'hébergement gratuit est effacé à chaque redémarrage du service.
  @Column({ type: "longblob", nullable: true })
  budgetFileData?: Buffer;

  @Column({ nullable: true })
  budgetFileName?: string;

  @Column({ nullable: true })
  budgetFileMime?: string;

  @Column({ type: "longblob", nullable: true })
  presentationFileData?: Buffer;

  @Column({ nullable: true })
  presentationFileName?: string;

  @Column({ nullable: true })
  presentationFileMime?: string;

  // Référence communiquée au porteur de projet (ex : FDN-2026-123456)
  @Column({ unique: true })
  reference!: string;

  @Column({ type: "varchar", default: "nouveau" })
  status!: ApplicationStatus;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "userId" })
  user?: User | null;

  @Column({ type: "varchar", nullable: true })
  userId?: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
