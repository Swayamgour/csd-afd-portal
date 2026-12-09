import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Catalog from "../components/Catalog.jsx";
import { useTranslation } from "../i18n/index.js";

export default function Search() {
  const { t, isHindi } = useTranslation();
  const [sp] = useSearchParams();
  const q = (sp.get("q") || "").trim();
  const [cat, setCat] = useState("all");
  useEffect(() => { setCat("all"); document.title = `${q || (isHindi ? "खोज" : "Search")} - ${isHindi ? "खोज परिणाम" : "Search results"} - CSD AFD Online`; }, [q, isHindi]);
  return (
    <div className="wrap">
      <nav className="bc" aria-label="Breadcrumb"><ol><li><Link to="/">{t('common.home')}</Link></li><li><span aria-current="page">{isHindi ? "खोज" : "Search"}</span></li></ol></nav>
      <div className="shead">
        <p className="eyebrow">{isHindi ? "खोज परिणाम" : "Search results"}</p>
        <h1>{q ? (isHindi ? <>“<span>{q}</span>” के लिए परिणाम</> : <>Results for “<span>{q}</span>”</>) : (isHindi ? "उत्पाद खोजें" : "Search products")}</h1>
      </div>
      <Catalog cat={cat} onCat={setCat} q={q} allowAll title={q ? (isHindi ? `“${q}” से मेल खाते उत्पाद` : `Matching “${q}”`) : (isHindi ? "सभी उत्पाद" : "All products")} />
    </div>
  );
}
