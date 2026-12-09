import React, { useState, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import HeaderBar from './HeaderBar.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';

// Admin-only styles (single file). Every selector is scoped to .app-shell-root / .admin-portal,
// so the public storefront is never affected.
import '../styles/admin.css';
// Charts, full-page detail layout and dashboard grids (must come after admin.css)
import '../styles/portal-charts.css';
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from '../i18n/index.js';

export function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { t } = useTranslation();

  return (
    <div className="app-shell-root">
      {/* Sidebar Navigation */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Main Container */}
      <div className={`app-main-wrapper ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* Top Header */}
        <HeaderBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        {/* Breadcrumb Navigation Bar */}
        <div className="app-breadcrumb-bar">
          <Breadcrumbs />
        </div>

        {/* Content Viewport */}
        <main id="portal-main" className="app-content-body" tabIndex={-1}>
          <Suspense
            fallback={
              <Loader variant="page" label={t('common.header.loadingModule')} />
            }
          >
            {children || <Outlet />}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default AppShell;
