import { mockSchemes } from "../data/mockSchemes";
import { initialCitizenProfile } from "../data/mockProfile";
import { initialMockDocuments } from "../data/mockDocuments";
import { mockNotifications } from "../data/mockNotifications";

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").trim();
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

/**
 * Resolves whether the frontend runs in explicit mock/demo mode or real backend mode.
 * Production builds always default to backend unless explicitly overridden.
 */
export function resolveDataMode() {
  const useMockFlag = import.meta.env.VITE_USE_MOCK_DATA;
  if (useMockFlag === "true") return "mock";
  if (useMockFlag === "false") return "backend";

  const providerFlag = (import.meta.env.VITE_SCHEME_SAHAYAK_DATA_PROVIDER || "").trim().toLowerCase();
  if (providerFlag === "mock") return "mock";
  if (providerFlag === "backend") return "backend";

  return import.meta.env.PROD ? "backend" : "mock";
}

export function isMockDataMode() {
  return resolveDataMode() === "mock";
}

const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));

export class ApiError extends Error {
  constructor({
    message = "Request failed",
    code = "API_ERROR",
    status = 500,
    fields = [],
    retryable = false,
    details = null,
    requestId = null,
  } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = Array.isArray(fields) ? fields : [];
    this.retryable = Boolean(retryable);
    this.details = details;
    this.requestId = requestId;
  }
}

let accessTokenGetter = null;
let refreshHandler = null;
let unauthorizedHandler = null;

/**
 * Configures runtime token retrieval, refresh, and 401 session cleanup callbacks
 * wired by AuthContext.
 */
export function configureApiAuth({ getAccessToken, refreshSession, onUnauthorized } = {}) {
  accessTokenGetter = typeof getAccessToken === "function" ? getAccessToken : null;
  refreshHandler = typeof refreshSession === "function" ? refreshSession : null;
  unauthorizedHandler = typeof onUnauthorized === "function" ? onUnauthorized : null;
}

function generateClientMessageId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function normalizeHttpError(status, payload, fallbackMessage) {
  const errObj = payload?.error || (typeof payload?.detail === "object" ? payload.detail : null);
  const message =
    errObj?.message ||
    (typeof payload?.detail === "string" ? payload.detail : null) ||
    fallbackMessage ||
    `HTTP ${status} request failed`;
  return new ApiError({
    message,
    code: errObj?.code || (status === 401 ? "AUTH_REQUIRED" : `HTTP_${status}`),
    status,
    fields: errObj?.fields || [],
    retryable: typeof errObj?.retryable === "boolean" ? errObj.retryable : status >= 500,
    details: errObj?.details ?? null,
    requestId: payload?.requestId ?? null,
  });
}

/**
 * Performs an HTTP request against the FastAPI /api/v1 backend.
 * Never falls back silently to mock fixtures on error.
 */
export async function backendRequest(
  path,
  {
    method = "GET",
    query = null,
    body = undefined,
    headers = {},
    auth = false,
    signal,
    fallbackErrorMessage = "Unable to reach BENEFO backend service.",
    _retried = false,
  } = {}
) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  let url = `${API_BASE_URL}${cleanPath}`;

  if (query && typeof query === "object") {
    const searchParams = new URLSearchParams();
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        searchParams.set(key, String(val));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const requestHeaders = { ...headers };
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData && !requestHeaders["Content-Type"]) {
    requestHeaders["Content-Type"] = "application/json";
  }

  const token = accessTokenGetter ? await accessTokenGetter() : null;
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  } else if (auth === "required") {
    throw new ApiError({
      status: 401,
      code: "AUTH_REQUIRED",
      message: "Authentication is required. Please sign in to continue.",
      retryable: false,
    });
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : typeof body === "string"
              ? body
              : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message:
        err?.name === "AbortError"
          ? "Request was cancelled."
          : "Network error: unable to connect to the BENEFO backend server.",
      retryable: err?.name !== "AbortError",
    });
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (response.status === 401 && !_retried && refreshHandler && token) {
    const refreshed = await refreshHandler();
    if (refreshed?.ok) {
      return backendRequest(path, {
        method,
        query,
        body,
        headers,
        auth,
        signal,
        fallbackErrorMessage,
        _retried: true,
      });
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw normalizeHttpError(response.status, payload, fallbackErrorMessage);
  }

  return payload;
}

const mockStore = {
  notifications: mockNotifications.map((n) => ({ ...n })),
  settings: {
    version: 1,
    language: "en",
    ttsEnabled: true,
    speechRate: "normal",
    updatedAt: new Date().toISOString(),
  },
};

export const api = {
  auth: {
    async register(data) {
      if (isMockDataMode()) {
        await delay(400);
        return {
          success: true,
          user: {
            id: "usr-" + Date.now(),
            fullName: data.fullName,
            email: data.email || null,
            mobileNumber: data.mobileNumber || null,
            state: data.state || "All India",
            preferredLanguage: data.preferredLanguage || "en",
          },
          session: null,
        };
      }
      return backendRequest("/auth/register", {
        method: "POST",
        body: {
          fullName: data.fullName,
          email: data.email || null,
          mobileNumber: data.mobileNumber || null,
          state: data.state || null,
          preferredLanguage: data.preferredLanguage || "en",
          password: data.password,
        },
        fallbackErrorMessage: "Unable to create your account right now.",
      });
    },

    async login({ identifier, email, password }) {
      if (isMockDataMode()) {
        await delay(350);
        const rawId = (identifier || email || "").trim();
        return {
          success: true,
          user: {
            id: "usr-demo-ramesh",
            fullName: "Ramesh Chandra Patel",
            email: rawId.includes("@") ? rawId : "ramesh.patel.farmer@gmail.com",
            mobileNumber: !rawId.includes("@") && rawId ? rawId : "+91 98765 43210",
            state: "Uttar Pradesh",
            district: "Gorakhpur",
          },
          session: null,
        };
      }
      return backendRequest("/auth/login", {
        method: "POST",
        body: {
          identifier: identifier || email,
          email: email || undefined,
          password,
        },
        fallbackErrorMessage: "Invalid credentials or login service unavailable.",
      });
    },

    async refresh(refreshToken) {
      if (isMockDataMode()) {
        return { success: false, session: null };
      }
      return backendRequest("/auth/refresh", {
        method: "POST",
        body: { refreshToken },
        fallbackErrorMessage: "Session expired. Please log in again.",
      });
    },

    async me() {
      if (isMockDataMode()) {
        return { success: true, profile: initialCitizenProfile, completionScore: 85 };
      }
      return backendRequest("/auth/me", {
        method: "GET",
        auth: "required",
        fallbackErrorMessage: "Unable to verify current session.",
      });
    },

    async logout() {
      if (isMockDataMode()) {
        return { success: true };
      }
      return backendRequest("/auth/logout", {
        method: "POST",
        auth: "optional",
        fallbackErrorMessage: "Logout completed locally.",
      });
    },
  },

  profile: {
    async getMe() {
      if (isMockDataMode()) {
        await delay(250);
        return { success: true, profile: initialCitizenProfile, profileVersion: 1, completionScore: 88 };
      }
      return backendRequest("/profile/me", {
        method: "GET",
        auth: "required",
        fallbackErrorMessage: "Unable to load your citizen profile.",
      });
    },

    async updateMe(updatedProfile) {
      if (isMockDataMode()) {
        await delay(300);
        return { success: true, profile: updatedProfile, profileVersion: (updatedProfile?.version || 1) + 1 };
      }
      return backendRequest("/profile/me", {
        method: "PUT",
        body: updatedProfile,
        auth: "required",
        fallbackErrorMessage: "Unable to save your profile changes.",
      });
    },
  },

  dashboard: {
    async getSummary() {
      if (isMockDataMode()) {
        await delay(250);
        return {
          success: true,
          profileCompletion: 88,
          profileVersion: 1,
          approvedSchemeCount: mockSchemes.length,
          matchedSchemeCount: 4,
          eligibleSchemeCount: 3,
          needsInformationCount: 1,
          evaluatedSchemeCount: 3,
          extractedDocumentCount: initialMockDocuments.filter((d) => d.status === "verified").length,
          needsAttentionCount: initialMockDocuments.filter((d) => d.status === "needs_attention").length,
          recommendedSchemes: mockSchemes.slice(0, 4).map((s) => ({
            ...s,
            schemeId: s.id,
            eligibilityStatus: "eligible",
            financialBenefit: s.financialBenefit,
          })),
          reminders: mockStore.notifications.filter((n) => !n.read).slice(0, 5),
        };
      }
      return backendRequest("/dashboard", {
        method: "GET",
        auth: "required",
        fallbackErrorMessage: "Unable to load dashboard summary.",
      });
    },
  },

  documents: {
    async list(filters = {}) {
      if (isMockDataMode()) {
        await delay(200);
        return { success: true, documents: initialMockDocuments, count: initialMockDocuments.length };
      }
      return backendRequest("/documents", {
        method: "GET",
        query: filters,
        auth: "required",
        fallbackErrorMessage: "Unable to fetch your document vault.",
      });
    },

    async upload(formData) {
      if (isMockDataMode()) {
        await delay(450);
        const getField = (k, fb) =>
          typeof formData?.get === "function" ? formData.get(k) || fb : formData?.[k] || fb;
        return {
          success: true,
          document: {
            id: "doc-" + Date.now(),
            name: getField("name", "Citizen Document"),
            category: getField("category", "Identity Proof"),
            documentType: getField("documentType", "identity_proof"),
            documentNumber: getField("documentNumber", "PENDING-OCR"),
            fileSize: getField("fileSize", "1.2 MB"),
            fileType: getField("fileType", "application/pdf"),
            uploadDate: new Date().toISOString().split("T")[0],
            status: "processing",
            verificationNotes: "Uploaded in demo mode. Verification queued.",
            extractedData: [{ note: "Demo OCR queue active" }],
          },
        };
      }
      return backendRequest("/documents/upload", {
        method: "POST",
        body: formData,
        auth: "required",
        fallbackErrorMessage: "Document upload failed.",
      });
    },

    async remove(id) {
      if (isMockDataMode()) {
        await delay(200);
        return { success: true, deletedId: id };
      }
      return backendRequest(`/documents/${encodeURIComponent(id)}`, {
        method: "DELETE",
        auth: "required",
        fallbackErrorMessage: "Unable to delete document.",
      });
    },

    async getDownloadUrl(id) {
      if (isMockDataMode()) {
        return { success: true, url: null };
      }
      return backendRequest(`/documents/${encodeURIComponent(id)}/download-url`, {
        method: "POST",
        auth: "required",
        fallbackErrorMessage: "Unable to generate secure document preview URL.",
      });
    },
  },

  schemes: {
    async list(filters = {}) {
      if (isMockDataMode()) {
        await delay(250);
        let list = [...mockSchemes];
        if (filters.category && filters.category !== "All") {
          list = list.filter(
            (s) =>
              s.sector.toLowerCase() === filters.category.toLowerCase() ||
              s.category.toLowerCase().includes(filters.category.toLowerCase())
          );
        }
        if (filters.state && filters.state !== "All India") {
          list = list.filter((s) => s.state === "All India" || s.state === filters.state);
        }
        if (filters.search) {
          const q = filters.search.toLowerCase();
          list = list.filter(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.shortDescription.toLowerCase().includes(q) ||
              s.sector.toLowerCase().includes(q)
          );
        }
        return { success: true, schemes: list, count: list.length };
      }
      return backendRequest("/schemes", {
        method: "GET",
        query: {
          category: filters.category && filters.category !== "All" ? filters.category : undefined,
          state: filters.state && filters.state !== "All India" ? filters.state : undefined,
          search: filters.search || undefined,
          eligibleOnly: filters.eligibleOnly ? "true" : undefined,
        },
        auth: "optional",
        fallbackErrorMessage: "Unable to load government schemes.",
      });
    },

    async getById(id) {
      if (isMockDataMode()) {
        await delay(200);
        const scheme = mockSchemes.find((s) => s.id === id);
        return { success: true, scheme: scheme || null };
      }
      return backendRequest(`/schemes/${encodeURIComponent(id)}`, {
        method: "GET",
        auth: "optional",
        fallbackErrorMessage: "Unable to load scheme details.",
      });
    },

    async getDocumentChecklist(id) {
      if (isMockDataMode()) {
        await delay(150);
        const scheme = mockSchemes.find((s) => s.id === id);
        const requirements = (scheme?.requiredDocuments || []).map((label, idx) => ({
          id: `req-${idx + 1}`,
          position: idx + 1,
          label,
          documentTypeCodes: [],
          mandatory: true,
          status: "missing",
          matchedDocument: null,
        }));
        return { success: true, schemeId: id, requirements };
      }
      return backendRequest(`/schemes/${encodeURIComponent(id)}/document-checklist`, {
        method: "GET",
        auth: "optional",
        fallbackErrorMessage: "Unable to load scheme document checklist.",
      });
    },
  },

  eligibility: {
    async check(schemeId, citizenProfile = null) {
      if (isMockDataMode()) {
        await delay(350);
        const scheme = mockSchemes.find((s) => s.id === schemeId);
        if (!scheme) return { success: false, status: "unknown", reasons: ["Scheme not found"] };
        const profile = citizenProfile || initialCitizenProfile;

        const satisfiedConditions = [];
        const unsatisfiedConditions = [];
        const missingConditions = [];

        if (scheme.eligibilityCriteria?.minAge !== undefined) {
          if (
            profile.age >= scheme.eligibilityCriteria.minAge &&
            (scheme.eligibilityCriteria.maxAge === undefined ||
              profile.age <= scheme.eligibilityCriteria.maxAge)
          ) {
            satisfiedConditions.push(
              `Age requirement met: ${profile.age} years (Requirement: ${scheme.eligibilityCriteria.minAge} - ${scheme.eligibilityCriteria.maxAge || "No limit"} years).`
            );
          } else {
            unsatisfiedConditions.push(
              `Age criterion not met: You are ${profile.age} years old.`
            );
          }
        }

        if (scheme.eligibilityCriteria?.maxAnnualIncome) {
          if (profile.annualFamilyIncome <= scheme.eligibilityCriteria.maxAnnualIncome) {
            satisfiedConditions.push(
              `Family income satisfied: ₹${Number(profile.annualFamilyIncome).toLocaleString("en-IN")}.`
            );
          } else {
            unsatisfiedConditions.push(
              `Annual income exceeds ceiling of ₹${scheme.eligibilityCriteria.maxAnnualIncome.toLocaleString("en-IN")}.`
            );
          }
        }

        if (scheme.eligibilityCriteria?.landHoldingRequired) {
          if (
            profile.hasCultivableLand &&
            profile.landHoldingAcres <= (scheme.eligibilityCriteria.maxLandAcres || 5)
          ) {
            satisfiedConditions.push(`Cultivable land verified: ${profile.landHoldingAcres} acres.`);
          } else {
            unsatisfiedConditions.push("Requires active cultivable land holding.");
          }
        }

        let status = "eligible";
        if (unsatisfiedConditions.length > 0) status = "not_eligible";
        else if (missingConditions.length > 0) status = "needs_information";

        return {
          success: true,
          status,
          schemeId,
          schemeName: scheme.name,
          financialBenefit: scheme.financialBenefit,
          satisfiedConditions,
          unsatisfiedConditions,
          missingConditions,
          requiredDocuments: scheme.requiredDocuments,
          officialUrl: scheme.officialUrl,
          evaluatedAt: new Date().toISOString(),
        };
      }

      return backendRequest("/eligibility/check", {
        method: "POST",
        body: {
          schemeId,
          ...(citizenProfile ? { profile: citizenProfile } : {}),
        },
        auth: "optional",
        fallbackErrorMessage: "Eligibility evaluation failed.",
      });
    },
  },

  notifications: {
    async list({ unreadOnly = false, limit = 50 } = {}) {
      if (isMockDataMode()) {
        await delay(200);
        const list = unreadOnly
          ? mockStore.notifications.filter((n) => !n.read)
          : mockStore.notifications;
        return {
          success: true,
          notifications: list.slice(0, limit),
          unreadCount: mockStore.notifications.filter((n) => !n.read).length,
        };
      }
      return backendRequest("/notifications", {
        method: "GET",
        query: { unreadOnly: unreadOnly ? "true" : undefined, limit },
        auth: "required",
        fallbackErrorMessage: "Unable to load notifications.",
      });
    },

    async markRead(notificationId) {
      if (isMockDataMode()) {
        mockStore.notifications = mockStore.notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        );
        return {
          success: true,
          unreadCount: mockStore.notifications.filter((n) => !n.read).length,
        };
      }
      return backendRequest(`/notifications/${encodeURIComponent(notificationId)}`, {
        method: "PATCH",
        body: { read: true },
        auth: "required",
        fallbackErrorMessage: "Unable to update notification.",
      });
    },

    async markAllRead() {
      if (isMockDataMode()) {
        mockStore.notifications = mockStore.notifications.map((n) => ({ ...n, read: true }));
        return { success: true, unreadCount: 0 };
      }
      return backendRequest("/notifications/read-all", {
        method: "POST",
        body: {},
        auth: "required",
        fallbackErrorMessage: "Unable to mark notifications as read.",
      });
    },
  },

  settings: {
    async getMe() {
      if (isMockDataMode()) {
        await delay(150);
        return { success: true, settings: mockStore.settings, profileVersion: 1 };
      }
      return backendRequest("/settings/me", {
        method: "GET",
        auth: "required",
        fallbackErrorMessage: "Unable to load settings.",
      });
    },

    async updateMe(patch) {
      if (isMockDataMode()) {
        mockStore.settings = {
          ...mockStore.settings,
          ...patch,
          version: mockStore.settings.version + 1,
        };
        return { success: true, settings: mockStore.settings, profileVersion: 1 };
      }
      return backendRequest("/settings/me", {
        method: "PATCH",
        body: patch,
        auth: "required",
        fallbackErrorMessage: "Unable to save settings.",
      });
    },
  },

  voice: {
    async chat(
      message,
      language = "en",
      { conversationId = null, conversationVersion = null, clientMessageId = null } = {}
    ) {
      if (isMockDataMode()) {
        await delay(500);
        const msg = message.toLowerCase();
        let replyText = "";
        let matchedScheme = null;

        if (msg.includes("kisan") || msg.includes("farmer") || msg.includes("किसान")) {
          matchedScheme = mockSchemes.find((s) => s.id === "pm-kisan");
          replyText =
            language === "hi"
              ? "नमस्ते! आपके भूमि रिकॉर्ड के अनुसार आप पीएम-किसान योजना (₹6,000 प्रति वर्ष) के लिए पात्र हो सकते हैं।"
              : "Based on your landholding details, you appear eligible for PM-KISAN (₹6,000/year in 3 installments).";
        } else if (msg.includes("health") || msg.includes("ayushman") || msg.includes("स्वास्थ्य")) {
          matchedScheme = mockSchemes.find((s) => s.id === "ayushman-bharat");
          replyText =
            language === "hi"
              ? "आयुष्मान भारत योजना के तहत परिवार को ₹5 लाख तक का कैशलेस इलाज मिल सकता है।"
              : "Under Ayushman Bharat (PM-JAY), eligible families receive up to ₹5 Lakh annual cashless hospital coverage.";
        } else {
          replyText =
            language === "hi"
              ? "मैं BENEFO हूँ। आप मुझसे सरकारी योजनाओं, पात्रता या आवश्यक दस्तावेजों के बारे में पूछ सकते हैं।"
              : "I am BENEFO, your government welfare assistant. Ask me about scheme eligibility, benefits, or required documents.";
        }

        return {
          success: true,
          text: replyText,
          matchedScheme,
          providerMode: "mock_demo",
          isLiveAI: false,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
      }

      return backendRequest("/voice/chat", {
        method: "POST",
        body: {
          message,
          language,
          conversationId,
          conversationVersion,
          clientMessageId: clientMessageId || generateClientMessageId(),
        },
        auth: "required",
        fallbackErrorMessage: "Unable to reach the BENEFO conversation assistant.",
      });
    },
  },
};
