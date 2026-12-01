import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";

export type OppositionItemType = "carte" | "chequier";
export type OppositionReason = "vol" | "perte" | "fraude_internet";
export type OppositionStatus = "en_attente" | "traitee";

/**
 * Déclaration de perte/vol/fraude et demande d'opposition (blocage) sur une
 * carte ou un chéquier. Traitée manuellement par un conseiller — aucune
 * action automatique sur les fonds du client n'est déclenchée par ce
 * formulaire.
 */
@Entity({ name: "card_oppositions" })
export class CardOpposition {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: string;

  @Column({ type: "varchar" })
  itemType!: OppositionItemType;

  @Column({ type: "varchar" })
  reason!: OppositionReason;

  @Column({ default: false })
  permanentBlock!: boolean;

  @Column({ type: "varchar", default: "en_attente" })
  status!: OppositionStatus;

  @CreateDateColumn()
  createdAt!: Date;
}
