import React, { useState } from 'react';
import { Send, XCircle, UserPlus, Undo2, Warehouse, MailCheck } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import Select from '../../components/common/Select.jsx';
import Input from '../../components/common/Input.jsx';
import {
  useGetDealerRequestDepotOptionsQuery,
  useForwardDealerRequestToDepotMutation,
  useSendBackDealerRequestMutation,
  useRejectDealerRequestMutation,
  useApproveDealerRequestMutation,
} from '../../redux/api/dealerRequestApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { ErrorBanner, RemarksField, ActionBox } from './ActionBits.jsx';
import { useTranslation } from '../../i18n/index.js';

/**
 * Admin side of the flow
 *   PENDING_ADMIN   -> "Forward to depot"  (depot is selected automatically from the dealer's state)
 *   DEPOT_VERIFIED  -> "Approve & create dealer" (dealer + login are created automatically, email goes to the dealer)
 */
export default function AdminActions({ request, close }) {
  const { isHindi } = useTranslation();
  const [mode, setMode] = useState(null); // 'forward' | 'sendback' | 'reject' | 'approve'
  const [err, setErr] = useState('');
  const [depotId, setDepotId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState(null);
  const [adv, setAdv] = useState({ show: false, code: '', username: '', email: '' });

  const s = request.status;
  const needsDepot = s === 'PENDING_ADMIN';
  const { data: opt, isLoading: loadingDepots } = useGetDealerRequestDepotOptionsQuery(request._id, { skip: !needsDepot });
  const [forward, { isLoading: fwd }] = useForwardDealerRequestToDepotMutation();
  const [sendBack, { isLoading: sb }] = useSendBackDealerRequestMutation();
  const [reject, { isLoading: rej }] = useRejectDealerRequestMutation();
  const [approve, { isLoading: apr }] = useApproveDealerRequestMutation();

  const final = ['DEALER_CREATED', 'REJECTED', 'CANCELLED'].includes(s);

  // approved just now: show what happened instead of closing silently
  if (result) {
    return (
      <ActionBox title={isHindi ? 'डीलर निर्मित' : 'Dealer created'}>
        <p className="small" style={{ margin: '0 0 6px' }}>
          <MailCheck size={14} aria-hidden />{' '}
          {isHindi ? (
            <>डीलर <b>{result.dealer?.name}</b> ({result.dealer?.code}) बन गया है। उपयोगकर्ता नाम: <b>{result.user?.username}</b></>
          ) : (
            <>Dealer <b>{result.dealer?.name}</b> ({result.dealer?.code}) is created. Username: <b>{result.user?.username}</b></>
          )}
        </p>
        <p className="micro muted" style={{ margin: '0 0 10px' }}>
          {result.emailStatus === 'SENT' && (isHindi ? 'डीलर को उपयोगकर्ता नाम के साथ बधाई ईमेल भेज दिया गया है। डीलर “पासवर्ड भूल गए” से पासवर्ड सेट कर सकता है।' : 'Congratulation email with the username has been sent to the dealer. The dealer sets the password with “Forgot Password”.')}
          {result.emailStatus === 'QUEUED' && (isHindi ? 'ईमेल अभी नहीं भेजा जा सका और पुनः प्रयास के लिए कतारबद्ध है। डीलर अभी भी “पासवर्ड भूल गए” का उपयोग कर सकता है।' : 'Email could not be sent right now and is queued for retry. Dealer can still use “Forgot Password”.')}
          {result.emailStatus === 'FAILED' && (isHindi ? 'ईमेल नहीं भेजा जा सका। कृपया डीलर के साथ उपयोगकर्ता नाम साझा करें; डीलर “पासवर्ड भूल गए” से पासवर्ड सेट कर सकता है।' : 'Email could not be sent. Please share the username with the dealer; the dealer sets the password with “Forgot Password”.')}
        </p>
        <Button size="sm" variant="outline" onClick={close}>{isHindi ? 'बंद करें' : 'Close'}</Button>
      </ActionBox>
    );
  }
  if (final) return null;

  const depots = opt?.depots || [];
  const auto = opt?.autoSelected || null;
  const stateLabel = opt?.state || request.dealer?.state || '—';
  const canForward = s === 'PENDING_ADMIN';
  const canApprove = s === 'DEPOT_VERIFIED';
  const canSendBack = s === 'DEPOT_VERIFIED';
  const waitingDepot = s === 'WITH_DEPOT' || s === 'WITH_URC' || s === 'URC_SUBMITTED';

  const fail = (e) => setErr(getErrorMessage(e));
  const open = (m) => { setErr(''); setMode(m); };

  const doForward = async () => {
    const chosen = auto ? undefined : depotId;
    if (!auto && !chosen) return setErr(isHindi ? 'एक डिपो चुनें।' : 'Select a depot.');
    try { await forward({ id: request._id, depotId: chosen, remarks: remarks.trim() || undefined }).unwrap(); close(); } catch (e) { fail(e); }
  };
  const doSendBack = async () => {
    if (remarks.trim().length < 3) return setErr(isHindi ? 'डिपो को बताएं कि क्या पुनः जांचना है (न्यूनतम 3 अक्षर)।' : 'Tell the depot what to re-check (min 3 characters).');
    try { await sendBack({ id: request._id, remarks: remarks.trim() }).unwrap(); close(); } catch (e) { fail(e); }
  };
  const doReject = async () => {
    if (reason.trim().length < 3) return setErr(isHindi ? 'कृपया कारण बताएं (न्यूनतम 3 अक्षर)।' : 'Please give a reason (min 3 characters).');
    try { await reject({ id: request._id, reason: reason.trim() }).unwrap(); close(); } catch (e) { fail(e); }
  };
  const doApprove = async () => {
    const body = {};
    if (adv.code.trim()) {
      if (!/^[A-Za-z0-9_-]{2,40}$/.test(adv.code.trim())) return setErr(isHindi ? 'डीलर कोड: केवल अक्षर, अंक, - और _।' : 'Dealer code: only letters, digits, - and _.');
      body.code = adv.code.trim();
    }
    if (adv.username.trim()) {
      if (!/^[a-z0-9._-]{3,50}$/i.test(adv.username.trim())) return setErr(isHindi ? 'उपयोगकर्ता नाम: 3+ अक्षर, केवल अक्षर, अंक . _ -।' : 'Username: 3+ characters, letters, digits . _ - only.');
      body.username = adv.username.trim();
    }
    if (adv.email.trim()) {
      if (!/^\S+@\S+\.\S+$/.test(adv.email.trim())) return setErr(isHindi ? 'मान्य ईमेल दर्ज करें।' : 'Enter a valid email.');
      body.email = adv.email.trim();
    }
    try { setResult(await approve({ id: request._id, ...body }).unwrap()); } catch (e) { fail(e); }
  };

  return (
    <div>
      {waitingDepot && (
        <p className="small" style={{ margin: '0 0 8px' }}>
          {isHindi
            ? `डीलर को सत्यापित करने और अपनी रिपोर्ट सबमिट करने के लिए डिपो (${request.depotId?.name || '—'}) की प्रतीक्षा है।`
            : `Waiting for the depot (${request.depotId?.name || '—'}) to verify the dealer and submit its report.`}
        </p>
      )}

      {!mode && (
        <div className="row gap-1 flex-wrap">
          {canForward && <Button size="sm" icon={Send} onClick={() => open('forward')}>{isHindi ? 'डिपो को अग्रेषित करें' : 'Forward to depot'}</Button>}
          {canApprove && <Button size="sm" icon={UserPlus} onClick={() => open('approve')}>{isHindi ? 'स्वीकृत करें व डीलर बनाएं' : 'Approve & create dealer'}</Button>}
          {canSendBack && <Button size="sm" variant="outline" icon={Undo2} onClick={() => open('sendback')}>{isHindi ? 'पुनः सत्यापन के लिए वापस भेजें' : 'Send back for re-verification'}</Button>}
          <Button size="sm" variant="danger" icon={XCircle} onClick={() => open('reject')}>{isHindi ? 'अस्वीकार करें' : 'Reject'}</Button>
        </div>
      )}

      {mode === 'forward' && (
        <ActionBox title={isHindi ? 'डिपो को अग्रेषित करें' : 'Forward to depot'}>
          <ErrorBanner message={err} />
          {loadingDepots && <p className="small muted">{isHindi ? `${stateLabel} के लिए डिपो खोजा जा रहा है…` : `Finding depot for ${stateLabel}…`}</p>}
          {!loadingDepots && auto && (
            <p className="small" style={{ margin: '0 0 6px' }}>
              <Warehouse size={14} aria-hidden />{' '}
              {isHindi
                ? <><b>{stateLabel}</b> के लिए डिपो स्वतः चयनित: <b>{auto.name}</b> ({auto.code}){auto.city ? ` - ${auto.city}` : ''}</>
                : <>Depot selected automatically for <b>{stateLabel}</b>: <b>{auto.name}</b> ({auto.code}){auto.city ? ` - ${auto.city}` : ''}</>}
            </p>
          )}
          {!loadingDepots && !auto && depots.length > 1 && (
            <Select
              id="adm-depot"
              label={isHindi ? `${stateLabel} में डिपो` : `Depot in ${stateLabel}`}
              required
              value={depotId}
              onChange={(e) => setDepotId(e.target.value)}
              placeholder={isHindi ? 'डिपो चुनें' : 'Select depot'}
              options={depots.map((d) => ({ value: d._id, label: `${d.name} (${d.code})${d.city ? ` - ${d.city}` : ''}` }))}
            />
          )}
          {!loadingDepots && !auto && depots.length === 0 && (
            <p className="small text-danger">
              {isHindi ? `${stateLabel} के लिए कोई सक्रिय डिपो नहीं मिला। पहले इस राज्य के लिए डिपो बनाएं।` : `No active depot found for ${stateLabel}. Create a depot for this state first.`}
            </p>
          )}
          <RemarksField id="adm-fwd" value={remarks} onChange={setRemarks} />
          <div className="row gap-1" style={{ marginTop: 10 }}>
            <Button size="sm" loading={fwd} disabled={loadingDepots || depots.length === 0} onClick={doForward}>{isHindi ? 'अग्रेषित करें' : 'Forward'}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode(null)} disabled={fwd}>{isHindi ? 'वापस' : 'Back'}</Button>
          </div>
        </ActionBox>
      )}

      {mode === 'sendback' && (
        <ActionBox title={isHindi ? 'पुनः सत्यापन के लिए डिपो को वापस भेजें' : 'Send back to depot for re-verification'}>
          <ErrorBanner message={err} />
          <RemarksField id="adm-sb" label={isHindi ? 'क्या पुनः जांचा जाना चाहिए?' : 'What should be re-checked?'} required value={remarks} onChange={setRemarks} />
          <div className="row gap-1" style={{ marginTop: 10 }}>
            <Button size="sm" loading={sb} onClick={doSendBack}>{isHindi ? 'वापस भेजें' : 'Send back'}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode(null)} disabled={sb}>{isHindi ? 'वापस' : 'Back'}</Button>
          </div>
        </ActionBox>
      )}

      {mode === 'reject' && (
        <ActionBox title={isHindi ? 'अनुरोध अस्वीकार करें' : 'Reject request'}>
          <ErrorBanner message={err} />
          <RemarksField id="adm-rej" label={isHindi ? 'कारण' : 'Reason'} required value={reason} onChange={setReason} />
          <div className="row gap-1" style={{ marginTop: 10 }}>
            <Button size="sm" variant="danger" loading={rej} onClick={doReject}>{isHindi ? 'अस्वीकृति की पुष्टि करें' : 'Confirm reject'}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode(null)} disabled={rej}>{isHindi ? 'वापस' : 'Back'}</Button>
          </div>
        </ActionBox>
      )}

      {mode === 'approve' && (
        <ActionBox title={isHindi ? 'स्वीकृत करें व डीलर बनाएं' : 'Approve & create dealer'}>
          <p className="small" style={{ margin: '0 0 6px' }}>
            {isHindi ? (
              <>डीलर <b>{request.dealer?.name}</b> और उसका लॉगिन स्वतः बन जाता है। उपयोगकर्ता नाम के साथ बधाई ईमेल <b>{request.dealer?.email || 'डीलर ईमेल'}</b> पर भेजा जाएगा; डीलर “पासवर्ड भूल गए” से पासवर्ड सेट करता है।</>
            ) : (
              <>The dealer <b>{request.dealer?.name}</b> and its login are created automatically. A congratulation email with the username goes to <b>{request.dealer?.email || 'the dealer email'}</b>; the dealer sets the password using “Forgot Password”.</>
            )}
          </p>
          <p className="micro muted" style={{ margin: '0 0 8px' }}>
            {isHindi ? 'डिपो:' : 'Depot:'} {request.depotId?.name || '—'} · OEM: {request.oemId?.name || '—'} · {isHindi ? 'कोड:' : 'Code:'} {request.dealer?.proposedCode || (isHindi ? 'नहीं दिया गया - नीचे दर्ज करें' : 'not given - enter below')}
          </p>
          <ErrorBanner message={err} />
          {!adv.show ? (
            <Button size="xs" variant="outline" onClick={() => setAdv((a) => ({ ...a, show: true }))}>{isHindi ? 'कोड / उपयोगकर्ता नाम / ईमेल बदलें (वैकल्पिक)' : 'Change code / username / email (optional)'}</Button>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              <Input id="adm-code" label={isHindi ? 'डीलर कोड' : 'Dealer code'} value={adv.code} placeholder={request.dealer?.proposedCode || ''} onChange={(e) => setAdv((a) => ({ ...a, code: e.target.value }))} />
              <Input id="adm-user" label={isHindi ? 'उपयोगकर्ता नाम' : 'Username'} autoComplete="off" value={adv.username} placeholder={isHindi ? 'कोड से स्वतः' : 'auto from code'} onChange={(e) => setAdv((a) => ({ ...a, username: e.target.value }))} />
              <Input id="adm-email" label={isHindi ? 'डीलर ईमेल' : 'Dealer email'} type="email" value={adv.email} placeholder={request.dealer?.email || ''} onChange={(e) => setAdv((a) => ({ ...a, email: e.target.value }))} />
            </div>
          )}
          <div className="row gap-1" style={{ marginTop: 10 }}>
            <Button size="sm" icon={UserPlus} loading={apr} onClick={doApprove}>{isHindi ? 'स्वीकृत करें व डीलर बनाएं' : 'Approve & create dealer'}</Button>
            <Button size="sm" variant="outline" onClick={() => setMode(null)} disabled={apr}>{isHindi ? 'वापस' : 'Back'}</Button>
          </div>
        </ActionBox>
      )}
    </div>
  );
}
