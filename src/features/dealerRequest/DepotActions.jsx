import React, { useState } from 'react';
import { FileText, Camera, Building } from 'lucide-react';
import Button from '../../components/common/Button.jsx';
import Select from '../../components/common/Select.jsx';
import Input from '../../components/common/Input.jsx';
import { useSubmitDepotVerificationMutation, useUploadDealerRequestPhotosMutation } from '../../redux/api/dealerRequestApi.js';
import { fileSrc, placeholderPhoto } from './dealerRequestUtils.js';
import { getErrorMessage } from '../../utils/apiError.js';
import { ErrorBanner, RemarksField, ActionBox } from './ActionBits.jsx';
import { useTranslation } from '../../i18n/index.js';

export default function DepotActions({ request, close }) {
  const { isHindi } = useTranslation();
  // Letter 201 Form State
  const [officerName, setOfficerName] = useState('');
  const [personnelNo, setPersonnelNo] = useState('');
  const [signatoryRole, setSignatoryRole] = useState('DEPOT_MANAGER');
  const [reportUrl, setReportUrl] = useState('');
  const [letterUrl, setLetterUrl] = useState('');
  const [photos, setPhotos] = useState([]);
  const [comments, setComments] = useState('');
  const [uploadingItem, setUploadingItem] = useState(null);

  const [err, setErr] = useState('');

  const [submitVerification, { isLoading: submitting }] = useSubmitDepotVerificationMutation();
  const [uploadFile] = useUploadDealerRequestPhotosMutation();

  if (request.status !== 'WITH_DEPOT') return null;

  const handleDocUpload = async (field, file) => {
    if (!file) return;
    setUploadingItem(field);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('files', file);
      const res = await uploadFile(fd).unwrap();
      const url = Array.isArray(res) ? res[0]?.url : res?.files?.[0]?.url;
      if (url) {
        if (field === 'report') setReportUrl(url);
        if (field === 'letter') setLetterUrl(url);
      }
    } catch (e) {
      setErr(getErrorMessage(e, `Failed to upload ${field}`));
    } finally {
      setUploadingItem(null);
    }
  };

  const handlePhotosUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingItem('photos');
    setErr('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res = await uploadFile(fd).unwrap();
      const list = Array.isArray(res) ? res : res?.files || [];
      const newUrls = list.map((item) => item.url).filter(Boolean);
      setPhotos((prev) => [...prev, ...newUrls]);
    } catch (e) {
      setErr(getErrorMessage(e, 'Failed to upload photos'));
    } finally {
      setUploadingItem(null);
    }
  };

  const submitLetter201 = async () => {
    setErr('');
    if (!officerName.trim()) return setErr(isHindi ? 'सत्यापन अधिकारी का नाम आवश्यक है।' : 'Verifying Officer Name is required.');
    if (!personnelNo.trim()) return setErr(isHindi ? 'कार्मिक संख्या आवश्यक है।' : 'Personnel Number is required.');
    if (!reportUrl) return setErr(isHindi ? 'भौतिक सत्यापन रिपोर्ट दस्तावेज़ आवश्यक है।' : 'Physical Verification Report document is required.');
    if (!letterUrl) return setErr(isHindi ? 'हस्ताक्षरित डिपो पुष्टि पत्र आवश्यक है।' : 'Signed Depot Confirmation Letter is required.');
    if (!photos.length) return setErr(isHindi ? 'कम से कम 1 शोरूम फ़ोटो अपलोड करें।' : 'Upload at least 1 showroom photo.');
    if (!/^\d{10}$/.test(personnelNo)) {
      setErr(isHindi ? 'कार्मिक संख्या ठीक 10 अंकों की होनी चाहिए।' : 'Personnel Number must be exactly 10 digits.');
      return;
    }

    try {
      await submitVerification({
        id: request._id,
        verifyingOfficerName: officerName.trim(),
        verifyingOfficerPersonnelNo: personnelNo.trim(),
        signatoryRole,
        physicalVerificationReportUrl: reportUrl,
        depotConfirmationLetterUrl: letterUrl,
        showroomPhotos: photos,
        comments: comments.trim() || undefined,
      }).unwrap();
      close();
    } catch (e) {
      setErr(getErrorMessage(e));
    }
  };

  return (
    <ActionBox title={isHindi ? 'डीलर सत्यापित करें और प्रशासन को सबमिट करें (सीएसडी पत्र 201)' : 'Verify dealer & submit to Admin (CSD Letter 201)'}>
      <ErrorBanner message={err} />

      {(
        <div>
          <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, marginBottom: 12, border: '1px solid #e2e8f0' }}>
            <div className="small font-semibold">{isHindi ? 'सीएसडी पत्र 201 (04 अगस्त 2026) प्रत्यक्ष भौतिक सत्यापन' : 'CSD Letter 201 (04 Aug 2026) Direct Physical Verification'}</div>
            <div className="micro muted">
              {isHindi
                ? 'डिपो डीलरशिप परिसर का भौतिक सत्यापन करता है और 3 मद सबमिट करता है: भौतिक सत्यापन रिपोर्ट, शोरूम फ़ोटो और डिपो पुष्टि पत्र। (डिपो OEM से दस्तावेज़ नहीं मांगता)।'
                : 'Depot conducts physical verification of dealership premises and submits 3 items: Physical Verification Report, Showroom Photos, and Depot Confirmation Letter. (Depot does NOT demand documents from OEM).'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 12 }}>
            <Input
              id="depot-officer-name"
              label={isHindi ? 'सत्यापन अधिकारी का नाम' : 'Verifying Officer Name'}
              required
              value={officerName}
              onChange={(e) => setOfficerName(e.target.value)}
              placeholder={isHindi ? 'उदा. सूबेदार मेजर राजेश कुमार' : 'e.g. Subedar Major Rajesh Kumar'}
            />
            <Input
              id="depot-officer-no"
              label={isHindi ? 'कार्मिक संख्या' : 'Personnel Number'}
              required
              value={personnelNo}
              onChange={(e) => setPersonnelNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={isHindi ? '10 अंकों की कार्मिक संख्या दर्ज करें' : 'Enter 10-digit personnel number'}
              maxLength={10}
              inputMode="numeric"
              pattern="[0-9]{10}"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10, marginBottom: 12 }}>
            {/* 1. Physical Verification Report */}
            <div style={{ border: reportUrl ? '1px solid #86efac' : '1px dashed #cbd5e1', padding: 10, borderRadius: 6, background: reportUrl ? '#f0fdf4' : '#fff' }}>
              <div className="small font-semibold mb-0-5">{isHindi ? '1. भौतिक सत्यापन रिपोर्ट *' : '1. Physical Verification Report *'}</div>
              {reportUrl ? (
                <div className="micro text-success mb-1 font-semibold">{isHindi ? 'रिपोर्ट अपलोड हो गई' : 'Report uploaded'}</div>
              ) : (
                <div className="micro muted mb-1">{isHindi ? 'सत्यापित परिसर रिपोर्ट अपलोड करें' : 'Upload verified premises report'}</div>
              )}
              <input type="file" id="depot-report-file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={(e) => handleDocUpload('report', e.target.files?.[0])} />
              <Button size="xs" variant="outline" icon={FileText} loading={uploadingItem === 'report'} onClick={() => document.getElementById('depot-report-file')?.click()}>
                {reportUrl ? (isHindi ? 'रिपोर्ट बदलें' : 'Replace Report') : (isHindi ? 'रिपोर्ट अपलोड करें' : 'Upload Report')}
              </Button>
            </div>

            {/* 3. Depot Confirmation Letter */}
            <div style={{ border: letterUrl ? '1px solid #86efac' : '1px dashed #cbd5e1', padding: 10, borderRadius: 6, background: letterUrl ? '#f0fdf4' : '#fff' }}>
              <div className="small font-semibold mb-0-5">{isHindi ? '3. डिपो पुष्टि पत्र *' : '3. Depot Confirmation Letter *'}</div>
              {letterUrl ? (
                <div className="micro text-success mb-1 font-semibold">{isHindi ? 'पत्र अपलोड हो गया' : 'Letter uploaded'}</div>
              ) : (
                <div className="micro muted mb-1">{isHindi ? 'डिपो/एरिया प्रबंधक/OIC द्वारा हस्ताक्षरित' : 'Signed by Depot/Area Manager/OIC'}</div>
              )}
              <input type="file" id="depot-letter-file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }} onChange={(e) => handleDocUpload('letter', e.target.files?.[0])} />
              <Button size="xs" variant="outline" icon={Building} loading={uploadingItem === 'letter'} onClick={() => document.getElementById('depot-letter-file')?.click()}>
                {letterUrl ? (isHindi ? 'पत्र बदलें' : 'Replace Letter') : (isHindi ? 'हस्ताक्षरित पत्र अपलोड करें' : 'Upload Signed Letter')}
              </Button>
            </div>
          </div>

          {/* 2. Showroom Photographs */}
          <div style={{ border: '1px solid #e2e8f0', padding: 10, borderRadius: 6, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="small font-semibold">{isHindi ? `2. शोरूम फ़ोटोग्राफ़ * (${photos.length} अपलोड)` : `2. Showroom Photographs * (${photos.length} uploaded)`}</span>
              <input type="file" id="depot-photos-file" accept=".jpg,.jpeg,.png,.webp" multiple style={{ display: 'none' }} onChange={handlePhotosUpload} />
              <Button size="xs" variant="outline" icon={Camera} loading={uploadingItem === 'photos'} onClick={() => document.getElementById('depot-photos-file')?.click()}>
                {isHindi ? 'फ़ोटो जोड़ें' : 'Add Photos'}
              </Button>
            </div>
            {photos.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {photos.map((p, i) => (
                  <div key={i} style={{ width: 50, height: 40, borderRadius: 4, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#f8fafc' }}>
                    <img
                      src={fileSrc(p)}
                      alt={`Photo ${i + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = placeholderPhoto(`Photo ${i + 1}`);
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <RemarksField id="depot-verification-comments" label={isHindi ? 'सत्यापन टिप्पणियां' : 'Verification Remarks'} value={comments} onChange={setComments} />

          <div style={{ marginTop: 12 }}>
            <Button size="sm" loading={submitting} onClick={submitLetter201}>
              {isHindi ? 'सत्यापित करें व प्रशासन को सबमिट करें' : 'Verify & submit to Admin'}
            </Button>
          </div>
        </div>
      )}
    </ActionBox>
  );
}
