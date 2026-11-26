import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { I18nProvider, useI18n } from "./i18n";
import PosTerminal from "./components/PosTerminal";
import GuestTableView from "./components/GuestTableView";
import "./index.css";

// React Router v6 has no partial dynamic segments ("/table-:id"), so one slug route is matched against /^table-[1-6]$/.
function TableRoute() {
  const { slug = "" } = useParams();
  const { t } = useI18n();
  if (!/^table-[1-6]$/.test(slug))
    return <div className="center"><p className="mut">{t("notFound")}</p></div>;
  return <GuestTableView key={slug} tableId={slug} />;
}

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/pos" replace />} />
          <Route path="/pos" element={<PosTerminal />} />
          <Route path="/:slug" element={<TableRoute />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}
