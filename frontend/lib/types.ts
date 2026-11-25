/** Types mirroring the backend response schemas. */

export type UserRole = "owner" | "cashier";
export type PaymentMethod = "cash" | "qris_manual" | "transfer_manual";
export type SaleStatus = "completed" | "voided";
export type MovementType = "in" | "out" | "adjust" | "void_return";
export type StockStatus = "all" | "safe" | "low" | "empty";

export type User = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
};

export type Category = {
  id: number;
  name: string;
};

export type Product = {
  id: number;
  sku: string;
  name: string;
  category_id: number | null;
  category_name: string | null;
  price: number;
  cost: number;
  unit: string;
  stock: number;
  min_stock: number;
  is_active: boolean;
  is_low_stock: boolean;
  created_at: string;
};

export type StockMovement = {
  id: number;
  product_id: number;
  product_name: string | null;
  type: MovementType;
  qty: number;
  reason: string | null;
  user_id: number | null;
  user_name: string | null;
  ref_sale_id: number | null;
  created_at: string;
};

export type SaleItem = {
  id: number;
  product_id: number;
  product_name: string | null;
  qty: number;
  unit_price: number;
  unit_cost: number;
  subtotal: number;
};

export type Sale = {
  id: number;
  invoice_no: string;
  cashier_id: number | null;
  cashier_name: string | null;
  total: number;
  payment_method: PaymentMethod;
  status: SaleStatus;
  void_reason: string | null;
  created_at: string;
};

export type SaleDetail = Sale & { items: SaleItem[] };

export type SalesByPeriodRow = {
  day: string;
  revenue: number;
  transactions: number;
};

export type SalesByProductRow = {
  product_id: number;
  product_name: string;
  qty_sold: number;
  revenue: number;
  cost: number;
  gross_profit: number;
};

export type SalesByCategoryRow = {
  category_id: number | null;
  category_name: string;
  qty_sold: number;
  revenue: number;
};

export type SalesReport = {
  date_from: string;
  date_to: string;
  total_revenue: number;
  total_transactions: number;
  total_gross_profit: number;
  by_period: SalesByPeriodRow[];
  by_product: SalesByProductRow[];
  by_category: SalesByCategoryRow[];
};

export type TopProduct = {
  product_id: number;
  product_name: string;
  qty_sold: number;
  revenue: number;
};

export type LowStockItem = {
  product_id: number;
  sku: string;
  product_name: string;
  stock: number;
  min_stock: number;
  unit: string;
};

export type Dashboard = {
  revenue_today: number;
  transactions_today: number;
  top_products_today: TopProduct[];
  low_stock: LowStockItem[];
  sales_last_7_days: SalesByPeriodRow[];
  sales_last_30_days: SalesByPeriodRow[];
};

export type AskResponse = {
  log_id: number;
  status: "ok" | "blocked" | "error";
  intent: "data_question" | "restock" | "out_of_scope";
  answer: string;
  sql: string | null;
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
  chart: "bar" | "line" | "pie" | "none";
  repaired: boolean;
  notes: string[];
  error: string | null;
  latency_ms: number;
};

export type RestockItem = {
  product_id: number;
  sku: string;
  product_name: string;
  unit: string;
  stock: number;
  min_stock: number;
  sold_last_period: number;
  avg_daily_sales: number;
  days_of_cover: number | null;
  suggested_purchase: number;
  urgency: "mendesak" | "perhatian" | "aman";
  reason: string;
};

export type RestockReport = {
  generated_for: string;
  lookback_days: number;
  target_days: number;
  total_items: number;
  urgent_items: number;
  items: RestockItem[];
  explanation: string | null;
};

/** Indonesian labels for the enumerations the API returns. */
export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Tunai",
  qris_manual: "QRIS",
  transfer_manual: "Transfer",
};

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  in: "Stok Masuk",
  out: "Penjualan",
  adjust: "Penyesuaian",
  void_return: "Retur Void",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Pemilik",
  cashier: "Kasir",
};
