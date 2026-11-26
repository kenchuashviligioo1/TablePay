import { initializeApp } from "firebase/app";
import { getFirestore, doc, onSnapshot, setDoc, runTransaction, Firestore } from "firebase/firestore";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Table, TABLE_IDS, recompute, Item } from "./types";

const firebaseConfig = {
  apiKey: "AIzaSyAobNo-INAHsiXWas_NkRRQhjGg5jLcaes",
  authDomain: "tablepay-project.firebaseapp.com",
  projectId: "tablepay-project",
  storageBucket: "tablepay-project.firebasestorage.app",
  messagingSenderId: "198276524428",
  appId: "1:198276524428:web:a929a30791992de6008ea9",
  measurementId: "G-XZDPSKHHKJ",
};

// ---- backend mode: Firestore when keys are real, otherwise (or on error) LocalStorage + BroadcastChannel
export type Mode = "firestore" | "local";
const configured = !!firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
let mode: Mode = configured ? "firestore" : "local";
const modeSubs = new Set<() => void>();
const setMode = (m: Mode) => { mode = m; modeSubs.forEach((f) => f()); };
export const useBackend = (): Mode =>
  useSyncExternalStore((cb) => { modeSubs.add(cb); return () => { modeSubs.delete(cb); }; }, () => mode);
const db: Firestore | null = configured ? getFirestore(initializeApp(firebaseConfig)) : null;

// ---- seeds
const it = (n: number, name: string, price: number): Item => ({ id: `item_${n}`, name, price, paidBy: null, method: null });
export function seedFor(id: string): Table {
  const n = Number(id.split("-")[1]);
  const base: Table = {
    tableNumber: n, restaurantName: "Stamba Cafe • Tbilisi", status: "EMPTY",
    items: [], activeGuests: [], transactions: [], credit: 0,
  };
  if (n === 4) base.items = [it(1, "ხაჭაპური აჭარული", 30), it(2, "ქათმის სალათი ცეზარი", 30), it(3, "ორაგულის სტეიკი", 30)];
  if (n === 1) base.items = [it(1, "ხინკალი 10ც", 20), it(2, "ხინკალი 10ც", 20), it(3, "ლიმონათი", 8), it(4, "ესპრესო", 7)];
  if (n === 2) base.items = [it(1, "მწვადი ღორის", 28), it(2, "ხაჭაპური იმერული", 24), it(3, "ლიმონათი", 8)];
  if (base.items.length) base.status = "OPEN";
  return base;
}

// ---- local fallback
const KEY = "tablepay:";
const localSubs = new Set<() => void>();
const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("tablepay") : null;
if (bc) bc.onmessage = () => localSubs.forEach((f) => f());
const readLocal = (id: string): Table => {
  const s = localStorage.getItem(KEY + id);
  return s ? (JSON.parse(s) as Table) : seedFor(id);
};
const writeLocal = (id: string, t: Table) => {
  localStorage.setItem(KEY + id, JSON.stringify(t));
  localSubs.forEach((f) => f());
  bc?.postMessage(id);
};

// ---- public API
export function subscribeTable(id: string, cb: (t: Table) => void): () => void {
  let off: () => void = () => {};
  let dead = false;
  const goLocal = () => {
    if (dead) return;
    const push = () => cb(readLocal(id));
    push(); localSubs.add(push);
    off = () => { localSubs.delete(push); };
  };
  if (mode === "firestore" && db) {
    const ref = doc(db, "tables", id);
    off = onSnapshot(
      ref,
      (s) => { if (!s.exists()) { setDoc(ref, seedFor(id)).catch(() => {}); return; } cb(s.data() as Table); },
      () => { setMode("local"); goLocal(); } // e.g. permission-denied -> keep the demo alive
    );
  } else goLocal();
  return () => { dead = true; off(); };
}

/** Atomic read-modify-write. `fn` may throw to abort (used to prevent double-paying an item). */
export async function mutateTable(id: string, fn: (t: Table) => Table): Promise<void> {
  if (mode === "firestore" && db) {
    const ref = doc(db, "tables", id);
    await runTransaction(db, async (tx) => {
      const s = await tx.get(ref);
      const cur = s.exists() ? (s.data() as Table) : seedFor(id);
      tx.set(ref, recompute(fn(structuredClone(cur))));
    });
  } else writeLocal(id, recompute(fn(structuredClone(readLocal(id)))));
}

export const resetDemo = () => mutateTable("table-4", () => seedFor("table-4"));

export function useTable(id: string): Table | null {
  const [t, setT] = useState<Table | null>(null);
  useEffect(() => { setT(null); return subscribeTable(id, setT); }, [id]);
  return t;
}
export function useAllTables(): Record<string, Table> {
  const [m, setM] = useState<Record<string, Table>>({});
  useEffect(() => {
    const offs = TABLE_IDS.map((id) => subscribeTable(id, (t) => setM((p) => ({ ...p, [id]: t }))));
    return () => offs.forEach((f) => f());
  }, []);
  return m;
}
