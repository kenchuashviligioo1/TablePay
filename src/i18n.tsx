import { createContext, useContext, useState, ReactNode } from "react";
type Lang = "ka" | "en";
const D: Record<string, [string, string]> = {
  "pos.title": ["POS ტერმინალი", "POS Terminal"],
  table: ["მაგიდა", "Table"],
  "st.EMPTY": ["თავისუფალი", "Available"],
  "st.OPEN": ["აქტიური ჩეკი", "Open check"],
  "st.PARTIALLY_PAID": ["ნაწილობრივ გადახდილი", "Partially paid"],
  "st.PAID_IN_FULL": ["დახურული / PAID", "Closed / PAID"],
  reset: ["Reset Demo (მაგიდა #4 → 90 ₾)", "Reset Demo (Table #4 → 90 ₾)"],
  openCheck: ["ახალი ჩეკის გახსნა", "Open new check"],
  clearTable: ["მაგიდის გასუფთავება", "Clear table"],
  quickMenu: ["სწრაფი მენიუ", "Quick menu"],
  customItem: ["საკუთარი კერძი", "Custom item"],
  name: ["დასახელება", "Name"], price: ["ფასი", "Price"], add: ["დამატება", "Add"],
  total: ["ჯამი", "Total"], paid: ["გადახდილი", "Paid"], remaining: ["დარჩენილია", "Remaining"],
  paidBy: ["გადახდილია • {name}", "Paid • {name}"],
  splitPaid: ["გადახდილია • თანაბრად", "Paid • split"],
  stand: ["მაგიდის სტენდი (QR / NFC)", "Table stand (QR / NFC)"],
  standHint: ["მუდმივი ბმული — იგივე რჩება ყოველი შეკვეთისას", "Permanent link — never changes between orders"],
  copyNfc: ["NFC ბმულის კოპირება", "Copy NFC Link"], copied: ["დაკოპირდა", "Copied"],
  feed: ["გადახდების ფიდი", "Payment feed"], noTx: ["გადახდები ჯერ არ არის", "No payments yet"],
  empty: ["მაგიდა #{n} — ამჟამად აქტიური შეკვეთა არ არის", "Table #{n} — no active order right now"],
  emptySub: ["ეკრანი ავტომატურად განახლდება შეკვეთის გახსნისთანავე.", "This screen updates automatically once an order is opened."],
  who: ["ვინ ხარ?", "Who are you?"], yourName: ["შენი სახელი", "Your name"], join: ["შესვლა", "Join"],
  online: ["ონლაინ", "Online"],
  byItem: ["კერძების მიხედვით", "By item"], equal: ["თანაბრად გაყოფა", "Split equally"],
  people: ["ადამიანი", "People"], yourShare: ["შენი წილი", "Your share"],
  selectItems: ["აირჩიე კერძები გადასახდელად", "Select dishes to pay for"],
  tip: ["მიმტანის ჩაი", "Waiter tip"],
  payWith: ["აირჩიე გადახდის მეთოდი", "Choose payment method"],
  tbc: ["TBC ბარათი / Apple Pay", "TBC Card / Apple Pay"],
  card: ["საქართველოს ბანკი / სხვა ბარათი", "Bank of Georgia / other card"],
  crypto: ["კრიპტო გადახდა — CityPay.io", "Crypto — CityPay.io"],
  confirm: ["დადასტურება", "Confirm"], processing: ["მუშავდება...", "Processing..."], cancel: ["გაუქმება", "Cancel"],
  taken: ["ეს კერძი უკვე გადახდილია სხვის მიერ", "Someone just paid for that item"],
  stale: ["თანხა შეიცვალა, სცადე თავიდან", "Balance changed, please retry"],
  receipt: ["ელექტრონული ქვითარი", "Digital receipt"], txId: ["ტრანზაქციის ID", "Transaction ID"],
  done: ["დახურვა", "Close"], thanks: ["გადახდა წარმატებულია", "Payment successful"],
  fullyPaid: ["ჩეკი სრულად გადახდილია", "Check fully settled"],
  network: ["ქსელი", "Network"], deposit: ["დეპოზიტის მისამართი", "Deposit address"],
  confirmCrypto: ["კრიპტო გადარიცხვის დადასტურება", "Confirm Crypto Transfer"],
  rate: ["კურსი", "Rate"], settle: ["მყისიერი GEL ანგარიშსწორება", "Instant GEL settlement"],
  send: ["გადასარიცხი", "Send"], items: ["კერძები", "Items"], notFound: ["გვერდი ვერ მოიძებნა", "Page not found"],
  "backend.firestore": ["Firestore Live", "Firestore Live"], "backend.local": ["ლოკალური რეჟიმი", "Local mode"],
  merchant: ["მერჩანტი", "Merchant"], applepay: ["Face ID-ით დადასტურება", "Confirm with Face ID"],
};
const Ctx = createContext({
  lang: "ka" as Lang, setLang: (_: Lang) => {},
  t: (k: string, _v?: Record<string, string | number>) => k,
});
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(() => (localStorage.getItem("tp:lang") as Lang) || "ka");
  const setLang = (l: Lang) => { localStorage.setItem("tp:lang", l); set(l); };
  const t = (k: string, v?: Record<string, string | number>) => {
    let s = D[k]?.[lang === "ka" ? 0 : 1] ?? k;
    if (v) for (const x in v) s = s.replace(`{${x}}`, String(v[x]));
    return s;
  };
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
export function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="seg">
      {(["ka", "en"] as Lang[]).map((l) => (
        <button key={l} className={lang === l ? "on" : ""} onClick={() => setLang(l)}>{l === "ka" ? "ქარ" : "EN"}</button>
      ))}
    </div>
  );
}
