import { useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import Catalog from "../components/Catalog.jsx";
import { CAT_PLURAL } from "../data/utils.js";
import { useTranslation } from "../i18n/index.js";

const heroEn = {
  all: ["All products", "Browse all concessional products through CSD AFD."],
  car: ["Cars", "Concessional prices on India's most-loved cars."],
  bike: ["Bikes", "Commuters, cruisers and sports bikes for every rider."],
  "white-goods": ["Home appliances", "Refrigerators, washing machines, TVs and more."],
};
const heroHi = {
  all: ["सभी उत्पाद", "सीएसडी एएफडी के माध्यम से सभी रियायती उत्पाद देखें।"],
  car: ["कारें", "भारत की लोकप्रिय कारों पर रियायती सीएसडी मूल्य।"],
  bike: ["दोपहिया वाहन", "हर राइडर के लिए कम्यूटर, क्रूज़र और स्पोर्ट्स बाइक।"],
  "white-goods": ["घरेलू उपकरण", "रेफ्रिजरेटर, वॉशिंग मशीन, टीवी और अन्य उत्पाद।"],
};

export default function Products() {
  const { t, isHindi } = useTranslation();
  const [sp, setSp] = useSearchParams();
  const cat = ["all", "car", "bike", "white-goods"].includes(sp.get("cat")) ? sp.get("cat") : "car";
  const onlyWish = sp.get("wish") === "1";
  const heroMap = isHindi ? heroHi : heroEn;
  const [h, sub] = heroMap[cat] || heroMap.all;
  useEffect(() => { document.title = `${onlyWish ? (isHindi ? "पसंदीदा सूची" : "Wishlist") : h} - CSD AFD Online`; }, [cat, onlyWish, h, isHindi]);
  return (
    <div className="wrap">
      <nav className="bc" aria-label="Breadcrumb"><ol><li><Link to="/">{t('common.home')}</Link></li><li><span aria-current="page">{onlyWish ? (isHindi ? "पसंदीदा सूची" : "Wishlist") : h}</span></li></ol></nav>
      {!onlyWish && (
        <div className={`phead ${cat}`}>
          <div><h1>{isHindi ? `${h} — सीएसडी एएफडी के माध्यम से` : `${h} through CSD AFD`}</h1><p>{sub}</p></div>
        </div>
      )}
      {onlyWish && <h1 className="ptitle">{isHindi ? "मेरी पसंदीदा सूची" : "My wishlist"}</h1>}
      <Catalog cat={onlyWish ? "all" : cat} allowAll={true} onlyWish={onlyWish}
        onCat={(c) => setSp({ cat: c })} title={onlyWish ? (isHindi ? "सहेजे गए उत्पाद" : "Saved products") : h} />
    </div>
  );
}
