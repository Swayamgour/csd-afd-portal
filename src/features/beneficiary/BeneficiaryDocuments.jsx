import React, { useState } from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DocumentViewer from '../../components/common/DocumentViewer.jsx';
import FileUpload from '../../components/common/FileUpload.jsx';
import { useGetMyProfileQuery, useUploadBeneficiaryDocumentMutation, useUploadFileMutation } from '../../redux/api/beneficiaryApi.js';
import {
  AlertCircle, CheckCircle2, FileText
} from 'lucide-react';
import { getErrorMessage } from '../../utils/apiError.js';
import Loader from '../../components/common/Loader.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function BeneficiaryDocuments() {
  const { isHindi } = useTranslation();
  const { data: profileResp, isLoading } = useGetMyProfileQuery();
  const profile = profileResp?.data || {};

  const [uploadFileMutation, { isLoading: isUploadingFile }] = useUploadFileMutation();
  const [uploadBeneficiaryDocMutation, { isLoading: isSavingDoc }] = useUploadBeneficiaryDocumentMutation();

  const [docType, setDocType] = useState('SERVICE_ID');
  const [uploadMsg, setUploadMsg] = useState({ text: '', type: '' });

  const rawDocs = profile.documents || [];
  const documents = Array.isArray(rawDocs) ? rawDocs : Object.entries(rawDocs).map(([key, val]) => ({
    name: key.replace(/([A-Z])/g, ' $1').toUpperCase(),
    url: typeof val === 'string' ? val : val?.url,
    status: typeof val === 'object' && val?.status ? val.status : 'Uploaded'
  })).filter(d => Boolean(d.url));

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploadMsg({ text: '', type: '' });
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await uploadFileMutation(formData).unwrap();
      const fileUrl = uploadRes?.url || uploadRes?.data?.url || uploadRes?.file?.url || '';

      const beneficiaryId = profile._id || profile.id;
      if (beneficiaryId) {
        await uploadBeneficiaryDocMutation({
          id: beneficiaryId,
          body: {
            type: docType,
            documentType: docType,
            name: file.name,
            fileUrl,
            status: 'VERIFIED'
          }
        }).unwrap();
      }

      setUploadMsg({ text: isHindi ? `दस्तावेज़ "${file.name}" सफलतापूर्वक अपलोड और सुरक्षित सीएसडी वॉल्ट में सहेजा गया।` : `Document "${file.name}" uploaded and recorded to secure CSD vault successfully.`, type: 'success' });
    } catch (err) {
      setUploadMsg({ text: getErrorMessage(err), type: 'error' });
    }
  };

  return (
    <div className="beneficiary-docs-page">
      <PageHeader
        title={isHindi ? 'लाभार्थी दस्तावेज़ वॉल्ट' : 'Beneficiary Documents Vault'}
        subtitle={isHindi ? 'डिजिटल रूप से संग्रहीत रक्षा प्रमाणपत्र, स्वीकृति आदेश और सत्यापित सरकारी दस्तावेज़' : 'Digitally archived defence certificates, sanction orders, and verified government credentials'}
      />

      {uploadMsg.text && (
        <div className={`panel p-3 mb-3 row align-center gap-1 small ${uploadMsg.type === 'success' ? 'bg-green-soft border-green text-green' : 'bg-red-soft border-bad text-danger'}`}>
          {uploadMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{uploadMsg.text}</span>
        </div>
      )}

      <div className="grid-2-col gap-2 mb-3">
        <Card title={isHindi ? 'सत्यापित सेवा एवं खरीद दस्तावेज़' : 'Verified Service & Procurement Documents'}>
          {isLoading ? (
            <Loader label={isHindi ? 'दस्तावेज़ लोड हो रहे हैं' : 'Loading documents'} />
          ) : documents.length === 0 ? (
            <div className="text-center py-4 muted">
              <FileText size={32} className="muted block mx-auto mb-2 dim" />
              <p className="small mb-0">{isHindi ? 'आपके डिजिटल वॉल्ट में अभी कोई दस्तावेज़ अपलोड नहीं है।' : 'No documents uploaded yet in your digital vault.'}</p>
              <p className="micro muted">{isHindi ? 'फॉर्म का उपयोग करके अपने सेवा प्रमाणपत्र या पेंशन विवरण अपलोड करें।' : 'Upload your service certificates or pension statements using the form.'}</p>
            </div>
          ) : (
            <div className="doc-list-grid">
              {documents.map((doc, idx) => (
                <DocumentViewer
                  key={idx}
                  name={doc.name || doc.documentType || `${isHindi ? 'दस्तावेज़' : 'Document'} ${idx + 1}`}
                  size={doc.size || (isHindi ? 'सत्यापित सरकारी क्लाउड' : 'Verified Government Cloud')}
                  status={doc.status || (isHindi ? 'सत्यापित' : 'Verified')}
                />
              ))}
            </div>
          )}
        </Card>

        <Card title={isHindi ? 'नया या नवीनीकृत दस्तावेज़ अपलोड करें' : 'Upload New or Renewal Document'}>
          <div className="form-field mb-2">
            <label className="form-label">{isHindi ? 'दस्तावेज़ प्रकार' : 'Document Type'}</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="form-control"
            >
              <option value="SERVICE_ID">{isHindi ? 'सेवा पहचान पत्र / पूर्व सैनिक कार्ड' : 'Service Identity Card / Ex-Servicemen Card'}</option>
              <option value="PAYSLIP">{isHindi ? 'नवीनतम वेतन पर्ची / पेंशन विवरण' : 'Latest Pay Slip / Pension Statement'}</option>
              <option value="PAN">{isHindi ? 'पैन कार्ड प्रति' : 'PAN Card Copy'}</option>
              <option value="AVAILMENT_CERT">{isHindi ? 'CO हस्ताक्षरित उपलब्धता प्रमाणपत्र' : 'CO Signed Availment Certificate'}</option>
              <option value="DRIVING_LICENSE">{isHindi ? 'ड्राइविंग लाइसेंस प्रति' : 'Driving License Copy'}</option>
              <option value="DEALER_QUOTA">{isHindi ? 'डीलर मूल्य कोटा पुष्टि' : 'Dealer Price Quota Confirmation'}</option>
            </select>
          </div>

          <FileUpload
            label={isHindi ? 'प्रमाणपत्र अपलोड करें (PDF / छवि)' : 'Upload Certificate (PDF / Image)'}
            helperText={isHindi ? 'हस्ताक्षरित उपलब्धता प्रमाणपत्र, फॉर्म-16 या आईडी कार्ड (अधिकतम 5MB)' : 'Counter-signed Availment Certificate, Form-16, or ID Card up to 5MB'}
            disabled={isUploadingFile || isSavingDoc}
            onFileSelect={handleFileUpload}
          />

          {(isUploadingFile || isSavingDoc) && (
            <div className="mt-2 text-center small muted">
              <Loader variant="inline" size="sm" label={isHindi ? 'फ़ाइल सरकारी वॉल्ट में सुरक्षित की जा रही है...' : 'Archiving file in government vault...'} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
