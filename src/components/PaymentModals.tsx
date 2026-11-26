import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, X, CreditCard, ShieldCheck } from "lucide-react";
import { Rail, Tx, money, round2 } from "../types";
import { useI18n } from "../i18n";

export const USDT_GEL = 2.69;
const COLOR: Record<Rail, string> = { TBC: "#00AEEF", CARD: "#94A3B8", CRYPTO: "#7C3AED" };
const NAME: Record<Rail, string> = { TBC: "TBC / Apple Pay", CARD: "Card", CRYPTO: "CityPay.io" };
const ADDR = { "TRC-20": "TQn9Y2khDGZZw4cT7XvB8hP3qRfLm5Kd1a", TON: "UQBvW8Z5hG3pK2mT9xRfYcL4nDqA7eJ1sXoP6bHwVuI0kE_t" };

export function RailBadge({ rail, small }: { rail: Rail; small?: boolean }) {
  const c = COLOR[rail], s = small ? 16 : 22;
  return (
    <span className="badge" style={{ color: c, borderColor: c + "55", background: c + "14" }}>
      <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        {rail === "TBC" && <><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M8 9h8M12 9v7" /></>}
        {rail === "CARD" && <><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M3 10.5h18" /></>}
        {rail === "CRYPTO" && <><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M9 10h6M12 10v6" /></>}
      </svg>
      {NAME[rail]}
    </span>
  );
}

export function PaymentSheet(p: {
  rail: Rail; amount: number; tip: number; onClose: () => void;
  onConfirm: (x: { usdt: number | null; rate: number | null }) => Promise<void>;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [net, setNet] = useState<"TRC-20" | "TON">("TRC-20");
  const gel = round2(p.amount + p.tip);
  const usdt = round2(gel / USDT_GEL);
  const c = COLOR[p.rail];
  const go = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 1500));
    await p.onConfirm(p.rail === "CRYPTO" ? { usdt, rate: USDT_GEL } : { usdt: null, rate: null });
  };
  return (
    <div className="back" onClick={() => !busy && p.onClose()}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <RailBadge rail={p.rail} />
          {!busy && <button className="icon-btn" onClick={p.onClose}><X size={18} strokeWidth={1.75} /></button>}
        </div>
        <div className="amt num">{money(gel)} ₾</div>
        {p.tip > 0 && <div className="mut sm center-t">{t("items")} {money(p.amount)} + {t("tip")} {money(p.tip)}</div>}

        {p.rail === "TBC" && (
          <div className="panel">
            <div className="kv"><span>{t("merchant")}</span><b>Stamba Cafe</b></div>
            <div className="kv"><span>Apple Pay</span><b className="num">•••• 4829</b></div>
            <div className="kv"><span>TBC Visa</span><b className="num">12/28</b></div>
          </div>
        )}
        {p.rail === "CARD" && (
          <div className="panel">
            <div className="row" style={{ gap: 10 }}><CreditCard size={20} strokeWidth={1.75} /><b className="num">•••• •••• •••• 9104</b></div>
            <div className="kv"><span>Bank of Georgia</span><b className="num">08/28</b></div>
            <div className="kv"><span>3-D Secure</span><ShieldCheck size={16} strokeWidth={1.75} color="#10B981" /></div>
          </div>
        )}
        {p.rail === "CRYPTO" && (
          <div className="panel">
            <div className="kv"><span>{t("rate")}</span><b className="num">1 USDT = {USDT_GEL.toFixed(2)} ₾</b></div>
            <div className="kv"><span>{t("send")}</span><b className="num" style={{ color: c }}>{usdt.toFixed(2)} USDT</b></div>
            <div className="seg full">
              {(["TRC-20", "TON"] as const).map((n) => (
                <button key={n} className={net === n ? "on vio" : ""} onClick={() => setNet(n)}>{n}</button>
              ))}
            </div>
            <div className="qrbox"><QRCodeSVG value={`${net}:${ADDR[net]}?amount=${usdt}`} size={120} bgColor="#F8FAFC" fgColor="#0B0D11" /></div>
            <div className="mut sm">{t("deposit")}</div>
            <div className="mono-addr">{ADDR[net]}</div>
            <div className="sm" style={{ color: c }}>{t("settle")}</div>
          </div>
        )}
        <button className="btn full" disabled={busy} onClick={go}
          style={{ background: c, color: p.rail === "CARD" ? "#0B0D11" : "#fff", marginTop: 14 }}>
          {busy ? <><span className="spin" /> {t("processing")}</> :
            p.rail === "CRYPTO" ? t("confirmCrypto") : p.rail === "TBC" ? t("applepay") : `${t("confirm")} • ${money(gel)} ₾`}
        </button>
      </div>
    </div>
  );
}

export function Receipt({ tx, restaurant, table, onClose }: { tx: Tx; restaurant: string; table: number; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <div className="back" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="okmark"><Check size={26} strokeWidth={2} /></div>
        <h3 className="center-t" style={{ margin: "10px 0 2px" }}>{t("thanks")}</h3>
        <div className="mut sm center-t">{t("receipt")}</div>
        <div className="panel">
          <div className="kv"><span>{restaurant}</span><b>{t("table")} #{table}</b></div>
          <div className="kv"><span>{t("txId")}</span><b className="num">{tx.id}</b></div>
          <div className="kv"><span>{t("items")}</span><b className="num">{money(tx.amount)} ₾</b></div>
          <div className="kv"><span>{t("tip")}</span><b className="num">{money(tx.tip)} ₾</b></div>
          {tx.usdt != null && <div className="kv"><span>USDT @ {tx.rate}</span><b className="num">{tx.usdt.toFixed(2)}</b></div>}
          <div className="kv"><span>{t("total")}</span><b className="num" style={{ color: "#10B981" }}>{money(tx.amount + tx.tip)} ₾</b></div>
          <div className="kv"><span /><RailBadge rail={tx.rail} small /></div>
          <div className="mut sm">{new Date(tx.ts).toLocaleString()}</div>
        </div>
        <button className="btn primary full" style={{ marginTop: 14 }} onClick={onClose}>{t("done")}</button>
      </div>
    </div>
  );
}
