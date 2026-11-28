export const initialMockDocuments = [
  {
    id: "doc-aadhaar",
    name: "Aadhaar Card",
    category: "Identity Proof",
    documentNumber: "XXXX-XXXX-8492",
    fileSize: "1.4 MB",
    fileType: "application/pdf",
    uploadDate: "2026-11-12",
    status: "verified", // verified | processing | needs_attention | uploaded
    verificationNotes: "Aadhaar e-KYC verified via OTP match. Full name and DoB confirmed.",
    extractedData: {
      name: "Ramesh Chandra Patel",
      dob: "15/06/1983",
      gender: "MALE",
      state: "Uttar Pradesh"
    }
  },
  {
    id: "doc-land",
    name: "Land Record (Khatauni / Khasra)",
    category: "Asset Proof",
    documentNumber: "UP-GKP-2024-883",
    fileSize: "2.1 MB",
    fileType: "image/jpeg",
    uploadDate: "2026-11-14",
    status: "verified",
    verificationNotes: "Land record matches Revenue Board records. Parcel: 1.8 Acres.",
    extractedData: {
      landOwner: "Ramesh Chandra Patel",
      parcelArea: "1.8 Acres (0.72 Hectare)",
      village: "Pipraich",
      district: "Gorakhpur"
    }
  },
  {
    id: "doc-income",
    name: "Tehsildar Income Certificate",
    category: "Income Proof",
    documentNumber: "INC-2025-99214",
    fileSize: "980 KB",
    fileType: "application/pdf",
    uploadDate: "2026-11-18",
    status: "needs_attention",
    verificationNotes: "Certificate expires within 30 days (Valid until Dec 2026). Please renew soon.",
    extractedData: {
      certifiedAnnualIncome: "₹1,80,000",
      validUntil: "31/12/2026",
      issuingAuthority: "Tehsildar, Gorakhpur Sadar"
    }
  },
  {
    id: "doc-ration",
    name: "Ration Card (NFSA Priority)",
    category: "Social Proof",
    documentNumber: "RC-UP-092-11029",
    fileSize: "1.8 MB",
    fileType: "image/png",
    uploadDate: "2026-11-20",
    status: "verified",
    verificationNotes: "4 family members listed under NFSA entitlement.",
    extractedData: {
      cardHead: "Ramesh Chandra Patel",
      cardType: "Priority Household (PHH)",
      familyCount: "4"
    }
  },
  {
    id: "doc-bank",
    name: "Bank Passbook First Page",
    category: "Financial Proof",
    documentNumber: "SBI-XXXX4910",
    fileSize: "1.2 MB",
    fileType: "application/pdf",
    uploadDate: "2026-11-25",
    status: "processing",
    verificationNotes: "OCR extraction in progress. Verifying Aadhaar linkage and IFSC code.",
    extractedData: {
      bankName: "State Bank of India",
      branch: "Pipraich Branch",
      ifsc: "SBIN0001248"
    }
  }
];

export const documentCategories = [
  "All Categories",
  "Identity Proof",
  "Income Proof",
  "Asset Proof",
  "Social Proof",
  "Financial Proof",
  "Education Proof"
];
