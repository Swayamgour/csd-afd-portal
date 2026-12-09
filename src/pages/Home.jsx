import { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, ArrowRight, Headset, Info, Car, Bike, Refrigerator, CircleCheck, Phone, FileText } from "lucide-react";
import Catalog from "../components/Catalog.jsx";
import { UnavailableState, InlineNote } from "../components/common/States.jsx";
import { useStoreProducts } from "../hooks/useStoreProducts.js";
import { useGetBannersQuery, useGetContentQuery } from "../redux/api/adminApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import { normalizeRole } from "../permissions/roles.js";
import "../styles/home-notice.css";
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from "../i18n/index.js";

// Category tiles: only labels/icons live here (UI). Counts and images come from the server data.
const CATEGORY_TILES = [
  { key: "car", groupKey: "public.home.automobiles", labelKey: "public.home.cars", to: "/products?cat=car", cls: "car", Icon: Car, image: '/assets/maruti1.png' },
  { key: "bike", groupKey: "public.home.automobiles", labelKey: "public.home.bikes", to: "/products?cat=bike", cls: "bike", Icon: Bike, image: '/assets/bullet1.png' },
  { key: "white-goods", groupKey: "public.home.homeLiving", labelKey: "public.home.appliances", to: "/products?cat=white-goods", cls: "app", Icon: Refrigerator, image: '/assets/white_goods1.png' },
];

const HIDDEN_STATUS = ["DRAFT", "ARCHIVED", "INACTIVE", "EXPIRED"];

/** Link for internal paths, <a> for full URLs, plain <div> when the notice has no link. */
function NoticeLink({ to, className, children }) {
  if (!to) return <div className={className}>{children}</div>;
  if (/^https?:\/\//i.test(to))
    return <a href={to} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  return <Link to={to} className={className}>{children}</Link>;
}

export const Shop = ({ to = "/products", children }) => {
  const { t } = useTranslation();
  return (
    <Link to={to} className="shop">
      {children || t("public.home.shopNow")}
      <span>
        <ArrowUpRight size={18} aria-hidden />
      </span>
    </Link>
  );
};

export default function Home() {
  const [cat, setCat] = useState("all");
  const { t, tField } = useTranslation();
  const { isAuthenticated, role, roleHome, user } = useAuth();
  const navigate = useNavigate();

  // Shared request: Catalog below, Header search and Cart use the SAME cached call.
  const { products: allProducts, isLoading: productsLoading, isError: productsError, refetch } = useStoreProducts();

  // If a departmental officer (Depot, Dealer, CSD HO, URC, Admin) visits the home page, redirect to their operations dashboard
  useEffect(() => {
    if (isAuthenticated) {
      const canonicalRole = normalizeRole(role || user?.role);
      if (canonicalRole && canonicalRole !== "beneficiary") {
        navigate(roleHome || "/depot/dashboard", { replace: true });
      }
    }
  }, [isAuthenticated, role, roleHome, user, navigate]);

  // Category tiles built from real data (count + first available image); empty categories are not shown

  const cats = useMemo(
    () =>
      CATEGORY_TILES.map((t) => {
        const inCat = allProducts.filter((p) => p.category === t.key);
        return { ...t, count: inCat.length, img: inCat.find((p) => p.image)?.image || "" };
      }).filter((t) => t.count > 0),
    [allProducts],
  );

  // Hero banners (logged-out only) - server only, no default images
  const { data: heroData, isLoading: heroLoading } = useGetBannersQuery(
    { position: "home_hero" },
    { skip: isAuthenticated },
  );
  const heroBanners = Array.isArray(heroData) ? heroData.filter((b) => b?.imageUrl) : [];

  // News & notices from the server
  const { data: content, isLoading: newsLoading, isError: newsError, refetch: refetchNews } =
    useGetContentQuery({ type: "CIRCULAR" });
  const notices = useMemo(
    () =>
      (Array.isArray(content) ? content : [])
        .filter((c) => !HIDDEN_STATUS.includes(String(c.status || "").toUpperCase()))
        .sort(
          (a, b) =>
            new Date(b.publishAt || b.createdAt || 0) - new Date(a.publishAt || a.createdAt || 0),
        )
        .map((c, i) => ({
          id: c._id || c.id || i,
          tag: c.position || c.type || "Notice",
          title: tField(c.title),
          summary: tField(c.summary),
          to: c.url || c.link || "",
        }))
        .filter((n) => n.title),
    [content, tField],
  );
  const featured = notices[0];
  const otherNotices = notices.slice(1, 5);

  return (
    <div className="home">
      {!isAuthenticated &&
        (<section className="hero" aria-labelledby="h1">
          {/* Background Image Slider (server banners only) */}
          {heroBanners.length > 0 && (
            <div className="hero-slider">
              {heroBanners.map((slide, idx) => {
                const isSingle = heroBanners.length === 1;
                const duration = Math.max(heroBanners.length * 5, 10);
                return (
                  <img
                    key={slide._id || slide.id || idx}
                    src={slide.imageUrl}
                    alt={slide.name || `Hero Banner ${idx + 1}`}
                    className={
 isSingle
 ? "hero-single-slide"
 : `hero-slide-duration-${Math.min(30, Math.max(10, Math.round(duration / 5) * 5))} hero-slide-delay-${Math.min(5, idx)}`
 }
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Dark overlay */}
          <div className="hero-overlay"></div>

          {/* Content above slider */}
          <div className="hero-content">
            <h1 id="h1">
              {t("public.home.heroLine1")}
              <br />
              {t("public.home.heroLine2")}
            </h1>

            <Shop to="/products?cat=car" />
          </div>
        </section>)
      }

      <div className="wrap">
        <section aria-labelledby="cats">
          <div className="sec-h">
            <h2 id="cats">{t("public.home.availableProducts")}</h2>
          </div>

          {productsError ? (
            <UnavailableState
              title={t("public.home.productsUnavailable")}
              text={t("public.home.productsUnavailableText")}
              onRetry={refetch}
            />
          ) : productsLoading ? (
            <Loader label={t("public.home.loadingCategories")} onRetry={refetch} />
          ) : cats.length === 0 ? (
            <InlineNote>{t("public.home.noProductsNow")}</InlineNote>
          ) : (
            <ul className="grid3 cats">
              {cats.map((tile, i) => (
                <li key={tile.key} className={i === 2 ? "wide2" : ""}>
                  <Link className={`cat ${tile.cls}`} to={tile.to}>
                    <small>{t(tile.groupKey)}</small>
                    <strong>{t(tile.labelKey)}</strong>
                    <span className="cta">
                      {t("public.home.explore")} <ArrowUpRight size={15} aria-hidden />
                    </span>
                    {tile.image && <img src={tile.image} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = "none")} />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="shop" aria-labelledby="shop-h" className="shop-sec">
          <div className="sec-h">
            <h2 id="shop-h">{t("public.home.exploreRange")}</h2>
            <Link to={cat === "all" ? "/products?cat=all" : `/products?cat=${cat}`} className="more">
              {t("public.home.viewAll")} <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
          <Catalog
            cat={cat}
            onCat={setCat}
            embedded
            allowAll
            title={
              {
                all: t("public.home.allProducts"),
                car: t("public.home.cars"),
                bike: t("public.home.bikes"),
                "white-goods": t("public.home.appliances"),
              }[cat]
            }
          />
        </section>

        {/* ===================== NEWS & NOTICES ===================== */}
        <section aria-labelledby="news" className="news">
          {/* <div className="sec-h">
            <h2 id="news">News &amp; notices</h2>
          </div> */}

          {/* {newsLoading && <Loader label="Loading notices" />}
          {newsError && !newsLoading && (
            <UnavailableState
              title="Notices not available"
              text="We could not load news and notices right now."
              onRetry={refetchNews}
            />
          )}
          {!newsLoading && !newsError && notices.length === 0 && (
            <InlineNote>No news or notices have been published yet.</InlineNote>
          )} */}

          <div className="news-grid">
            {/* Featured story (latest published notice) */}
            {featured && (
              <NoticeLink to={featured.to} className="news-feature">
                <div className="news-feature-body">
                  <span className="news-chip light">{featured.tag}</span>
                  <h3>{featured.title}</h3>
                  {featured.summary && <p>{featured.summary}</p>}
                  {featured.to && (
                    <span className="news-more">
                      {t("public.home.readMore")} <ArrowRight size={16} aria-hidden />
                    </span>
                  )}
                </div>
              </NoticeLink>
            )}

            {/* Other notices */}
            {otherNotices.length > 0 && (
              <ul className="news-list">
                {otherNotices.map((n) => (
                  <li key={n.id}>
                    <NoticeLink to={n.to} className="news-item">
                      <span className="news-ic" aria-hidden>
                        <FileText size={20} />
                      </span>
                      <span className="news-txt">
                        <span className="news-chip">{n.tag}</span>
                        <strong>{n.title}</strong>
                        {n.summary && <span className="news-sub">{n.summary}</span>}
                      </span>
                      {n.to && <ArrowRight className="news-go" size={18} aria-hidden />}
                    </NoticeLink>
                  </li>
                ))}
              </ul>
            )}

            {/* Help + notes */}
            <div className="news-cards">
              <article className="news-help">
                <span className="news-help-ic" aria-hidden>
                  <Headset size={26} />
                </span>
                <div>
                  <h3>{t("public.home.smartCardHelpdesk")}</h3>
                  <p>{t("public.home.helpdeskDesc")}</p>
                  <div className="row">
                    <Link to="/info/help-desk" className="btn light">
                      <Headset size={16} aria-hidden /> {t("public.home.helpDeskBtn")}
                    </Link>
                    <Link to="/info/contact" className="btn ghost-l">
                      <Phone size={16} aria-hidden /> {t("public.home.contactUsBtn")}
                    </Link>
                  </div>

                  <ul className="help-lines">
                    <li>
                      <span className="hl-ic" aria-hidden><Headset size={18} /></span>
                      <div>
                        <small>{t("public.home.afdHelpDesk")}</small>
                        <a href="tel:01204768100">0120-4768100</a>
                        <em>{t("public.home.hoursMonSun")}</em>
                      </div>
                    </li>
                    <li>
                      <span className="hl-ic" aria-hidden><Phone size={18} /></span>
                      <div>
                        <small>{t("public.home.scplHelpdesk")}</small>
                        <a href="tel:01204699923">0120-4699923</a>
                        <em>
                          WhatsApp: <a href="https://wa.me/919582250281" target="_blank" rel="noopener noreferrer">9582250281</a>
                          {" "}{t("public.home.whatsappDesc")}
                        </em>
                      </div>
                    </li>
                    <li>
                      <span className="hl-ic" aria-hidden><Info size={18} /></span>
                      <div>
                        <small>{t("public.home.csDteHelpline")}</small>
                        <a href="tel:01126181892">011-26181892</a>
                        <em>{t("public.home.policyDesc")}</em>
                      </div>
                    </li>
                  </ul>

                  <div className="help-alert">
                    <CircleCheck size={18} aria-hidden />
                    <span>
                      {t("public.home.freeAlert")}{" "}
                      <a href="mailto:afd.ddgcs@csdindia.gov.in">afd.ddgcs@csdindia.gov.in</a>.
                    </span>
                  </div>
                </div>
              </article>

              <article className="news-note">
                <div className="news-note-head">
                  <span className="news-ic amber" aria-hidden>
                    <Info size={20} />
                  </span>
                  <h3>{t("public.home.pleaseNote")}</h3>
                </div>
                <ul>
                  <li>
                    <CircleCheck size={18} aria-hidden />
                    <span>{t("public.home.note1")}</span>
                  </li>
                  <li>
                    <CircleCheck size={18} aria-hidden />
                    <span>{t("public.home.note2")}</span>
                  </li>
                  <li>
                    <CircleCheck size={18} aria-hidden />
                    <span>{t("public.home.note3")}</span>
                  </li>

                </ul>

                {/* ---- Important notice for CSD beneficiaries ---- */}
                <div className="notice-block">
                  <h4 className="notice-title">{t("public.home.importantNoticeTitle")}</h4>

                  <p>{t("public.home.smsOtpNotice")}</p>

                  <a
                    className="notice-link"
                    href="https://afd.csdindia.gov.in/wp-content/uploads/media/2025/09/Advisory_for_GST_Slab_Revision_on_AFD_Portal.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={16} aria-hidden />
                    {t("public.home.gstAdvisoryLink")}
                  </a>

                  <p>{t("public.home.noDuplicatePayNotice")}</p>

                  <p>
                    {t("public.home.browserTroubleNotice")}{" "}
                    <a href="mailto:afdcsdindiahelp@zohomail.in">afdcsdindiahelp@zohomail.in</a>{" "}
                    / <a href="tel:01204768100">0120-4768100</a>.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
