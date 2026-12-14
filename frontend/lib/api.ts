/** Client for the backend API.
 *
 * The session is an httpOnly cookie set by the backend, so every request is
 * sent with credentials and the token is never read by this code. Menu
 * visibility here is convenience only: the real authorisation is enforced by
 * the server on every endpoint (FR-02).
 */

import type {
  AskResponse,
  Category,
  Dashboard,
  PaymentMethod,
  Product,
  RestockReport,
  Sale,
  SaleDetail,
  SalesReport,
  StockMovement,
  StockStatus,
  User,
  UserRole,
} from "@/lib/types";

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

/** An error carrying the HTTP status, so callers can tell 401 from 422. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Pull a readable message out of an error response body. */
async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (typeof detail === "string") return detail;
    // FastAPI request-validation errors arrive as a list of field problems.
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      const field = Array.isArray(first?.loc) ? first.loc.slice(1).join(".") : "";
      return field ? `${field}: ${first.msg}` : String(first.msg);
    }
  } catch {
    // Body was not JSON. Fall through to the generic message below.
  }
  return `Permintaan gagal (HTTP ${response.status}).`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      credentials: "include",
      cache: "no-store",
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(0, "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
const put = <T>(path: string, body: unknown) =>
  request<T>(path, { method: "PUT", body: JSON.stringify(body) });

/** Fetch a file export and hand it to the browser as a download. */
export async function downloadCsv(path: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      credentials: "include",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }

  // The server names the file; fall back only if the header is unreadable.
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="?([^"]+)"?/.exec(disposition);
  const filename = match?.[1] ?? "laporan-penjualan.csv";

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  // --- Auth (FR-01) ---
  login: (email: string, password: string) =>
    post<User>("/api/auth/login", { email, password }),
  logout: () => post<void>("/api/auth/logout"),
  me: () => request<User>("/api/auth/me"),
  changePassword: (current_password: string, new_password: string) =>
    post<User>("/api/auth/change-password", { current_password, new_password }),

  // --- Categories (FR-05) ---
  categories: () => request<Category[]>("/api/categories"),
  createCategory: (name: string) => post<Category>("/api/categories", { name }),
  updateCategory: (id: number, name: string) => put<Category>(`/api/categories/${id}`, { name }),
  deleteCategory: (id: number) => request<void>(`/api/categories/${id}`, { method: "DELETE" }),

  // --- Products (FR-04, FR-06) ---
  products: (filters?: {
    search?: string;
    category_id?: number | null;
    stock_status?: StockStatus;
    include_inactive?: boolean;
  }) => request<Product[]>(`/api/products${qs({ ...filters })}`),
  product: (id: number) => request<Product>(`/api/products/${id}`),
  createProduct: (payload: Partial<Product>) => post<Product>("/api/products", payload),
  updateProduct: (id: number, payload: Partial<Product>) =>
    put<Product>(`/api/products/${id}`, payload),

  // --- Stock (FR-07, FR-08, FR-10) ---
  stockIn: (product_id: number, qty: number, reason?: string) =>
    post<StockMovement>("/api/stock/in", { product_id, qty, reason: reason || null }),
  stockAdjust: (product_id: number, counted_qty: number, reason: string) =>
    post<StockMovement>("/api/stock/adjust", { product_id, counted_qty, reason }),
  movements: (filters?: { product_id?: number | null; limit?: number }) =>
    request<StockMovement[]>(`/api/stock/movements${qs({ ...filters })}`),

  // --- Sales (FR-12 to FR-16) ---
  createSale: (items: { product_id: number; qty: number }[], payment_method: PaymentMethod) =>
    post<SaleDetail>("/api/sales", { items, payment_method }),
  sales: (filters?: { date_from?: string; date_to?: string; limit?: number }) =>
    request<Sale[]>(`/api/sales${qs({ ...filters })}`),
  sale: (id: number) => request<SaleDetail>(`/api/sales/${id}`),
  voidSale: (id: number, reason: string) =>
    post<SaleDetail>(`/api/sales/${id}/void`, { reason }),

  // --- Reports (FR-17, FR-19) ---
  salesReport: (date_from?: string, date_to?: string) =>
    request<SalesReport>(`/api/reports/sales${qs({ date_from, date_to })}`),
  exportSalesCsv: (view: string, date_from?: string, date_to?: string) =>
    downloadCsv(`/api/reports/sales.csv${qs({ view, date_from, date_to })}`),
  dashboard: () => request<Dashboard>("/api/dashboard"),

  // --- AI assistant (FR-20 to FR-25) ---
  ask: (question: string) => post<AskResponse>("/api/ai/ask", { question }),
  aiFeedback: (log_id: number, helpful: boolean) =>
    post<unknown>(`/api/ai/logs/${log_id}/feedback`, { helpful }),
  restock: (target_days?: number) =>
    request<RestockReport>(`/api/ai/restock${qs({ target_days })}`),

  // --- Users (FR-03) ---
  users: () => request<User[]>("/api/users"),
  createUser: (payload: { name: string; email: string; password: string; role: UserRole }) =>
    post<User>("/api/users", payload),
  updateUser: (id: number, payload: { name?: string; is_active?: boolean }) =>
    put<User>(`/api/users/${id}`, payload),
  resetPassword: (id: number, new_password: string) =>
    post<User>(`/api/users/${id}/reset-password`, { new_password }),
};
