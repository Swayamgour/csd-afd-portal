import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import Loader from '../components/common/Loader.jsx';
import { useTranslation } from '../i18n/index.js';

export function PublicLayout({ children }) {
  const { t } = useTranslation();

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <Suspense
          fallback={
            <Loader variant="page" label={t('common.header.loadingPage')} />
          }
        >
          {children || <Outlet />}
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default PublicLayout;
