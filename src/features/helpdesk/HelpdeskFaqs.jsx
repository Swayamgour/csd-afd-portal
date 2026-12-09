import React, { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { SearchInput } from '../../components/common/SearchInput';
import { useTranslation } from '../../i18n/index.js';

export const HelpdeskFaqs = () => {
  const { isHindi } = useTranslation();
  const [search, setSearch] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = isHindi
    ? [
        {
          q: 'यदि SBI ePay के माध्यम से राशि कट गई हो लेकिन मांग की स्थिति Payment Pending दिखाती हो तो लाभार्थी को क्या करना चाहिए?',
          a: 'नागरिक को तुरंत दूसरा भुगतान न करने की सलाह दें। स्वचालित साइबर ट्रेजरी पुश के माध्यम से भुगतान स्थिति आमतौर पर 2 से 4 घंटे में मिलान हो जाती है। यदि 24 घंटे बाद भी मिलान न हो, तो नागरिक 14-अंकीय बैंक संदर्भ / UTR संख्या प्रदान करें। हेल्पडेस्क एजेंट सीएसडी भुगतान गेटवे मिलान के माध्यम से मैन्युअल जांच कर सकते हैं।'
        },
        {
          q: 'क्या सेवानिवृत्त JCO वेतन स्तर 7-9 पात्रता सीमा से अधिक मूल्य के वाहन के लिए आवेदन कर सकता है?',
          a: 'नहीं। सीएसडी एएफडी पोर्टल लाभार्थी मास्टर प्रोफ़ाइल में संग्रहीत सेवा रैंक और प्रमाणित वेतन स्तर के आधार पर उत्पाद चयन को स्वचालित रूप से प्रतिबंधित करता है। यदि किसी व्यक्ति को मानद रैंक या संशोधित वेतन आयोग समानता प्राप्त हुई है, तो उन्हें मांग दर्ज करने से पहले अपना सेवा जानकारी प्रोफ़ाइल अपडेट कर संशोधित पीपीओ अपलोड करना होगा।'
        },
        {
          q: 'OEM किसी अनुमोदित मांग को चेसिस और इंजन नंबर कैसे आवंटित करता है?',
          a: 'डिपो द्वारा औपचारिक विभागीय स्वीकृति देने और भुगतान प्रमाणित होने के बाद, मांग OEM पोर्टल पर भेजे गए आदेश में बदल जाती है। OEM नोडल अधिकारी आदेश टैब पर जाकर डीलरशिप आवंटन सत्यापित करता है, 17-वर्णों का VIN चेसिस नंबर व इंजन नंबर दर्ज करता है और फ़ैक्टरी चालान प्रमाणपत्र अपलोड करता है।'
        },
        {
          q: 'स्तर 1 हेल्पडेस्क शिकायत समाधान के लिए मानक SLA क्या है?',
          a: 'स्तर 1 हेल्पडेस्क टिकटों की पावती 2 घंटे के भीतर दी जानी चाहिए और 24 घंटे के भीतर समाधान या एस्केलेशन किया जाना चाहिए। 24 घंटे से अधिक समय तक अनसुलझे टिकट स्वतः SLA उल्लंघन करते हैं और स्तर 2 तकनीकी टीम को पर्यवेक्षी अलर्ट भेजते हैं।'
        },
        {
          q: 'अंतिम वाहन सुपुर्दगी के लिए लाभार्थी को डीलरशिप पर कौन-से दस्तावेज़ ले जाने होंगे?',
          a: 'लाभार्थी को प्रस्तुत करना होगा: (1) मूल सैन्य / रक्षा पहचान पत्र, (2) पोर्टल से जनरेट हस्ताक्षरित व मुहरबंद सीएसडी आपूर्ति आदेश, (3) सरकारी फोटो पहचान प्रमाण (आधार/पैन), और (4) मूल भुगतान चालान रसीद।'
        }
      ]
    : [
        {
          q: 'What should a beneficiary do if amount is debited via SBI ePay but demand status shows Payment Pending?',
          a: 'Advise the citizen not to initiate a second payment immediately. Payment status usually reconciles within 2 to 4 hours via automated cyber treasury push. If not reconciled after 24 hours, the citizen should provide the 14-digit Bank Reference / UTR Number. The Helpdesk agent can trigger a manual inquiry via CSD Payments gateway reconciliation.'
        },
        {
          q: 'Can a retired JCO apply for a vehicle exceeding Pay Level 7-9 entitlement ceiling?',
          a: 'No. The CSD AFD portal automatically restricts product selection based on the Service Rank and certified Pay Level stored in the beneficiary master profile. If an individual has been granted honorary rank or revised pay commission parity, they must first update their Service Information profile and upload the revised PPO before generating a demand.'
        },
        {
          q: 'How does an OEM allocate the Chassis and Engine number to an approved Demand?',
          a: 'Once the Depot grants formal departmental sanction and payment is certified, the Demand transforms into an Order routed to the OEM Portal. The OEM nodal officer accesses the Orders tab, verifies the dealership allocation, enters the 17-character VIN Chassis Number and Engine Number, and uploads the factory invoice certificate.'
        },
        {
          q: 'What is the standard SLA for Level 1 Helpdesk grievance resolution?',
          a: 'Level 1 Helpdesk tickets must be acknowledged within 2 hours and resolved or escalated within 24 hours. Tickets remaining unresolved after 24 hours automatically breach SLA and trigger a supervisory alert to Level 2 Technical Team.'
        },
        {
          q: 'What documents must the beneficiary carry to the dealership for final vehicle handover?',
          a: 'The beneficiary must present: (1) Original Military / Defense ID Card, (2) Signed & Stamped CSD Supply Order generated from the portal, (3) Government photo identity proof (Aadhaar/PAN), and (4) Original payment challan receipt.'
        }
      ];

  const filteredFaqs = faqs.filter(f =>
    f.q.toLowerCase().includes(search.toLowerCase()) ||
    f.a.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="helpdesk-faqs-page">
      <PageHeader
        title={isHindi ? 'अक्सर पूछे जाने वाले प्रश्न (FAQs)' : 'Frequently Answered Inquiries (FAQs)'}
        subtitle={isHindi ? 'फ्रंटलाइन ग्राहक सहायता कर्मचारियों के लिए त्वरित संदर्भ समाधान स्क्रिप्ट' : 'Quick reference resolution scripts for frontline customer support staff'}
        breadcrumbs={[
          { label: isHindi ? 'हेल्पडेस्क' : 'Helpdesk', href: '/helpdesk/dashboard' },
          { label: 'FAQs' }
        ]}
      />

      <Card className="mb-md">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isHindi ? 'कीवर्ड से FAQs फ़िल्टर करें (जैसे ePay, पात्रता, चेसिस, SLA)...' : 'Filter FAQs by keywords (e.g. ePay, entitlement, Chassis, SLA)...'}
        />
      </Card>

      <div className="portal-flex-col-gap-sm">
        {filteredFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={idx} className="faq-card-wrapper">
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className={`faq-accordion-btn ${isOpen ? 'is-open' : ''}`}
              >
                <span>{faq.q}</span>
                <span className="faq-accordion-icon">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <div className="faq-accordion-body">
                  {faq.a}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
