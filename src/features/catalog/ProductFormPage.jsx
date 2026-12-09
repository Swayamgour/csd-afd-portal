import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Package, IndianRupee, Layers, CheckCircle2, AlertCircle, Upload, UploadCloud, Image as ImageIcon, Trash2, Star, Plus, Link as LinkIcon, Palette
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';

import { Button } from '../../components/common/Button.jsx';

import { useGetProductByIdQuery, useGetProductsQuery, useGetCategoriesQuery, useCreateProductMutation, useUpdateProductMutation, useUploadFilesMutation } from '../../redux/api/productApi.js';
import { useGetOemProductsQuery, useCreateOemProductMutation, useUpdateOemProductMutation } from '../../redux/api/oemApi.js';
import { useGetOemsQuery } from '../../redux/api/orgApi.js';
import { categoryKind, fieldsFor, KIND_LABEL, COMMON_COLORS } from './categoryFields.js';
import Loader from '../../components/common/Loader.jsx';
import { TAX_CLASS_TABLE, computePrice, taxClassNo } from '../../config/taxClass.js';
import { API_ORIGIN } from '../../config/env.js';
import { useTranslation } from '../../i18n/index.js';

const resolveImageSrc = (url) => {
  if (!url || typeof url !== 'string') return '';
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

// colours saved as objects ({name, hex, price}); old products may only have a comma separated string / string array
function colorsFromProduct(product) {
  if (Array.isArray(product.colors) && product.colors.length) {
    return product.colors.map((c) => (typeof c === 'string' ? { name: c, hex: '#cccccc', price: '', images: [] } : { name: c.name || '', hex: c.hex || '#cccccc', price: c.price ?? '', images: Array.isArray(c.images) ? c.images : [] }));
  }
  const legacy = product.attributes?.colors;
  if (legacy) return String(legacy).split(',').map((n) => n.trim()).filter(Boolean).map((name) => ({ name, hex: '#cccccc', price: '', images: [] }));
  return [];
}

export function ProductFormPage() {
  const { isHindi, locale } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const isEdit = Boolean(id);
  const isOem = location.pathname.startsWith('/oem');
  const backUrl = isOem ? '/oem/products' : '/csd/products';

  // API hooks
  const { data: rawProduct, isLoading: isLoadingProduct } = useGetProductByIdQuery(id, { skip: !isEdit });
  const { data: csdProductsData } = useGetProductsQuery({ limit: 100 }, { skip: !isEdit || Boolean(rawProduct) });
  const { data: oemProductsData } = useGetOemProductsQuery({ limit: 100 }, { skip: !isEdit || Boolean(rawProduct) || !isOem });

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: oems = [] } = useGetOemsQuery();

  const [createCsdProduct, { isLoading: isCreatingCsd }] = useCreateProductMutation();
  const [updateCsdProduct, { isLoading: isUpdatingCsd }] = useUpdateProductMutation();
  const [createOemProduct, { isLoading: isCreatingOem }] = useCreateOemProductMutation();
  const [updateOemProduct, { isLoading: isUpdatingOem }] = useUpdateOemProductMutation();
  const [uploadFiles, { isLoading: isUploadingFiles }] = useUploadFilesMutation();

  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  const product = React.useMemo(() => {
    if (!isEdit) return null;
    if (rawProduct?.data) return rawProduct.data;
    if (rawProduct?._id || rawProduct?.id) return rawProduct;
    const csdList = Array.isArray(csdProductsData?.items) ? csdProductsData.items : (Array.isArray(csdProductsData) ? csdProductsData : []);
    const oemList = Array.isArray(oemProductsData?.items) ? oemProductsData.items : (Array.isArray(oemProductsData) ? oemProductsData : []);
    return [...csdList, ...oemList].find((p) => String(p._id || p.id) === String(id)) || null;
  }, [isEdit, rawProduct, csdProductsData, oemProductsData, id]);

  // OEM + existing product that is live: only price and images can be changed (HO verifies the change).
  // A NEW product that is still waiting / rejected can be edited fully.
  const unapprovedNew = product?.approval?.type === 'NEW' && ['PENDING', 'REJECTED'].includes(product?.approval?.status);
  const lockedEdit = Boolean(isOem && isEdit && product && !unapprovedNew);

  const [formState, setFormState] = useState({
    name: '',
    sku: '',
    indexNo: '',
    categoryId: '',
    oemId: '',
    variant: '',
    afdType: 'AFD_I',
    price: '', // Sale Price (optional)
    basicPrice: '', // Base Price
    taxClass: '',
    engineCapacity: '',
    fuelType: 'Petrol',
    imageUrl: '',
    images: [],
    status: 'ACTIVE',
    description: '',
    specs: {}, // category specific fields (stored in product.attributes)
    colors: [], // [{ name, hex, price }]
  });

  const [errors, setErrors] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (product) {
      // a price / image update that is still waiting for HO: show the OEM what it sent
      const pend = product.approval?.status === 'PENDING' && product.approval?.type === 'UPDATE' ? product.approval.pendingChanges || {} : {};
      const baseImages = Array.isArray(pend.images) ? pend.images : product.images;
      const prodImages = Array.isArray(baseImages) && baseImages.length > 0
        ? baseImages.filter(Boolean)
        : (product.imageUrl ? [product.imageUrl] : []);

      setFormState({
        name: product.name || '',
        sku: product.sku || product.indexNo || '',
        indexNo: product.indexNo || product.sku || '',
        categoryId: product.categoryId?._id || product.categoryId || (categories[0]?._id || ''),
        oemId: product.oemId?._id || product.oemId || (oems[0]?._id || ''),
        variant: product.variant || '',
        afdType: product.afdType || 'AFD_I',
        price: pend.price ?? (product.price || ''),
        basicPrice: product.basicPrice || '',
        taxClass: product.taxClass || '',
        engineCapacity: product.engineCapacity || '',
        fuelType: product.fuelType || 'Petrol',
        imageUrl: prodImages[0] || product.imageUrl || '',
        images: prodImages,
        status: product.status || 'ACTIVE',
        description: product.description || '',
        specs: { ...(product.attributes || {}) },
        colors: colorsFromProduct(
          Array.isArray(pend.colors) ? { ...product, colors: pend.colors } : product
        ),
      });
    } else if (!isEdit && categories.length > 0) {
      setFormState((prev) => ({
        ...prev,
        categoryId: prev.categoryId || categories[0]?._id || categories[0]?.code || '',
        oemId: prev.oemId || oems[0]?._id || oems[0]?.code || '',
      }));
    }
  }, [product, isEdit, categories, oems]);

  const selectedCategory = categories.find((c) => String(c._id || c.code) === String(formState.categoryId));
  const kind = categoryKind(selectedCategory);
  const specFields = fieldsFor(kind, formState.specs?.applianceType);

  const getField = (f) => (f.top ? formState[f.key] ?? '' : formState.specs?.[f.key] ?? '');
  const setField = (f, value) =>
    setFormState((prev) => (f.top ? { ...prev, [f.key]: value } : { ...prev, specs: { ...prev.specs, [f.key]: value } }));

  const handleCategoryChange = (categoryId) => {
    const cat = categories.find((c) => String(c._id || c.code) === String(categoryId));
    const k = categoryKind(cat);
    setFormState((prev) => ({
      ...prev,
      categoryId,
      afdType: k === 'appliance' ? 'AFD_II' : 'AFD_I',
      fuelType: k === 'appliance' ? '' : prev.fuelType || 'Petrol',
    }));
  };

  // ---- colours ----
  const addColor = (name = '', hex = '#cccccc') =>
    setFormState((prev) => {
      if (name && prev.colors.some((c) => c.name.toLowerCase() === name.toLowerCase())) return prev;
      return { ...prev, colors: [...prev.colors, { name, hex, price: '', images: [] }] };
    });
  const updateColor = (i, patch) =>
    setFormState((prev) => ({ ...prev, colors: prev.colors.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) }));
  // ---- per-colour images ----
  const [colorUploading, setColorUploading] = useState(-1);
  const [colorUrlInput, setColorUrlInput] = useState({});
  const addColorImages = (i, urls) =>
    setFormState((prev) => ({
      ...prev,
      colors: prev.colors.map((c, idx) => (idx === i ? { ...c, images: [...new Set([...(c.images || []), ...urls])] } : c)),
    }));
  const removeColorImage = (i, url) =>
    setFormState((prev) => ({
      ...prev,
      colors: prev.colors.map((c, idx) => (idx === i ? { ...c, images: (c.images || []).filter((u) => u !== url) } : c)),
    }));
  const uploadColorImages = async (i, fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024);
    if (!files.length) {
      setUploadError(isHindi ? 'केवल छवि फ़ाइलें (अधिकतम 10MB) अपलोड की जा सकती हैं।' : 'Only image files (max 10MB) can be uploaded.');
      setTimeout(() => setUploadError(''), 5000);
      return;
    }
    try {
      setColorUploading(i);
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      const res = await uploadFiles(fd).unwrap();
      const items = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      const newUrls = items.map((it) => it.url).filter(Boolean);
      if (newUrls.length > 0) {
        addColorImages(i, newUrls);
        setUploadError('');
        setUploadSuccess(isHindi ? `${newUrls.length} रंग फ़ोटो सफलतापूर्वक अपलोड किए गए!` : `Uploaded ${newUrls.length} colour photo(s) successfully!`);
        setTimeout(() => setUploadSuccess(''), 4000);
      }
    } catch (err) {
      setUploadError(err?.data?.message || err?.message || (isHindi ? 'रंग छवि अपलोड विफल' : 'Colour image upload failed'));
      setTimeout(() => setUploadError(''), 6000);
    } finally {
      setColorUploading(-1);
    }
  };
  const addColorImageUrl = (i) => {
    const url = (colorUrlInput[i] || '').trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/api/v1/files/')) {
      setUploadError(isHindi ? 'कृपया एक मान्य HTTP/HTTPS छवि URL दर्ज करें।' : 'Please enter a valid HTTP/HTTPS image URL.');
      setTimeout(() => setUploadError(''), 4000);
      return;
    }
    addColorImages(i, [url]);
    setColorUrlInput((prev) => ({ ...prev, [i]: '' }));
  };

  const removeColor = (i) => setFormState((prev) => ({ ...prev, colors: prev.colors.filter((_, idx) => idx !== i) }));

  const handleFilesSelected = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const validFiles = [];
    const errs = [];

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        errs.push(isHindi ? `"${file.name}" एक मान्य छवि फ़ाइल नहीं है।` : `"${file.name}" is not a valid image file.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        errs.push(isHindi ? `"${file.name}" 10MB सीमा से अधिक है।` : `"${file.name}" exceeds 10MB limit.`);
        continue;
      }
      validFiles.push(file);
    }

    if (errs.length > 0) {
      setUploadError(errs.join(' '));
      setTimeout(() => setUploadError(''), 6000);
    }

    if (validFiles.length === 0) return;

    try {
      setUploadError('');
      const fd = new FormData();
      validFiles.forEach((f) => fd.append('files', f));

      const res = await uploadFiles(fd).unwrap();
      const uploadedItems = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
      const newUrls = uploadedItems.map((item) => item.url).filter(Boolean);

      if (newUrls.length > 0) {
        setFormState((prev) => {
          const existing = prev.images || [];
          const updated = [...existing, ...newUrls];
          return {
            ...prev,
            images: updated,
            imageUrl: updated[0] || prev.imageUrl || '',
          };
        });
        setUploadSuccess(isHindi ? `${newUrls.length} छवि(याँ) सफलतापूर्वक अपलोड की गईं!` : `Uploaded ${newUrls.length} image(s) successfully!`);
        setTimeout(() => setUploadSuccess(''), 4000);
      }
    } catch (err) {
      setUploadError(err?.data?.message || err?.message || (isHindi ? 'छवियां अपलोड करने में विफल' : 'Failed to upload images'));
      setTimeout(() => setUploadError(''), 6000);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleAddUrl = (e) => {
    if (e) e.preventDefault();
    const url = urlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/api/v1/files/')) {
      setUploadError(isHindi ? 'कृपया एक मान्य HTTP/HTTPS छवि URL दर्ज करें' : 'Please enter a valid HTTP/HTTPS image URL');
      setTimeout(() => setUploadError(''), 4000);
      return;
    }
    setFormState((prev) => {
      const existing = prev.images || [];
      if (existing.includes(url)) {
        setUploadError(isHindi ? 'यह छवि URL पहले से ही गैलरी में मौजूद है' : 'This image URL is already in the gallery');
        setTimeout(() => setUploadError(''), 3000);
        return prev;
      }
      const updated = [...existing, url];
      return {
        ...prev,
        images: updated,
        imageUrl: updated[0] || prev.imageUrl || '',
      };
    });
    setUrlInput('');
    setUploadSuccess(isHindi ? 'छवि URL गैलरी में जोड़ा गया!' : 'Image URL added to gallery!');
    setTimeout(() => setUploadSuccess(''), 3000);
  };

  const handleRemoveImage = (indexToRemove) => {
    setFormState((prev) => {
      const updated = (prev.images || []).filter((_, i) => i !== indexToRemove);
      return {
        ...prev,
        images: updated,
        imageUrl: updated[0] || '',
      };
    });
  };

  const handleSetCover = (indexToCover) => {
    setFormState((prev) => {
      const list = [...(prev.images || [])];
      const [chosen] = list.splice(indexToCover, 1);
      const updated = [chosen, ...list];
      return {
        ...prev,
        images: updated,
        imageUrl: chosen,
      };
    });
  };

  const handleMoveImage = (index, direction) => {
    setFormState((prev) => {
      const list = [...(prev.images || [])];
      const newIndex = index + direction;
      if (newIndex < 0 || newIndex >= list.length) return prev;
      const temp = list[index];
      list[index] = list[newIndex];
      list[newIndex] = temp;
      return {
        ...prev,
        images: list,
        imageUrl: list[0] || '',
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formState.name.trim()) newErrors.name = isHindi ? 'उत्पाद का नाम आवश्यक है' : 'Product name is required';
    if (!formState.sku.trim()) newErrors.sku = isHindi ? 'SKU / इंडेक्स संख्या आवश्यक है' : 'SKU / Index Number is required';
    if (!formState.price && !formState.basicPrice) newErrors.price = isHindi ? 'विक्रय मूल्य या आधार मूल्य दर्ज करें' : 'Enter Sale Price or Base Price';
    if (!formState.taxClass) newErrors.taxClass = isHindi ? 'कर वर्ग आवश्यक है' : 'Tax Class is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const validImages = (formState.images || []).map((img) => String(img).trim()).filter(Boolean);
      const primaryImage = validImages[0] || formState.imageUrl.trim() || '';
      const allImages = validImages.length > 0 ? validImages : (primaryImage ? [primaryImage] : []);

      const payload = {
        name: formState.name.trim(),
        sku: formState.sku.trim(),
        indexNo: formState.sku.trim(),
        categoryId: formState.categoryId,
        // OEM login: server uses the logged-in OEM, sending another oemId triggers OEM_SCOPE_VIOLATION
        ...(isOem ? {} : { oemId: formState.oemId }),
        // only the fields of the selected category are saved
        ...(() => {
          const attributes = {};
          const top = {};
          specFields.forEach((f) => {
            const v = getField(f);
            if (v === '' || v === undefined || v === null) return;
            if (f.top) top[f.key] = f.type === 'number' ? Number(v) : String(v).trim();
            else attributes[f.key] = f.type === 'number' ? Number(v) : String(v).trim();
          });
          return { attributes, variant: top.variant || '', engineCapacity: top.engineCapacity, fuelType: top.fuelType };
        })(),
        colorPricing: 'SAME', // every colour of a variant has the same price
        colors: formState.colors
          .filter((c) => c.name.trim())
          .map((c) => ({
            name: c.name.trim(),
            hex: c.hex || undefined,
            images: (c.images || []).filter(Boolean),
          })),
        afdType: formState.afdType,
        // tax, TCS and the final price are calculated by the server from these three
        price: formState.price ? Number(formState.price) : undefined,
        basicPrice: formState.basicPrice ? Number(formState.basicPrice) : undefined,
        taxClass: formState.taxClass,
        imageUrl: primaryImage,
        images: allImages,
        ...(isOem ? {} : { status: formState.status }), // OEM can not set the status
        description: formState.description.trim(),
      };

      if (isOem) {
        if (isEdit) {
          // live product: server accepts price / images / colour variant images from an OEM
          const body = lockedEdit
            ? { price: payload.price, imageUrl: payload.imageUrl, images: payload.images, colors: payload.colors }
            : payload;
          await updateOemProduct({ id, ...body }).unwrap();
        } else {
          await createOemProduct(payload).unwrap();
        }
        navigate(backUrl, {
          state: {
            toast: lockedEdit
              ? (isHindi ? 'अपडेट सत्यापन के लिए सीएसडी मुख्यालय भेजा गया है। अनुमोदन तक उत्पाद ड्राफ्ट में रहेगा।' : 'Update sent to CSD HO for verification. The product stays Draft until it is approved.')
              : isEdit
                ? (isHindi ? 'उत्पाद सहेजा गया। यह सीएसडी मुख्यालय के अनुमोदन की प्रतीक्षा में है।' : 'Product saved. It is waiting for CSD HO approval.')
                : (isHindi ? 'उत्पाद अनुमोदन के लिए सीएसडी मुख्यालय को भेजा गया। अनुमोदन के बाद यह लाइव होगा।' : 'Product submitted to CSD HO for approval. It goes live after approval.'),
          },
        });
        return;
      } else {
        if (isEdit) {
          await updateCsdProduct({ id, ...payload }).unwrap();
        } else {
          await createCsdProduct(payload).unwrap();
        }
      }

      navigate(backUrl);
    } catch (err) {
      alert(err?.data?.message || err.message || (isHindi ? 'उत्पाद सहेजने में विफल' : 'Failed to save product'));
    }
  };

  const isSaving = isCreatingCsd || isUpdatingCsd || isCreatingOem || isUpdatingOem;

  if (isEdit && isLoadingProduct) {
    return <Loader label={isHindi ? 'उत्पाद डेटा लोड हो रहा है...' : 'Loading product data...'} />;
  }

  return (
    <div className="page-container">
      <PageHeader
        title={isEdit ? (isHindi ? `उत्पाद संपादित करें: ${formState.name || 'कैटलॉग वस्तु'}` : `Edit Product: ${formState.name || 'Catalogue Item'}`) : (isHindi ? 'नई एएफडी वस्तु कैटलॉग करें' : 'Catalogue New AFD Item')}
        subtitle={isHindi ? 'उत्पाद विनिर्देश, सीएसडी रियायती दरें, सिविल MRP और इन्वेंट्री मानचित्रण प्रबंधित करें' : 'Manage product specifications, CSD concessional rates, civil MRP, and inventory mapping'}
        breadcrumbs={[
          { label: isOem ? (isHindi ? 'OEM पोर्टल' : 'OEM Portal') : (isHindi ? 'सीएसडी-मुख्यालय निदेशालय' : 'CSD-HO Directorate'), href: backUrl },
          { label: isHindi ? 'उत्पाद कैटलॉग' : 'Products Catalogue', href: backUrl },
          { label: isEdit ? (isHindi ? 'उत्पाद संपादित करें' : 'Edit Product') : (isHindi ? 'नया उत्पाद' : 'New Product') },
        ]}
      />

      <form onSubmit={handleSubmit}>
        {isOem && (
          <div className="alert-banner warning small mb-2" role="status">
            {lockedEdit
              ? (isHindi ? 'आप मौजूदा उत्पाद की केवल कीमत और छवियां बदल सकते हैं। सहेजने के बाद, सीएसडी मुख्यालय द्वारा सत्यापित किए जाने तक उत्पाद ड्राफ्ट में रहेगा।' : 'You can change only the price and images of an existing product. After you save, the product becomes Draft until CSD HO verifies the change.')
              : product?.approval?.status === 'REJECTED'
                ? (isHindi ? `सीएसडी मुख्यालय द्वारा अस्वीकृत${product.approval.remarks ? `: ${product.approval.remarks}` : ''}। इसे सुधारें, सहेजें, फिर उत्पाद सूची पर पुनः सबमिट दबाएं।` : `Rejected by CSD HO${product.approval.remarks ? `: ${product.approval.remarks}` : ''}. Correct it, save, then press Resubmit on the product list.`)
                : isEdit
                  ? (isHindi ? 'यह उत्पाद सीएसडी मुख्यालय के अनुमोदन की प्रतीक्षा कर रहा है। आप अभी भी कोई विवरण सुधार सकते हैं।' : 'This product is waiting for CSD HO approval. You can still correct any detail.')
                  : (isHindi ? 'सभी विवरण भरें और सबमिट करें। उत्पाद अनुमोदन के लिए सीएसडी मुख्यालय जाता है और अनुमोदन के बाद ही लाइव होता है।' : 'Fill all the details and submit. The product goes to CSD HO for approval and becomes live only after it is approved.')}
          </div>
        )}
        <fieldset disabled={lockedEdit} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <div className="card mb-2">
            <div className="card-header">
              <h3 className="card-title row align-center gap-1">
                <Package size={18} />
                {isHindi ? '1. उत्पाद पहचान एवं वर्गीकरण' : '1. Product Identification & Categorization'}
              </h3>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">{isHindi ? 'उत्पाद मॉडल का नाम *' : 'Product Model Name *'}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahindra Scorpio N Z2 D MT 2WD 7 STR"
                    className="form-control"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">{isHindi ? 'इंडेक्स सं. / SKU कोड *' : 'Index No. / SKU Code *'}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 67681-T"
                    className="form-control font-mono"
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value, indexNo: e.target.value })}
                  />
                  {errors.sku && <span className="form-error">{errors.sku}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">{isHindi ? 'उत्पाद श्रेणी *' : 'Product Category *'}</label>
                  <select
                    className="form-select"
                    value={formState.categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c._id || c.code} value={c._id || c.code}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                {!isOem && (
                  <div className="form-group">
                    <label className="form-label">{isHindi ? 'OEM / निर्माता *' : 'OEM / Manufacturer *'}</label>
                    <select
                      className="form-select"
                      value={formState.oemId}
                      onChange={(e) => setFormState({ ...formState, oemId: e.target.value })}
                    >
                      {oems.map((o) => (
                        <option key={o._id || o.code} value={o._id || o.code}>
                          {o.name} ({o.code})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">{isHindi ? 'कैटलॉग स्थिति' : 'Catalogue Status'}</label>
                  {isOem ? (
                    <div className="form-control" style={{ background: '#f4f6fa' }}>
                      {isEdit && product?.status ? product.status : 'DRAFT'} - {isHindi ? 'सीएसडी मुख्यालय द्वारा प्रबंधित' : 'managed by CSD HO'}
                    </div>
                  ) : (
                    <select
                      className="form-select"
                      value={formState.status}
                      onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    >
                      <option value="ACTIVE">{isHindi ? 'सक्रिय (मांग के लिए उपलब्ध)' : 'ACTIVE (Available for Indenting)'}</option>
                      <option value="INACTIVE">{isHindi ? 'निष्क्रिय (स्टोरफ्रंट से छिपा हुआ)' : 'INACTIVE (Hidden from Storefront)'}</option>
                      <option value="DRAFT">{isHindi ? 'ड्राफ्ट (समीक्षाधीन)' : 'DRAFT (Under Review)'}</option>
                    </select>
                  )}
                </div>
              </div>
            </div>
          </div>

        </fieldset>

        {/* Pricing Card */}
        <div className="card mb-2">
          <div className="card-header">
            <h3 className="card-title row align-center gap-1">
              <IndianRupee size={18} />
              {isHindi ? '2. रियायती मूल्य निर्धारण एवं कराधान' : '2. Concessional Pricing & Taxation'}
            </h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">{isHindi ? 'विक्रय मूल्य (₹)' : 'Sale Price (₹)'}</label>
                <input
                  type="number"
                  min="0"
                  placeholder={isHindi ? 'वैकल्पिक - भरे जाने पर पहले उपयोग होगा' : 'optional - used first when filled'}
                  className="form-control font-mono"
                  value={formState.price}
                  onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                />
                {errors.price && <span className="form-error">{errors.price}</span>}
                <span className="muted fs-xs">{isHindi ? 'कर विक्रय मूल्य पर लागू होता है। आधार मूल्य उपयोग करने के लिए खाली छोड़ें।' : 'Tax is charged on the Sale Price. Leave empty to use the Base Price.'}</span>
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'आधार मूल्य (₹)' : 'Base Price (₹)'}</label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 1468203.87"
                  className="form-control font-mono"
                  value={formState.basicPrice}
                  disabled={lockedEdit}
                  onChange={(e) => setFormState({ ...formState, basicPrice: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isHindi ? 'कर वर्ग (Tax Class) *' : 'Tax Class *'}</label>
                <select
                  className="form-control"
                  value={taxClassNo(formState.taxClass) ?? ''}
                  disabled={lockedEdit}
                  onChange={(e) => setFormState({ ...formState, taxClass: e.target.value ? `Tax Class ${e.target.value}` : '' })}
                >
                  <option value="">{isHindi ? 'कर वर्ग चुनें' : 'Select tax class'}</option>
                  {Object.entries(TAX_CLASS_TABLE).map(([no, r]) => (
                    <option key={no} value={no}>
                      Tax Class {no} - {r.item} (GST {r.csdGstPct}%)
                    </option>
                  ))}
                </select>
                {errors.taxClass && <span className="form-error">{errors.taxClass}</span>}
              </div>

              {(() => {
                const c = computePrice({ salePrice: formState.price, basePrice: formState.basicPrice, taxClass: formState.taxClass });
                if (!c.taxable) return null;
                const inr = (n) => `₹ ${Number(n).toLocaleString(locale, { maximumFractionDigits: 2 })}`;
                return (
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">{isHindi ? 'लाभार्थी के लिए मूल्य (परिकलित)' : 'Price to Beneficiary (calculated)'}</label>
                    <div className="muted fs-xs">
                      {c.usedSale ? (isHindi ? 'विक्रय मूल्य' : 'Sale Price') : (isHindi ? 'आधार मूल्य' : 'Base Price')} {inr(c.taxable)} + GST {c.gstPct}% {inr(c.gst)} + {isHindi ? 'आनुषंगिक' : 'Incidental'} {c.incPct}% {inr(c.incidental)}
                      {c.tcs > 0 ? ` + TCS 1% ${inr(c.tcs)}` : ''}
                    </div>
                    <div className="font-mono" style={{ fontWeight: 700, fontSize: '1.1rem' }}>{inr(c.total)}</div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        <fieldset disabled={lockedEdit} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          {/* Technical Specs Card - fields change with the selected category */}
          <div className="card mb-2">
            <div className="card-header">
              <h3 className="card-title row align-center gap-1">
                <Layers size={18} />
                3. {KIND_LABEL[kind]} {isHindi ? 'विनिर्देश' : 'Specifications'}
              </h3>

            </div>
            <div className="card-body">
              <div className="form-grid">
                {specFields.map((f) => (
                  <div className="form-group" key={f.key}>
                    <label className="form-label">{f.label}</label>
                    {f.type === 'select' ? (
                      <select className="form-select" value={getField(f)} onChange={(e) => setField(f, e.target.value)}>
                        <option value="">{isHindi ? '-- चुनें --' : '-- Select --'}</option>
                        {f.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.type}
                        placeholder={f.placeholder}
                        className="form-control"
                        value={getField(f)}
                        onChange={(e) => setField(f, e.target.value)}
                      />
                    )}
                  </div>
                ))}

                <div className="form-group">
                  <label className="form-label">{isHindi ? 'प्राथमिक कवर छवि URL' : 'Primary Cover Image URL'}</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    className="form-control font-mono"
                    value={formState.imageUrl}
                    onChange={(e) => {
                      const newUrl = e.target.value;
                      setFormState((prev) => {
                        const updatedImages = [...prev.images];
                        if (updatedImages.length > 0) {
                          updatedImages[0] = newUrl;
                        } else if (newUrl.trim()) {
                          updatedImages.push(newUrl.trim());
                        }
                        return {
                          ...prev,
                          imageUrl: newUrl,
                          images: updatedImages,
                        };
                      });
                    }}
                  />
                  <span className="muted fs-xs">{isHindi ? 'नीचे दी गई पहली गैलरी छवि के साथ स्वचालित रूप से सिंक होता है' : 'Automatically synchronizes with the first gallery image below'}</span>
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">{isHindi ? 'उत्पाद विवरण एवं विशेषताएं' : 'Product Description & Features'}</label>
                  <textarea
                    className="form-textarea"
                    rows="3"
                    placeholder={isHindi ? 'मुख्य विनिर्देश, वारंटी कवरेज, शामिल सहायक उपकरण...' : 'Key specifications, warranty coverage, accessories included...'}
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </fieldset>

          {/* Colour variants - every category (kept outside disabled fieldset so OEM can upload/manage colour photos on edit) */}
          <div className="card mb-2">
            <div className="card-header">
              <h3 className="card-title row align-center gap-1">
                <Palette size={18} />
                {isHindi ? 'रंग विकल्प (Colour Variants)' : 'Colour Variants'}
              </h3>

            </div>
            <div className="card-body">
              {uploadError && (
                <div className="alert alert-danger mb-2 row align-center gap-1" style={{ padding: '0.5rem 0.75rem' }}>
                  <AlertCircle size={16} className="text-danger" />
                  <span className="fs-sm">{uploadError}</span>
                </div>
              )}
              {uploadSuccess && (
                <div className="alert alert-success mb-2 row align-center gap-1" style={{ padding: '0.5rem 0.75rem' }}>
                  <CheckCircle2 size={16} className="text-success" />
                  <span className="fs-sm">{uploadSuccess}</span>
                </div>
              )}


              <div className="row gap-1 mb-2" style={{ flexWrap: 'wrap' }}>
                <span className="muted fs-xs">{isHindi ? 'त्वरित जोड़ें:' : 'Quick add:'}</span>
                {COMMON_COLORS.map(([name, hex]) => (
                  <button
                    type="button"
                    key={name}
                    className="oem-photo-toggle-btn"
                    onClick={() => addColor(name, hex)}
                    disabled={formState.colors.some((c) => c.name.toLowerCase() === name.toLowerCase())}
                  >
                    <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 6, background: hex, border: '1px solid #bbb', marginRight: 6 }} />
                    {name}
                  </button>
                ))}
                <button type="button" className="oem-photo-toggle-btn" onClick={() => addColor()}>
                  <Plus size={14} /> {isHindi ? 'कस्टम रंग' : 'Custom colour'}
                </button>
              </div>

              {formState.colors.map((c, i) => (
                <div key={i} className="mb-2" style={{ border: '1px solid #e4e7ec', borderRadius: 8, padding: 10 }}>
                  <div className="row gap-2 align-center" style={{ flexWrap: 'wrap' }}>
                    <input
                      type="color"
                      value={c.hex || '#cccccc'}
                      onChange={(e) => updateColor(i, { hex: e.target.value })}
                      style={{ width: 40, height: 36, padding: 0, border: '1px solid #d0d5dd', borderRadius: 6 }}
                      aria-label={isHindi ? 'रंग' : 'Colour'}
                    />
                    <input
                      className="form-control"
                      style={{ flex: '1 1 180px' }}
                      placeholder={isHindi ? 'रंग का नाम जैसे Pearl White' : 'Colour name e.g. Pearl White'}
                      value={c.name}
                      onChange={(e) => updateColor(i, { name: e.target.value })}
                    />
                    <button type="button" className="oem-photo-toggle-btn" onClick={() => removeColor(i)} aria-label={isHindi ? 'रंग हटाएं' : 'Remove colour'}>
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* images of this colour */}
                  <div className="row gap-1 mt-1 align-center" style={{ flexWrap: 'wrap' }}>
                    {(c.images || []).map((url) => (
                      <div key={url} style={{ position: 'relative', width: 64, height: 64 }}>
                        <img src={resolveImageSrc(url)} alt={c.name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid #d0d5dd' }} />
                        <button
                          type="button"
                          onClick={() => removeColorImage(i, url)}
                          aria-label={isHindi ? 'छवि हटाएं' : 'Remove image'}
                          style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: 9, border: 0, background: '#b42318', color: '#fff', fontSize: 11, cursor: 'pointer', lineHeight: '18px', padding: 0 }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <label className="oem-photo-toggle-btn" style={{ cursor: 'pointer' }}>
                      {colorUploading === i ? <Loader variant="inline" size="sm" /> : <Upload size={14} />} {isHindi ? `${c.name || 'रंग'} फ़ोटो अपलोड करें` : `Upload ${c.name || 'colour'} photos`}
                      <input type="file" accept="image/*" multiple hidden onChange={(e) => { uploadColorImages(i, e.target.files); e.target.value = ''; }} />
                    </label>
                    <input
                      className="form-control font-mono"
                      style={{ flex: '1 1 200px', maxWidth: 280 }}
                      placeholder={isHindi ? 'छवि URL' : 'Image URL'}
                      value={colorUrlInput[i] || ''}
                      onChange={(e) => setColorUrlInput((prev) => ({ ...prev, [i]: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addColorImageUrl(i); } }}
                    />
                    <button type="button" className="oem-photo-toggle-btn" onClick={() => addColorImageUrl(i)}>
                      <Plus size={14} /> {isHindi ? 'जोड़ें' : 'Add'}
                    </button>
                  </div>
                </div>
              ))}
              {errors.colors && <span className="form-error">{errors.colors}</span>}
            </div>
          </div>

        {/* 4. Multiple Images & Media Gallery Card */}
        <div className="card mb-2">
          <div className="card-header row between align-center" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="oem-photo-title-wrap">
              <h3 className="card-title row align-center gap-1" style={{ margin: 0 }}>
                <ImageIcon size={18} />
                {isHindi ? '4. उत्पाद छवियां एवं गैलरी' : '4. Product Images & Gallery'}
                <span className="oem-photo-count-pill">
                  {formState.images?.length || 0} {isHindi ? 'छवियां' : (formState.images?.length === 1 ? 'Image' : 'Images')}
                </span>
              </h3>
              <p className="oem-photo-subtitle" style={{ margin: 0 }}>
                {isHindi ? 'एकाधिक उच्च-रिज़ॉल्यूशन फ़ोटो अपलोड करें। पहली छवि प्राथमिक कैटलॉग कवर के रूप में कार्य करती है।' : 'Upload multiple high-resolution photos. The first image serves as the primary catalogue cover.'}
              </p>
            </div>
            <div className="row gap-1 align-center">
              <button
                type="button"
                className="oem-photo-toggle-btn"
                onClick={() => setShowUrlInput(!showUrlInput)}
              >
                <LinkIcon size={14} />
                {showUrlInput ? (isHindi ? 'URL बार छिपाएं' : 'Hide URL Bar') : (isHindi ? 'URL द्वारा जोड़ें' : 'Add by URL')}
              </button>
              <button
                type="button"
                className="oem-photo-toggle-btn"
                style={{
                  background: 'var(--color-primary-soft, #eff6ff)',
                  borderColor: 'var(--color-primary, #1e4fd8)',
                  color: 'var(--color-primary, #1e4fd8)',
                }}
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingFiles}
              >
                {isUploadingFiles ? (
                  <>
                    <Loader variant="inline" size="sm" label={isHindi ? 'अपलोड हो रहा है...' : 'Uploading...'} />
                  </>
                ) : (
                  <>
                    <Upload size={14} /> {isHindi ? 'ब्राउज़ करें और अपलोड करें' : 'Browse & Upload'}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="card-body">
            {/* Hidden multi-file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }
              }}
            />

            {/* Error & Success Messages */}
            {uploadError && (
              <div className="alert alert-danger mb-2 row align-center gap-1" style={{ padding: '0.5rem 0.75rem' }}>
                <AlertCircle size={16} className="text-danger" />
                <span className="fs-sm">{uploadError}</span>
              </div>
            )}
            {uploadSuccess && (
              <div className="alert alert-success mb-2 row align-center gap-1" style={{ padding: '0.5rem 0.75rem' }}>
                <CheckCircle2 size={16} className="text-success" />
                <span className="fs-sm">{uploadSuccess}</span>
              </div>
            )}

            {/* Optional URL bar */}
            {showUrlInput && (
              <div className="oem-photo-url-bar">
                <LinkIcon size={16} className="text-muted" />
                <input
                  type="url"
                  className="oem-photo-url-input"
                  placeholder={isHindi ? 'बाहरी छवि URL पेस्ट करें (जैसे https://... या /api/v1/files/...) और जोड़ें दबाएं' : 'Paste external image URL (e.g. https://... or /api/v1/files/...) and press Add'}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                />
                <Button type="button" size="sm" onClick={handleAddUrl}>
                  <Plus size={14} /> {isHindi ? 'छवि जोड़ें' : 'Add Image'}
                </Button>
              </div>
            )}

            {/* Drag & Drop Upload Zone */}
            <div
              className={`oem-photo-dropzone ${isDragging ? 'dragging' : ''}`}
              onClick={() => !isUploadingFiles && fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="oem-photo-icon-circle">
                {isUploadingFiles ? (
                  <Loader variant="inline" size="md" />
                ) : (
                  <UploadCloud size={24} />
                )}
              </div>
              {isUploadingFiles ? (
                <p className="oem-photo-prompt-text">
                  <strong>{isHindi ? 'छवि फ़ाइलें सर्वर पर अपलोड हो रही हैं...' : 'Uploading image files to server...'}</strong> {isHindi ? 'कृपया प्रतीक्षा करें।' : 'Please wait.'}
                </p>
              ) : (
                <>
                  <p className="oem-photo-prompt-text">
                    {isHindi ? (
                      <>यहाँ कई उत्पाद फ़ोटो खींचें और छोड़ें, या <strong>ब्राउज़ करने के लिए क्लिक करें</strong></>
                    ) : (
                      <>Drag &amp; drop multiple product photos here, or <strong>Click to Browse</strong></>
                    )}
                  </p>
                  <p className="oem-photo-hint-text">
                    {isHindi ? 'समर्थित प्रारूप: JPG, PNG, WEBP, GIF (प्रति फ़ाइल अधिकतम 10MB)। एक साथ कई फ़ाइलें चुनें।' : 'Supported formats: JPG, PNG, WEBP, GIF (Max 10MB per file). Select multiple files at once.'}
                  </p>
                </>
              )}
            </div>

            {/* Gallery Grid */}
            {formState.images && formState.images.length > 0 ? (
              <div className="mt-3">
                <div className="row between align-center mb-1" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span className="fs-xs font-semibold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {isHindi
                      ? `अपलोड की गई गैलरी (${formState.images.length} छवियां) — पहली छवि प्राथमिक कवर है`
                      : `Uploaded Gallery (${formState.images.length} images) — First image is Primary Cover`}
                  </span>
                  <span className="fs-xs text-muted">
                    {isHindi ? 'कवर सेट करने, क्रम बदलने या हटाने के लिए छवि पर होवर करें' : 'Hover on image to set Cover, reorder, or delete'}
                  </span>
                </div>

                <div className="oem-photo-grid">
                  {formState.images.map((imgUrl, index) => (
                    <div key={`${imgUrl}-${index}`} className="oem-photo-card">
                      <img
                        src={resolveImageSrc(imgUrl)}
                        alt={`${isHindi ? 'उत्पाद थंबनेल' : 'Product thumbnail'} ${index + 1}`}
                        className="oem-photo-img"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><rect width="120" height="80" fill="%23f1f5f9"/><text x="60" y="44" font-size="11" fill="%2394a3b8" text-anchor="middle">Image Preview</text></svg>';
                        }}
                      />

                      {index === 0 ? (
                        <span className="oem-photo-cover-badge">
                          <Star size={11} fill="currentColor" /> {isHindi ? 'प्राथमिक कवर' : 'Primary Cover'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="oem-photo-make-cover-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetCover(index);
                          }}
                          title={isHindi ? 'प्राथमिक कवर छवि के रूप में सेट करें' : 'Set as primary cover image'}
                        >
                          <Star size={11} /> {isHindi ? 'कवर बनाएं' : 'Make Cover'}
                        </button>
                      )}

                      {/* Reorder Buttons */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '6px',
                          left: '6px',
                          display: 'flex',
                          gap: '3px',
                          zIndex: 2,
                        }}
                      >
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveImage(index, -1);
                            }}
                            title={isHindi ? 'फ़ोटो बाएं ले जाएं' : 'Move photo left'}
                            style={{
                              background: 'rgba(15, 23, 42, 0.75)',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '3px',
                              padding: '2px 5px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={10} />
                          </button>
                        )}
                        {index < formState.images.length - 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveImage(index, 1);
                            }}
                            title={isHindi ? 'फ़ोटो दाएं ले जाएं' : 'Move photo right'}
                            style={{
                              background: 'rgba(15, 23, 42, 0.75)',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '3px',
                              padding: '2px 5px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <ArrowLeft size={10} style={{ transform: 'rotate(180deg)' }} />
                          </button>
                        )}
                      </div>

                      {/* Delete Button */}
                      <button
                        type="button"
                        className="oem-photo-delete-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveImage(index);
                        }}
                        title={isHindi ? 'उत्पाद से छवि हटाएं' : 'Remove image from product'}
                      >
                        <Trash2 size={12} />
                      </button>

                      <span className="oem-photo-index-tag">#{index + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-2 muted fs-xs" style={{ marginTop: '0.5rem' }}>
                {isHindi ? 'अभी तक कोई उत्पाद छवि अपलोड नहीं की गई है। स्टोरफ्रंट के लिए कम से कम 1 छवि अपलोड करें।' : 'No product images uploaded yet. Upload at least 1 image for the product storefront.'}
              </div>
            )}
          </div>

          <div className="card-footer">
            <div className="form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(backUrl)}
              >
                {isHindi ? 'रद्द करें' : 'Cancel'}
              </Button>
              <Button
                type="submit"
                loading={isSaving}
              >
                {isOem
                  ? (lockedEdit ? (isHindi ? 'अनुमोदन के लिए अपडेट भेजें' : 'Send update for approval') : isEdit ? (isHindi ? 'बदलाव सहेजें' : 'Save Changes') : (isHindi ? 'अनुमोदन के लिए सबमिट करें' : 'Submit for approval'))
                  : (isEdit ? (isHindi ? 'बदलाव सहेजें' : 'Save Changes') : (isHindi ? 'उत्पाद कैटलॉग करें' : 'Catalogue Product'))}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default ProductFormPage;
