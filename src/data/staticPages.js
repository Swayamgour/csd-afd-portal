// Static content for public information pages (/info/:topic).
// Edit this file to change text, links, videos or manuals - no component change needed.

const AFD_SITE = 'https://afd.csdindia.gov.in';

/* ---------------- Videos ---------------- */
export const VIDEO_BASE = `${AFD_SITE}/wp-content/themes/csdafdonline/assets/media/videos`;

// `file` is appended to VIDEO_BASE. Use `url` instead for a full link.
// Leave both empty when the video link is not available yet.
export const VIDEOS = [
  { id: 'inauguration', title: 'CSD AFD Portal Inauguration :-', file: '' },
  { id: 'anniversary', title: 'CSD AFD Portal First Anniversary Celebration :-', file: '' },
  { id: 'registration', title: 'CSD AFD Portal Registration Process:-', file: '' },
  { id: 'shop-now', title: 'CSD AFD Portal Shop Now:-', file: 'ShopNow.mp4' },
];

export const videoSrc = (v) => v.url || (v.file ? `${VIDEO_BASE}/${v.file}` : '');

/* ---------------- User manuals ---------------- */
// Put the real download links in `url` (PDF link or a file placed in /public/manuals).
export const USER_MANUALS = [
  { id: 'registration', title: 'Registration Manual', url: '' },
  { id: 'beneficiary', title: 'Beneficiary Manual', url: '' },
  { id: 'depot', title: 'Depot Manual', url: '' },
];

/* ---------------- Revised procedure (static PDF) ---------------- */
export const REVISED_PROCEDURE_PDF = `${AFD_SITE}/wp-content/uploads/media/2024/10/REVISED-PROCEDURE.pdf`;

/* ---------------- Terms & Conditions ---------------- */
export const TERMS_HI = {
  title: 'नियम और शर्तें - ऑनलाइन पोर्टल के माध्यम से एएफडी1 सीएसडी आइटम की खरीद',
  items: [
    { t: 'मैं प्रमाणित करता हूँ कि मैं कैंटीन सेवा निदेशालय द्वारा जारी "पात्रता मानदंड" के अनुसार आइटम की खरीद के लिए पात्र हूँ। विस्तृत जानकारी', link: { label: 'पात्रता मानदंड', to: '/info/eligibility' }, after: ' लिंक में दी गई है।' },
    { t: 'वस्तु का उपयोग केवल व्यक्तिगत उपयोग के लिए किया जाएगा तथा इसे खरीद की तारीख से चार वर्ष (चार पहिया वाहनों को छोड़कर) (चार पहिया वाहनों के लिए – पांच वर्ष) पूरा होने से पहले बेचा/हस्तांतरित नहीं किया जाएगा।' },
    {
      t: 'नियमों के किसी भी उल्लंघन के मामले में, जैसे कि वेतन स्तर के अनुसार अयोग्य होना, गलत श्रेणी (अफ़सर/जेसीओ/ओआर) घोषित करना, 8 वर्ष से कम अंतराल के साथ चार पहिया वाहन खरीदना, और चार वर्ष से कम अंतराल के साथ दो पहिया वाहन/किसी अन्य एएफडी1 आइटम की खरीद, मैं निम्नलिखित कार्रवाई के लिए उत्तरदायी हूं:',
      sub: [
        '(ए) मेरी मांग रद्द कर दी जाएगी।',
        '(बी) मेरे सभी कैंटीन स्मार्ट कार्ड 3 साल के लिए ब्लॉक कर दिए जाएंगे।',
        '(सी) सेवारत व्यक्ति के मामले में - मेरी यूनिट को मेरे खिलाफ अनुशासनात्मक कार्रवाई शुरू करने के लिए सूचित किया जाएगा।',
      ],
    },
    { t: 'मैं समझता हूं कि - मैं रिफंड की मांग/अनुरोध को रद्द नहीं करूंगा क्योंकि यह खरीददारी फर्म डिमांड (एएफडी) के विरुद्ध की गई है।' },
    { t: 'मैं समझता हूं कि इस पोर्टल पर ऑनलाइन भुगतान विधि के लिए सभी "चार्जबैक/विवादों" पर विचार नहीं किया जाएगा क्योंकि राशि भारत की संचित निधि (सीएफआई) में जमा हो जाती है, यदि कोई रिफंड होगा तो उसे मैं डिपो/सीएसडी मुख्यालय से अलग से लूंगा, जारीकर्ता बैंक से नहीं।' },
    { t: 'मैं समझता हूं कि वैध आधारों पर (जैसे वाहन की डिलीवरी न होना आदि) रिफंड सीएसडी एचओ/डिपो में धन की उपलब्धता और नामित यूआरसी के माध्यम से संबंधित सीएसडी डिपो में लाभार्थी से रिफंड आवेदन प्राप्त होने के बाद सक्षम प्राधिकारी द्वारा अनुमोदन के अधीन है।' },
    { t: 'मैं वाहन पंजीकरण, बीमा प्रक्रिया को समझता हूँ और संबंधित राज्य के परिवहन पोर्टल विनियमन/डीलर कोटेशन और डीलर इनवॉइस में उल्लिखित वाहन की एक्स-शोरूम कीमत या जो भी लागू हो, उसके अनुसार भुगतान करता हूँ। मैं इसका अनुपालन करूँगा। मैं समझता हूँ कि इसमें सीएसडी की कोई भूमिका नहीं है।' },
    { t: "मैं डीलर द्वारा 'उपलब्धता प्रमाण पत्र में बताए गए डिलीवरी नियम व शर्तों को समझता हूं तथा स्वीकार करता हूं तथा तदनुसार मांग रखता हूं।" },
    { t: 'मैं समझता/समझती हूँ और पुष्टि करता/करती हूँ कि हस्तांतरित/लेन-देन की जा रही सभी राशियाँ मेरे अपने खाते से हैं, न कि किसी और के खाते से। यदि ऐसा है, तो संबंधित डिपो द्वारा मेरी माँग को अस्वीकार किया जा सकता है।' },
    { t: 'मैं घोषणा करता हूँ कि मेरे द्वारा कोई गलत सूचना/विवरण/डेटा प्रस्तुत नहीं किया जा रहा है और यदि बाद में कुछ भी पाया जाता है तो मैं सक्षम प्राधिकारी द्वारा आवश्यक दंडात्मक/अभियोजन कार्रवाई के लिए उत्तरदायी होऊंगा।' },
    { t: 'गुणवत्ता/स्थापना/बिक्री के बाद सेवा से संबंधित सभी मामलों के लिए, मैं संबंधित मूल उपकरण निर्माताओं (ओईएम) द्वारा प्रख्यापित प्रक्रिया/मानदंडों को स्वयं समझता हूं और उनका पालन करता हूं।' },
    { t: 'मुझे पता है कि मेरी सभी जमा राशि सीधे भारत की संचित निधि (सीएफआई) खाते में जा रही है, रिफंड (केवल वैध आधार पर) सीएसडी प्रतिष्ठानों द्वारा एक अलग सरकारी निधि (आवंटन/उपलब्धता के अधीन) से किया जाना है, इसलिए रिफंड प्रक्रिया (यदि पात्र है) डिपो को मेरे औपचारिक आवेदन की प्राप्ति की तारीख से तीन महीने तक का समय लग सकता है क्योंकि रिफंड को भारत सरकार (भारत सरकार) के बजट से व्यय की एक नई मद के रूप में माना जाता है।' },
    { t: 'मुझे ज्ञात है कि सीएसडी द्वारा मुझे भुगतान की जाने वाली किसी भी रिफंड राशि (यदि पात्र हो) पर कोई ब्याज देय नहीं होगा।' },
    { t: 'मैं उपरोक्त सभी शर्तों को स्वीकार करता हूँ।' },
  ],
};

export const TERMS_EN = {
  title: 'Terms & Conditions — Purchase of AFD1 CSD Items through Online Portal',
  items: [
    { t: 'I certify that I am eligible for purchase of the item as per the "Eligibility Criteria" issued by Canteen Service Directorate. Details are given in link', link: { label: 'ELIGIBILITY CRITERIA', to: '/info/eligibility' }, after: '.' },
    { t: 'The item will be used for personal use only and will not be sold/transferred before completion of four years (other than 4 wheelers) from date of purchase (for four-wheelers – five years).' },
    {
      t: 'In case of any violation of rules, like being ineligible as per Pay Level, declaring wrong category (Offr/ JCO/OR), purchase of four wheeler with a gap less than 8 years, and purchase of two wheeler/ any other AFD1 item with a gap of less than four years, I am liable to following actions:',
      sub: [
        '(a) My demand will be cancelled.',
        '(b) All my Canteen Smart Cards will be blocked for 3 years',
        '(c) In case of Serving Pers-my unit will be informed to initiate disciplinary action against me.',
      ],
    },
    { t: 'I understand that – I shall not cancel the demand/request for refund as this purchase being Against Firm Demand (AFD).' },
    { t: 'I understand that all "Chargeback/Disputes" for online payment method on this portal will not be entertained as the amount gets deposited to Consolidated Fund of India (CFI), refund if any will be taken by me separately from Depot/ CSD Head Office and not from the issuing bank.' },
    { t: 'I understand that refund on valid grounds (such as non-delivery of vehicle etc) subject to availability of funds at CSD HO/Depots and approval by the Competent Authority after receipt of refund application from the beneficiary at the concerned CSD Depot through nominated URCs.' },
    { t: "I understand and do on my own the vehicle registration, insurance process and pay cost as per the respective state's Parivahan Portal Regulations/dealer quote and on ex-showroom price of the vehicle mentioned in dealer invoice or as applicable. I will comply to it. I understand CSD has no role on the same." },
    { t: "I understand and accept to the Delivery Terms & Conditions as stated in the 'Availability Certificate by the dealer and accordingly placing the demand." },
    { t: 'I understand and confirm hereby that all the amounts being transferred/transacted are from my own account and not from others. If so, my demand can be rejected by the concerned depot.' },
    { t: 'I declare hereby that no false information/details/data are being submitted by me and if anything is found at a later stage I am liable for necessary penal/prosecution action by the Competent Authority.' },
    { t: 'For all matters related to quality/installation/after-sales service, I understand and follow on my own the procedure/norms as promulgated by the respective Original Equipment Manufacturers (OEMs).' },
    { t: 'I am aware that all my deposits are going directly into Consolidated Fund of India (CFI) account of Government of India (GoI), refund (on valid grounds only) is to be made by CSD Installations from a separate government fund (subject to allotment/availability), hence the refund process (if eligible) may take up to three months from the date of receipt of my formal application to the Depot since the refunds are treated as a fresh item of expenditure from the Government of India (GoI) budget.' },
    { t: 'I am aware that no interest will be payable on any refund amount (if eligible) being paid by CSD to me.' },
    { t: 'I accept all the above conditions.' },
  ],
};

/* ---------------- Contact Us ---------------- */
const AFD_HELP = 'afdcsdindiahelp[at]zohomail[dot]in';
const DDGCS = 'afd.ddgcs@csdindia.gov.in';
const AGM_DGM = ['agmafd@csdindia.gov.in', 'dgmafd@csdindia.gov.in'];
const ACCTS = 'acctsafdsupport@csdindia.gov.in';
const DEPOTS = 'Respective CSD Depots';
const DEPOT_LINK = { label: 'Depot Manager E-mail IDs', to: '/info/depot-contact-details' };

export const CONTACT_ADDRESS =
  'Integrated HQs of MoD (Army), QMG`s Branch, DDGCS, CS Dte, Wing-III, West Block-3, RK Puram, New Delhi-110066. Ph:011-26181892';

// to / copy: array of lines. Strings starting with "@" are not used - plain emails are auto-linked.
export const CONTACT_ROWS = [
  { q: 'Beneficiary Registration & Updation Issues', to: [AFD_HELP], copy: [CONTACT_ADDRESS, DDGCS] },
  { q: 'URC Registration & Updation issue', to: [DDGCS], copy: ['-do-'] },
  { q: 'Login & Password issue', to: [DDGCS], copy: ['-do-'] },
  { q: 'Issues Related To Smart Cards and policy/eligibility related queries', to: [DDGCS], copy: ['-do-'] },
  { q: 'Product Availability, Pricing and Dealer related queries', to: ['afdportal@csdindia.gov.in', 'supdtafd@csdindia.gov.in'], copy: AGM_DGM },
  { q: 'All Refund Issue After Demand is Placed in Portal', to: [DEPOTS], link: DEPOT_LINK, copy: ['Nil'] },
  { q: 'Issues related to Demand & LS Orders', to: [DEPOTS], copy: ['Respective Regional Managers'] },
  { q: 'All Refund Issue without placing Demand in Portal', to: [DEPOTS], link: DEPOT_LINK, copy: ['Nil'] },
  { q: 'All Payment Issues with respect to Payment Gateway (NSDL SurePay / SBIePay)', to: [DEPOTS], copy: [ACCTS] },
  { q: 'AFD-I Items Delivery Issues', to: [`${DEPOTS} & Respective Regional Managers`], copy: AGM_DGM },
  { q: 'CSD Beneficiary facing any issues with Nominated URCs', to: [DDGCS], copy: ['-'] },
  { q: 'Issues Related to CSD Dealers', to: [`${DEPOTS} & Respective Regional Managers`], copy: AGM_DGM },
  { q: 'Issues Related to Change of URC after placement of Demand', to: [DDGCS], copy: ['-'] },
  { q: 'Issues Related to Short Payment & Excess payment made by CSD beneficiary while placing Demand', to: [DEPOTS], copy: ['Nil'] },
  { q: 'Issues related to RTGS Payment made by CSD Beneficiary & Banks', to: [DEPOTS], copy: [ACCTS] },
];
