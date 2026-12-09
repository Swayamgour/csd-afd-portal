import React, { useState, useMemo } from 'react';
import { Layers, ShieldCheck, RefreshCw, Car, Bike, Refrigerator } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { useGetCategoriesQuery, useGetEligibilityRulesQuery } from '../../redux/api/productApi.js';
import { useTranslation } from '../../i18n/index.js';

export default function CsdCategories() {
  const { isHindi } = useTranslation();
  const [activeTab, setActiveTab] = useState('categories'); // 'categories' | 'entitlements'

  const { data: categories = [], isLoading: loadingCategories, refetch: refetchCats } = useGetCategoriesQuery();
  const { data: eligibilityRules = [], isLoading: loadingRules, refetch: refetchRules } = useGetEligibilityRulesQuery();

  const kpis = useMemo(() => {
    const totalCats = categories.length;
    const afd1Cats = categories.filter((c) => c.afdType === 'AFD_I').length;
    const afd2Cats = categories.filter((c) => c.afdType === 'AFD_II').length;
    const activeRules = eligibilityRules.filter((r) => r.active !== false).length;

    return [
      { title: isHindi ? 'कुल AFD श्रेणियां' : 'Total AFD Categories', value: totalCats, subtitle: isHindi ? 'मास्टर कैटलॉग में लाइव' : 'Live in Master Catalog' },
      { title: isHindi ? 'AFD-I श्रेणियां' : 'AFD-I Categories', value: afd1Cats, subtitle: isHindi ? 'वाहन (कार और बाइक)' : 'Vehicles (Cars & Bikes)' },
      { title: isHindi ? 'AFD-II श्रेणियां' : 'AFD-II Categories', value: afd2Cats, subtitle: isHindi ? 'व्हाइट गुड्स व इलेक्ट्रॉनिक्स' : 'White Goods & Electronics' },
      { title: isHindi ? 'वैधानिक पात्रता नियम' : 'Statutory Eligibility Rules', value: activeRules, subtitle: isHindi ? 'रक्षा मंत्रालय नीति बाधाएं' : 'MoD Policy Constraints' },
    ];
  }, [categories, eligibilityRules, isHindi]);

  // Product categories table columns
  const categoryColumns = [
    {
      header: isHindi ? 'श्रेणी नाम' : 'Category Name',
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.code === 'CAR' ? (
            <Car className="w-4 h-4 text-brand" />
          ) : row.code === 'BIKE' ? (
            <Bike className="w-4 h-4 text-brand" />
          ) : (
            <Refrigerator className="w-4 h-4 text-brand" />
          )}
          <span className="font-semibold text-xs text-ink">{row.name}</span>
        </div>
      ),
    },
    {
      header: isHindi ? 'श्रेणी कोड' : 'Category Code',
      accessor: 'code',
      render: (row) => (
        <span className="font-mono font-bold text-xs text-brand">
          {row.code}
        </span>
      ),
    },
    {
      header: isHindi ? 'AFD वर्गीकरण' : 'AFD Classification',
      accessor: 'afdType',
      render: (row) => (
        <Badge variant={row.afdType === 'AFD_I' ? 'primary' : 'warning'}>
          {row.afdType || 'AFD_I'}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'स्थिति' : 'Status',
      accessor: 'active',
      render: (row) => (
        <Badge variant={row.active !== false ? 'success' : 'neutral'}>
          {row.active !== false ? (isHindi ? 'सक्रिय' : 'ACTIVE') : (isHindi ? 'निष्क्रिय' : 'INACTIVE')}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'लागू कोटा नीतियां' : 'Applicable Quota Policies',
      accessor: '_id',
      render: (row) => {
        const matchingRules = eligibilityRules.filter(
          (r) => r.categoryIds?.includes(row._id) || r.categoryIds?.some((c) => c._id === row._id || c === row._id)
        );
        return (
          <span className="text-xs text-slate-600">
            {matchingRules.length > 0
              ? matchingRules.map((r) => r.name).join(', ')
              : (isHindi ? 'मानक वेतन मैट्रिक्स द्वारा शासित' : 'Governed by Standard Pay Matrix')}
          </span>
        );
      },
    },
  ];

  // Statutory Rank Entitlement Columns
  const entitlementColumns = [
    {
      header: isHindi ? 'पात्रता वेतन समूह' : 'Entitlement Pay Group',
      accessor: 'name',
      render: (row) => (
        <span className="font-semibold text-xs text-brand">{row.name}</span>
      ),
    },
    {
      header: isHindi ? 'अनुमत AFD प्रकार' : 'Allowed AFD Types',
      accessor: 'categoryIds',
      render: (row) => (
        <div className="flex gap-1 flex-wrap">
          {row.categoryIds && row.categoryIds.length > 0 ? (
            row.categoryIds.map((c, i) => (
              <span key={i} className="badge-pill badge-primary badge-sm text-tiny">
                {c.code || c.name || (isHindi ? 'आवंटित श्रेणी' : 'Allotted Category')}
              </span>
            ))
          ) : (
            <span className="badge-pill badge-primary badge-sm text-tiny">{isHindi ? 'सभी AFD श्रेणियां' : 'All AFD Categories'}</span>
          )}
        </div>
      ),
    },
    {
      header: isHindi ? 'प्रति अवधि अधिकतम मांगें' : 'Max Indents per Period',
      accessor: 'maxQuantityPerPeriod',
      render: (row) => (
        <span className="font-bold text-xs text-ink font-mono">
          {isHindi ? `${row.maxQuantityPerPeriod || 1} इकाई` : `${row.maxQuantityPerPeriod || 1} Unit(s)`}
        </span>
      ),
    },
    {
      header: isHindi ? 'अंतराल / आवधिकता' : 'Gap / Periodicity',
      accessor: 'periodDays',
      render: (row) => {
        const yrs = row.periodDays ? Math.round(row.periodDays / 365) : 8;
        return (
          <span className="text-xs text-slate-700">
            {isHindi
              ? `प्रत्येक ${yrs} वर्ष में एक बार (${row.periodDays || 2920} दिन)`
              : `Once every ${yrs} ${yrs === 1 ? 'year' : 'years'} (${row.periodDays || 2920} days)`}
          </span>
        );
      },
    },
    {
      header: isHindi ? 'प्रवर्तन कार्रवाई' : 'Enforcement Action',
      accessor: 'effect',
      render: (row) => (
        <Badge variant={row.effect === 'ALLOW' ? 'success' : 'danger'}>
          {row.effect || 'ALLOW'}
        </Badge>
      ),
    },
    {
      header: isHindi ? 'नियम स्थिति' : 'Rule Status',
      accessor: 'active',
      render: (row) => (
        <Badge variant={row.active !== false ? 'success' : 'neutral'}>
          {row.active !== false ? (isHindi ? 'लागू' : 'ENFORCED') : (isHindi ? 'अक्षम' : 'DISABLED')}
        </Badge>
      ),
    },
  ];

  const handleSyncAll = () => {
    refetchCats();
    refetchRules();
  };

  return (
    <div className="csd-categories-page space-y-6">
      <PageHeader
        title={isHindi ? 'AFD श्रेणियां एवं वैधानिक पात्रता कोटा' : 'AFD Categories & Statutory Entitlement Quotas'}
        subtitle={isHindi ? 'रक्षा मंत्रालय की वैधानिक रैंक खरीद सीमाओं के साथ चार-पहिया, दो-पहिया और व्हाइट गुड्स का मास्टर वर्गीकरण प्रबंधित करें' : 'Manage master classification for four-wheelers, two-wheelers, and white goods along with MoD statutory rank purchase ceilings'}
        breadcrumbs={[
          { label: isHindi ? 'पोर्टल प्रशासन' : 'Portal Administration', href: '/admin/dashboard' },
          { label: isHindi ? 'श्रेणियां व पात्रताएं' : 'Categories & Entitlements' },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={handleSyncAll}>
            <RefreshCw size={14} className="mr-xs" />
            <span>{isHindi ? 'नियम व श्रेणियां सिंक करें' : 'Sync Rules & Categories'}</span>
          </Button>
        }
      />

      <div className="kpi-grid">
        {kpis.map((kpi, idx) => (
          <StatCard
            key={idx}
            title={kpi.title}
            value={kpi.value}
            subtitle={kpi.subtitle}
          />
        ))}
      </div>

      <div className="portal-tabs-nav">
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`portal-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
        >
          <Layers size={16} />
          <span>{isHindi ? `उत्पाद श्रेणियां (${categories.length})` : `Product Categories (${categories.length})`}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('entitlements')}
          className={`portal-tab-btn ${activeTab === 'entitlements' ? 'active' : ''}`}
        >
          <ShieldCheck size={16} />
          <span>{isHindi ? `वैधानिक पात्रता नियम (${eligibilityRules.length})` : `Statutory Entitlement Rules (${eligibilityRules.length})`}</span>
        </button>
      </div>

      <Card>
        {activeTab === 'categories' ? (
          <DataTable
            columns={categoryColumns}
            data={categories}
            loading={loadingCategories}
            emptyText={isHindi ? 'डेटाबेस में कोई श्रेणी नहीं मिली।' : 'No categories found in database.'}
          />
        ) : (
          <DataTable
            columns={entitlementColumns}
            data={eligibilityRules}
            loading={loadingRules}
            emptyText={isHindi ? 'कोई पात्रता नियम कॉन्फ़िगर नहीं है।' : 'No eligibility rules configured.'}
          />
        )}
      </Card>
    </div>
  );
}
