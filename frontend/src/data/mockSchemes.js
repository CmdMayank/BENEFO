export const mockSchemes = [
  {
    id: "pm-kisan",
    name: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
    nativeName: "प्रधानमंत्री किसान सम्मान निधि",
    ministry: "Ministry of Agriculture & Farmers Welfare",
    level: "Central",
    state: "All India",
    sector: "Agriculture",
    category: "Financial Support & Agriculture",
    shortDescription: "Income support of ₹6,000 per year in three equal installments to all landholding farmer families.",
    fullDescription: "PM-KISAN is a flagship Central Sector scheme with 100% funding from Government of India. It aims to supplement the financial needs of all landholding farmers' families in procuring various inputs to ensure proper crop health and appropriate yields, commensurate with the anticipated farm income.",
    benefits: [
      "Direct Cash Transfer of ₹6,000 per annum.",
      "Paid in 3 equal four-monthly installments of ₹2,000 each.",
      "Directly credited into Aadhaar-seeded bank accounts (DBT)."
    ],
    financialBenefit: "₹6,000 / year",
    eligibleAudience: "Small and marginal farmers holding cultivable land up to 2 hectares (now extended to all eligible farmer families).",
    eligibilityCriteria: {
      minAge: 18,
      maxAge: 75,
      occupation: ["Farmer", "Agricultural Laborer", "Cultivator"],
      maxAnnualIncome: 300000,
      landHoldingRequired: true,
      maxLandAcres: 5.0,
      exclusions: ["Institutional landholders", "Income tax payees", "Serving/retired government officers", "Pensioners with pension >= ₹10,000/month"]
    },
    requiredDocuments: [
      "Aadhaar Card",
      "Land Ownership Records (Khasra/Khatauni/7/12)",
      "Bank Account Passbook (Aadhaar-seeded)",
      "Mobile Number linked with Aadhaar"
    ],
    applicationSteps: [
      "Visit PM-KISAN online portal or nearest Common Service Centre (CSC).",
      "Navigate to 'Farmers Corner' and select 'New Farmer Registration'.",
      "Enter Aadhaar number and select state/district.",
      "Fill in land details and bank account information.",
      "Submit and track application using Aadhaar or Registered Mobile."
    ],
    officialUrl: "https://pmkisan.gov.in",
    sourcePortal: "Department of Agriculture and Farmers Welfare (DA&FW)",
    lastUpdated: "2026-10-15",
    isVerified: true,
    tags: ["Farmers", "Direct Benefit Transfer", "Central", "Income Support"]
  },
  {
    id: "ayushman-bharat",
    name: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY)",
    nativeName: "आयुष्मान भारत - प्रधानमंत्री जन आरोग्य योजना",
    ministry: "Ministry of Health and Family Welfare",
    level: "Central",
    state: "All India",
    sector: "Healthcare",
    category: "Health Insurance & Protection",
    shortDescription: "Health coverage of up to ₹5 Lakh per family per year for secondary and tertiary care hospitalization.",
    fullDescription: "PM-JAY is the world's largest government-funded health assurance scheme. It provides cashless and paperless access to healthcare services for the beneficiary at the point of service in empanelled public and private hospitals across India.",
    benefits: [
      "Free medical coverage up to ₹5,00,000 per family per year.",
      "Covers over 1,949 medical and surgical procedures.",
      "Cashless access across 27,000+ empanelled hospitals nationwide.",
      "Covers pre-existing conditions from day one."
    ],
    financialBenefit: "₹5,00,000 / year health cover",
    eligibleAudience: "Vulnerable households identified through SECC 2011 database, rural D1-D7 deprivation categories, and urban occupational workers.",
    eligibilityCriteria: {
      minAge: 0,
      maxAge: 100,
      occupation: ["Any", "Daily Wage", "Informal Sector", "Farmer", "Unemployed"],
      maxAnnualIncome: 250000,
      landHoldingRequired: false,
      exclusions: ["Households paying professional/income tax", "Government employees", "Owners of 4-wheelers/mechanized agricultural equipment"]
    },
    requiredDocuments: [
      "Aadhaar Card or Ration Card",
      "Family ID / SECC proof",
      "Mobile Number",
      "Identity Proof with Photo"
    ],
    applicationSteps: [
      "Check eligibility on mera.pmjay.gov.in using Mobile or Ration Card.",
      "Visit any empanelled hospital or CSC with Aadhaar and Ration Card.",
      "Ayushman Mitra verifies identity through biometric e-KYC.",
      "Ayushman Golden Card is generated instantly."
    ],
    officialUrl: "https://pmjay.gov.in",
    sourcePortal: "National Health Authority (NHA)",
    lastUpdated: "2026-11-01",
    isVerified: true,
    tags: ["Healthcare", "Hospitalization", "Insurance", "Cashless"]
  },
  {
    id: "sukanya-samriddhi",
    name: "Sukanya Samriddhi Yojana (SSY)",
    nativeName: "सुकन्या समृद्धि योजना",
    ministry: "Ministry of Women and Child Development",
    level: "Central",
    state: "All India",
    sector: "Women & Child",
    category: "Education & Savings",
    shortDescription: "High-interest government-backed small savings scheme for girl children to secure education and marriage expenses.",
    fullDescription: "Launched under the 'Beti Bachao Beti Padhao' campaign, SSY offers an attractive sovereign interest rate (currently 8.2%) with triple tax exemptions (EEE status) to promote savings for the higher education and marriage of female children.",
    benefits: [
      "High guaranteed interest rate (8.2% per annum, compounded annually).",
      "Tax deduction under Section 80C up to ₹1.5 Lakh.",
      "Tax-free maturity proceeds.",
      "Flexible deposit from ₹250 to ₹1,50,000 per financial year."
    ],
    financialBenefit: "8.2% Compound Interest + Tax-Free Returns",
    eligibleAudience: "Parents or legal guardians of a girl child aged 10 years or younger at the time of opening the account.",
    eligibilityCriteria: {
      minAge: 0,
      maxAge: 10,
      targetGender: "Female",
      maxAccountsPerFamily: 2,
      maxAnnualIncome: 10000000
    },
    requiredDocuments: [
      "Birth Certificate of the Girl Child",
      "Identity Proof of Parent/Guardian (Aadhaar/PAN)",
      "Address Proof of Guardian",
      "Passport size photos of child and guardian"
    ],
    applicationSteps: [
      "Collect Form-1 from Post Office or authorized commercial bank.",
      "Attach girl child's birth certificate and guardian KYC documents.",
      "Deposit initial minimum amount of ₹250.",
      "Receive passbook with account number."
    ],
    officialUrl: "https://www.indiapost.gov.in",
    sourcePortal: "India Post & Ministry of Finance",
    lastUpdated: "2026-09-20",
    isVerified: true,
    tags: ["Girl Child", "Savings", "Education", "Tax Benefit"]
  },
  {
    id: "pm-awas-gramin",
    name: "Pradhan Mantri Awas Yojana - Gramin (PMAY-G)",
    nativeName: "प्रधानमंत्री आवास योजना - ग्रामीण",
    ministry: "Ministry of Rural Development",
    level: "Central",
    state: "All India",
    sector: "Housing",
    category: "Shelter & Infrastructure",
    shortDescription: "Financial assistance to houseless rural families and those living in kutcha houses for building pucca homes.",
    fullDescription: "PMAY-G aims to provide a pucca house with basic amenities to all rural families who are houseless or living in kutcha and dilapidated houses. It includes assistance for toilet construction via Swachh Bharat Mission and 90-95 days of unskilled labor wage under MGNREGA.",
    benefits: [
      "Unit assistance of ₹1,20,000 in plain areas and ₹1,30,000 in hilly/difficult states.",
      "Additional ₹12,000 for toilet construction under SBM-G.",
      "90 to 95 days of employment support under MGNREGA.",
      "Support for LPG connection, electricity, and tap water access."
    ],
    financialBenefit: "Up to ₹1,30,000 + Labor subsidy",
    eligibleAudience: "Rural households without a pucca house as per SECC 2011 deprivation list and Awas+ verified survey.",
    eligibilityCriteria: {
      minAge: 18,
      maxAge: 80,
      residenceType: "Rural",
      hasPuccaHouse: false,
      maxAnnualIncome: 180000,
      exclusions: ["Motorized 2/3/4 wheeler owners", "Government employees", "Households with monthly income > ₹10,000"]
    },
    requiredDocuments: [
      "Aadhaar Card",
      "Bank Account Details",
      "Consent letter to use Aadhaar on beneficiary's behalf",
      "MGNREGA Job Card Number",
      "Land Record / Gram Sabha allotment paper"
    ],
    applicationSteps: [
      "Names are identified through Gram Sabha verified Awas+ list.",
      "Beneficiary registers through Block Development Office / Panchayat Secretary.",
      "Geo-tagged photos of existing kutcha site are taken via mobile app.",
      "Funds transferred directly in milestones corresponding to construction progress."
    ],
    officialUrl: "https://pmayg.nic.in",
    sourcePortal: "Ministry of Rural Development (MoRD)",
    lastUpdated: "2026-10-28",
    isVerified: true,
    tags: ["Housing", "Rural", "Construction", "Pucca Ghar"]
  },
  {
    id: "pm-matru-vandana",
    name: "Pradhan Mantri Matru Vandana Yojana (PMMVY)",
    nativeName: "प्रधानमंत्री मातृ वंदना योजना",
    ministry: "Ministry of Women and Child Development",
    level: "Central",
    state: "All India",
    sector: "Women & Child",
    category: "Maternal Health & Nutrition",
    shortDescription: "Cash incentive of ₹5,000 - ₹6,000 for pregnant women and lactating mothers for health checkups and nutrition.",
    fullDescription: "A conditional cash transfer maternity benefit scheme aimed at providing wage-loss compensation and improving nutritional status of pregnant women and lactating mothers during childbirth and infancy.",
    benefits: [
      "₹5,000 for the first child in two installments.",
      "₹6,000 for the second child (if girl child) in a single installment.",
      "Paid directly to the mother's Aadhaar-linked bank account."
    ],
    financialBenefit: "₹5,000 - ₹6,000 cash grant",
    eligibleAudience: "Pregnant Women and Lactating Mothers (PW&LM) who are not in regular employment with Central/State Govt or PSUs.",
    eligibilityCriteria: {
      minAge: 19,
      maxAge: 45,
      targetGender: "Female",
      isPregnantOrLactating: true,
      maxAnnualIncome: 800000
    },
    requiredDocuments: [
      "Mother's Aadhaar Card",
      "Father's Aadhaar Card",
      "Mother and Child Protection (MCP) Card",
      "Bank/Post Office Passbook (Aadhaar linked)"
    ],
    applicationSteps: [
      "Register at the local Anganwadi Centre (AWC) or approved health facility.",
      "Fill Form 1-A within 150 days of Last Menstrual Period (LMP).",
      "Receive 1st installment upon pregnancy registration and ANC checkup.",
      "Receive 2nd installment post institutional delivery and infant vaccinations."
    ],
    officialUrl: "https://pmmvy.wcd.gov.in",
    sourcePortal: "Mission Shakti, Ministry of WCD",
    lastUpdated: "2026-10-05",
    isVerified: true,
    tags: ["Maternity", "Nutrition", "Women", "Childcare"]
  },
  {
    id: "up-kanya-sumangala",
    name: "UP Mukhya Mantri Kanya Sumangala Yojana",
    nativeName: "उत्तर प्रदेश मुख्यमंत्री कन्या सुमंगला योजना",
    ministry: "Department of Women & Child Development, UP",
    level: "State",
    state: "Uttar Pradesh",
    sector: "Education",
    category: "Girl Child Education & Support",
    shortDescription: "Conditional cash grant of ₹25,000 transferred in 6 stages from birth to graduation for UP girl students.",
    fullDescription: "A flagship initiative of the Uttar Pradesh government to curb female foeticide, establish equal sex ratio, foster girl child education, and make girl students self-reliant.",
    benefits: [
      "Total ₹25,000 financial assistance across 6 educational milestones.",
      "₹5,000 at birth, ₹2,000 at vaccination, ₹3,000 at Class 1, ₹3,000 at Class 6, ₹5,000 at Class 9, ₹7,000 upon entering degree/diploma."
    ],
    financialBenefit: "₹25,000 milestone grant",
    eligibleAudience: "Permanent residents of Uttar Pradesh with annual family income up to ₹3,00,000 and max 2 daughters per family.",
    eligibilityCriteria: {
      state: "Uttar Pradesh",
      maxAnnualIncome: 300000,
      targetGender: "Female",
      maxGirlsPerFamily: 2,
      domicileRequired: true
    },
    requiredDocuments: [
      "Uttar Pradesh Domicile Certificate",
      "Family Income Certificate (below ₹3 Lakh)",
      "Aadhaar Card of Parent & Child",
      "Birth Certificate / School Admission Proof",
      "Bank Account Passbook"
    ],
    applicationSteps: [
      "Apply online on mksy.up.gov.in portal.",
      "Register citizen profile and create citizen credentials.",
      "Select the specific girl stage and upload required certificates.",
      "Verification by BDO / SDM followed by direct benefit disbursement."
    ],
    officialUrl: "https://mksy.up.gov.in",
    sourcePortal: "Government of Uttar Pradesh",
    lastUpdated: "2026-11-10",
    isVerified: true,
    tags: ["State Scheme", "Uttar Pradesh", "Education", "Girl Child"]
  }
];
