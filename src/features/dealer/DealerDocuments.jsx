import React from 'react';
import PageHeader from '../../components/common/PageHeader.jsx';
import Card from '../../components/common/Card.jsx';
import DocumentViewer from '../../components/common/DocumentViewer.jsx';
import FileUpload from '../../components/common/FileUpload.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DealerDocuments() {
  const { isHindi } = useTranslation();
  const docs = [
    { name: isHindi ? 'डीलर संस्थागत समझौता एवं शून्य शुल्क वचनपत्र.pdf' : 'Dealer Institutional Agreement & Zero Fee Undertaking.pdf', size: '2.4 MB', status: isHindi ? 'अनुमोदित' : 'Approved' },
    { name: isHindi ? 'वाहन सुपुर्दगी प्रपत्र (टेम्पलेट अनुलग्नक-G).pdf' : 'Vehicle Handover Form (Template Annexure-G).pdf', size: '420 KB', status: isHindi ? 'आधिकारिक प्रपत्र' : 'Official Form' },
    { name: isHindi ? 'GST छूट एवं कर चालान निर्देश.pdf' : 'GST Exemption & Tax Invoicing Directive.pdf', size: '890 KB', status: isHindi ? 'परिपत्र' : 'Circular' }
  ];

  return (
    <div className="dealer-docs-page">
      <PageHeader
        title={isHindi ? 'डीलरशिप डिलीवरी दस्तावेज़ एवं प्रमाण' : 'Dealership Delivery Documents & Proofs'}
        subtitle={isHindi ? 'ग्राहक डिलीवरी रसीदें, GST चालान परिपत्र और शून्य शुल्क वचनपत्र' : 'Customer delivery receipts, GST invoicing circulars, and zero fee undertakings'}
      />
      <div className="grid-2-col gap-2">
        <Card title={isHindi ? 'आधिकारिक डिलीवरी दस्तावेज़' : 'Official Delivery Documents'}>
          {docs.map((d, i) => (
            <DocumentViewer key={i} name={d.name} size={d.size} status={d.status} />
          ))}
        </Card>
        <Card title={isHindi ? 'हस्ताक्षरित गेटपास / डिलीवरी प्रमाण अपलोड करें' : 'Upload Signed Gatepass / Delivery Proof'}>
          <FileUpload
            label={isHindi ? 'ग्राहक सुपुर्दगी रसीद अपलोड करें' : 'Upload Customer Handover Receipt'}
            helperText={isHindi ? 'हस्ताक्षरित सुपुर्दगी प्रमाण (5MB तक PDF / JPG)' : 'Signed handover proof (PDF / JPG up to 5MB)'}
            onFileSelect={(f) => {
              if (f) alert(isHindi ? `दस्तावेज़ "${f.name}" सीएसडी रिकॉर्ड में अपलोड किया गया।` : `Document "${f.name}" uploaded to CSD records.`);
            }}
          />
        </Card>
      </div>
    </div>
  );
}
