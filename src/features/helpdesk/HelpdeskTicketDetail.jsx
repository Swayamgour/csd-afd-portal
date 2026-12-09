import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Timeline } from '../../components/common/Timeline';


import { useAuth } from '../../context/AuthContext';
import { useGetTicketByIdQuery, useAddTicketMessageMutation, useAssignTicketMutation, useUpdateTicketStatusMutation, useGetKbArticlesQuery } from '../../redux/api/ticketApi';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskTicketDetail = () => {
  const { isHindi, locale } = useTranslation();
  const { id } = useParams();
  const { user } = useAuth();

  const { data: ticket, isLoading: loading, refetch } = useGetTicketByIdQuery(id);
  const [addTicketMessage, { isLoading: isSendingReply }] = useAddTicketMessageMutation();
  const [assignTicket, { isLoading: isAssigning }] = useAssignTicketMutation();
  const [updateTicketStatus, { isLoading: isUpdatingStatus }] = useUpdateTicketStatusMutation();

  const { data: kbArticles } = useGetKbArticlesQuery(
    ticket?.category ? { category: ticket.category } : undefined,
    { skip: !ticket?.category }
  );

  const suggestedKb = Array.isArray(kbArticles) ? kbArticles.slice(0, 3) : [];

  // Modals & Action States
  const [replyText, setReplyText] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);

  const [assignAgent, setAssignAgent] = useState('');
  const [escalateLevel, setEscalateLevel] = useState('Level 2 - Technical Team');
  const [escalateReason, setEscalateReason] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const handleSendReply = async () => {
    if (!replyText.trim() || !ticket) return;
    try {
      await addTicketMessage({
        id: ticket._id || ticket.id,
        body: replyText,
        isInternal: false,
      }).unwrap();
      setReplyText('');
      setActionSuccess(isHindi ? 'उत्तर नागरिक ईमेल और सूचना ट्रे पर भेज दिया गया है।' : 'Reply dispatched to citizen email and notification tray.');
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (e) {
      alert(e?.data?.message || e.message || (isHindi ? 'उत्तर भेजने में त्रुटि' : 'Error sending reply'));
    }
  };

  const handleAddInternalNote = async () => {
    if (!internalNote.trim() || !ticket) return;
    try {
      await addTicketMessage({
        id: ticket._id || ticket.id,
        body: internalNote,
        isInternal: true,
      }).unwrap();
      setInternalNote('');
      setActionSuccess(isHindi ? 'गोपनीय नोट ऑडिट इतिहास में पिन किया गया।' : 'Confidential note pinned to audit history.');
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (e) {
      alert(e?.data?.message || e.message || (isHindi ? 'नोट जोड़ने में त्रुटि' : 'Error adding note'));
    }
  };

  const handleAssign = async () => {
    if (!assignAgent || !ticket) return;
    try {
      await assignTicket({
        id: ticket._id || ticket.id,
        assignedTo: assignAgent,
      }).unwrap();
      setShowAssignModal(false);
      setActionSuccess(isHindi ? `टिकट सफलतापूर्वक ${assignAgent} को आवंटित किया गया।` : `Ticket successfully assigned to ${assignAgent}.`);
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (e) {
      alert(e?.data?.message || e.message || (isHindi ? 'टिकट आवंटित करने में त्रुटि' : 'Error assigning ticket'));
    }
  };

  const handleEscalate = async () => {
    if (!escalateReason || !ticket) return;
    try {
      await updateTicketStatus({
        id: ticket._id || ticket.id,
        status: 'ESCALATED',
        note: `Escalated to ${escalateLevel}: ${escalateReason}`,
      }).unwrap();
      setShowEscalateModal(false);
      setActionSuccess(isHindi ? `टिकट ${escalateLevel} पर एस्केलेट किया गया। SLA अलर्ट ट्रिगर हुआ।` : `Ticket escalated to ${escalateLevel}. SLA alert triggered.`);
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (e) {
      alert(e?.data?.message || e.message || (isHindi ? 'टिकट एस्केलेट करने में त्रुटि' : 'Error escalating ticket'));
    }
  };

  const handleResolve = async () => {
    if (!resolutionSummary || !ticket) return;
    try {
      await updateTicketStatus({
        id: ticket._id || ticket.id,
        status: 'RESOLVED',
        note: resolutionSummary,
      }).unwrap();
      setShowResolveModal(false);
      setActionSuccess(isHindi ? 'टिकट RESOLVED चिह्नित। नागरिक को समापन पुष्टि भेजी गई।' : 'Ticket marked RESOLVED. Closing confirmation sent to citizen.');
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (e) {
      alert(e?.data?.message || e.message || (isHindi ? 'टिकट हल करने में त्रुटि' : 'Error resolving ticket'));
    }
  };

  if (loading) return <Loader label={isHindi ? 'टिकट डोज़ियर, ऑडिट टाइमलाइन और एस्केलेशन मैट्रिक्स लोड हो रहा है...' : 'Loading ticket dossier, audit timeline, and escalation matrix...'} />;
  if (!ticket) return <div className="alert alert-danger">{isHindi ? 'टिकट संदर्भ नहीं मिला।' : 'Ticket reference not found.'}</div>;

  const ticketId = ticket.ticketNo || ticket._id || ticket.id;
  const complainantName = ticket.requester?.name || ticket.userName || (isHindi ? 'लाभार्थी' : 'Beneficiary');

  // Format messages as timeline
  const timelineItems = Array.isArray(ticket.messages)
    ? ticket.messages.map((m) => ({
        title: m.isInternal ? (isHindi ? 'आंतरिक स्टाफ नोट' : 'Internal Staff Note') : (isHindi ? 'उत्तर संदेश' : 'Response Message'),
        desc: m.body,
        by: m.author?.name || (isHindi ? 'स्टाफ अधिकारी' : 'Staff Officer'),
        time: m.createdAt ? new Date(m.createdAt).toLocaleString(locale) : '',
        type: m.isInternal ? 'internal_note' : 'reply',
      }))
    : [];

  return (
    <div className="helpdesk-ticket-detail-view">
      <PageHeader
        title={`${isHindi ? 'शिकायत टिकट' : 'Incident Ticket'}: ${ticketId}`}
        subtitle={`${isHindi ? 'रिपोर्टकर्ता:' : 'Reported by'} ${complainantName}`}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: isHindi ? 'टिकट' : 'Tickets', href: '/helpdesk/tickets' },
          { label: ticketId },
        ]}
        actions={
          <div className="portal-flex-align-center-gap-sm">
            <StatusBadge status={ticket.status} />
            <Link to="/helpdesk/tickets">
              <Button variant="outline" size="sm">{isHindi ? 'कतार पर वापस जाएं' : 'Back to Queue'}</Button>
            </Link>
          </div>
        }
      />

      {actionSuccess && (
        <div className="alert alert-success alert-dismissible-flex">
          <span>✓ {actionSuccess}</span>
          <button className="portal-btn-dismiss" onClick={() => setActionSuccess('')}>✕</button>
        </div>
      )}

      {/* 3-COLUMN HELPDESK WORKSPACE */}
      <div className="helpdesk-ticket-grid-3">
        
        {/* COLUMN 1: LEFT - TICKET & CITIZEN INFORMATION */}
        <div className="portal-flex-col-gap-md">
          <Card title={isHindi ? 'टिकट जानकारी' : 'Ticket Information'}>
            <div className="portal-flex-col-gap-sm-text">
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'टिकट आईडी' : 'TICKET ID'}</span>
                <strong>{ticketId}</strong>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'श्रेणी' : 'CATEGORY'}</span>
                <span className="badge badge-subtle-slate">{ticket.category || (isHindi ? 'सामान्य' : 'General')}</span>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'गंभीरता' : 'SEVERITY'}</span>
                <span className="badge badge-subtle-danger">{ticket.severity || 'NORMAL'}</span>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'प्राप्ति स्रोत' : 'INTAKE SOURCE'}</span>
                <span>{ticket.source || 'PORTAL'}</span>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'निर्माण दिनांक एवं समय' : 'CREATED DATE & TIME'}</span>
                <span>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleString(locale) : '-'}</span>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'SLA समाधान देय तिथि' : 'SLA RESOLUTION DUE'}</span>
                <strong className="helpdesk-val-danger">
                  {ticket.sla?.resolutionDue ? new Date(ticket.sla.resolutionDue).toLocaleString(locale) : (isHindi ? 'मानक SLA सक्रिय' : 'Standard SLA Active')}
                </strong>
              </div>
            </div>
          </Card>

          <Card title={isHindi ? 'लाभार्थी डोज़ियर' : 'Beneficiary Dossier'}>
            <div className="portal-flex-col-gap-sm-text">
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'नागरिक / पूर्व सैनिक' : 'CITIZEN / VETERAN'}</span>
                <strong>{complainantName}</strong>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'मोबाइल संख्या' : 'MOBILE NUMBER'}</span>
                <span>{ticket.requester?.mobile || (isHindi ? '+91 सत्यापित मोबाइल' : '+91 Verified Mobile')}</span>
              </div>
              <div>
                <span className="helpdesk-label-muted">{isHindi ? 'ईमेल' : 'EMAIL'}</span>
                <span>{ticket.requester?.email || 'N/A'}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* COLUMN 2: CENTER - CONVERSATION & TIMELINE */}
        <div className="portal-flex-col-gap-md">
          <Card title={isHindi ? 'नागरिक प्रश्न एवं विवरण' : 'Citizen Query & Description'}>
            <div className="helpdesk-query-card">
              <h4 className="helpdesk-query-title">{ticket.subject}</h4>
              <p className="helpdesk-query-desc">{ticket.description}</p>
            </div>
          </Card>

          {/* Conversation / Audit Timeline */}
          <Card title={isHindi ? 'गतिविधि एवं संवाद टाइमलाइन' : 'Activity & Communication Timeline'}>
            {timelineItems.length === 0 ? (
              <p className="muted small">{isHindi ? 'अभी तक कोई उत्तर या नोट दर्ज नहीं हुआ है।' : 'No replies or notes logged yet.'}</p>
            ) : (
              <Timeline items={timelineItems} />
            )}
          </Card>

          {/* Citizen Reply Box */}
          <Card title={isHindi ? 'लाभार्थी को उत्तर दें' : 'Respond to Beneficiary'}>
            <div className="portal-flex-col-gap-sm">
              <textarea
                rows={4}
                className="form-control"
                placeholder={isHindi ? 'नागरिक को आधिकारिक समाधान अपडेट या स्पष्टीकरण लिखें...' : 'Compose official resolution update or clarification to citizen...'}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="portal-flex-between-center">
                <span className="portal-subtext-muted">
                  {isHindi ? 'यह संदेश लाभार्थी को SMS और ईमेल सूचना के माध्यम से भेजा जाएगा।' : 'This message will be dispatched via SMS & Email notification to beneficiary.'}
                </span>
                <Button size="sm" onClick={handleSendReply} loading={isSendingReply} disabled={!replyText.trim()}>
                  {isHindi ? 'नागरिक उत्तर भेजें' : 'Send Citizen Response'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Internal Staff Confidential Note */}
          <Card title={isHindi ? 'आंतरिक गोपनीय नोट (केवल अधिकारियों के लिए)' : 'Internal Confidential Note (Restricted to Officials)'}>
            <div className="portal-flex-col-gap-sm">
              <textarea
                rows={2}
                className="form-control"
                placeholder={isHindi ? 'आंतरिक निष्कर्ष, भुगतान ट्रेस UTR या एस्केलेशन कारण दर्ज करें (नागरिक से छिपा हुआ)...' : 'Log internal finding, payment trace UTR, or escalation reason (hidden from citizen)...'}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
              />
              <div className="portal-flex-end">
                <Button variant="secondary" size="sm" onClick={handleAddInternalNote} disabled={!internalNote.trim()}>
                  {isHindi ? 'गोपनीय नोट पिन करें' : 'Pin Confidential Note'}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* COLUMN 3: RIGHT - 4-LEVEL ESCALATION, SLA, ACTIONS, KB SUGGESTIONS */}
        <div className="portal-flex-col-gap-md">
          
          {/* INLINE WORKFLOW: ASSIGN */}
          {showAssignModal && (
            <Card
              className="border-accent mb-3"
              title={isHindi ? 'अधिकारी को टिकट आवंटित करें' : 'Assign Ticket to Officer'}
              headerAction={
                <Button variant="outline" size="sm" onClick={() => setShowAssignModal(false)}>
                  {isHindi ? 'रद्द करें' : 'Cancel'}
                </Button>
              }
            >
              <div className="space-y-3">
                <Input
                  label={isHindi ? 'अधिकारी उपयोगकर्ता नाम या नाम' : 'Officer Username or Name'}
                  placeholder="e.g. nodal_delhi"
                  value={assignAgent}
                  onChange={(e) => setAssignAgent(e.target.value)}
                />
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" onClick={() => setShowAssignModal(false)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
                  <Button size="sm" loading={isAssigning} onClick={handleAssign}>{isHindi ? 'आवंटित करें' : 'Assign'}</Button>
                </div>
              </div>
            </Card>
          )}

          {/* INLINE WORKFLOW: ESCALATE */}
          {showEscalateModal && (
            <Card
              className="border-accent mb-3"
              title={isHindi ? 'शिकायत स्तर एस्केलेट करें' : 'Escalate Incident Tier'}
              headerAction={
                <Button variant="outline" size="sm" onClick={() => setShowEscalateModal(false)}>
                  {isHindi ? 'रद्द करें' : 'Cancel'}
                </Button>
              }
            >
              <div className="space-y-3">
                <Select
                  label={isHindi ? 'लक्षित एस्केलेशन स्तर' : 'Escalate Target Level'}
                  value={escalateLevel}
                  onChange={(e) => setEscalateLevel(e.target.value)}
                  options={[
                    { value: 'Level 2 - Technical Team', label: isHindi ? 'स्तर 2: तकनीकी गेटवे टीम' : 'Level 2: Technical Gateway Team' },
                    { value: 'Level 3 - Specialist Officer', label: isHindi ? 'स्तर 3: क्वार्टरमास्टर विशेषज्ञ' : 'Level 3: Quartermaster Specialist' },
                    { value: 'Level 4 - CSD HQ Escalation', label: isHindi ? 'स्तर 4: सीएसडी मुख्यालय निदेशालय' : 'Level 4: CSD Head Office Directorate' },
                  ]}
                />
                <div className="form-field">
                  <label className="form-label">{isHindi ? 'एस्केलेशन का कारण' : 'Reason for Escalation'}</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder={isHindi ? 'बताएं कि इसमें वरिष्ठ हस्तक्षेप की आवश्यकता क्यों है...' : 'Explain why this requires senior intervention...'}
                    value={escalateReason}
                    onChange={(e) => setEscalateReason(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" onClick={() => setShowEscalateModal(false)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
                  <Button size="sm" loading={isUpdatingStatus} onClick={handleEscalate}>{isHindi ? 'एस्केलेशन की पुष्टि करें' : 'Confirm Escalation'}</Button>
                </div>
              </div>
            </Card>
          )}

          {/* INLINE WORKFLOW: RESOLVE */}
          {showResolveModal && (
            <Card
              className="border-accent mb-3"
              title={isHindi ? 'शिकायत को हल चिह्नित करें' : 'Mark Incident as Resolved'}
              headerAction={
                <Button variant="outline" size="sm" onClick={() => setShowResolveModal(false)}>
                  {isHindi ? 'रद्द करें' : 'Cancel'}
                </Button>
              }
            >
              <div className="space-y-3">
                <div className="form-field">
                  <label className="form-label">{isHindi ? 'नागरिक के लिए समाधान सारांश' : 'Resolution Summary to Citizen'}</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    placeholder={isHindi ? 'किए गए समाधान चरण और लाभार्थी को सलाह लिखें...' : 'State the resolution steps taken and advice to beneficiary...'}
                    value={resolutionSummary}
                    onChange={(e) => setResolutionSummary(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" onClick={() => setShowResolveModal(false)}>{isHindi ? 'रद्द करें' : 'Cancel'}</Button>
                  <Button size="sm" loading={isUpdatingStatus} onClick={handleResolve}>{isHindi ? 'समाधान सबमिट करें' : 'Submit Resolution'}</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Action Hub */}
          <Card title={isHindi ? 'टिकट शासन कार्रवाइयाँ' : 'Ticket Governance Actions'}>
            <div className="portal-flex-col-gap-xs">
              <Button variant="outline" size="sm" fullWidth onClick={() => {
                setShowAssignModal(true);
                setShowEscalateModal(false);
                setShowResolveModal(false);
              }}>
                {isHindi ? 'अधिकारी आवंटित / पुनः आवंटित करें' : 'Assign / Reassign Officer'}
              </Button>
              <Button variant="secondary" size="sm" fullWidth onClick={() => {
                setShowEscalateModal(true);
                setShowAssignModal(false);
                setShowResolveModal(false);
              }}>
                {isHindi ? 'शिकायत स्तर एस्केलेट करें' : 'Escalate Incident Tier'}
              </Button>
              <Button variant="primary" size="sm" fullWidth onClick={() => {
                setShowResolveModal(true);
                setShowAssignModal(false);
                setShowEscalateModal(false);
              }}>
                {isHindi ? 'टिकट हल एवं बंद करें' : 'Resolve & Close Ticket'}
              </Button>
            </div>
          </Card>

          {/* Suggested Knowledge Base SOPs */}
          <Card title={isHindi ? 'सुझाए गए ज्ञान आधार SOP' : 'Suggested Knowledge Base SOPs'}>
            {suggestedKb.length === 0 ? (
              <p className="muted small">{isHindi ? 'इस श्रेणी के लिए कोई लेख टैग नहीं किया गया है।' : 'No articles tagged for this category.'}</p>
            ) : (
              <div className="portal-flex-col-gap-sm">
                {suggestedKb.map((art) => (
                  <div key={art._id || art.id} className="helpdesk-kb-item">
                    <Link to={`/helpdesk/knowledge-base/${art._id || art.id}`} className="helpdesk-kb-link">
                      {art.title}
                    </Link>
                    <p className="helpdesk-kb-snippet">
                      {art.content ? art.content.slice(0, 80) + '...' : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HelpdeskTicketDetail;
