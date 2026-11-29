/**
 * Strictly isolated DEMO / MOCK scheme records for Phase 7 development mode.
 * Clearly labeled as unverified mock data — NEVER presented as official government data.
 */

export const MOCK_SCHEME_CATALOG = Object.freeze([
  {
    id: 'demo-scheme-farmer-001',
    name: '[Demo] Krishi Sahayata Yojana',
    description:
      'Demo sample record for agricultural assistance. Connect FastAPI backend for verified government schemes.',
    governmentLevel: 'Central / State (Demo)',
    state: 'Madhya Pradesh',
    category: 'agriculture',
    department: 'Department of Agriculture (Demo)',
    beneficiaries: ['farmer'],
    benefits: 'Demo seasonal input support (unverified sample placeholder).',
    eligibilitySummary:
      'Demo rule: Requires occupation = farmer, state = Madhya Pradesh, age >= 18, annualIncome <= ₹2,50,000.',
    demoEligibilityRules: {
      occupation: ['farmer'],
      state: ['Madhya Pradesh'],
      minAge: 18,
      maxAnnualIncome: 250000,
    },
    applicationProcess:
      'Demo placeholder: Apply through verified state agriculture portal or CSC once backend is live.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-id',
        name: 'Government Photo Identity Proof (Demo)',
        description: 'Demo sample requirement for identity verification.',
        mandatory: true,
        acceptedFormats: ['PDF', 'JPEG'],
        source: 'Demo Mock Catalog (Unverified)',
      },
      {
        id: 'demo-doc-land',
        name: 'Land / Cultivation Record (Demo)',
        description: 'Demo sample requirement for agricultural applicants.',
        mandatory: true,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
      {
        id: 'demo-doc-income',
        name: 'Annual Income Certificate (Demo)',
        description: 'Optional sample document if income verification is requested.',
        mandatory: false,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
  {
    id: 'demo-scheme-scholarship-002',
    name: '[Demo] Vidyarthi Scholarship Support',
    description:
      'Demo sample record for student education assistance. Connect FastAPI backend for verified scholarships.',
    governmentLevel: 'State (Demo)',
    state: 'All States',
    category: 'education',
    department: 'Department of Higher Education (Demo)',
    beneficiaries: ['student'],
    benefits: 'Demo tuition & study allowance placeholder (unverified).',
    eligibilitySummary:
      'Demo rule: Requires occupation = student, age 16–30, annualIncome <= ₹3,00,000.',
    demoEligibilityRules: {
      occupation: ['student'],
      minAge: 16,
      maxAge: 30,
      maxAnnualIncome: 300000,
    },
    applicationProcess:
      'Demo placeholder: Submit online scholarship form with institute verification once backend connects.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-student-id',
        name: 'Student Institution ID / Bonafide Certificate (Demo)',
        description: 'Demo sample proof of current academic enrollment.',
        mandatory: true,
        acceptedFormats: ['PDF', 'PNG'],
        source: 'Demo Mock Catalog (Unverified)',
      },
      {
        id: 'demo-doc-income-cert',
        name: 'Family Income Certificate (Demo)',
        description: 'Demo sample document for income threshold check.',
        mandatory: true,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
  {
    id: 'demo-scheme-women-003',
    name: '[Demo] Mahila Sashaktikaran Assistance',
    description:
      'Demo sample record for women empowerment & livelihood support (unverified).',
    governmentLevel: 'State (Demo)',
    state: 'Madhya Pradesh',
    category: 'women',
    department: 'Women & Child Development (Demo)',
    beneficiaries: ['woman', 'homemaker', 'business'],
    benefits: 'Demo livelihood and skill support placeholder (unverified).',
    eligibilitySummary:
      'Demo rule: Requires age >= 21, state = Madhya Pradesh, annualIncome <= ₹2,50,000.',
    demoEligibilityRules: {
      minAge: 21,
      state: ['Madhya Pradesh'],
      maxAnnualIncome: 250000,
    },
    applicationProcess:
      'Demo placeholder: Apply through verified district center or state portal.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-residency',
        name: 'State Residence / Domicile Proof (Demo)',
        description: 'Demo sample requirement confirming state residency.',
        mandatory: true,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
  {
    id: 'demo-scheme-business-004',
    name: '[Demo] Udyam Micro-Business Support',
    description:
      'Demo sample record for small business & self-employment credit assistance (unverified).',
    governmentLevel: 'Central (Demo)',
    state: 'All States',
    category: 'business',
    department: 'Ministry of MSME (Demo)',
    beneficiaries: ['business', 'self_employed'],
    benefits: 'Demo micro-enterprise working capital guidance (unverified).',
    eligibilitySummary:
      'Demo rule: Requires occupation = business, age >= 18.',
    demoEligibilityRules: {
      occupation: ['business'],
      minAge: 18,
    },
    applicationProcess:
      'Demo placeholder: Register business details on verified portal once backend connects.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-biz-plan',
        name: 'Basic Business / Enterprise Summary (Demo)',
        description: 'Demo sample summary of business activity.',
        mandatory: true,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
  {
    id: 'demo-scheme-housing-005',
    name: '[Demo] Grameen & Shahari Awas Sahayata',
    description:
      'Demo sample record for affordable housing assistance (unverified).',
    governmentLevel: 'Central / State (Demo)',
    state: 'All States',
    category: 'housing',
    department: 'Ministry of Housing (Demo)',
    beneficiaries: ['family', 'worker', 'farmer'],
    benefits: 'Demo housing construction subsidy placeholder (unverified).',
    eligibilitySummary:
      'Demo rule: Requires age >= 18, annualIncome <= ₹3,00,000.',
    demoEligibilityRules: {
      minAge: 18,
      maxAnnualIncome: 300000,
    },
    applicationProcess:
      'Demo placeholder: Submit application via local municipal or panchayat office.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-awas-income',
        name: 'Income & Household Declaration (Demo)',
        description: 'Demo sample household income proof.',
        mandatory: true,
        acceptedFormats: ['PDF'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
  {
    id: 'demo-scheme-senior-006',
    name: '[Demo] Varishtha Nagrik Pension Yojana',
    description:
      'Demo sample record for senior citizen social security pension (unverified).',
    governmentLevel: 'Central / State (Demo)',
    state: 'All States',
    category: 'pension',
    department: 'Social Justice & Empowerment (Demo)',
    beneficiaries: ['senior citizen', 'retired'],
    benefits: 'Demo monthly pension support placeholder (unverified).',
    eligibilitySummary:
      'Demo rule: Requires age >= 60, annualIncome <= ₹2,00,000.',
    demoEligibilityRules: {
      minAge: 60,
      maxAnnualIncome: 200000,
    },
    applicationProcess:
      'Demo placeholder: Apply through verified pension portal once backend connects.',
    officialWebsite: null,
    applicationUrl: null,
    source: 'Demo Mock Catalog (Unverified)',
    lastVerified: null,
    isDemoData: true,
    documents: [
      {
        id: 'demo-doc-age',
        name: 'Age Proof Certificate (Demo)',
        description: 'Demo sample document confirming age 60+.',
        mandatory: true,
        acceptedFormats: ['PDF', 'JPEG'],
        source: 'Demo Mock Catalog (Unverified)',
      },
    ],
  },
]);
