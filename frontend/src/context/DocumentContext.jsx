import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initialMockDocuments } from '../data/mockDocuments';
import { api, isMockDataMode } from '../services/api';
import { useAuth } from './AuthContext';

const DocumentContext = createContext(null);

export function DocumentProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const mockMode = isMockDataMode();

  const [documents, setDocuments] = useState(() =>
    mockMode ? initialMockDocuments : []
  );
  const [activeCategory, setActiveCategory] = useState('All Categories');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const fetchDocuments = useCallback(async () => {
    if (mockMode) {
      setDocuments(initialMockDocuments);
      setError(null);
      return { ok: true, documents: initialMockDocuments };
    }
    if (!isAuthenticated) {
      setDocuments([]);
      setError(null);
      return { ok: false };
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.documents.list();
      const list = Array.isArray(res?.documents) ? res.documents : [];
      setDocuments(list);
      return { ok: true, documents: list };
    } catch (err) {
      setError(err?.message || 'Unable to fetch documents from your vault.');
      return { ok: false, error: err?.message };
    } finally {
      setLoading(false);
    }
  }, [mockMode, isAuthenticated]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments, user?.id]);

  const uploadDocument = async (docData) => {
    setError(null);

    if (mockMode) {
      const newDoc = {
        id: 'doc-' + Date.now(),
        name: docData.name,
        category: docData.category || 'Identity Proof',
        documentNumber: docData.documentNumber || 'PENDING-OCR',
        fileSize: docData.fileSize || '1.5 MB',
        fileType: docData.fileType || 'application/pdf',
        uploadDate: new Date().toISOString().split('T')[0],
        status: 'processing',
        verificationNotes:
          'Document uploaded in demo mode. Verification and seal alignment queued.',
        extractedData: [{ note: 'Demo OCR extraction queue active' }],
      };
      setDocuments((prev) => [newDoc, ...prev]);
      return { ok: true, document: newDoc };
    }

    setUploading(true);
    try {
      if (!docData?.file) {
        const msg = 'Please select a PDF, JPEG, or PNG file to upload.';
        setError(msg);
        return { ok: false, error: msg };
      }

      const formData = new FormData();
      formData.append('file', docData.file);
      formData.append('name', docData.name || docData.file.name);
      formData.append('category', docData.category || 'Identity Proof');
      formData.append('documentType', docData.documentType || 'identity_proof');
      if (docData.documentNumber) {
        formData.append('documentNumber', docData.documentNumber);
      }
      formData.append('consentToProcessing', 'true');

      const res = await api.documents.upload(formData);
      const uploaded = res?.document;
      if (uploaded) {
        setDocuments((prev) => [uploaded, ...prev]);
      } else {
        await fetchDocuments();
      }
      return { ok: true, document: uploaded };
    } catch (err) {
      const msg = err?.message || 'Document upload failed.';
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setUploading(false);
    }
  };

  const deleteDocument = async (id) => {
    setError(null);
    if (mockMode) {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      return { ok: true };
    }

    try {
      await api.documents.remove(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      return { ok: true };
    } catch (err) {
      const msg = err?.message || 'Unable to delete document.';
      setError(msg);
      return { ok: false, error: msg };
    }
  };

  const filteredDocuments =
    activeCategory === 'All Categories'
      ? documents
      : documents.filter((d) => d.category === activeCategory);

  return (
    <DocumentContext.Provider
      value={{
        documents,
        filteredDocuments,
        activeCategory,
        setActiveCategory,
        loading,
        uploading,
        error,
        refreshDocuments: fetchDocuments,
        uploadDocument,
        deleteDocument,
      }}
    >
      {children}
    </DocumentContext.Provider>
  );
}

export function useDocuments() {
  const context = useContext(DocumentContext);
  if (!context) throw new Error('useDocuments must be used within DocumentProvider');
  return context;
}
