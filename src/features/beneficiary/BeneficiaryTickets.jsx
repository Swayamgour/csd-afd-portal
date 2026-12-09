import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import Button from '../../components/common/Button.jsx';
import Input from '../../components/common/Input.jsx';
import Select from '../../components/common/Select.jsx';
import { useGetTicketsQuery, useCreateTicketMutation } from '../../redux/api/ticketApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function BeneficiaryTickets() {
  const { t, locale, isHindi } = useTranslation();
  const { user } = useAuth();
  const { data: ticketsData, isLoading: loading, isFetching, refetch } = useGetTicketsQuery();
  const [createTicket, { isLoading: submitting }] = useCreateTicketMutation();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Supply Order');
  const [description, setDescription] = useState('');
  const [toast, setToast] = useState('');

  const tickets = Array.isArray(ticketsData)
    ? ticketsData
    : Array.isArray(ticketsData?.items)
    ? ticketsData.items
    : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      alert(isHindi ? 'कृपया विषय और समस्या विवरण भरें।' : 'Please fill in subject and issue description.');
      return;
    }

    try {
      await createTicket({
        subject,
        category,
        description,
        severity: 'MEDIUM',
      }).unwrap();

      setShowCreateForm(false);
      setSubject('');
      setDescription('');
      setToast(isHindi ? 'सहायता टिकट सफलतापूर्वक पंजीकृत हो गया।' : 'Support ticket registered successfully.');
      setTimeout(() => setToast(''), 5000);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'टिकट बनाने में विफल' : 'Failed to create ticket'));
    }
  };

  const columns = [
    {
      header: isHindi ? 'टिकट आईडी' : 'Ticket ID',
      accessor: 'ticketNo',
      render: (row) => <span className="font-semibold text-brand">{row.ticketNo || row._id}</span>,
    },
    { header: isHindi ? 'विषय / समस्या' : 'Subject / Issue', accessor: 'subject' },
    { header: isHindi ? 'श्रेणी' : 'Category', accessor: 'category' },
    {
      header: isHindi ? 'गंभीरता' : 'Severity',
      accessor: 'severity',
      render: (row) => (
        <span className="badge-pill badge-primary badge-sm">
          {row.severity || 'NORMAL'}
        </span>
      ),
    },
    {
      header: isHindi ? 'दर्ज तिथि' : 'Logged On',
      accessor: 'createdAt',
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString(locale) : '-'),
    },
    {
      header: t('common.status'),
      accessor: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: t('common.actions'),
      accessor: '_id',
      render: (row) => (
        <Link to={`/helpdesk/tickets`} className="btn sm out">
          {isHindi ? 'संवाद देखें' : 'Conversation'}
        </Link>
      ),
    },
  ];

  return (
    <div className="beneficiary-tickets-page">
      <PageHeader
        title={isHindi ? 'सहायता एवं शिकायत टिकट' : 'Support & Grievance Tickets'}
        subtitle={isHindi ? 'AFD मांगों, भुगतान या डीलर अनुपालन से संबंधित प्रश्न या शिकायत दर्ज करें।' : 'Submit queries or grievance requests regarding AFD demands, payments, or dealer compliance.'}
        actions={
          <div className="row gap-1">
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={isFetching}
              onClick={() => refetch()}
            >
              {t('common.refresh')}
            </Button>
            <Button
              variant="primary"
              icon={PlusCircle}
              onClick={() => setShowCreateForm(!showCreateForm)}
            >
              {showCreateForm ? (isHindi ? 'फ़ॉर्म बंद करें' : 'Close Form') : (isHindi ? 'नई शिकायत दर्ज करें' : 'Raise New Grievance')}
            </Button>
          </div>
        }
      />

      {toast && (
        <div className="alert-banner success mb-2 small" role="alert">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {showCreateForm && (
        <Card
          title={isHindi ? 'औपचारिक शिकायत / पूछताछ टिकट पंजीकृत करें' : 'Register Formal Grievance / Inquiry Ticket'}
          subtitle={isHindi ? 'सीएसडी एएफडी हेल्पडेस्क नोडल टीम को प्रत्यक्ष प्रेषण' : 'Direct escalation to CSD AFD Helpdesk nodal team'}
          className="mb-4"
          headerActions={
            <Button variant="outline" size="sm" onClick={() => setShowCreateForm(false)}>
              {t('common.close')}
            </Button>
          }
        >
          <form onSubmit={handleCreate} className="ticket-form">
            <Select
              id="ticketCat"
              label={isHindi ? 'समस्या श्रेणी' : 'Issue Category'}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { value: 'Supply Order', label: isHindi ? 'सप्लाई ऑर्डर डिलीवरी में देरी' : 'Supply Order Delivery Delay' },
                { value: 'Payment Reconciliation', label: isHindi ? 'भुगतान / चालान सत्यापन' : 'Payment / Challan Verification' },
                { value: 'Dealer Compliance', label: isHindi ? 'शोरूम / डीलरशिप द्वारा अधिक शुल्क' : 'Showroom / Dealership Overcharging' },
                { value: 'Eligibility', label: isHindi ? 'रैंक / सेवा पात्रता विसंगति' : 'Rank / Service Entitlement Discrepancy' },
                { value: 'Technical Issue', label: isHindi ? 'पोर्टल / दस्तावेज़ अपलोड समस्या' : 'Portal / Document Upload Glitch' },
              ]}
              className="mb-2"
            />
            <Input
              id="ticketSubject"
              label={isHindi ? 'संक्षिप्त विषय' : 'Subject Brief'}
              placeholder={isHindi ? 'जैसे हिसार डीलरशिप से वाहन मिलने में देरी' : 'e.g. Delay in vehicle handover from Hisar dealership'}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="mb-2"
            />
            <div className="form-field mb-3">
              <label className="form-label" htmlFor="ticketDesc">{isHindi ? 'विस्तृत विवरण' : 'Detailed Description'}</label>
              <textarea
                id="ticketDesc"
                rows={4}
                className="form-control"
                placeholder={isHindi ? 'मांग संख्या, डिपो नाम या शोरूम का पूरा विवरण दें...' : 'Provide complete facts, demand number, depot name, or showroom details...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                {isHindi ? 'टिकट जमा करें' : 'Submit Ticket'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <DataTable columns={columns} data={tickets} loading={loading} />
      </Card>
    </div>
  );
}
