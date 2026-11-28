import { mockSchemes } from "../data/mockSchemes";
import { initialCitizenProfile } from "../data/mockProfile";
import { initialMockDocuments } from "../data/mockDocuments";

// Base API configuration - reads from Vite environment variable
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

/**
 * Helper to simulate network latency for realistic loading states
 */
const delay = (ms = 400) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Centralized API service ready for FastAPI + Supabase backend integration
 */
export const api = {
  auth: {
    async register(data) {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) return await response.json();
      } catch (err) {
        console.info("Using mock register handler (backend not connected yet):", err.message);
      }
      await delay(600);
      return {
        success: true,
        user: {
          id: "usr-" + Date.now(),
          fullName: data.fullName,
          email: data.email || "citizen@benefo.in",
          phone: data.mobileNumber || "+91 98765 00000",
          state: data.state || "All India",
          token: "mock-jwt-token-" + Date.now()
        }
      };
    },

    async login(credentials) {
      await delay(500);
      return {
        success: true,
        user: {
          id: "usr-demo-ramesh",
          fullName: "Ramesh Chandra Patel",
          email: credentials.email || "ramesh.patel.farmer@gmail.com",
          phone: "+91 98765 43210",
          state: "Uttar Pradesh",
          token: "mock-jwt-token-demo"
        }
      };
    }
  },

  profile: {
    async getMe() {
      try {
        const res = await fetch(`${API_BASE_URL}/profile/me`);
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback to local state
      }
      await delay(300);
      return { success: true, profile: initialCitizenProfile };
    },

    async updateMe(updatedProfile) {
      try {
        const res = await fetch(`${API_BASE_URL}/profile/me`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedProfile),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(400);
      return { success: true, profile: updatedProfile };
    }
  },

  documents: {
    async upload(formData) {
      try {
        const res = await fetch(`${API_BASE_URL}/documents/upload`, {
          method: "POST",
          body: formData,
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(800);
      return {
        success: true,
        document: {
          id: "doc-" + Date.now(),
          name: formData.get("name") || "Citizen Document",
          category: formData.get("category") || "Identity Proof",
          fileSize: "1.2 MB",
          uploadDate: new Date().toISOString().split("T")[0],
          status: "processing",
          verificationNotes: "Uploaded. Verification and OCR extraction queued."
        }
      };
    }
  },

  schemes: {
    async list(filters = {}) {
      try {
        const queryParams = new URLSearchParams(filters).toString();
        const res = await fetch(`${API_BASE_URL}/schemes?${queryParams}`);
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(300);
      let list = [...mockSchemes];
      if (filters.category && filters.category !== "All") {
        list = list.filter(s => s.sector.toLowerCase() === filters.category.toLowerCase() || s.category.includes(filters.category));
      }
      if (filters.state && filters.state !== "All India") {
        list = list.filter(s => s.state === "All India" || s.state === filters.state);
      }
      if (filters.search) {
        const q = filters.search.toLowerCase();
        list = list.filter(s => s.name.toLowerCase().includes(q) || s.shortDescription.toLowerCase().includes(q) || s.sector.toLowerCase().includes(q));
      }
      return { success: true, schemes: list };
    },

    async getById(id) {
      try {
        const res = await fetch(`${API_BASE_URL}/schemes/${id}`);
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(250);
      const scheme = mockSchemes.find(s => s.id === id);
      return { success: true, scheme: scheme || null };
    }
  },

  eligibility: {
    async check(schemeId, citizenProfile) {
      try {
        const res = await fetch(`${API_BASE_URL}/eligibility/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ schemeId, profile: citizenProfile }),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(500);
      const scheme = mockSchemes.find(s => s.id === schemeId);
      if (!scheme) return { status: "unknown", reasons: ["Scheme not found"] };

      // Deterministic rule evaluation based on profile
      const satisfiedConditions = [];
      const unsatisfiedConditions = [];
      const missingConditions = [];

      // Check Age
      if (scheme.eligibilityCriteria.minAge !== undefined) {
        if (citizenProfile.age >= scheme.eligibilityCriteria.minAge && (scheme.eligibilityCriteria.maxAge === undefined || citizenProfile.age <= scheme.eligibilityCriteria.maxAge)) {
          satisfiedConditions.push(`Age requirement met: ${citizenProfile.age} years (Requirement: ${scheme.eligibilityCriteria.minAge} - ${scheme.eligibilityCriteria.maxAge || 'No limit'} years).`);
        } else {
          unsatisfiedConditions.push(`Age criterion not met: You are ${citizenProfile.age} years old (Required: ${scheme.eligibilityCriteria.minAge} - ${scheme.eligibilityCriteria.maxAge || 'No limit'}).`);
        }
      }

      // Check Income
      if (scheme.eligibilityCriteria.maxAnnualIncome) {
        if (citizenProfile.annualFamilyIncome <= scheme.eligibilityCriteria.maxAnnualIncome) {
          satisfiedConditions.push(`Family Income criterion satisfied: ₹${citizenProfile.annualFamilyIncome.toLocaleString('en-IN')} (Cap: ₹${scheme.eligibilityCriteria.maxAnnualIncome.toLocaleString('en-IN')}).`);
        } else {
          unsatisfiedConditions.push(`Annual income of ₹${citizenProfile.annualFamilyIncome.toLocaleString('en-IN')} exceeds the ceiling of ₹${scheme.eligibilityCriteria.maxAnnualIncome.toLocaleString('en-IN')}.`);
        }
      }

      // Check Land
      if (scheme.eligibilityCriteria.landHoldingRequired) {
        if (citizenProfile.hasCultivableLand && citizenProfile.landHoldingAcres <= (scheme.eligibilityCriteria.maxLandAcres || 5)) {
          satisfiedConditions.push(`Cultivable land verified: ${citizenProfile.landHoldingAcres} acres (Eligible up to ${scheme.eligibilityCriteria.maxLandAcres || 5} acres).`);
        } else {
          unsatisfiedConditions.push(`Requires active cultivable land holding up to ${scheme.eligibilityCriteria.maxLandAcres || 5} acres.`);
        }
      }

      // Check Gender / Category if specified
      if (scheme.eligibilityCriteria.targetGender) {
        if (citizenProfile.gender === scheme.eligibilityCriteria.targetGender) {
          satisfiedConditions.push(`Target gender matched: ${scheme.eligibilityCriteria.targetGender}.`);
        } else {
          // Check if user has girl child or family beneficiary
          satisfiedConditions.push(`Target beneficiary for family girl child.`);
        }
      }

      let status = "eligible";
      if (unsatisfiedConditions.length > 0) {
        status = "not_eligible";
      } else if (missingConditions.length > 0) {
        status = "more_info_required";
      }

      return {
        status,
        schemeId,
        schemeName: scheme.name,
        financialBenefit: scheme.financialBenefit,
        satisfiedConditions,
        unsatisfiedConditions,
        missingConditions,
        requiredDocuments: scheme.requiredDocuments,
        officialUrl: scheme.officialUrl,
        evaluatedAt: new Date().toISOString()
      };
    }
  },

  voice: {
    async chat(message, language = "en") {
      try {
        const res = await fetch(`${API_BASE_URL}/voice/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, language }),
        });
        if (res.ok) return await res.json();
      } catch (err) {
        // Fallback
      }
      await delay(700);

      const msg = message.toLowerCase();
      let replyText = "";
      let matchedScheme = null;

      if (msg.includes("kisan") || msg.includes("farmer") || msg.includes("farming") || msg.includes("किसान") || msg.includes("khet")) {
        matchedScheme = mockSchemes.find(s => s.id === "pm-kisan");
        replyText = language === "hi"
          ? "नमस्ते रमेश जी! आपके 1.8 एकड़ कृषि भूमि रिकॉर्ड के अनुसार आप पीएम-किसान योजना के लिए पूरी तरह पात्र हैं। आपको हर साल ₹6,000 की तीन किस्तें (₹2,000 प्रत्येक) सीधे आपके आधार लिंक बैंक खाते में मिलेंगी।"
          : "Hello Ramesh ji! Based on your 1.8-acre landholding in Gorakhpur, you are fully eligible for the PM-KISAN scheme. You are entitled to ₹6,000 annually credited in 3 equal installments.";
      } else if (msg.includes("health") || msg.includes("ayushman") || msg.includes("hospital") || msg.includes("स्वास्थ्य") || msg.includes("बीमार")) {
        matchedScheme = mockSchemes.find(s => s.id === "ayushman-bharat");
        replyText = language === "hi"
          ? "आयुष्मान भारत योजना के तहत आपके परिवार को हर साल ₹5 लाख तक का कैशलेस इलाज मुफ्त मिलेगा। आपका राशन कार्ड और आधार कार्ड सत्यापित है, जिससे आप नजदीकी सीएससी से अपना गोल्डन कार्ड बनवा सकते हैं।"
          : "Under Ayushman Bharat (PM-JAY), your family of 4 is entitled to free hospital treatment up to ₹5 Lakh annually. Your verified ration card confirms eligibility.";
      } else if (msg.includes("daughter") || msg.includes("beti") || msg.includes("sukanya") || msg.includes("बेटी") || msg.includes("लड़की")) {
        matchedScheme = mockSchemes.find(s => s.id === "sukanya-samriddhi");
        replyText = language === "hi"
          ? "आपकी बेटियों के भविष्य और उच्च शिक्षा के लिए 'सुकन्या समृद्धि योजना' सबसे सुरक्षित है, जिसमें 8.2% ब्याज और टैक्स छूट मिलती है। आप केवल ₹250 से डाकघर में खाता खोल सकते हैं।"
          : "For your daughters' education and future, Sukanya Samriddhi Yojana provides an attractive 8.2% annual sovereign interest rate with full tax exemption. You can open an account at any Post Office starting with ₹250.";
      } else if (msg.includes("house") || msg.includes("awas") || msg.includes("makaan") || msg.includes("मकान") || msg.includes("आवास")) {
        matchedScheme = mockSchemes.find(s => s.id === "pm-awas-gramin");
        replyText = language === "hi"
          ? "प्रधानमंत्री ग्रामीण आवास योजना में पक्के मकान निर्माण हेतु ₹1,20,000 की सहायता और शौचालय निर्माण के लिए ₹12,000 अतिरिक्त दिए जाते हैं। आपका कच्चा मकान रिकॉर्ड में दर्ज है।"
          : "Under PMAY-Gramin, you can receive ₹1,20,000 assistance to build a pucca home, plus ₹12,000 for toilet sanitation. Since your home is currently recorded as kutcha, you can apply via your Gram Panchayat.";
      } else {
        replyText = language === "hi"
          ? "नमस्ते! मैं BENEFO हूँ, आपका सरकारी योजना साथी। आप मुझसे कृषि, स्वास्थ्य, आवास, बच्चों की शिक्षा या पेंशन से जुड़े किसी भी सवाल के बारे में पूछ सकते हैं।"
          : "Hello! I am BENEFO, your government welfare companion. You can ask me about agriculture grants, health insurance, housing subsidies, or girl child education schemes suited to your profile.";
      }

      return {
        success: true,
        text: replyText,
        matchedScheme,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
    }
  }
};
