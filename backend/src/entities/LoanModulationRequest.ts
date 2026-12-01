import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { ApplicationStatus } from "./enums";

export type LoanKind = "personnel" | "professionnel";
export type ModulationAction = "augmenter" | "diminuer";

/**
 * Demande de modulation (augmentation/diminution) de la mensualité d'un
 * prêt en cours. Une baisse ne peut pas dépasser 30% de la mensualité
 * d'origine (contrôle appliqué côté serveur).
 */
@Entity({ name: "loan_modulation_requests" })
export class LoanModulationRequest {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: string;

  @Column({ type: "varchar" })
  loanKind!: LoanKind;

  @Column()
  loanId!: string;

  @Column({ type: "varchar" })
  action!: ModulationAction;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  originalMonthlyPayment!: number;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  requestedMonthlyPayment!: number;

  @Column({ type: "varchar", default: "nouveau" })
  status!: ApplicationStatus;

  @CreateDateColumn()
  createdAt!: Date;
}
