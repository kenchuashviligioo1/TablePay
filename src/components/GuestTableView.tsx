import { useEffect, useState } from "react";
import { Users, Lock, Check, Minus, Plus, Radio } from "lucide-react";
import { useTable, mutateTable } from "../firebase";
import { Rail, Tx, money, remaining, round2, total } from "../types";
import { useI18n, LangToggle } from "../i18n";
import { PaymentSheet, Receipt, RailBadge } from "./PaymentModals";

const SID = (() => {
  let s = sessionStorage.getItem("tp:sid");
  if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("tp:sid", s); }
  return s;
})();
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0) * 37, 0) % 360;
const Avatar = ({ name }: { name: string }) => (
  <span className="avatar" style={{ background: `hsl(${hue(name)} 45% 28%)`, borderColor: `hsl(${hue(name)} 55% 45%)` }}>{name.slice(0, 1)}</span>
);

export default function GuestTableView({ tableId }: { tableId: string }) {
  const { t } = useI18n();
  const table = useTable(tableId);
  const n = Number(tableId.split("-")[1]);
  const [name, setName] = useState(localStorage.getItem("tp:name") || "");
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<"items" | "equal">("items");
  const [sel, setSel] = useState<string[]>([]);
  const [people, setPeople] = useState(3);
  const [tip, setTip] = useState(10);
  const [rail, setRail] = useState<Rail | null>(null);
  const [receipt, setReceipt] = useState<Tx | null>(null);
  const [toast, setToast] = useState("");
  const active = !!table && table.status !== "EMPTY";

  // presence heartbeat
  useEffect(() => {
    if (!active || !name) return;
    const beat = () => mutateTable(tableId, (x) => {
      const now = Date.now();
      x.activeGuests = x.activeGuests.filter((g) => g.id !== SID && now - g.ts < 60000);
      x.activeGuests.push({ id: SID, name, ts: now });
      return x;
    }).catch(() => {});
    const leave = () => { mutateTable(tableId, (x) => { x.activeGuests = x.activeGuests.filter((g) => g.id !== SID); return x; }).catch(() => {}); };
    beat();
    const iv = setInterval(beat, 25000);
    window.addEventListener("pagehide", leave);
    return () => { clearInterval(iv); window.removeEventListener("pagehide", leave); leave(); };
  }, [active, name, tableId]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2600); };

  if (!table) return <div className="center"><span className="spin" /></div>;

  if (table.status === "EMPTY")
    return (
      <div className="guest"><div className="row between" style={{ marginBottom: 40 }}><span className="mut sm">{table.restaurantName}</span><LangToggle /></div>
        <div className="center" style={{ minHeight: "55vh", textAlign: "center", flexDirection: "column", gap: 10 }}>
          <div className="pulse-ring"><Radio size={26} strokeWidth={1.5} /></div>
          <h2 style={{ margin: "14px 0 0", fontWeight: 600 }}>{t("empty", { n })}</h2>
          <p className="mut">{t("emptySub")}</p>
        </div>
      </div>
    );

  if (!name)
    return (
      <div className="guest">
        <div className="row between"><span className="mut sm">{table.restaurantName}</span><LangToggle /></div>
        <h2 style={{ margin: "40px 0 16px", fontWeight: 600 }}>{t("who")}</h2>
        <div className="row wrap" style={{ gap: 8 }}>
          {["გიორგი", "ლიზი", "ნინი"].map((g) => (
            <button key={g} className="pill big" onClick={() => { localStorage.setItem("tp:name", g); setName(g); }}><Avatar name={g} />{g}</button>
          ))}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 16 }}>
          <input className="input" placeholder={t("yourName")} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className="btn primary" disabled={!draft.trim()} onClick={() => { localStorage.setItem("tp:name", draft.trim()); setName(draft.trim()); }}>{t("join")}</button>
        </div>
      </div>
    );

  const rem = remaining(table);
  const online = table.activeGuests.filter((g) => Date.now() - g.ts < 60000);
  const selItems = table.items.filter((i) => sel.includes(i.id) && !i.paidBy);
  const base = mode === "items"
    ? round2(selItems.reduce((s, i) => s + i.price, 0))
    : Math.min(rem, round2(Math.ceil((rem / people) * 100 - 1e-9) / 100));
  const tipAmt = round2((base * tip) / 100);
  const closed = table.status === "PAID_IN_FULL";

  async function commit(r: Rail, extra: { usdt: number | null; rate: number | null }) {
    const tx: Tx = {
      id: "TP-" + Math.random().toString(36).slice(2, 8).toUpperCase(), guest: name, amount: base, tip: tipAmt, rail: r,
      itemIds: mode === "items" ? selItems.map((i) => i.id) : [], ts: Date.now(), ...extra,
    };
    try {
      await mutateTable(tableId, (x) => {
        if (mode === "items") {
          for (const id of tx.itemIds) {
            const item = x.items.find((i) => i.id === id);
            if (!item || item.paidBy) throw new Error("TAKEN");
            item.paidBy = name; item.method = r;
          }
        } else {
          if (tx.amount > remaining(x) + 0.005) throw new Error("STALE");
          x.credit = round2(x.credit + tx.amount);
        }
        x.transactions.push(tx);
        if (remaining(x) <= 0.005) x.items.forEach((i) => { if (!i.paidBy) { i.paidBy = "split"; i.method = r; } });
        return x;
      });
      setSel([]); setReceipt(tx);
    } catch (e) {
      flash(t((e as Error).message === "TAKEN" ? "taken" : "stale"));
      setSel([]);
    }
    setRail(null);
  }

  return (
    <div className="guest">
      <div className="row between">
        <div><div className="mut sm">{table.restaurantName}</div><h2 style={{ margin: "2px 0 0", fontWeight: 600 }}>{t("table")} #{n}</h2></div>
        <LangToggle />
      </div>

      <div className="row" style={{ gap: 8, margin: "14px 0" }}>
        <Users size={16} strokeWidth={1.75} className="mut" />
        <div className="row" style={{ gap: -6 }}>{online.map((g) => <Avatar key={g.id} name={g.name} />)}</div>
        <span className="mut sm">{online.length} {t("online")}</span>
      </div>

      <div className="card pad">
        <div className="row between"><span className="mut sm">{t("remaining")}</span><span className="mut sm">{t("total")} <span className="num">{money(total(table))} ₾</span></span></div>
        <div className="big-num num" style={{ color: closed ? "#10B981" : "#F8FAFC" }}>{money(rem)} ₾</div>
      </div>

      {closed ? (
        <div className="card pad center-t" style={{ marginTop: 12, color: "#10B981" }}><Check size={22} strokeWidth={1.75} /><div>{t("fullyPaid")}</div></div>
      ) : (
        <>
          <div className="seg full" style={{ margin: "14px 0 10px" }}>
            <button className={mode === "items" ? "on" : ""} onClick={() => setMode("items")}>{t("byItem")}</button>
            <button className={mode === "equal" ? "on" : ""} onClick={() => setMode("equal")}>{t("equal")}</button>
          </div>
        </>
      )}

      <div className="card">
        {table.items.map((i) => {
          const locked = !!i.paidBy;
          const on = sel.includes(i.id) && !locked;
          return (
            <button key={i.id} disabled={locked || mode !== "items"} className={"item" + (on ? " sel" : "") + (locked ? " locked" : "")}
              onClick={() => setSel((s) => (s.includes(i.id) ? s.filter((x) => x !== i.id) : [...s, i.id]))}>
              <span className="chk">{locked ? <Lock size={12} strokeWidth={2} /> : on ? <Check size={12} strokeWidth={2.5} /> : null}</span>
              <span style={{ flex: 1, textAlign: "left" }}>
                {i.name}
                {locked && <div className="sm" style={{ color: "#10B981" }}>{i.paidBy === "split" ? t("splitPaid") : t("paidBy", { name: i.paidBy! })}</div>}
              </span>
              <span className="num">{money(i.price)} ₾</span>
            </button>
          );
        })}
      </div>

      {!closed && (
        <>
          {mode === "equal" ? (
            <div className="card pad row between" style={{ marginTop: 12 }}>
              <span>{t("people")}</span>
              <div className="row" style={{ gap: 12 }}>
                <button className="icon-btn" onClick={() => setPeople((p) => Math.max(1, p - 1))}><Minus size={16} strokeWidth={1.75} /></button>
                <b className="num">{people}</b>
                <button className="icon-btn" onClick={() => setPeople((p) => Math.min(12, p + 1))}><Plus size={16} strokeWidth={1.75} /></button>
              </div>
              <span className="mut">{t("yourShare")} <b className="num" style={{ color: "#F8FAFC" }}>{money(base)} ₾</b></span>
            </div>
          ) : base === 0 && <p className="mut sm center-t">{t("selectItems")}</p>}

          <div className="mut sm" style={{ margin: "16px 0 6px" }}>{t("tip")}</div>
          <div className="row" style={{ gap: 8 }}>
            {[0, 10, 15, 20].map((p) => <button key={p} className={"pill" + (tip === p ? " on" : "")} style={{ flex: 1, justifyContent: "center" }} onClick={() => setTip(p)}>{p}%</button>)}
          </div>
          <div className="card pad row between" style={{ margin: "14px 0 10px" }}>
            <span className="mut">{t("total")}{tipAmt > 0 && <span className="sm"> (+{money(tipAmt)})</span>}</span>
            <b className="num" style={{ fontSize: 22 }}>{money(base + tipAmt)} ₾</b>
          </div>

          <div className="mut sm" style={{ marginBottom: 6 }}>{t("payWith")}</div>
          <div className="col" style={{ gap: 8 }}>
            {([["TBC", "tbc", "#00AEEF"], ["CARD", "card", "#94A3B8"], ["CRYPTO", "crypto", "#7C3AED"]] as const).map(([r, k, c]) => (
              <button key={r} className="rail" disabled={base <= 0} style={{ borderColor: c + "66" }} onClick={() => setRail(r)}>
                <RailBadge rail={r} small /><span style={{ flex: 1, textAlign: "left" }}>{t(k)}</span>
                <span className="num" style={{ color: c }}>{money(base + tipAmt)} ₾</span>
              </button>
            ))}
          </div>
        </>
      )}

      {rail && <PaymentSheet rail={rail} amount={base} tip={tipAmt} onClose={() => setRail(null)} onConfirm={(x) => commit(rail, x)} />}
      {receipt && <Receipt tx={receipt} restaurant={table.restaurantName} table={n} onClose={() => setReceipt(null)} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
