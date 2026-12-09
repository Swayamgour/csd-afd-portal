import React, { useState } from 'react';
import { Eye, MessageSquare, Banknote, Upload, CheckCircle2, XCircle } from 'lucide-react';
import AddPaymentDetailsModal from './modals/AddPaymentDetailsModal.jsx';
import UploadSupplyOrderModal from './modals/UploadSupplyOrderModal.jsx';
import ApproveRejectModal from './modals/ApproveRejectModal.jsx';
import DepotNotesModal from './modals/DepotNotesModal.jsx';
import DemandSummaryModal from './modals/DemandSummaryModal.jsx';
import { useRecordPaymentDetailsMutation } from '../../redux/api/demandApi.js';
import { getErrorMessage } from '../../utils/apiError.js';
import {
  depotCanRecordPayment,
  depotCanUploadSupplyOrder,
  depotCanReject,
  hasPaymentDetails,
  hasSupplyOrderDocs,
  depotCanApprove,
  depotCanStage1Approve,
} from '../../utils/demandStatus.js';
import { useTranslation } from '../../i18n/index.js';

export default function DepotDemandActions({ demand, onChanged }) {
  const { isHindi } = useTranslation();
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [recordPaymentDetails] = useRecordPaymentDetailsMutation();
  const close = () => { setModal(null); setErr(''); };
  const id = demand._id || demand.id;

  const savePayment = async (payload) => {
    setSaving(true);
    setErr('');
    try {
      await recordPaymentDetails({ id, ...payload }).unwrap();
      close();
      onChanged && onChanged();
    } catch (e) {
      setErr(getErrorMessage(e, isHindi ? 'भुगतान विवरण सहेजा नहीं जा सका।' : 'Could not save payment details.'));
    } finally {
      setSaving(false);
    }
  };

  const btn = { display: 'inline-flex', alignItems: 'center', gap: 4 };
  return (
    <>
      <div className="row-actions">
        <button className="btn out" style={btn} onClick={() => setModal('summary')}><Eye size={13} /> {isHindi ? 'सारांश' : 'Summary'}</button>
        <button className="btn out" style={btn} onClick={() => setModal('notes')}><MessageSquare size={13} /> {isHindi ? 'टिप्पणियां' : 'Notes'}</button>
        {depotCanRecordPayment(demand) && !hasPaymentDetails(demand) && (
          <button className="btn" style={btn} onClick={() => setModal('payment')}><Banknote size={13} /> {isHindi ? 'भुगतान दर्ज करें' : 'Record payment'}</button>
        )}
        {depotCanUploadSupplyOrder(demand) && (
          <button className="btn out" style={btn} onClick={() => setModal('upload')}>
            <Upload size={13} /> {hasSupplyOrderDocs(demand) ? (isHindi ? 'सप्लाई ऑर्डर बदलें' : 'Replace supply order') : (isHindi ? 'सप्लाई ऑर्डर अपलोड' : 'Upload supply order')}
          </button>
        )}
        {(depotCanStage1Approve(demand) || depotCanRecordPayment(demand)) && (
          <button
            className="btn approve"
            style={btn}
            title={depotCanApprove(demand) ? '' : (isHindi ? 'पहले भुगतान विवरण दर्ज करें और सप्लाई ऑर्डर अपलोड करें' : 'Record payment details and upload supply order first')}
            onClick={() => setModal('approve')}
          >
            <CheckCircle2 size={13} /> {depotCanStage1Approve(demand) ? (isHindi ? 'स्वीकृत करें' : 'Approve') : (isHindi ? 'स्वीकृत एवं जारी करें' : 'Approve & issue')}
          </button>
        )}
        {depotCanReject(demand) && (
          <button className="btn reject" style={btn} onClick={() => setModal('reject')}><XCircle size={13} /> {isHindi ? 'अस्वीकार करें' : 'Reject'}</button>
        )}
      </div>

      <DemandSummaryModal isOpen={modal === 'summary'} onClose={close} demand={demand} />
      <DepotNotesModal isOpen={modal === 'notes'} onClose={close} demand={demand} />
      <AddPaymentDetailsModal isOpen={modal === 'payment'} onClose={close} demand={demand} onSave={savePayment} saving={saving} serverError={err} />
      <UploadSupplyOrderModal isOpen={modal === 'upload'} onClose={close} demand={demand} onSaved={onChanged} />
      <ApproveRejectModal isOpen={modal === 'approve'} onClose={close} demand={demand} mode="approve" onDone={onChanged} />
      <ApproveRejectModal isOpen={modal === 'reject'} onClose={close} demand={demand} mode="reject" onDone={onChanged} />
    </>
  );
}
