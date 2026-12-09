import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, Heart, User, Menu, X, ShieldCheck, Phone, Bell } from "lucide-react";
import { useGetNotificationsQuery } from "../redux/api/notificationApi.js";
import { useStore } from "../context/Store.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import SearchBox from "./SearchBox.jsx";
import FontSizeResizer from "./common/FontSizeResizer.jsx";
import LanguageSwitcher from "./common/LanguageSwitcher.jsx";
import { normalizeRole } from "../permissions/roles.js";
import { useTranslation } from "../i18n/index.js";

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/forgot-username",
  "/reset-password",
  "/unauthorized",
  "/session-expired",
];

const nav = [
  ["/", "common.nav.home"],
  ["/products?cat=car", "common.nav.cars"],
  ["/products?cat=bike", "common.nav.bikes"],
  ["/products?cat=white-goods", "common.nav.appliances"],
  ["/demands", "common.nav.demands"],
  ["/info/contact", "common.nav.contact"],
];
import { useGetBannersQuery } from "../redux/api/adminApi.js";

export default function Header() {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  const loc = useLocation(),
    { cart } = useStore();
  const { isAuthenticated, user, roleHome, role } = useAuth();
  // Logos come from the server banners only (nothing hard-coded)
  const { data: dynamicBanners } = useGetBannersQuery({ position: 'forces_header' });

  const { data: notificationsResp } = useGetNotificationsQuery(undefined, { skip: !isAuthenticated });
  const notifItems = Array.isArray(notificationsResp?.items) ? notificationsResp.items : [];
  const unreadCount = notificationsResp?.unread || notifItems.filter(n => !n.read && !n.isRead).length;

  const forcesList = Array.isArray(dynamicBanners) ? dynamicBanners.filter(b => b?.imageUrl) : [];

  // Pre-login screens (sign in, register, password/username recovery, session pages):
  // hide search, wishlist/cart and the storefront menu, same as /login.
  const isAuthPage = AUTH_PATHS.includes(loc.pathname);

  const cur = loc.pathname + loc.search;
  const isActive = (to) =>
    to === "/"
      ? loc.pathname === "/"
      : to.includes("?")
        ? cur === to ||
        (loc.pathname === "/products" && !loc.search && to.endsWith("car"))
        : loc.pathname === to;

  return (
    <header className="hdr">
      <div className="hdr-util">
        <div className="hdr-util-in">
          <p>
            <ShieldCheck size={14} aria-hidden /> {t("common.header.freeBanner")}
          </p>
          <div className="hdr-util-r">
            <FontSizeResizer />
            <LanguageSwitcher />
            <Link to="/info/help-desk">
              <Phone size={13} aria-hidden /> {t("common.nav.helpDesk")}
            </Link>
            <span className="forces" aria-hidden>
              {forcesList.map((item, idx) => {
                const src = item.imageUrl;
                const title = item.name || "Armed Forces";
                return (
                  <img
                    key={item._id || item.id || src || idx}
                    src={src}
                    alt={title}
                    title={title}
                    onError={(e) => (e.currentTarget.style.display = "none")}
                  />
                );
              })}
            </span>
          </div>
        </div>
      </div>

      <div className="hdr-main">
        <button
          className="icon menu"
          aria-expanded={open}
          aria-controls="mainnav"
          aria-label={t("common.nav.menu")}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link to="/">
          <img
            src="/assets/logo.png"
            // width="300"
            className="csd-logo"
          />
        </Link>
        {/* className="brand" aria-label="CSD AFD Online, home">
          <span className="brand-mark" aria-hidden>CSD</span>
          <span className="brand-txt"><strong>AFD Online</strong><small>Canteen Stores Department</small></span>
        </Link> */}
        {!isAuthPage && (
          <SearchBox variant="header" placeholder={t("common.nav.searchPlaceholder")} />
        )}
        <div className="actions">
          {!isAuthPage && isAuthenticated && (
            <>
              {/* <Link
                to="/products?wish=1"
                className="act"
                aria-label={`Wishlist, ${wish.length} items`}
              >
                <Heart size={20} />
                {wish.length > 0 && <b>{wish.length}</b>}
                <span>Wishlist</span>
              </Link> */}
              <Link
                to="/cart"
                className="act"
                aria-label={`${t("common.nav.cart")}, ${cart.length}`}
              >
                <ShoppingCart size={20} />
                {cart.length > 0 && <b>{cart.length}</b>}
                <span>{t("common.nav.cart")}</span>
              </Link>

            </>
          )
          }
          {isAuthenticated && (
            <Link
              to="/beneficiary/notifications"
              className="act"
              aria-label={`${t("common.nav.alerts")}, ${unreadCount}`}
              title={t("common.nav.alerts")}
            >
              <Bell size={20} />
              {unreadCount > 0 && <b>{unreadCount}</b>}
              <span>{t("common.nav.alerts")}</span>
            </Link>
          )}
          {isAuthenticated && normalizeRole(role || user?.role) !== 'beneficiary' && (
            <Link
              to={roleHome || '/depot/dashboard'}
              className="act header-dashboard-link"
              aria-label={t("common.nav.dashboard")}
              title={t("common.nav.dashboard")}
            >
              <span>{t("common.nav.dashboard")}</span>
            </Link>
          )}
          {isAuthenticated && user ? (
            <Link
              to={normalizeRole(role || user.role) === 'beneficiary' ? '/beneficiary/profile' : (roleHome || '/depot/dashboard')}
              className="act"
              aria-label="User Profile"
              title={normalizeRole(role || user.role) === 'beneficiary' ? t("common.sidebar.profileRecords") : t("common.nav.dashboard")}
            >
              <User size={20} color="var(--brand)" />
              <span className="header-user-label">
                {user?.name ? user.name.split(" ")[0] : (user?.username || t("common.sidebar.profileRecords"))}
              </span>
            </Link>
          ) : (
            <Link to="/login" className="act" aria-label={t("common.nav.login")} title={t("common.nav.login")}>
              <User size={20} />
              <span>{t("common.nav.login")}</span>
            </Link>
          )}
        </div>
      </div>

      {!isAuthPage && (
        <nav
          id="mainnav"
          aria-label="Main"
          className={open ? "nav open" : "nav"}
        >
          <ul>
            {nav.map(([to, key]) => (
              <li key={to}>
                <Link
                  to={to}
                  className={isActive(to) ? "active" : ""}
                  aria-current={isActive(to) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
