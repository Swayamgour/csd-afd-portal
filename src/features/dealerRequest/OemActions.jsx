import React, { useState } from 'react';
import Button from '../../components/common/Button.jsx';
import { useCancelDealerRequestMutation } from '../../redux/api/dealerRequestApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { ErrorBanner, RemarksField, ActionBox } from './ActionBits.jsx';
import { useTranslation } from '../../i18n/index.js';

// OEM can withdraw a request until the depot has submitted its verification
export default function OemActions({ request, close }) {
  const { isHindi } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [cancel, { isLoading }] = useCancelDealerRequestMutation();

  if (!['PENDING_ADMIN', 'WITH_DEPOT'].includes(request.status)) return null;

  const run = async () => {
    setErr('');
    if (reason.trim().length < 3) return setErr(isHindi ? 'कृपया कारण दर्ज करें (न्यूनतम 3 अक्षर)।' : 'Please give a reason (min 3 characters).');
    try {
      await cancel({ id: request._id, reason: reason.trim() }).unwrap();
      close();
    } catch (e) {
      setErr(getErrorMessage(e));
    }
  };

  return !open ? (
    <Button variant="danger" size="sm" onClick={() => setOpen(true)}>{isHindi ? 'यह अनुरोध रद्द करें' : 'Cancel this request'}</Button>
  ) : (
    <ActionBox title={isHindi ? 'अनुरोध रद्द करें' : 'Cancel request'}>
      <ErrorBanner message={err} />
      <RemarksField id="oem-cancel" label={isHindi ? 'कारण' : 'Reason'} required value={reason} onChange={setReason} />
      <div className="row gap-1" style={{ marginTop: 10 }}>
        <Button variant="danger" size="sm" loading={isLoading} onClick={run}>{isHindi ? 'रद्द करने की पुष्टि करें' : 'Confirm cancel'}</Button>
        <Button variant="outline" size="sm" onClick={() => setOpen(false)} disabled={isLoading}>{isHindi ? 'वापस' : 'Back'}</Button>
      </div>
    </ActionBox>
  );
}
