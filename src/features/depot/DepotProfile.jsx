import React, { useMemo } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useGetDepotByIdQuery, useGetUrcsQuery } from '../../redux/api/orgApi.js';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN');
}

export default function DepotProfile() {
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
        title="Regional Depot Profile & Authority"
        subtitle="Command jurisdiction, Price Zone mapping, and operational parameters"
      />

      {isLoading && !depot && (
        <Card title="Loading Profile">
          <p className="small muted mb-0">Fetching live depot details...</p>
        </Card>
      )}

      {isError && (
        <Card title="Sync Notice">
          <div className="kv-row between small">
            <span className="muted">
              Unable to refresh full depot record from server; showing session details where available.
            </span>
            <button type="button" className="btn btn-sm btn-outline" onClick={() => refetch()}>
              Retry
            </button>
          </div>
        </Card>
      )}

      <div className="grid-2-col gap-2">
        <Card title="Depot Command Details">
          <div className="info-kv-list">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Depot Designation:</span>
              <span className="font-semibold">{depotName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Depot Code:</span>
              <span className="font-mono font-bold text-brand">{depotCode}</span>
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
              <span>
                {locationCity !== '—' || locationState !== '—'
                  ? `${locationCity}, ${locationState}`
                  : '—'}
              </span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Pincode:</span>
              <span className="font-mono">{locationPincode}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">Depot Address:</span>
              <span className="text-right">{locationAddress}</span>
            </div>
          </div>
        </Card>

        <Card title="Jurisdiction & URC Mapping">
          <div className="info-kv-list mb-2">
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Price Zone:</span>
              <span className="font-semibold">{zoneName}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Price Zone Code:</span>
              <span className="font-mono">{zoneCode}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Zone Status:</span>
              {priceZone ? (
                <Badge variant={priceZone.active !== false ? 'success' : 'neutral'}>
                  {priceZone.active !== false ? 'Active' : 'Inactive'}
                </Badge>
              ) : (
                <span>—</span>
              )}
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Covered States:</span>
              <span>{coveredStates.length > 0 ? coveredStates.join(', ') : '—'}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Attached URCs:</span>
              <span className="font-semibold">{resolvedUrcs.length}</span>
            </div>
            <div className="kv-row between small py-tight border-bottom">
              <span className="muted">Created:</span>
              <span>{formatDate(depot?.createdAt)}</span>
            </div>
            <div className="kv-row between small py-tight">
              <span className="muted">Last Updated:</span>
              <span>{formatDate(depot?.updatedAt)}</span>
            </div>
          </div>

          {resolvedUrcs.length > 0 && (
            <div className="mb-2">
              <div className="small muted mb-1">Attached URC Units:</div>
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
            This depot exercises sanction authority for{' '}
            {resolvedUrcs.length > 0 ? `${resolvedUrcs.length} attached URC(s)` : 'all assigned URCs'}{' '}
            within {coveredStates.length > 0 ? coveredStates.join(', ') : locationState}
            {zoneName !== '—' ? ` (${zoneName})` : ''}.
          </p>
        </Card>
      </div>
    </div>
  );
}
