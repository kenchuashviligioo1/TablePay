import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, Plus, RotateCcw, Nfc, Store, Receipt, Database } from "lucide-react";
import { useAllTables, mutateTable, resetDemo, useBackend } from "../firebase";
import { STATUS_COLOR, TABLE_IDS, Table, money, remaining, total, round2 } from "../types";
import { useI18n, LangToggle } from "../i18n";
import { RailBadge } from "./PaymentModals";

const MENU = [
  ["ხინკალი 10ც", 20], ["მწვადი ღორის", 28], ["ხაჭაპური იმერული", 24],
  ["ლიმონათი", 8], ["ესპრესო", 7], ["ბორჯომი", 5],
] as const;

export default function PosTerminal() {
  const { t } = useI18n();
  const tables = useAllTables();
  const backend = useBackend();
  const [sel, setSel] = useState("table-4");
  const [cName, setCName] = useState("");
  const [cPrice, setCPrice] = useState("");
  const [copied, setCopied] = useState(false);
  const cur: Table | undefined = tables[sel];
  const num = Number(sel.split("-")[1]);
  const url = `${window.location.origin}/${sel}`;

  const addItem = (name: string, price: number) =>
    mutateTable(sel, (x) => {
      if (x.status === "EMPTY") x.status = "OPEN";
      x.items.push({ id: "item_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, price, paidBy: null, method: null });
      return x;
    });
  const openCheck = () => mutateTable(sel, (x) => ({ ...x, status: "OPEN" }));
  const clearTable = () => mutateTable(sel, (x) => ({ ...x, status: "EMPTY", items: [], transactions: [], activeGuests: [], credit: 0 }));
  const copy = async () => { await navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); };
  const pill = (s: Table["status"]) => (
    <span className="status" style={{ color: STATUS_COLOR[s], background: STATUS_COLOR[s] + "18", borderColor: STATUS_COLOR[s] + "44" }}>
      <i className="dot" style={{ background: STATUS_COLOR[s] }} />{t("st." + s)}
    </span>
  );

  return (
    <div className="pos">
      <header className="topbar">
        <div className="row" style={{ gap: 10 }}>
          <Store size={20} strokeWidth={1.75} /><b>TablePay</b><span className="mut">/ {t("pos.title")}</span>
          <span className="status" style={{ color: backend === "firestore" ? "#10B981" : "#F59E0B", borderColor: "currentColor" }}>
            <Database size={12} strokeWidth={1.75} />{t("backend." + backend)}
          </span>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn ghost" onClick={() => resetDemo()}><RotateCcw size={15} strokeWidth={1.75} />{t("reset")}</button>
          <LangToggle />
        </div>
      </header>

      <div className="pos-grid">
        <aside className="col" style={{ gap: 8 }}>
          {TABLE_IDS.map((id) => {
            const tb = tables[id];
            return (
              <button key={id} className={"tbl" + (sel === id ? " on" : "")} onClick={() => setSel(id)}>
                <div className="row between"><b>{t("table")} #{id.split("-")[1]}</b>{tb && <span className="num">{money(remaining(tb))} ₾</span>}</div>
                {tb && pill(tb.status)}
              </button>
            );
          })}
        </aside>

        <main className="card pad">
          {!cur ? <span className="spin" /> : (
            <>
              <div className="row between">
                <h2 style={{ margin: 0, fontWeight: 600 }}>{t("table")} #{num}</h2>{pill(cur.status)}
              </div>
              {cur.status === "EMPTY" ? (
                <div style={{ padding: "40px 0" }}><button className="btn primary" onClick={openCheck}><Plus size={16} strokeWidth={1.75} />{t("openCheck")}</button></div>
              ) : (
                <>
                  <div className="list">
                    {cur.items.map((i) => (
                      <div key={i.id} className="line">
                        <span style={{ flex: 1 }}>{i.name}</span>
                        {i.paidBy && <span className="sm" style={{ color: "#10B981" }}>{i.paidBy === "split" ? t("splitPaid") : t("paidBy", { name: i.paidBy })}</span>}
                        {i.method && <RailBadge rail={i.method} small />}
                        <span className="num" style={{ width: 80, textAlign: "right", opacity: i.paidBy ? 0.5 : 1 }}>{money(i.price)} ₾</span>
                      </div>
                    ))}
                  </div>
                  <div className="totals">
                    <div><span className="mut">{t("total")}</span><b className="num">{money(total(cur))} ₾</b></div>
                    <div><span className="mut">{t("remaining")}</span><b className="num" style={{ color: remaining(cur) === 0 ? "#10B981" : "#F8FAFC" }}>{money(remaining(cur))} ₾</b></div>
                  </div>
                  {cur.status === "PAID_IN_FULL" && <button className="btn primary" onClick={clearTable}>{t("clearTable")}</button>}
                  <div className="mut sm" style={{ margin: "20px 0 8px" }}>{t("quickMenu")}</div>
                  <div className="row wrap" style={{ gap: 8 }}>
                    {MENU.map(([n, p]) => <button key={n} className="pill" onClick={() => addItem(n, p)}>{n} <span className="num mut">{p} ₾</span></button>)}
                  </div>
                  <div className="mut sm" style={{ margin: "18px 0 8px" }}>{t("customItem")}</div>
                  <div className="row" style={{ gap: 8 }}>
                    <input className="input" placeholder={t("name")} value={cName} onChange={(e) => setCName(e.target.value)} />
                    <input className="input num" style={{ width: 100 }} placeholder={t("price")} inputMode="decimal" value={cPrice} onChange={(e) => setCPrice(e.target.value)} />
                    <button className="btn primary" disabled={!cName.trim() || !(parseFloat(cPrice) > 0)}
                      onClick={() => { addItem(cName.trim(), round2(parseFloat(cPrice))); setCName(""); setCPrice(""); }}>{t("add")}</button>
                  </div>
                </>
              )}
            </>
          )}
        </main>

        <aside className="col" style={{ gap: 12 }}>
          <div className="card pad">
            <div className="row" style={{ gap: 8 }}><Nfc size={16} strokeWidth={1.75} /><b>{t("stand")}</b></div>
            <div className="qrbox"><QRCodeSVG value={url} size={168} bgColor="#F8FAFC" fgColor="#0B0D11" level="M" /></div>
            <div className="mono-addr">{url}</div>
            <div className="mut sm" style={{ margin: "6px 0 10px" }}>{t("standHint")}</div>
            <button className="btn tbc full" onClick={copy}>{copied ? <Check size={15} strokeWidth={2} /> : <Copy size={15} strokeWidth={1.75} />}{copied ? t("copied") : t("copyNfc")}</button>
          </div>
          <div className="card pad">
            <div className="row" style={{ gap: 8, marginBottom: 8 }}><Receipt size={16} strokeWidth={1.75} /><b>{t("feed")}</b></div>
            {!cur?.transactions.length && <div className="mut sm">{t("noTx")}</div>}
            {[...(cur?.transactions ?? [])].reverse().map((x) => (
              <div key={x.id} className="feed">
                <div className="row between"><b>{x.guest}</b><span className="num" style={{ color: "#10B981" }}>+{money(x.amount + x.tip)} ₾</span></div>
                <div className="row between"><RailBadge rail={x.rail} small /><span className="mut sm num">{x.id}</span></div>
              </div>
            ))}
          </div>
        </aside>
      </div>
      {copied && <div className="toast">{t("copied")}</div>}
    </div>
  );
}
