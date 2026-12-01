import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";

/**
 * Bénéficiaire enregistré par un client pour simplifier ses virements
 * futurs (il n'a pas à ressaisir l'IBAN à chaque fois).
 */
@Entity({ name: "beneficiaries" })
export class Beneficiary {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: string;

  @Column()
  fullName!: string;

  @Column()
  iban!: string;

  @Column({ type: "varchar", default: "EUR" })
  currency!: string;

  @CreateDateColumn()
  createdAt!: Date;
}
