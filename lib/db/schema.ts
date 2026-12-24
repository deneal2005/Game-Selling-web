import { sql } from "drizzle-orm";
import {
  boolean, customType, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, uuid,
} from "drizzle-orm/pg-core";
import type { Settings } from "../site";
import type { TierCounts } from "../tiers";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = at("created_at").notNull().defaultNow();

export const roleEnum = pgEnum("role", ["customer", "support", "admin"]);
export const accountStatus = pgEnum("account_status", ["available", "reserved", "sold", "unavailable"]);
export const deliveryMode = pgEnum("delivery_mode", ["automatic", "manual"]);
export const orderStatus = pgEnum("order_status", [
  "pending_payment", "awaiting_confirmation", "awaiting_delivery", "completed", "cancelled", "refund_requested", "refunded",
]);
export const orderPaymentStatus = pgEnum("order_payment_status", ["pending", "partial", "paid", "refunded"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "refunding", "refunded", "cancelled"]);
export const planEnum = pgEnum("payment_plan", ["full", "emi"]);
export const emiDelivery = pgEnum("emi_delivery", ["after_first", "after_full"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("customer"),
  totpSecretEnc: text("totp_secret_enc"),
  totpEnabledAt: at("totp_enabled_at"),
  totpLastStep: integer("totp_last_step").notNull().default(0),
  blockedAt: at("blocked_at"),
  createdAt,
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  mfa: boolean("mfa").notNull().default(false),
  expiresAt: at("expires_at").notNull(),
  createdAt,
});

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: at("reset_at").notNull(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
});

/** Everything here may be shown to customers. Private stock data lives in accountPrivate. */
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(), // whole rupees
  totalSkins: integer("total_skins").notNull(),
  heroCount: integer("hero_count"),
  accountLevel: integer("account_level"),
  bindInfo: text("bind_info").notNull().default(""),
  heroSkins: text("hero_skins").array().notNull().default(sql`'{}'`),
  rareSkins: text("rare_skins").array().notNull().default(sql`'{}'`),
  tiers: jsonb("tiers").$type<TierCounts>().notNull().default({}),
  rank: text("rank").notNull(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  tags: text("tags").array().notNull().default(sql`'{}'`),
  emiEnabled: boolean("emi_enabled").notNull().default(false),
  emiMonths: integer("emi_months").notNull().default(3),
  emiFeePercent: integer("emi_fee_percent").notNull().default(0),
  deliveryMode: deliveryMode("delivery_mode").notNull().default("manual"),
  status: accountStatus("status").notNull().default("available"),
  featured: boolean("featured").notNull().default(false),
  // shortcut: ILIKE scan over this column, add a pg_trgm index past roughly 20k accounts
  searchText: text("search_text").notNull().default(""),
  createdAt,
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [index("accounts_status_created").on(t.status, t.createdAt), index("accounts_category").on(t.categoryId)]);

/** Admin only. Never join this table from lib/catalog.ts. */
export const accountPrivate = pgTable("account_private", {
  accountId: uuid("account_id").primaryKey().references(() => accounts.id, { onDelete: "cascade" }),
  stockNo: integer("stock_no").generatedAlwaysAsIdentity().notNull().unique(),
  ownerName: text("owner_name").notNull().default(""),
  ownerPhone: text("owner_phone").notNull().default(""),
  cost: integer("cost").notNull(),
  credentialsEnc: text("credentials_enc"),
  notes: text("notes").notNull().default(""),
});

// shortcut: images live in Postgres so the shop needs no second service, move to object storage past a few GB
export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id").references(() => accounts.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  data: bytea("data").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  createdAt,
}, (t) => [index("images_account").on(t.accountId, t.position)]);

export const wishlist = pgTable("wishlist", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  createdAt,
}, (t) => [primaryKey({ columns: [t.userId, t.accountId] })]);

export const coupons = pgTable("coupons", {
  code: text("code").primaryKey(),
  percent: integer("percent"), // exactly one of percent and amount is set
  amount: integer("amount"),
  minOrder: integer("min_order").notNull().default(0),
  maxUses: integer("max_uses"),
  used: integer("used").notNull().default(0),
  expiresAt: at("expires_at"),
  active: boolean("active").notNull().default(true),
  createdAt,
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: text("number").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id),
  contactName: text("contact_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone").notNull(),
  status: orderStatus("status").notNull().default("pending_payment"),
  paymentStatus: orderPaymentStatus("payment_status").notNull().default("pending"),
  plan: planEnum("plan").notNull(),
  emiDelivery: emiDelivery("emi_delivery"), // policy in force when the order was placed
  subtotal: integer("subtotal").notNull(),
  discount: integer("discount").notNull().default(0),
  emiFee: integer("emi_fee").notNull().default(0),
  total: integer("total").notNull(),
  couponCode: text("coupon_code"),
  expiresAt: at("expires_at").notNull(), // unpaid orders release their stock after this
  confirmedAt: at("confirmed_at"),
  deliveredAt: at("delivered_at"),
  refundReason: text("refund_reason"),
  createdAt,
}, (t) => [index("orders_user").on(t.userId), index("orders_status").on(t.status, t.createdAt)]);

export const orderItems = pgTable("order_items", {
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").notNull().references(() => accounts.id),
  title: text("title").notNull(),
  price: integer("price").notNull(),
}, (t) => [primaryKey({ columns: [t.orderId, t.accountId] }), index("order_items_account").on(t.accountId)]);

/** One row for a full payment, one per installment for EMI. */
export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  seq: integer("seq").notNull(),
  amount: integer("amount").notNull(),
  dueAt: at("due_at").notNull(),
  status: paymentStatus("status").notNull().default("pending"),
  gatewayOrderId: text("gateway_order_id").unique(),
  gatewayPaymentId: text("gateway_payment_id").unique(),
  paidAt: at("paid_at"),
  remindedAt: at("reminded_at"),
}, (t) => [index("payments_order").on(t.orderId, t.seq), index("payments_due").on(t.status, t.dueAt)]);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  approvedAt: at("approved_at"),
  createdAt,
});

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }), // null means the admin inbox
  title: text("title").notNull(),
  body: text("body").notNull(),
  href: text("href"),
  sent: text("sent"), // which outside channels accepted or refused the message
  readAt: at("read_at"),
  createdAt,
}, (t) => [index("notifications_user").on(t.userId, t.createdAt)]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  target: text("target").notNull().default(""),
  ip: text("ip"),
  createdAt,
}, (t) => [index("audit_created").on(t.createdAt)]);

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<Partial<Settings>>().notNull(),
});
