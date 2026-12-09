import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ShoppingCart, Check, ChevronRight, ShieldCheck, BadgePercent, Fuel, Gauge, Zap, Cog, Package, Armchair, Disc3, CircleDollarSign, Cpu, BadgeCheck, ArrowRight, Lock } from "lucide-react";

import ProductCard, { getProductImgSrc } from "../components/ProductCard.jsx";
import { EmptyState, UnavailableState } from "../components/common/States.jsx";
import { useStore } from "../context/Store.jsx";
import { useAuth } from "../context/AuthContext.jsx";

import { useStoreProducts } from "../hooks/useStoreProducts.js";
import ProductGallery from "../components/product/ProductGallery.jsx";
import ProductTabs from "../components/product/ProductTabs.jsx";
import ProductBuyBox from "../components/product/ProductBuyBox.jsx";
import { CAT_LABEL, CAT_PLURAL, inr, priceFrom, rupees, onImgError } from "../data/utils.js";
import { useGetProductByIdQuery, useCheckProductEligibilityMutation } from "../redux/api/productApi.js";
import { useGetAvailableStatesQuery, useGetStateDealersQuery, useGetStateDepotsQuery, useGetDepotUrcsQuery, useGetStateProductPriceQuery } from "../redux/api/orgApi.js";
import { DealerDetailsModal } from "../components/modals/DealerDetailsModal.jsx";
import { URCDetailsModal } from "../components/modals/URCDetailsModal.jsx";
import { EligibilityModal } from "../components/modals/EligibilityModal.jsx";
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from '../i18n/index.js';

const val = (v) =>
  Array.isArray(v) ? v.join(" / ") : v && v !== "-" ? v : null;

/** keep only images that actually load */
function useGallery(p, colorImages) {
  const [imgs, setImgs] = useState([]);
  // selected colour's own photos win; no photos for that colour => product gallery
  const pKey = (p?.images || []).join("|");
  const key = (colorImages || []).join("|");
  useEffect(() => {
    if (!p) return;
    let live = true;
    const list = colorImages?.length ? colorImages : p.images || [];
    const cands = [...new Set(list.map(getProductImgSrc).filter(Boolean))];
    setImgs(cands.length ? [cands[0]] : []);
    cands.slice(1).forEach((src) => {
      const i = new Image();
      i.onload = () =>
        live && setImgs((x) => (x.includes(src) ? x : [...x, src]));
      i.src = src;
    });
    return () => {
      live = false;
    };
  }, [p?.id, pKey, key]);
  return imgs;
}

const getColorClass = (col) => {
  const c = (col || "").toLowerCase();
  if (c.includes("red")) return "swatch-color-red";
  if (c.includes("black")) return "swatch-color-black";
  if (c.includes("silver")) return "swatch-color-silver";
  if (c.includes("blue")) return "swatch-color-blue";
  if (c.includes("white")) return "swatch-color-white";
  if (c.includes("grey") || c.includes("gray")) return "swatch-color-grey";
  return "swatch-color-default";
};

function Choice({ label, options = [], value, set, swatch }) {
  if (!options.length) return null;
  return (
    <div className="choice" role="group" aria-label={label}>
      <p>
        {label}: <strong>{value}</strong>
      </p>
      <div className="row">
        {options.map((o) =>
          swatch ? (
            <button
              key={o}
              type="button"
              className={`swatch ${getColorClass(o)}`}
              aria-pressed={o === value}
              aria-label={o}
              title={o}
              onClick={() => set(o)}
            >
              {o === value && <Check size={14} aria-hidden />}
            </button>
          ) : (
            <button
              key={o}
              type="button"
              className="chip"
              aria-pressed={o === value}
              onClick={() => set(o)}
            >
              {o}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function Emi({ p }) {
  const price = rupees(p);
  const [down, setDown] = useState(20),
    [yrs, setYrs] = useState(5),
    [rate, setRate] = useState(8.5);
  if (price == null) return null;
  const loan = price * (1 - down / 100),
    r = rate / 12 / 100,
    n = yrs * 12;
  const emi = r ? (loan * r * (1 + r) ** n) / ((1 + r) ** n - 1) : loan / n;
  return (
    <section className="emi" aria-labelledby="emi-h">
      <h3 id="emi-h">
        <CircleDollarSign size={18} aria-hidden /> EMI estimator
      </h3>
      <p className="emi-big">
        {inr(Math.round(emi))}
        <small>/month</small>
      </p>
      <label>
        Down payment <b>{down}%</b>
        <input
          type="range"
          min="0"
          max="50"
          step="5"
          value={down}
          onChange={(e) => setDown(+e.target.value)}
          className="emi-slider-input"
        />
      </label>
      <label>
        Tenure <b>{yrs} yrs</b>
        <input
          type="range"
          min="1"
          max="7"
          value={yrs}
          onChange={(e) => setYrs(+e.target.value)}
          className="emi-slider-input"
        />
      </label>
      <label>
        Interest <b>{rate}%</b>
        <input
          type="range"
          min="6"
          max="14"
          step="0.5"
          value={rate}
          onChange={(e) => setRate(+e.target.value)}
          className="emi-slider-input"
        />
      </label>
      <p className="muted small">
        Estimate on the starting price of {priceFrom(p)}. Actual EMI depends on
        your bank.
      </p>
    </section>
  );
}

export default function ProductDetails() {
  const { t, isHindi } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { addCart, toggleCmp, toggleWish, cmp, wish } = useStore();
  const { user, isAuthenticated } = useAuth();

  const isPendingApproval =
    isAuthenticated &&
    user?.role === "BENEFICIARY" &&
    (user.status === "Pending" ||
      user.status === "PENDING" ||
      user.verificationStatus === "PENDING" ||
      user.adminApproval === "PENDING");

  const {
    data: rawProduct,
    isLoading: loadingProduct,
    isError: err,
    refetch: load,
  } = useGetProductByIdQuery(id);

  // Shared cached list (same request as Home / Catalog) - used only for "Similar products"
  const { products: all } = useStoreProducts();

  const [color, setColor] = useState(""); // selected colour (also drives the colour-wise price)

  // CSD AFD Selection states - State -> Dealer -> Depot -> URC cascade
  const [selectedState, setSelectedState] = useState("");
  const [selectedDealerId, setSelectedDealerId] = useState("");
  const [selectedDepotId, setSelectedDepotId] = useState("");
  const [selectedUrcId, setSelectedUrcId] = useState("");
  const [selectedZoneId, setSelectedZoneId] = useState("");

  // Authoritative State cascade APIs
  const { data: availableStates = [], isLoading: loadingStates } =
    useGetAvailableStatesQuery({ productId: id }, { skip: !id });

  const { data: availableDealers = [], isLoading: loadingDealers } =
    useGetStateDealersQuery(
      { state: selectedState, productId: id },
      { skip: !id || !selectedState },
    );

  const { data: availableDepots = [], isLoading: loadingDepots } =
    useGetStateDepotsQuery(
      { state: selectedState, dealerId: selectedDealerId, productId: id },
      { skip: !id || !selectedState || !selectedDealerId }, // depots only after a dealer is chosen
    );

  const { data: availableUrcs = [], isLoading: loadingUrcs } =
    useGetDepotUrcsQuery(
      { state: selectedState, depotId: selectedDepotId },
      { skip: !selectedState || !selectedDepotId },
    );

  const {
    data: statePriceResponse,
    isLoading: loadingStatePrice,
    isFetching: fetchingStatePrice,
    isError: statePriceError,
  } = useGetStateProductPriceQuery(
    { state: selectedState, productId: id, quantity: 1, color: color || undefined },
    { skip: !id || !selectedState || !isAuthenticated }, // no price request for visitors
  );

  const statePricing = statePriceResponse?.pricing || null;

  const [checkEligibilityMutation, { isLoading: checkingEligibility }] =
    useCheckProductEligibilityMutation();

  const p = useMemo(() => {
    if (!rawProduct) return null;
    const prod = rawProduct.data || rawProduct;
    const catCode =
      prod.categoryId?.code?.toLowerCase() ||
      (prod.afdType === "AFD_II" ? "white-goods" : "car");
    // colours: [{name, hex, price, images}] (new) | ["Red", ...] | attributes.colors "Red, Blue" (legacy)
    const rawColorObjs = Array.isArray(prod.colors) && prod.colors.length
      ? prod.colors.map((c) => (typeof c === "string" ? { name: c } : c)).filter((c) => c?.name)
      : prod.attributes?.colors
        ? String(prod.attributes.colors).split(",").map((c) => ({ name: c.trim() })).filter((c) => c.name)
        : [];
    const colorObjs = rawColorObjs.map((c) => ({
      ...c,
      images: Array.isArray(c.images)
        ? [...new Set(c.images.map(getProductImgSrc).filter(Boolean))]
        : [],
    }));
    const colorsList = colorObjs.map((c) => c.name);

    // Feature groups only if the server sends them: ["a","b"] or [{ group, items }]
    const rawFeatures = prod.features || prod.attributes?.features;
    const featureGroups = Array.isArray(rawFeatures) && rawFeatures.length
      ? typeof rawFeatures[0] === "string"
        ? [["Features", rawFeatures]]
        : rawFeatures
          .map((g) => [g.group || g.title || g.name || "Features", g.items || g.features || []])
          .filter(([, items]) => items.length)
      : [];

    const price = Number(prod.priceToCustomer || prod.price || 0) || null;
    const mrp = null;

    const rawProductImages = Array.isArray(prod.images) && prod.images.length
      ? prod.images.filter(Boolean)
      : prod.imageUrl
        ? [prod.imageUrl]
        : prod.image
          ? [prod.image]
          : [];
    const resolvedProductImages = [...new Set(rawProductImages.map(getProductImgSrc).filter(Boolean))];

    return {
      ...prod,
      id: prod._id || prod.id,
      category: catCode.includes("bike")
        ? "bike"
        : catCode.includes("white")
          ? "white-goods"
          : "car",
      brand: prod.brandId?.name || prod.brand?.name || (typeof prod.brand === "string" ? prod.brand : "") || "",
      price,
      lo: price,
      hi: mrp,
      mrp,
      indexNo: prod.indexNo || prod.sku || "",
      basicPrice: prod.basicPrice,
      cgstAmount: prod.cgstAmount || 0,
      sgstAmount: prod.sgstAmount || 0,
      csdProfitAmount: prod.csdProfitAmount || 0,
      tcsAmount: prod.tcsAmount || 0,
      priceToCustomer: price,
      dealerRefName: prod.dealerRefName || "",
      priceListRef: prod.priceListRef || "",
      image: resolvedProductImages[0] || getProductImgSrc(prod.imageUrl || prod.image) || "",
      images: resolvedProductImages,
      colors: colorsList,
      colorObjs,
      featureGroups,
      engine: prod.engineCapacity
        ? `${prod.engineCapacity} cc`
        : prod.attributes?.engine || prod.engine || "",
      fuel: prod.fuelType
        ? [prod.fuelType]
        : prod.attributes?.fuel
          ? [prod.attributes.fuel]
          : Array.isArray(prod.fuel)
            ? prod.fuel
            : prod.fuel
              ? [prod.fuel]
              : [],
      trans: prod.attributes?.transmission || prod.trans || "",
      power: prod.attributes?.power || prod.power || "",
      mileage: prod.attributes?.mileage || prod.mileage || "",
      boot: prod.attributes?.boot || prod.boot || "",
      airbags: prod.attributes?.airbags || prod.airbags || "",
      type: prod.variant || prod.attributes?.type || prod.type || "",
      brakes: prod.attributes?.brakes || prod.brakes || "",
      rating: Number(prod.rating) || null,
      reviews: Number(prod.reviews) || null,
      sku: prod.indexNo || prod.sku || "",
    };
  }, [rawProduct]);

  const [fuel, setFuel] = useState("");
  const [drive, setDrive] = useState("");
  const [main, setMain] = useState(0);
  const [tab, setTab] = useState("overview");
  const [zoom, setZoom] = useState(null);
  const [copied, setCopied] = useState(false);

  // Modals state
  const [dealerModalOpen, setDealerModalOpen] = useState(false);
  const [urcModalOpen, setUrcModalOpen] = useState(false);
  const [eligibilityModalOpen, setEligibilityModalOpen] = useState(false);
  const [eligibilityResult, setEligibilityResult] = useState(null);
  const [checkoutErrors, setCheckoutErrors] = useState({});

  // Cascading reset handlers strictly following Phase 5-8 rules:
  // 1. State change resets Dealer, Depot, URC, PriceZone, and state price
  const handleStateChange = (stateName) => {
    setSelectedState(stateName);
    setSelectedDealerId("");
    setSelectedDepotId("");
    setSelectedUrcId("");
    setSelectedZoneId("");
    setCheckoutErrors((prev) => ({
      ...prev,
      state: null,
      dealer: null,
      depot: null,
      urc: null,
      price: null,
    }));
  };

  // 2. Dealer change resets Depot and URC
  const handleDealerChange = (dealerId) => {
    setSelectedDealerId(dealerId);
    setSelectedDepotId("");
    setSelectedUrcId("");
    setSelectedZoneId("");
    setCheckoutErrors((prev) => ({
      ...prev,
      dealer: null,
      depot: null,
      urc: null,
    }));
  };

  // 3. Depot change resets URC and maps internal priceZoneId
  const handleDepotChange = (depotId) => {
    setSelectedDepotId(depotId);
    setSelectedUrcId("");
    const dep = availableDepots.find((d) => String(d._id) === String(depotId));
    if (dep?.priceZoneId) {
      setSelectedZoneId(
        typeof dep.priceZoneId === "object"
          ? dep.priceZoneId._id
          : dep.priceZoneId,
      );
    }
    setCheckoutErrors((prev) => ({
      ...prev,
      depot: null,
      urc: null,
    }));
  };

  // 4. URC change
  const handleUrcChange = (urcId) => {
    setSelectedUrcId(urcId);
    setCheckoutErrors((prev) => ({
      ...prev,
      urc: null,
    }));
  };

  useEffect(() => {
    if (p) {
      setColor(p.colors?.[0] || "");
      setFuel(p.fuel?.[0] || "");
      setDrive(p.trans ? p.trans.split(" / ")[0] : "");
      document.title = `${p.name} - CSD AFD Online Portal`;
    }
  }, [p]);

  // Current entity objects resolved strictly against backend option sets
  const currentDepot = useMemo(() => {
    return (
      availableDepots.find((d) => String(d._id) === String(selectedDepotId)) ||
      null
    );
  }, [availableDepots, selectedDepotId]);

  const currentDealer = useMemo(() => {
    return (
      availableDealers.find(
        (d) => String(d._id) === String(selectedDealerId),
      ) || null
    );
  }, [availableDealers, selectedDealerId]);

  const currentUrc = useMemo(() => {
    return (
      availableUrcs.find((u) => String(u._id) === String(selectedUrcId)) || null
    );
  }, [availableUrcs, selectedUrcId]);

  // Internal priceZone mapping (derived from depot's priceZoneId, or first matching zone for state)
  const currentZone = useMemo(() => {
    if (currentDepot?.priceZoneId) {
      if (typeof currentDepot.priceZoneId === "object") return currentDepot.priceZoneId;
      return { _id: currentDepot.priceZoneId, name: selectedState };
    }
    const stateObj = availableStates.find(
      (s) => (s.state || s) === selectedState,
    );
    if (stateObj?.priceZones?.length) {
      return stateObj.priceZones[0];
    }
    return null;
  }, [currentDepot, availableStates, selectedState]);

  const colorImages = useMemo(() => {
    const target = (color || "").trim().toLowerCase();
    return (p?.colorObjs || []).find((c) => (c.name || "").trim().toLowerCase() === target)?.images || [];
  }, [p, color]);
  const imgs = useGallery(p, colorImages);

  useEffect(() => {
    setMain(0); // colour changed -> start from its first photo
  }, [color]);

  const similar = useMemo(
    () =>
      p && all.length
        ? all.filter((x) => x.id !== String(p.id) && x.category === p.category).slice(0, 4)
        : [],
    [all, p],
  );

  if (err)
    return (
      <UnavailableState
        title={isHindi ? "उत्पाद उपलब्ध नहीं है" : "Product not available"}
        text={isHindi ? "हम सर्वर से यह उत्पाद लोड नहीं कर सके। कृपया पुनः प्रयास करें।" : "We could not load this product from the server. Please try again."}
        onRetry={load}
      />
    );
  if (loadingProduct) return <Loader label={isHindi ? "उत्पाद लोड हो रहा है" : "Loading product"} onRetry={load} />;
  if (!p)
    return (
      <EmptyState
        title={isHindi ? "उत्पाद नहीं मिला" : "Product not found"}
        text={isHindi ? "यह उत्पाद उपलब्ध नहीं है।" : "This product is not available."}
        action={
          <Link className="btn" to="/products">
            {t('public.catalog.allProducts')}
          </Link>
        }
      />
    );

  const skuNumber = p?.sku || p?.indexNo || (isHindi ? "उपलब्ध नहीं" : "Not available");
  const mfgCode = p?.mfrCode || p?.mfgCode || p?.firmCode || (isHindi ? "उपलब्ध नहीं" : "Not available");

  const car = p.category === "car",
    bike = p.category === "bike",
    appl = p.category === "white-goods";
  const w = wish.includes(p.id),
    c = cmp.includes(p.id);
  const gallery = imgs.length ? imgs : (p.image ? [p.image] : []);

  const highlights = (
    car
      ? [
        [Cog, isHindi ? "इंजन" : "Engine", val(p.engine)],
        [Zap, isHindi ? "पावर" : "Power", val(p.power)],
        [Gauge, isHindi ? "माइलेज" : "Mileage", val(p.mileage)],
        [Fuel, isHindi ? "ईंधन" : "Fuel", val(p.fuel)],
        [Package, isHindi ? "बूट स्पेस" : "Boot space", val(p.boot)],
        [ShieldCheck, isHindi ? "एयरबैग" : "Airbags", val(p.airbags)],
        [Cpu, isHindi ? "ट्रांसमिशन" : "Transmission", val(p.trans)],
        [Armchair, isHindi ? "बॉडी प्रकार" : "Body type", val(p.type)],
      ]
      : bike
        ? [
          [Cog, isHindi ? "इंजन" : "Engine", val(p.engine)],
          [Zap, isHindi ? "पावर" : "Power", val(p.power)],
          [Gauge, isHindi ? "माइलेज" : "Mileage", val(p.mileage)],
          [Fuel, isHindi ? "ईंधन" : "Fuel", val(p.fuel)],
          [Disc3, isHindi ? "ब्रेक" : "Brakes", val(p.brakes)],
          [Armchair, isHindi ? "प्रकार" : "Type", val(p.type)],
        ]
        : [
          [Armchair, isHindi ? "प्रकार" : "Type", val(p.type)],
          [
            BadgePercent,
            isHindi ? "छूट" : "Discount",
            p.discount ? `${p.discount}% ${isHindi ? "छूट" : "off"}` : null,
          ],
          [CircleDollarSign, "MRP", isAuthenticated && p.mrp ? inr(p.mrp) : null],
          [BadgeCheck, isHindi ? "ब्रांड" : "Brand", p.brand],
        ]
  ).filter((h) => h[2]);

  const specGroups = car
    ? [
      [
        isHindi ? "सामान्य" : "General",
        [
          [isHindi ? "सीएसडी इंडेक्स / SKU" : "CSD Index / SKU", skuNumber],
          [isHindi ? "निर्माता कोड" : "Manufacturer Code", mfgCode],
          [isHindi ? "ब्रांड" : "Brand", p.brand],
          [isHindi ? "बॉडी प्रकार" : "Body type", p.type],
          [isHindi ? "ट्रांसमिशन" : "Transmission", p.trans],
          [isHindi ? "ईंधन प्रकार" : "Fuel type", val(p.fuel)],
          [isHindi ? "रंग" : "Colours", val(p.colors)],
        ],
      ],
      [
        isHindi ? "इंजन एवं प्रदर्शन" : "Engine & performance",
        [
          [isHindi ? "इंजन" : "Engine", p.engine],
          [isHindi ? "अधिकतम पावर" : "Max power", p.power],
          [isHindi ? "माइलेज (ARAI)" : "Mileage (ARAI)", p.mileage],
        ],
      ],
      [
        isHindi ? "आयाम एवं सुरक्षा" : "Dimensions & safety",
        [
          [isHindi ? "बूट स्पेस" : "Boot space", p.boot],
          [isHindi ? "एयरबैग" : "Airbags", p.airbags],
        ],
      ],
    ]
    : bike
      ? [
        [
          isHindi ? "सामान्य" : "General",
          [
            [isHindi ? "सीएसडी इंडेक्स / SKU" : "CSD Index / SKU", skuNumber],
            [isHindi ? "निर्माता कोड" : "Manufacturer Code", mfgCode],
            [isHindi ? "ब्रांड" : "Brand", p.brand],
            [isHindi ? "प्रकार" : "Type", p.type],
            [isHindi ? "ईंधन प्रकार" : "Fuel type", val(p.fuel)],
            [isHindi ? "रंग" : "Colours", val(p.colors)],
          ],
        ],
        [
          isHindi ? "इंजन एवं प्रदर्शन" : "Engine & performance",
          [
            [isHindi ? "इंजन" : "Engine", p.engine],
            [isHindi ? "अधिकतम पावर" : "Max power", p.power],
            [isHindi ? "माइलेज" : "Mileage", p.mileage],
          ],
        ],
        [isHindi ? "चेसिस" : "Chassis", [[isHindi ? "ब्रेक (फ्रंट / रियर)" : "Brakes (front / rear)", p.brakes]]],
      ]
      : [
        [
          isHindi ? "सामान्य" : "General",
          [
            [isHindi ? "सीएसडी इंडेक्स / SKU" : "CSD Index / SKU", skuNumber],
            [isHindi ? "निर्माता कोड" : "Manufacturer Code", mfgCode],
            [isHindi ? "ब्रांड" : "Brand", p.brand],
            [isHindi ? "प्रकार" : "Type", p.type],
          ],
        ],
        [
          isHindi ? "मूल्य विवरण" : "Pricing",
          [
            [isHindi ? "ऑफ़र मूल्य" : "Offer price", isAuthenticated ? inr(p.lo) : (isHindi ? "देखने के लिए लॉगिन करें" : "Login to view")],
            ["MRP", isAuthenticated ? (p.mrp ? inr(p.mrp) : null) : (isHindi ? "देखने के लिए लॉगिन करें" : "Login to view")],
            [isHindi ? "आपकी बचत" : "You save", isAuthenticated && p.mrp && p.lo != null && p.mrp > p.lo ? inr(p.mrp - p.lo) : null],
          ],
        ],
      ];

  const about = [
    p.name,
    p.brand && (isHindi ? `(${p.brand})` : `from ${p.brand}`),
    !isAuthenticated
      ? (isHindi ? "रियायती मूल्य देखने के लिए लॉगिन करें।" : "Log in to view the concessional price.")
      : p.price != null
        ? (isHindi
          ? `सीएसडी एएफडी पोर्टल पर रियायती मूल्य ${inr(p.price)} पर उपलब्ध (एक्स-शोरूम, सप्लाई ऑर्डर की शर्तों के अधीन)।`
          : `Available on the CSD AFD portal at concessional price ${inr(p.price)} (ex-showroom, subject to supply order terms).`)
        : (isHindi ? "अभी मूल्य उपलब्ध नहीं है।" : "Price is not available right now."),
  ]
    .filter(Boolean)
    .join(" ");

  const tabs = [
    ["overview", isHindi ? "अवलोकन" : "Overview"],
    ["specs", isHindi ? "विनिर्देश" : "Specifications"],
    ...(p.featureGroups?.length ? [["features", isHindi ? "विशेषताएं" : "Features"]] : []),
  ];
  const copy = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleCheckoutClick = async () => {
    if (!isAuthenticated) {
      navigate(
        `/login?redirect=${encodeURIComponent(`/products/${id}`)}&reason=auth-required`,
      );
      return;
    }

    if (isPendingApproval) {
      alert(
        "Your account is pending admin approval. You can view products, but demand generation will be available after your account is approved by the administrator.",
      );
      return;
    }

    const errs = {};
    if (p.colors?.length > 0 && !color) errs.color = "Please select Color";
    if (!selectedState) errs.state = "Please select State";
    if (!selectedDealerId) {
      errs.dealer =
        availableDealers.length === 0
          ? `No authorized dealer available in ${selectedState || "the selected state"}.`
          : "Please select Dealer";
    }
    if (!selectedDepotId) {
      errs.depot =
        availableDepots.length === 0
          ? `No depots available for ${selectedState || "the selected state"}.`
          : "Please select Depot";
    }
    if (!selectedUrcId) {
      errs.urc =
        availableUrcs.length === 0
          ? "No URC available for the selected depot."
          : "Please select URC";
    }
    if (selectedState && !statePricing) {
      errs.price = "State price is not available for this product.";
    }

    if (Object.keys(errs).length > 0) {
      setCheckoutErrors(errs);
      return;
    }
    setCheckoutErrors({});

    try {
      const res = await checkEligibilityMutation({
        productId: p._id || p.id,
        quantity: 1,
      }).unwrap();

      setEligibilityResult(res);
      setEligibilityModalOpen(true);
    } catch (apiErr) {
      setEligibilityResult({
        eligible: false,
        reason:
          apiErr?.data?.message ||
          "Eligibility check failed on server. Please ensure your beneficiary profile is verified.",
      });
      setEligibilityModalOpen(true);
    }
  };

  const handleContinueToCheckout = () => {
    setEligibilityModalOpen(false);

    if (eligibilityResult && eligibilityResult.eligible === false) {
      alert(
        `Cannot proceed: ${eligibilityResult.reason || "You are not eligible to purchase this product under CSD AFD rules."}`,
      );
      return;
    }

    const checkoutData = {
      productId: p._id || p.id,
      productName: p.name,
      sku: skuNumber,
      manufacturerCode: mfgCode,
      productImage: gallery[0] || p.image,
      category: p.category,
      brand: p.brand,
      oemId: p.oemId?._id || p.oemId || p.brandId?.oemId,
      selectedColor: color || p.colors?.[0] || "",
      selectedState: selectedState,
      state: selectedState,
      priceZoneId:
        currentDepot?.priceZoneId?._id ||
        currentDepot?.priceZoneId ||
        currentZone?._id ||
        selectedZoneId,
      selectedZone: currentZone?.name || selectedState,
      priceZone: currentZone?.name || selectedState,
      dealerId: currentDealer?._id || selectedDealerId,
      selectedDealer: currentDealer?.name || "",
      depotId: currentDepot?._id || selectedDepotId,
      selectedDepot: currentDepot?.name || "",
      urcId: currentUrc?._id || selectedUrcId,
      selectedUrc: currentUrc?.name || "",
      productPrice: statePricing?.unitPrice || statePricing?.totalAmount || 0,
      basicPrice: statePricing?.basicPrice ?? p.basicPrice,
      cgstAmount: statePricing?.cgstAmount ?? 0,
      sgstAmount: statePricing?.sgstAmount ?? 0,
      taxAmount: statePricing?.taxAmount || 0,
      taxPercent: statePricing?.taxPercent || 0,
      csdProfitAmount: statePricing?.csdProfitAmount ?? (p.csdProfitAmount || 0),
      tcsAmount: statePricing?.tcsAmount ?? (p.tcsAmount || 0),
      priceToCustomer: statePricing?.unitPrice || statePricing?.totalAmount,
      quantity: 1,
      taxClass: p.taxClass || "",
    };

    sessionStorage.setItem(
      "csd_checkout_product",
      JSON.stringify(checkoutData),
    );
    navigate("/checkout", { state: { productData: checkoutData } });
  };

  return (
    <div className="wrap pdp">
      <nav className="bc" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link to="/">{t('common.home')}</Link>
            <ChevronRight size={14} aria-hidden />
          </li>
          <li>
            <Link to={`/products?cat=${p.category}`}>
              {CAT_PLURAL[p.category]}
            </Link>
            <ChevronRight size={14} aria-hidden />
          </li>
          <li>
            <Link to={`/search?q=${encodeURIComponent(p.brand)}`}>
              {p.brand}
            </Link>
            <ChevronRight size={14} aria-hidden />
          </li>
          <li>
            <span aria-current="page">{p.name}</span>
          </li>
        </ol>
      </nav>

      <div className="pdp-top">
        {/* ---------- gallery ---------- */}
        <ProductGallery
          p={p}
          gallery={gallery}
          main={main}
          setMain={setMain}
          zoom={zoom}
          setZoom={setZoom}
          onImgError={onImgError}
          CAT_LABEL={CAT_LABEL}
          appl={appl}
          w={w}
          toggleWish={toggleWish}
        />

        {/* ---------- buy box (Step 6, Fig. 6) ---------- */}
        <section className="buybox" aria-labelledby="pn">
          <div className="pdp-eyebrow-row">
            <p className="eyebrow pdp-eyebrow-text">
              {p.brand} · {p.type}
            </p>
            <span className="badge pdp-eyebrow-sku-badge">
              SKU: {skuNumber} · Mfr Code: {mfgCode}
            </span>
          </div>

          <h1 id="pn" className="pdp-title-heading">
            {p.name}
          </h1>
          {/* <div className="rate-row">
            <Stars v={p.rating} />
            <span className="muted small">{p.reviews?.toLocaleString("en-IN") || 0} reviews</span>
            <span className="pill ok"><Check size={13} aria-hidden /> Available on CSD</span>
          </div> */}

          {/* CSD Beneficiary Procurement Selection Form matching Fig. 6 */}
          <div className="pdp-spec-box">
            <div className="pdp-spec-box-header">
              <div className="pdp-spec-header-top">
                <span className="pdp-spec-header-title">
                  {isHindi ? "सीएसडी एएफडी मांग विनिर्देश" : "CSD AFD DEMAND SPECIFICATIONS"}
                </span>
              
              </div>
              <p className="micro muted pdp-spec-desc-text">
                {isHindi
                  ? "उत्पाद का अतिरिक्त विवरण: स्वीकृत रक्षा रियायती आवंटन मॉडल।"
                  : "Additional Description of Product: Approved defence concessional allocation model."}
              </p>
            </div>

            <ProductBuyBox
              p={p}
              id={id}
              isAuthenticated={isAuthenticated}
              isPendingApproval={isPendingApproval}
              color={color}
              setColor={setColor}
              checkoutErrors={checkoutErrors}
              availableStates={availableStates}
              selectedState={selectedState}
              handleStateChange={handleStateChange}
              availableDealers={availableDealers}
              selectedDealerId={selectedDealerId}
              handleDealerChange={handleDealerChange}
              loadingDealers={loadingDealers}
              currentDealer={currentDealer}
              setDealerModalOpen={setDealerModalOpen}
              availableDepots={availableDepots}
              selectedDepotId={selectedDepotId}
              handleDepotChange={handleDepotChange}
              loadingDepots={loadingDepots}
              availableUrcs={availableUrcs}
              selectedUrcId={selectedUrcId}
              handleUrcChange={handleUrcChange}
              loadingUrcs={loadingUrcs}
              currentUrc={currentUrc}
              setUrcModalOpen={setUrcModalOpen}
              loadingStatePrice={loadingStatePrice}
              fetchingStatePrice={fetchingStatePrice}
              statePricing={statePricing}
              checkingEligibility={checkingEligibility}
              handleCheckoutClick={handleCheckoutClick}
            />
          </div>

          {/* <div className="sub-row ">
          
          </div> */}

        
        </section>
      </div>

      {/* ---------- Modals ---------- */}
      <DealerDetailsModal
        isOpen={dealerModalOpen}
        onClose={() => setDealerModalOpen(false)}
        dealer={currentDealer}
      />

      <URCDetailsModal
        isOpen={urcModalOpen}
        onClose={() => setUrcModalOpen(false)}
        urc={currentUrc}
      />

      <EligibilityModal
        isOpen={eligibilityModalOpen}
        onClose={() => setEligibilityModalOpen(false)}
        onContinue={handleContinueToCheckout}
        eligibilityResult={eligibilityResult}
        product={p}
      />

      {/* ---------- tabs ---------- */}
      <ProductTabs
        tab={tab}
        setTab={setTab}
        tabs={tabs}
        p={p}
        about={about}
        highlights={highlights}
        getColorClass={getColorClass}
        specGroups={specGroups}
        val={val}
      />

      {similar.length > 0 && (
        <section aria-labelledby="sim">
          <div className="sec-h">
            <h2 id="sim">{isHindi ? "समान उत्पाद" : `Similar ${CAT_PLURAL[p.category].toLowerCase()}`}</h2>
            <Link className="more" to={`/products?cat=${p.category}`}>
              {t('common.viewAll')} <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <div className="pgrid">
            {/* {} */}
            {similar.map((x) => (
              <ProductCard key={x.id} p={x} />
            ))}
          </div>
        </section>
      )}

      <div className="mbar">
        <div>
          <small>{appl ? (isHindi ? "मूल्य" : "Price") : (isHindi ? "शुरुआती मूल्य" : "Starting at")}</small>
          <strong>{isAuthenticated ? priceFrom(p) : t('public.catalog.loginToSeePrice')}</strong>
        </div>
        <button
          className={`btn ${!isAuthenticated ? "btn-disabled-login" : ""}`}
          onClick={() => {
            if (!isAuthenticated) {
              navigate(
                `/login?redirect=${encodeURIComponent(`/products/${id}`)}&reason=auth-required`,
              );
            } else {
              addCart(p);
            }
          }}
          disabled={!isAuthenticated}
          title={!isAuthenticated ? (isHindi ? "आगे बढ़ने के लिए कृपया लॉगिन करें" : "Please log in to proceed") : undefined}
        >
          {!isAuthenticated ? (
            <Lock size={16} aria-hidden />
          ) : (
            <ShoppingCart size={16} aria-hidden />
          )}
          {!isAuthenticated ? (isHindi ? "चेकआउट के लिए लॉगिन करें" : "Login to checkout") : t('public.catalog.addToCart')}
        </button>
      </div>
    </div>
  );
}
