export const initialCitizenProfile = {
  // Personal Information
  fullName: "Ramesh Chandra Patel",
  nativeName: "रमेश चंद्र पटेल",
  dateOfBirth: "1983-06-15",
  age: 43,
  gender: "Male",
  mobileNumber: "+91 98765 43210",
  email: "ramesh.patel.farmer@gmail.com",
  preferredLanguage: "Hindi",

  // Location Details
  state: "Uttar Pradesh",
  district: "Gorakhpur",
  cityVillage: "Pipraich Village",
  residenceType: "Rural",
  pincode: "273152",

  // Family & Household Information
  maritalStatus: "Married",
  familySize: 4,
  dependentsCount: 2,
  annualFamilyIncome: 185000, // INR
  primaryOccupation: "Farmer",
  secondaryOccupation: "Seasonal Agricultural Labor",

  // Socio-Economic & Beneficiary Details
  socialCategory: "OBC", // Other Backward Classes
  landHoldingAcres: 1.8,
  hasCultivableLand: true,
  hasPuccaHouse: false,
  hasKisanCreditCard: true,
  isIncomeTaxPayee: false,
  isGovernmentEmployee: false,
  disabilityStatus: "None",
  educationLevel: "Secondary School (10th Pass)",
  employmentStatus: "Self-Employed (Agriculture)",

  // Banking & KYC Readiness
  bankAccountLinked: true,
  aadhaarSeeded: true,
  hasRationCard: true,
  rationCardType: "BPL (Below Poverty Line)",
  hasAyushmanCard: false
};

export function calculateProfileScore(profile) {
  const fields = [
    profile.fullName,
    profile.age,
    profile.gender,
    profile.mobileNumber,
    profile.state,
    profile.district,
    profile.cityVillage,
    profile.residenceType,
    profile.annualFamilyIncome,
    profile.primaryOccupation,
    profile.socialCategory,
    profile.landHoldingAcres !== undefined,
    profile.bankAccountLinked,
    profile.hasRationCard
  ];

  const filledCount = fields.filter(val => val !== null && val !== undefined && val !== "").length;
  return Math.round((filledCount / fields.length) * 100);
}
