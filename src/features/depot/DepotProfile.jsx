import React, { useMemo } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetDepotByIdQuery, useGetUrcsQuery } from '../../redux/api/orgApi.js';
import { useTranslation } from '../../i18n/index.js';

function formatDate(value, locale = 'en-IN') {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale);
}

export default function DepotProfile() {
  const { t, locale, isHindi } = useTranslation();
  const { user } = useAuth();
  const depotId = typeof user?.depotId === 'object' ? user.depotId?._id : user?.depotId;
  const fallbackDepot = user?.depotDetails || (typeof user?.depotId === 'object' ? user.depotId : null);

  const {
    data: fetchedDepot,
    isLoading,
    isError,
    refetch,
  } = useGetDepotByIdQuery(depotId, { skip: !depotId });

  const { data: allUrcs = [] } = useGetUrcsQuery(undefined, { skip: !depotId });

  const depot = fetchedDepot || fallbackDepot;

  const priceZone =
    depot?.priceZoneId && typeof depot.priceZoneId === 'object' ? depot.priceZoneId : null;

  const coveredStates = useMemo(() => {
    if (Array.isArray(depot?.states) && depot.states.length > 0) {
      return depot.states;
    }
    return depot?.state ? [depot.state] : [];
  }, [depot]);

  const resolvedUrcs = useMemo(() => {
    const rawUrcs = Array.isArray(depot?.urcIds) ? depot.urcIds : [];
    const urcMap = new Map(allUrcs.map((u) => [String(u._id), u]));

    return rawUrcs.map((item) => {
      if (item && typeof item === 'object') {
        return {
          id: String(item._id || item.id || item.code || item.name),
          name: item.name || 'URC',
          code: item.code || '',
        };
      }
      const matched = urcMap.get(String(item));
      if (matched) {
        return {
          id: String(matched._id),
          name: matched.name || String(item),
          code: matched.code || '',
        };
      }
      return {
        id: String(item),
        name: String(item),
        code: '',
      };
    });
  }, [depot, allUrcs]);

  const depotName = depot?.name || user?.depotName || user?.depot || 'CSD Regional Depot';
  const depotCode = depot?.code || (typeof depotId === 'string' ? depotId : '—');
  const isActive = depot?.active !== false;
  const officerName = depot?.person || depot?.userId?.name || user?.name || '—';
  const officialEmail = depot?.email || depot?.userId?.email || user?.email || '—';
  const officialPhone = depot?.phone || depot?.userId?.mobile || user?.mobile || user?.phone || '—';
  const zoneName = priceZone?.name || '—';
  const zoneCode =
    priceZone?.code || (typeof depot?.priceZoneId === 'string' ? depot.priceZoneId : '—');
  const locationCity = depot?.city || '—';
  const locationState = depot?.state || coveredStates[0] || priceZone?.state || '—';
  const locationPincode = depot?.pincode || '—';
  const locationAddress = depot?.address || '—';

  return (
    <div className="depot-profile-page">
      <PageHeader
        title={isHindi ? 'क्षेत्रीय डिपो प्रोफ़ाइल एवं अधिकार क्षेत्र' : 'Regional Depot Profile & Authority'}
        subtitle={isHindi ? 'कमांड क्षेत्राधिकार, मूल्य क्षेत्र मानचित्रण और परिचालन मापदंड' : 'Command jurisdiction, Price Zone mapping, and operational parameters'}
      />

      {isLoading && !depot && (
        <Card title={isHindi ? 'प्रोफ़ाइल लोड हो रही है' : 'Loading Profile'}>
          <p className="small muted mb-0">{isHindi ? 'लाइव डिपो विवरण लाया जा रहा है...' : 'Fetching live depot details...'}</p>
        </Card>
      )}

      {isError && (
        <Card title={isHindi ? 'सिंक सूचना' : 'Sync Notice'}>
          <div className="kv-row between small">
            <span className="muted">
              {isHindi ? 'सर्वर से पूर्ण डिपो रिकॉर्ड रीफ्रेश करने में असमर्थ; सत्र विवरण दिखाया जा रहा है।' : 'Unable to refresh full depot record from server; showing session details where available.'}
            </span>
            <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
              {t('common.retry')}
            </button>
          </div>
        </Card>
      )}

      <div className="grid-2-col gap-2">
        <Card title={isHindi ? 'डिपो कमांड विवरण' : 'Depot Command Details'}>
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'डिपो पदनाम:' : 'Depot Designation:'}</span>
              <span className="font-semibold">{depotName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'डिपो कोड:' : 'Depot Code:'}</span>
              <span className="font-mono font-bold text-brand">{depotCode}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'परिचालन स्थिति:' : 'Operational Status:'}</span>
              <Badge variant={isActive ? 'success' : 'neutral'}>
                {isActive ? t('common.active') : t('common.inactive')}
              </Badge>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'प्रभारी अधिकारी:' : 'Officer-in-Charge:'}</span>
              <span className="font-semibold">{officerName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'आधिकारिक ईमेल:' : 'Official Email:'}</span>
              <span>{officialEmail}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'फ़ोन / हेल्पलाइन:' : 'Phone / Helpline:'}</span>
              <span>{officialPhone}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'शहर / राज्य:' : 'City / State:'}</span>
              <span>
                {locationCity !== '—' || locationState !== '—'
                  ? `${locationCity}, ${locationState}`
                  : '—'}
              </span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'पिनकोड:' : 'Pincode:'}</span>
              <span className="font-mono">{locationPincode}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'डिपो पता:' : 'Depot Address:'}</span>
              <span className="text-right">{locationAddress}</span>
            </div>
          </div>
        </Card>

        <Card title={isHindi ? 'क्षेत्राधिकार एवं यूआरसी मानचित्रण' : 'Jurisdiction & URC Mapping'}>
          <div className="info-kv-list mb-2">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'मूल्य क्षेत्र:' : 'Price Zone:'}</span>
              <span className="font-semibold">{zoneName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'मूल्य क्षेत्र कोड:' : 'Price Zone Code:'}</span>
              <span className="font-mono">{zoneCode}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'ज़ोन स्थिति:' : 'Zone Status:'}</span>
              {priceZone ? (
                <Badge variant={priceZone.active !== false ? 'success' : 'neutral'}>
                  {priceZone.active !== false ? t('common.active') : t('common.inactive')}
                </Badge>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'आच्छादित राज्य:' : 'Covered States:'}</span>
              <span>{coveredStates.length > 0 ? coveredStates.join(', ') : '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'संबद्ध यूआरसी:' : 'Attached URCs:'}</span>
              <span className="font-semibold">{resolvedUrcs.length}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">{isHindi ? 'निर्मित तिथि:' : 'Created:'}</span>
              <span>{formatDate(depot?.createdAt, locale)}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">{isHindi ? 'अंतिम अपडेट:' : 'Last Updated:'}</span>
              <span>{formatDate(depot?.updatedAt, locale)}</span>
            </div>
          </div>

          {resolvedUrcs.length > 0 && (
            <div className="mb-2">
              <div className="small muted mb-1">{isHindi ? 'संबद्ध यूआरसी इकाइयां:' : 'Attached URC Units:'}</div>
              <div className="flex flex-wrap gap-1">
                {resolvedUrcs.map((urc) => (
                  <Badge key={urc.id} variant="info">
                    {urc.code ? `${urc.name} (${urc.code})` : urc.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <p className="small muted mb-0">
            {isHindi
              ? `यह डिपो ${coveredStates.length > 0 ? coveredStates.join(', ') : locationState}${zoneName !== '—' ? ` (${zoneName})` : ''} के अंतर्गत ${resolvedUrcs.length > 0 ? `${resolvedUrcs.length} संबद्ध यूआरसी` : 'सभी आवंटित यूआरसी'} के लिए स्वीकृति अधिकार रखता है।`
              : `This depot exercises sanction authority for ${resolvedUrcs.length > 0 ? `${resolvedUrcs.length} attached URC(s)` : 'all assigned URCs'} within ${coveredStates.length > 0 ? coveredStates.join(', ') : locationState}${zoneName !== '—' ? ` (${zoneName})` : ''}.`}
          </p>
        </Card>
      </div>
    </div>
  );
}
