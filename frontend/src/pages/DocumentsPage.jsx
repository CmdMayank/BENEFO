import React, { useState } from 'react';
import { useDocuments } from '../context/DocumentContext';
import { documentCategories } from '../data/mockDocuments';
import { api, isMockDataMode } from '../services/api';
import {
  UploadCloud,
  FileText,
  ShieldCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Eye,
  Plus,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';

export default function DocumentsPage() {
  const {
    filteredDocuments,
    activeCategory,
    setActiveCategory,
    loading,
    uploading,
    error,
    uploadDocument,
    deleteDocument,
  } = useDocuments();

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);

  const handleOpenPreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewUrl(null);
    setPreviewError(null);
    if (isMockDataMode()) {
      return;
    }
    setPreviewLoading(true);
    try {
      const res = await api.documents.getDownloadUrl(doc.id);
      if (res?.url) {
        setPreviewUrl(res.url);
      } else {
        setPreviewError('No preview URL returned for this document.');
      }
    } catch (err) {
      setPreviewError(err?.message || 'Unable to load document preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    setPreviewDoc(null);
    setPreviewUrl(null);
    setPreviewError(null);
  };
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    name: '',
    category: 'Identity Proof',
    documentNumber: '',
    file: null,
  });
  const [dragActive, setDragActive] = useState(false);

  const handleFileDrop = async (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await uploadDocument({
        file,
        name: file.name.replace(/\.[^/.]+$/, ''),
        category: 'Identity Proof',
        fileSize: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
        fileType: file.type,
      });
    }
  };

  const handleManualUpload = async (e) => {
    e.preventDefault();
    if (uploadForm.name.trim()) {
      const res = await uploadDocument({
        file: uploadForm.file,
        name: uploadForm.name,
        category: uploadForm.category,
        documentNumber: uploadForm.documentNumber || undefined,
        fileSize: uploadForm.file
          ? (uploadForm.file.size / (1024 * 1024)).toFixed(1) + ' MB'
          : '1.2 MB',
        fileType: uploadForm.file?.type || 'application/pdf',
      });
      if (res?.ok !== false) {
        setUploadModalOpen(false);
        setUploadForm({ name: '', category: 'Identity Proof', documentNumber: '', file: null });
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Verified
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 animate-pulse">
            <Clock className="w-3 h-3" />
            AI Verifying
          </span>
        );
      case 'needs_attention':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3 h-3" />
            Expiring Soon
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            Uploaded
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-soft">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold border border-purple-200/80 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Document Intelligence & Verification</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Citizen Document Vault
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Store, auto-validate and match your identification and revenue certificates with scheme rules.
          </p>
        </div>

        <button
          onClick={() => setUploadModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 shadow-md shadow-purple-500/20 transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 text-xs text-purple-800">
          Loading document vault...
        </div>
      )}

      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleFileDrop}
        className={`p-8 rounded-3xl border-2 border-dashed transition-all text-center cursor-pointer ${
          dragActive
            ? 'border-purple-500 bg-purple-50/70 scale-[1.01]'
            : 'border-purple-200/80 bg-white hover:bg-purple-50/30'
        }`}
        onClick={() => setUploadModalOpen(true)}
      >
        <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-3 shadow-inner">
          <UploadCloud className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">
          Drag and drop citizen documents here, or click to browse
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Supports Aadhaar, PAN, Land Khatauni, Ration Card, Income Certificate (PDF, JPEG, PNG up to 10MB)
        </p>
        <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-purple-700 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-purple-600" />
          <span>Instant OCR field extraction & compliance cross-check</span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {documentCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeCategory === cat
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Documents Grid / Table */}
      {!loading && filteredDocuments.length === 0 ? (
        <div className="p-10 text-center rounded-3xl bg-white border border-slate-200/80 text-xs text-slate-500">
          No documents found in this category. Upload a PDF, JPEG, or PNG document to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => (
          <div
            key={doc.id}
            className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-soft hover:shadow-elevated transition-all flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {doc.category}
                </span>
                {getStatusBadge(doc.status)}
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="overflow-hidden">
                  <h4 className="text-sm font-bold text-slate-900 truncate group-hover:text-purple-700 transition-colors">
                    {doc.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                    {doc.documentNumber}
                  </p>
                </div>
              </div>

              {/* Verification Notes */}
              <p className="text-xs text-slate-600 mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 leading-relaxed">
                {doc.verificationNotes}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[10px] text-slate-400">
                Uploaded: {doc.uploadDate}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenPreview(doc)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50 transition-colors"
                  title="View Document & Extracted Data"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteDocument(doc.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Remove Document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          ))}
        </div>
      )}

      {/* OCR Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={handleClosePreview}
              className="absolute right-5 top-5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{previewDoc.name}</h3>
                <p className="text-[11px] text-slate-500">{previewDoc.category}</p>
              </div>
            </div>

            <div className="space-y-3">
              {previewLoading && (
                <div className="p-6 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
                  Loading secure document preview...
                </div>
              )}

              {previewError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {previewError}
                </div>
              )}

              {previewUrl && (
                <div className="space-y-2">
                  {String(previewDoc.fileType || '').startsWith('image/') ? (
                    <img
                      src={previewUrl}
                      alt={previewDoc.name}
                      className="w-full max-h-96 object-contain rounded-xl border border-slate-200 bg-slate-50"
                    />
                  ) : (
                    <iframe
                      src={previewUrl}
                      title={previewDoc.name}
                      className="w-full h-96 rounded-xl border border-slate-200 bg-slate-50"
                    />
                  )}
                  <div className="flex justify-end">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:underline"
                    >
                      <span>Open / Download Original File</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100">
                <span className="text-[11px] font-bold text-purple-900 block mb-1">AI Validation Summary</span>
                <p className="text-xs text-purple-800 leading-relaxed">{previewDoc.verificationNotes}</p>
              </div>

              {previewDoc.extractedData && (
                <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block">Extracted OCR Metadata:</span>
                  {(Array.isArray(previewDoc.extractedData)
                    ? previewDoc.extractedData.map((entry, idx) =>
                        typeof entry === 'object' && entry !== null
                          ? [entry.label || entry.key || `Field ${idx + 1}`, entry.value || JSON.stringify(entry)]
                          : [`Field ${idx + 1}`, String(entry)]
                      )
                    : Object.entries(previewDoc.extractedData).map(([k, v]) => [
                        k,
                        typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v),
                      ])
                  ).map(([key, val], idx) => (
                    <div
                      key={`${key}-${idx}`}
                      className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none"
                    >
                      <span className="text-slate-500 capitalize">
                        {String(key).replace(/([A-Z])/g, ' $1')}:
                      </span>
                      <span className="font-semibold text-slate-800">{val}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleClosePreview}
              className="w-full mt-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* Manual Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setUploadModalOpen(false)}
              className="absolute right-5 top-5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-slate-900 mb-4">Upload Citizen Document</h3>

            <form onSubmit={handleManualUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Name *</label>
                <input
                  type="text"
                  required
                  value={uploadForm.name}
                  onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
                  placeholder="e.g. Caste Certificate or Kisan Credit Card"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={uploadForm.category}
                  onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  <option value="Identity Proof">Identity Proof</option>
                  <option value="Income Proof">Income Proof</option>
                  <option value="Asset Proof">Asset Proof</option>
                  <option value="Social Proof">Social Proof</option>
                  <option value="Financial Proof">Financial Proof</option>
                  <option value="Education Proof">Education Proof</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Certificate / ID Number (Optional)</label>
                <input
                  type="text"
                  value={uploadForm.documentNumber}
                  onChange={(e) => setUploadForm({ ...uploadForm, documentNumber: e.target.value })}
                  placeholder="e.g. CC-UP-2025-001"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select File (PDF, PNG, JPEG) *
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const selected = e.target.files?.[0] || null;
                    setUploadForm((prev) => ({
                      ...prev,
                      file: selected,
                      name: prev.name || (selected ? selected.name.replace(/\.[^/.]+$/, '') : ''),
                    }));
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 bg-violet-600 text-white rounded-xl text-xs font-bold hover:bg-violet-700 disabled:opacity-60 shadow-md transition-all"
              >
                {uploading ? 'Uploading...' : 'Upload & Run OCR Verification'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
