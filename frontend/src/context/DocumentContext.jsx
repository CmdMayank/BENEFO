import React, { createContext, useContext, useState } from 'react';
import { initialMockDocuments } from '../data/mockDocuments';

const DocumentContext = createContext(null);

export function DocumentProvider({ children }) {
  const [documents, setDocuments] = useState(initialMockDocuments);
  const [activeCategory, setActiveCategory] = useState("All Categories");

  const uploadDocument = (docData) => {
    const newDoc = {
      id: "doc-" + Date.now(),
      name: docData.name,
      category: docData.category || "Identity Proof",
      documentNumber: docData.documentNumber || "PENDING-OCR",
      fileSize: docData.fileSize || "1.5 MB",
      fileType: docData.fileType || "application/pdf",
      uploadDate: new Date().toISOString().split("T")[0],
      status: "processing",
      verificationNotes: "Document uploaded successfully. AI Document Intelligence is verifying official seals and text alignment.",
      extractedData: {
        note: "OCR extraction queue active"
      }
    };

    setDocuments(prev => [newDoc, ...prev]);

    // Simulate OCR completion after 3 seconds for hackathon demo!
    setTimeout(() => {
      setDocuments(prev => prev.map(d => {
        if (d.id === newDoc.id) {
          return {
            ...d,
            status: "verified",
            verificationNotes: "AI Document Intelligence successfully verified the document details against your citizen profile."
          };
        }
        return d;
      }));
    }, 3200);

    return newDoc;
  };

  const deleteDocument = (id) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const filteredDocuments = activeCategory === "All Categories"
    ? documents
    : documents.filter(d => d.category === activeCategory);

  return (
    <DocumentContext.Provider value={{
      documents,
      filteredDocuments,
      activeCategory,
      setActiveCategory,
      uploadDocument,
      deleteDocument
    }}>
      {children}
    </DocumentContext.Provider>
  );
}

export function useDocuments() {
  const context = useContext(DocumentContext);
  if (!context) throw new Error("useDocuments must be used within DocumentProvider");
  return context;
}
