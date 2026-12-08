import React, { useEffect, useRef, useState } from 'react';
import {
  CreditCard, ShieldCheck, AlertCircle, Landmark
} from 'lucide-react';
import Button from './Button.jsx';
import {
  useGetPaymentGatewaysQuery,
  useCreatePaymentMutation,
  useMockCompletePaymentMutation,
} from '../../redux/api/paymentApi.js';
import { demandAmount } from '../../utils/demandStatus.js';
import { getErrorMessage } from '../../utils/apiError.js';
import {
  isFormPostCheckout,
  submitGatewayForm,
  rememberPendingPayment,
  gatewayLabel,
  gatewayUnavailableText,
} from '../../utils/gatewayCheckout.js';
import Loader from './Loader.jsx';

function makeIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Pay a depot-approved demand online via NSDL SurePay (NDML) / SBIePay hosted redirect gateways.
 *  - Gateways come from GET /payments/gateways. The beneficiary selects one, POST /payments/initiate returns
 *    { paymentId, paymentNo, checkout: { type: 'FORM_POST', action, fields } }, and the browser submits
 *    the exact signed/encrypted form POST to the gateway.
 *  - Dev/UAT mock mode works only when the backend is explicitly running PAYMENT_PROVIDER=mock.
 * Not available when a loan is availed (Direct Bank Transfer only) - enforced on both client and backend.
 */
export default function OnlinePaymentCard({ demand, onCancel, onPaid }) {
  const demandId = demand?._id || demand?.id;
  const amount = demandAmount(demand);
  const hasLoan = Boolean(demand?.loan?.isLoan || demand?.hasLoan);

  const { data: gateways = [], isLoading: loadingGateways, isError: gatewaysError, error: gatewaysErrObj } = useGetPaymentGatewaysQuery();
  const [createPayment] = useCreatePaymentMutation();
  const [mockComplete] = useMockCompletePaymentMutation();

  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const idemKeyRef = useRef(makeIdempotencyKey());

  const usable = gateways.filter((g) => g.available);
  const redirectMode = gateways.length > 0;

  useEffect(() => {
    if (!selected && usable.length === 1) {
      setSelected(usable[0].gateway);
    }
  }, [usable, selected]);

  // Issue a fresh idempotency key if user switches demand or gateway
  useEffect(() => {
    idemKeyRef.current = makeIdempotencyKey();
  }, [demandId, selected]);

  const money = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;

  const pay = async () => {
    if (submittingRef.current || busy) return;
    setError('');

    if (!demandId) {
      setError('Invalid demand reference.');
      return;
    }
    if (hasLoan) {
      setError('Online payment is unavailable when a loan is availed.');
      return;
    }
    if (redirectMode && !selected) {
      setError('Please choose an available payment gateway.');
      return;
    }

    submittingRef.current = true;
    setBusy(true);
    try {
      const init = await createPayment({
        demandId,
        ...(redirectMode ? { gateway: selected } : {}),
        idempotencyKey: idemKeyRef.current,
      }).unwrap();

      // Hosted redirect gateway (NSDL SurePay / SBIePay)
      if (isFormPostCheckout(init.checkout)) {
        rememberPendingPayment({
          paymentId: init.paymentId,
          paymentNo: init.paymentNo,
          demandId,
          gateway: init.gateway,
        });
        submitGatewayForm(init.checkout);
        return; // browser is navigating to gateway; keep lock active
      }

      // Dev/UAT mock provider
      if (init.checkout?.provider === 'mock') {
        await mockComplete({ gatewayOrderId: init.gatewayOrderId, outcome: 'success' }).unwrap();
        idemKeyRef.current = makeIdempotencyKey();
        onPaid?.({ paymentId: init.paymentId, paymentNo: init.paymentNo });
        submittingRef.current = false;
        setBusy(false);
        return;
      }

      throw new Error('Payment gateway returned an invalid checkout payload. Please try again.');
    } catch (err) {
      setError(getErrorMessage(err, err?.message || 'Could not start the payment. Please try again.'));
      // Allow a fresh attempt on failure
      idemKeyRef.current = makeIdempotencyKey();
      submittingRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="card" id="online-payment-section" style={{ border: '2px solid var(--color-primary-light, #3b82f6)' }}>
      <div className="card-header between">
        <div>
          <h2 className="card-title flex items-center gap-2">
            <CreditCard size={20} className="text-brand" />
            Pay online
          </h2>
          <p className="card-subtitle">
            Demand {demand?.demandNo || demandId} · {demand?.productSnapshot?.name || demand?.productId?.name || demand?.productName || 'AFD item'}
          </p>
        </div>
        {onCancel && (
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={busy}>
            Close
          </Button>
        )}
      </div>

      <div className="card-body">
        <div className="panel p-3 bg-slate-50 border border-slate-200 rounded text-center mb-3">
          <span className="small muted block">Net amount payable</span>
          <p className="h2 text-brand font-bold my-1">{money(amount)}</p>
        </div>

        {hasLoan && (
          <div className="alert-banner warning mb-3 flex items-center gap-2" role="alert">
            <AlertCircle size={18} />
            <span>Online payment can only be used when no loan is availed. Please use Direct Bank Transfer for this demand.</span>
          </div>
        )}

        {error && (
          <div className="alert-banner error mb-3 flex items-center gap-2" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {!hasLoan && loadingGateways && (
          <div className="mb-3"><Loader variant="inline" size="sm" label="Loading payment options…" /></div>
        )}

        {!hasLoan && redirectMode && (
          <fieldset className="mb-3" style={{ border: 0, padding: 0 }} disabled={busy}>
            <legend className="small font-semibold mb-2">Choose a payment gateway</legend>
            <div className="flex-col gap-2">
              {gateways.map((g) => {
                const reasonText = g.enabled === false ? gatewayUnavailableText('GATEWAY_DISABLED') : gatewayUnavailableText(g.reason);
                return (
                  <label
                    key={g.gateway}
                    className={`checkout-radio-card ${selected === g.gateway ? 'active' : ''}`}
                    style={g.available ? undefined : { opacity: 0.55, cursor: 'not-allowed' }}
                  >
                    <input
                      type="radio"
                      name="payment-gateway"
                      value={g.gateway}
                      checked={selected === g.gateway}
                      disabled={!g.available}
                      onChange={() => setSelected(g.gateway)}
                    />
                    <span className="checkout-radio-card-title row align-center gap-1">
                      <Landmark size={16} aria-hidden /> {g.label || gatewayLabel(g.gateway)}
                    </span>
                    <span className="small muted">
                      {g.available ? 'Net banking, cards and UPI on the gateway’s secure page' : reasonText}
                    </span>
                  </label>
                );
              })}
            </div>
            {usable.length === 0 && (
              <p className="small text-danger mt-2">No online gateway is available right now. Please use Direct Bank Transfer.</p>
            )}
          </fieldset>
        )}

        {!hasLoan && gatewaysError && (
          <p className="small text-danger mb-3">
            {getErrorMessage(gatewaysErrObj, 'Could not load the gateway list right now.')}
          </p>
        )}

        <ul className="small muted mb-3" style={{ paddingLeft: '1.1rem' }}>
          <li>You will be redirected to the payment gateway&rsquo;s secure page. Do not press Back or close the window until you return here.</li>
          <li>Pay for a demand only once. If a duplicate payment occurs, it is flagged for refund automatically.</li>
          <li>Never share your OTP or PIN with anyone.</li>
        </ul>

        <div className="flex justify-end gap-2 pt-2 border-t">
          {onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
          )}
          <Button
            variant="primary"
            loading={busy}
            disabled={hasLoan || busy || loadingGateways || (redirectMode && (usable.length === 0 || !selected))}
            onClick={pay}
          >
            {busy ? 'Redirecting to gateway…' : `Pay ${money(amount)}`}
          </Button>
        </div>

        <div className="row align-center gap-1 mt-2 small muted">
          <ShieldCheck size={14} color="#16a34a" /> <span>Payments are independently verified with the gateway before your demand moves ahead.</span>
        </div>
      </div>
    </div>
  );
}
