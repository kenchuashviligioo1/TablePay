export type Status = "EMPTY" | "OPEN" | "PARTIALLY_PAID" | "PAID_IN_FULL";
export type Rail = "TBC" | "CARD" | "CRYPTO";

export interface Item { id: string; name: string; price: number; paidBy: string | null; method: Rail | null }
export interface Guest { id: string; name: string; ts: number }
export interface Tx {
  id: string; guest: string; amount: number; tip: number; rail: Rail;
  itemIds: string[]; ts: number; usdt: number | null; rate: number | null;
}
export interface Table {
  tableNumber: number; restaurantName: string; status: Status;
  items: Item[]; activeGuests: Guest[]; transactions: Tx[];
  credit: number; // amount settled through equal-split shares
}

export const TABLE_IDS = ["table-1", "table-2", "table-3", "table-4", "table-5", "table-6"];
export const STATUS_COLOR: Record<Status, string> = {
  EMPTY: "#64748B", OPEN: "#00AEEF", PARTIALLY_PAID: "#F59E0B", PAID_IN_FULL: "#10B981",
};
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const money = (n: number) => n.toFixed(2);
export const total = (t: Table) => round2(t.items.reduce((s, i) => s + i.price, 0));
export const remaining = (t: Table) =>
  Math.max(0, round2(t.items.filter((i) => !i.paidBy).reduce((s, i) => s + i.price, 0) - t.credit));

export function recompute(t: Table): Table {
  if (t.status === "EMPTY" && t.items.length === 0) return t;
  const paid = t.transactions.length > 0;
  t.status = t.items.length > 0 && remaining(t) <= 0.005 ? "PAID_IN_FULL" : paid ? "PARTIALLY_PAID" : "OPEN";
  return t;
}
