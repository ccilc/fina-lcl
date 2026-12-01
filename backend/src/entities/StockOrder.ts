import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "./User";
import { ApplicationStatus } from "./enums";

export type OrderSide = "achat" | "vente";
export type OrderType = "marche" | "limite";

/**
 * Ordre de bourse transmis par le client. Ce site ne se connecte à aucun
 * marché financier réel : l'ordre est enregistré et transmis à un
 * conseiller pour exécution manuelle, comme n'importe quelle autre demande
 * du site.
 */
@Entity({ name: "stock_orders" })
export class StockOrder {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: string;

  @Column({ type: "varchar" })
  side!: OrderSide;

  @Column()
  assetQuery!: string;

  @Column({ type: "int" })
  quantity!: number;

  @Column({ type: "varchar" })
  orderType!: OrderType;

  @Column({ type: "varchar", default: "nouveau" })
  status!: ApplicationStatus;

  @CreateDateColumn()
  createdAt!: Date;
}
