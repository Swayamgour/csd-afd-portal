import React, { useMemo } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetPriceZonesQuery, useGetUrcByIdQuery } from '../../redux/api/orgApi.js';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN');
}

export default function UrcProfile() {
  const { user } = useAuth();
  const urcId = typeof user?.urcId === 'object' ? user.urcId?._id : user?.urcId;
  const fallbackUrc = user?.urcDetails || (typeof user?.urcId === 'object' ? user.urcId : null);

  const {
    data: fetchedUrc,
    isLoading,
    isError,
    refetch,
  } = useGetUrcByIdQuery(urcId, { skip: !urcId });

  const { data: priceZones = [] } = useGetPriceZonesQuery(undefined, { skip: !urcId });

  const urc = fetchedUrc || fallbackUrc;

  const parentDepot = useMemo(() => {
    if (urc?.depotId && typeof urc.depotId === 'object') return urc.depotId;
    if (user?.depotDetails && typeof user.depotDetails === 'object') return user.depotDetails;
    return null;
  }, [urc, user]);

  const priceZone = useMemo(() => {
    const raw = parentDepot?.priceZoneId;
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    return priceZones.find((z) => String(z._id || z.id) === String(raw)) || null;
  }, [parentDepot, priceZones]);

  const urcName = urc?.name || user?.urcName || user?.urc || 'Unit Run Canteen';
  const urcCode = urc?.code || (typeof urcId === 'string' ? urcId : '—');
  const isActive = urc?.active !== false;
  const officerName = urc?.person || urc?.userId?.name || user?.name || '—';
  const officialEmail = urc?.email || urc?.userId?.email || user?.email || '—';
  const officialPhone = urc?.phone || urc?.userId?.mobile || user?.mobile || user?.phone || '—';
  const city = urc?.city || parentDepot?.city || '—';
  const state = urc?.state || parentDepot?.state || '—';
  const pincode = urc?.pincode || '—';
  const address = urc?.address || '—';

  const depotName = parentDepot?.name || user?.depotName || user?.depot || '—';
  const depotCode =
    parentDepot?.code ||
    (typeof urc?.depotId === 'string' ? urc.depotId : typeof user?.depotId === 'string' ? user.depotId : '—');
  const depotLocation = [parentDepot?.city, parentDepot?.state].filter(Boolean).join(', ') || '—';
  const zoneLabel = priceZone
    ? `${priceZone.name || priceZone.code}${priceZone.code && priceZone.name !== priceZone.code ? ` (${priceZone.code})` : ''}`
    : typeof parentDepot?.priceZoneId === 'string'
      ? parentDepot.priceZoneId
      : '—';

  return (
    <div className="urc-profile-page">
      <PageHeader
        title="Unit Run Canteen (URC) Profile"
        subtitle="Unit establishment credentials, parent CSD Depot, and jurisdiction"
      />

      {isLoading && !urc && (
        <Card title="Loading Profile">
          <p className="small muted mb-0">Fetching live URC station details...</p>
        </Card>
      )}

      {isError && (
        <Card title="Sync Notice">
          <div className="kv-row between small">
            <span className="muted">
              Unable to refresh full URC record from server; showing session details where available.
            </span>
            <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
              Retry
            </button>
          </div>
        </Card>
      )}

      <div className="grid-2-col gap-2">
        <Card title="Canteen Establishment">
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">URC Name:</span>
              <span className="font-semibold">{urcName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">URC Code:</span>
              <span className="font-mono font-bold text-brand">{urcCode}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Operational Status:</span>
              <Badge variant={isActive ? 'success' : 'neutral'}>
                {isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Officer-in-Charge:</span>
              <span className="font-semibold">{officerName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Official Email:</span>
              <span>{officialEmail}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Phone / Helpline:</span>
              <span>{officialPhone}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">City / State:</span>
              <span>{city !== '—' || state !== '—' ? `${city}, ${state}` : '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Pincode:</span>
              <span className="font-mono">{pincode}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">Station Address:</span>
              <span className="text-right">{address}</span>
            </div>
          </div>
        </Card>

        <Card title="Parent Depot & Jurisdiction">
          <div className="info-kv-list mb-2">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Mapped Parent Depot:</span>
              <span className="font-semibold">{depotName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Depot Code:</span>
              <span className="font-mono">{depotCode}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Depot Status:</span>
              {parentDepot ? (
                <Badge variant={parentDepot.active !== false ? 'success' : 'neutral'}>
                  {parentDepot.active !== false ? 'Active' : 'Inactive'}
                </Badge>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Depot Location:</span>
              <span>{depotLocation}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Price Zone:</span>
              <span>{zoneLabel}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Created:</span>
              <span>{formatDate(urc?.createdAt)}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">Last Updated:</span>
              <span>{formatDate(urc?.updatedAt)}</span>
            </div>
          </div>

          <p className="small muted mb-0">
            This URC operates under {depotName} ({depotCode}) in {state !== '—' ? state : 'its assigned command area'}.
          </p>
        </Card>
      </div>
    </div>
  );
}
