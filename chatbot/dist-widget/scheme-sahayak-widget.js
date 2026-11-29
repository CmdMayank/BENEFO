import { useCallback as e, useEffect as t, useImperativeHandle as n, useMemo as r, useRef as i, useState as a } from "react";
import { jsx as o, jsxs as s } from "react/jsx-runtime";
// src/services/messageContracts.js
var c = Object.freeze({
	TEXT: "text",
	VOICE: "voice",
	WISPR: "wispr",
	WISPR_FLOW: "wispr_flow",
	NATIVE_MIC: "native_mic",
	NATIVE_MICROPHONE: "native_microphone",
	BHASHINI_ASR: "bhashini_asr",
	SUGGESTED_PROMPT: "suggested_prompt"
}), l = Object.freeze({
	USER: "user",
	ASSISTANT: "assistant"
}), u = Object.freeze({
	SENDING: "sending",
	SENT: "sent",
	FAILED: "failed"
}), d = Object.freeze({
	PREVIEW_ONLY: "preview_only",
	MOCK_DEMO: "mock_demo",
	SUCCESS: "success",
	UNAVAILABLE: "unavailable",
	ERROR: "error"
});
function f(e = /* @__PURE__ */ new Date()) {
	let t = e instanceof Date ? e : new Date(e);
	return Number.isNaN(t.getTime()) ? "" : t.toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function p({ id: e, role: t = l.ASSISTANT, content: n, status: r = u.SENT, inputType: i = c.TEXT, language: a = "en", isDemo: o = !1, verifiedSource: s = null, schemes: d = [], structuredData: p = null, context: m = null, metadata: h = {} }) {
	let g = /* @__PURE__ */ new Date(), _ = g.toISOString();
	return {
		id: e ?? `${t}-${g.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
		role: t,
		sender: t,
		content: n,
		text: n,
		timestamp: _,
		displayTime: f(g),
		status: r,
		inputType: i,
		inputSource: i,
		language: a,
		isDemo: o,
		verifiedSource: s,
		schemes: d,
		structuredData: p,
		context: m,
		metadata: h
	};
}
function m({ text: e, inputSource: t, inputType: n, language: r = "en", userId: i = null, sessionId: a = null, status: o = u.SENDING, metadata: s = {} }) {
	let d = typeof e == "string" ? e.trim() : "";
	if (!d) return null;
	let f = n ?? t ?? c.TEXT, m = Object.values(c).includes(f) ? f : c.TEXT;
	return p({
		role: l.USER,
		content: d,
		status: o,
		inputType: m,
		language: r,
		context: {
			userId: i ?? null,
			sessionId: a ?? null
		},
		metadata: s && typeof s == "object" ? { ...s } : {}
	});
}
function h({ normalizedInput: e, history: t = [], config: n = {} }) {
	let r = n.sessionId ?? e?.context?.sessionId ?? null, i = n.userId ?? e?.context?.userId ?? null, a = e?.language ?? n.initialLanguage ?? "en", o = e?.inputType ?? c.TEXT;
	return {
		session_id: r,
		sessionId: r,
		user_id: i,
		userId: i,
		message: e.content,
		language: a,
		input_type: o,
		message_id: e.id,
		timestamp: e.timestamp,
		metadata: e.metadata ?? {},
		history: t.map((e) => ({
			id: e.id,
			role: e.role ?? (e.sender === "user" ? "user" : "assistant"),
			content: e.content ?? e.text ?? "",
			input_type: e.inputType ?? e.inputSource ?? null,
			timestamp: e.timestamp ?? null
		}))
	};
}
function g(e = {}) {
	let t = Object.values(d).includes(e.status) ? e.status : d.MOCK_DEMO, n = e.replyMessage ?? null, r = n?.content ?? n?.text ?? "";
	return {
		status: t,
		sessionId: e.sessionId ?? e.session_id ?? null,
		replyMessage: n ? p({
			id: n.id,
			role: l.ASSISTANT,
			content: r,
			status: n.status ?? u.SENT,
			inputType: n.inputType ?? c.TEXT,
			language: n.language ?? "en",
			isDemo: !!n.isDemo,
			verifiedSource: n.verifiedSource ?? null,
			schemes: Array.isArray(n.schemes) ? n.schemes : [],
			structuredData: n.structuredData ?? null
		}) : null,
		notice: typeof e.notice == "string" ? e.notice : "",
		error: e.error ?? null
	};
}
// src/ai/config/aiConfig.js
var _ = Object.freeze({
	MOCK: "mock",
	GEMINI: "gemini",
	CUSTOM: "custom"
}), v = "/api/ai/chat", y = 25e3, b = 12, x = Object.freeze({
	EN: "en",
	HI: "hi",
	HINGLISH: "hinglish"
}), S = Object.freeze({
	GREETING: "GREETING",
	SCHEME_DISCOVERY: "SCHEME_DISCOVERY",
	ELIGIBILITY_QUERY: "ELIGIBILITY_QUERY",
	BENEFITS_QUERY: "BENEFITS_QUERY",
	DOCUMENT_REQUIREMENTS: "DOCUMENT_REQUIREMENTS",
	APPLICATION_PROCESS: "APPLICATION_PROCESS",
	CITIZEN_PROFILE: "CITIZEN_PROFILE",
	GENERAL_GOVERNMENT_INFORMATION: "GENERAL_GOVERNMENT_INFORMATION",
	CLARIFICATION: "CLARIFICATION",
	FOLLOW_UP_ANSWER: "FOLLOW_UP_ANSWER",
	UNKNOWN: "UNKNOWN"
}), C = Object.freeze({
	ACTIVE: "ACTIVE",
	AWAITING_CONSENT: "AWAITING_CONSENT",
	COLLECTING_PROFILE: "COLLECTING_PROFILE",
	CLARIFYING: "CLARIFYING",
	READY_FOR_NEXT_PHASE: "READY_FOR_NEXT_PHASE"
}), w = Object.freeze([
	"occupation",
	"state",
	"age",
	"annualIncome"
]), T = "Demo AI mode: Intent detection, profile extraction, and follow-up flow run locally. Real Gemini responses and verified scheme data connect via the FastAPI backend.", E = /[\u0900-\u097F]/, D = /\b(mujhe|mujhko|mera|meri|mere|main|mein|hoon|hu|hai|hain|kya|kaise|kahan|kitna|kitni|chahiye|batao|bataiye|samjhao|samjha|yojana|yojna|sarkari|kisan|kisaan|padhai|umar|aay|saal|kagaz|patrata|madad|jaanana|jaanna|dhanyavaad|shukriya|namaste|namaskar|haan|nahi|nahin|chhodo|theek|abhi|rehta|rehti|rehte|karna|karne|ke liye|ke baare)\b/i, O = /^(skip|skip this|next|pass|later|not now|prefer not to say|don'?t want to share|do not want to share|leave it|chhodo|chhod do|skip karo|aage badho|nahi batana)$/i, k = /^(yes|yep|yeah|ok|okay|sure|fine|agree|i agree|consent|go ahead|haan|ha|ji|ji haan|theek hai|thik hai|bilkul|kar sakte ho|note kar lo)\b/i, A = /^(no|nope|nah|decline|don'?t|do not|never|refuse|nahi|nahin|mat karo|mana)\b/i, j = /\b(actually|sorry|correction|change|update|instead|not\b|galat|nahi\b|badal|edit)\b/i;
function M(e) {
	if (typeof e != "string") return "";
	let t = "";
	for (let n = 0; n < e.length; n += 1) {
		let r = e.charCodeAt(n);
		(r >= 32 && r !== 127 || r === 9 || r === 10 || r === 13) && (t += e[n]);
	}
	return t.trim();
}
function N(e = "en") {
	let t = String(e || "en").trim().toLowerCase();
	return t === "hinglish" ? x.HINGLISH : t === "hi" || t.startsWith("hi-") ? x.HI : x.EN;
}
function P(e, t = "en") {
	let n = M(e), r = N(t);
	return n ? E.test(n) ? x.HI : D.test(n) ? x.HINGLISH : n.split(/\s+/).length <= 2 && /^\d+$/.test(n) ? r : /[a-zA-Z]{3,}/.test(n) ? r === x.HINGLISH ? x.HINGLISH : x.EN : r : r;
}
function F(e) {
	return O.test(M(e));
}
function ee(e) {
	return k.test(M(e));
}
function I(e) {
	return A.test(M(e));
}
function L(e) {
	return j.test(M(e));
}
function te(e) {
	let t = M(e);
	return t ? /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(t) || /\b(aadhaar|aadhar|otp|password|pin number|cvv|account number|ifsc)\b/i.test(t) : !1;
}
// src/ai/services/intentDetectionService.js
var ne = [
	{
		intent: S.GREETING,
		pattern: /^(?:(?:hi|hello|hey|namaste|namaskar|pranam|good morning|good afternoon|good evening|hlo|salam)\b|नमस्ते|नमस्कार|प्रणाम)/i
	},
	{
		intent: S.DOCUMENT_REQUIREMENTS,
		pattern: /\b(document|documents|required documents|kagaz|kagazat|paperwork|certificate|certificates|checklist|दस्तावेज़|दस्तावेज|कागज़|कागज)\b/i
	},
	{
		intent: S.ELIGIBILITY_QUERY,
		pattern: /\b(eligible|eligibility|qualify|criteria|patrata|am i eligible|check my eligibility|पात्र|पात्रता|योग्य|योग्यता)\b/i
	},
	{
		intent: S.BENEFITS_QUERY,
		pattern: /\b(benefit|benefits|how much|amount|subsidy|financial help|labh|fayda|kitna paisa|लाभ|फायदा|राशि)\b/i
	},
	{
		intent: S.APPLICATION_PROCESS,
		pattern: /\b(how to apply|apply|application|register|registration|process|steps|aavedan|आवेदन|अप्लाई)\b/i
	},
	{
		intent: S.SCHEME_DISCOVERY,
		pattern: /\b(scheme|schemes|yojana|yojna|scholarship|scholarships|fellowship|pension|subsidy|government scheme|sarkari|welfare|find government schemes|योजना|योजनाएं|छात्रवृत्ति|सरकारी)\b/i
	},
	{
		intent: S.CLARIFICATION,
		pattern: /\b(what do you mean|explain|clarify|didn'?t understand|samajh nahi|matlab|dubara|कैसे मतलब|समझ नहीं)\b/i
	},
	{
		intent: S.GENERAL_GOVERNMENT_INFORMATION,
		pattern: /\b(portal|government service|how does (?:benefo|scheme sahayak)|what can you do|about (?:benefo|scheme sahayak)|ministry|department|सरकारी सेवा|पोर्टल)\b/i
	},
	{
		intent: S.CITIZEN_PROFILE,
		pattern: /\b(i am a|i'?m a|my age|my income|annual income|farmers?|kisan|kisaan|students?|senior citizens?|unemployed|workers?|business|state|district)\b|किसान|छात्र|आय|उम्र|राज्य/i
	}
], R = /\b(that scheme|this scheme|that one|about it|same scheme|us yojana|is yojana|uske|iske)\b/i;
function z({ message: e, context: t = {} }) {
	let n = M(e);
	if (!n) return {
		primaryIntent: S.UNKNOWN,
		secondaryIntents: [],
		isFollowUp: !1,
		isContextualReference: !1
	};
	let r = [];
	for (let e of ne) e.pattern.test(n) && r.push(e.intent);
	let i = R.test(n), a = !!(t.pendingFollowUp || t.awaitingConsent), o = n.split(/\s+/).length;
	if (a && (F(n) || t.awaitingConsent && (ee(n) || I(n)) || o <= 5 && !r.some((e) => [
		S.GREETING,
		S.SCHEME_DISCOVERY,
		S.ELIGIBILITY_QUERY,
		S.DOCUMENT_REQUIREMENTS,
		S.APPLICATION_PROCESS,
		S.BENEFITS_QUERY
	].includes(e)))) return {
		primaryIntent: S.FOLLOW_UP_ANSWER,
		secondaryIntents: r.filter((e) => e !== S.FOLLOW_UP_ANSWER),
		isFollowUp: !0,
		isContextualReference: i
	};
	if (L(n) && r.includes(S.CITIZEN_PROFILE)) return {
		primaryIntent: S.CITIZEN_PROFILE,
		secondaryIntents: r.filter((e) => e !== S.CITIZEN_PROFILE),
		isFollowUp: !!t.pendingFollowUp,
		isContextualReference: i
	};
	if (r.length > 0) {
		let e = [
			S.DOCUMENT_REQUIREMENTS,
			S.ELIGIBILITY_QUERY,
			S.APPLICATION_PROCESS,
			S.BENEFITS_QUERY,
			S.SCHEME_DISCOVERY,
			S.CLARIFICATION,
			S.GENERAL_GOVERNMENT_INFORMATION,
			S.CITIZEN_PROFILE,
			S.GREETING
		], t = [...new Set(r)].sort((t, n) => e.indexOf(t) - e.indexOf(n));
		return {
			primaryIntent: t[0],
			secondaryIntents: t.slice(1),
			isFollowUp: !1,
			isContextualReference: i
		};
	}
	return i && t.currentIntent ? {
		primaryIntent: t.currentIntent,
		secondaryIntents: [],
		isFollowUp: !1,
		isContextualReference: !0
	} : {
		primaryIntent: S.UNKNOWN,
		secondaryIntents: [],
		isFollowUp: !1,
		isContextualReference: i
	};
}
// src/ai/services/profileExtractionService.js
var B = [
	{
		canonical: "Andhra Pradesh",
		pattern: /\b(andhra pradesh)\b|आंध्र\s*प्रदेश/i
	},
	{
		canonical: "Arunachal Pradesh",
		pattern: /\b(arunachal pradesh)\b|अरुणाचल\s*प्रदेश/i
	},
	{
		canonical: "Assam",
		pattern: /\b(assam)\b|असम/i
	},
	{
		canonical: "Bihar",
		pattern: /\b(bihar)\b|बिहार/i
	},
	{
		canonical: "Chhattisgarh",
		pattern: /\b(chhattisgarh)\b|छत्तीसगढ़/i
	},
	{
		canonical: "Goa",
		pattern: /\b(goa)\b|गोवा/i
	},
	{
		canonical: "Gujarat",
		pattern: /\b(gujarat)\b|गुजरात/i
	},
	{
		canonical: "Haryana",
		pattern: /\b(haryana)\b|हरियाणा/i
	},
	{
		canonical: "Himachal Pradesh",
		pattern: /\b(himachal pradesh)\b|हिमाचल\s*प्रदेश/i
	},
	{
		canonical: "Jharkhand",
		pattern: /\b(jharkhand)\b|झारखंड/i
	},
	{
		canonical: "Karnataka",
		pattern: /\b(karnataka)\b|कर्नाटक/i
	},
	{
		canonical: "Kerala",
		pattern: /\b(kerala)\b|केरल/i
	},
	{
		canonical: "Madhya Pradesh",
		pattern: /\b(madhya pradesh)\b|मध्य\s*प्रदेश/i
	},
	{
		canonical: "Maharashtra",
		pattern: /\b(maharashtra)\b|महाराष्ट्र/i
	},
	{
		canonical: "Manipur",
		pattern: /\b(manipur)\b|मणिपुर/i
	},
	{
		canonical: "Meghalaya",
		pattern: /\b(meghalaya)\b|मेघालय/i
	},
	{
		canonical: "Mizoram",
		pattern: /\b(mizoram)\b|मिजोरम/i
	},
	{
		canonical: "Nagaland",
		pattern: /\b(nagaland)\b|नागालैंड/i
	},
	{
		canonical: "Odisha",
		pattern: /\b(odisha|orissa)\b|ओडिशा/i
	},
	{
		canonical: "Punjab",
		pattern: /\b(punjab)\b|पंजाब/i
	},
	{
		canonical: "Rajasthan",
		pattern: /\b(rajasthan)\b|राजस्थान/i
	},
	{
		canonical: "Sikkim",
		pattern: /\b(sikkim)\b|सिक्किम/i
	},
	{
		canonical: "Tamil Nadu",
		pattern: /\b(tamil nadu)\b|तमिलनाडु/i
	},
	{
		canonical: "Telangana",
		pattern: /\b(telangana)\b|तेलंगाना/i
	},
	{
		canonical: "Tripura",
		pattern: /\b(tripura)\b|त्रिपुरा/i
	},
	{
		canonical: "Uttar Pradesh",
		pattern: /\b(uttar pradesh)\b|उत्तर\s*प्रदेश/i
	},
	{
		canonical: "Uttarakhand",
		pattern: /\b(uttarakhand)\b|उत्तराखंड/i
	},
	{
		canonical: "West Bengal",
		pattern: /\b(west bengal)\b|पश्चिम\s*बंगाल/i
	},
	{
		canonical: "Delhi",
		pattern: /\b(delhi|new delhi)\b|दिल्ली/i
	},
	{
		canonical: "Chandigarh",
		pattern: /\b(chandigarh)\b|चंडीगढ़/i
	},
	{
		canonical: "Jammu and Kashmir",
		pattern: /\b(jammu and kashmir|jammu|kashmir)\b/i
	},
	{
		canonical: "Ladakh",
		pattern: /\b(ladakh)\b/i
	},
	{
		canonical: "Puducherry",
		pattern: /\b(puducherry|pondicherry)\b/i
	}
], re = {
	mp: "Madhya Pradesh",
	up: "Uttar Pradesh",
	mh: "Maharashtra",
	rj: "Rajasthan",
	gj: "Gujarat",
	wb: "West Bengal",
	tn: "Tamil Nadu",
	ka: "Karnataka",
	ap: "Andhra Pradesh",
	hp: "Himachal Pradesh"
}, V = [
	{
		type: "farmer",
		category: "agriculture",
		pattern: /\b(farmer|farming|kisan|kisaan|kheti)\b|किसान|खेती/i
	},
	{
		type: "student",
		category: "education",
		pattern: /\b(student|studying|padhai|college|school|b\.?tech|b\.?sc|b\.?a|diploma|iti)\b|छात्र|छात्रा|विद्यार्थी|पढ़ाई/i
	},
	{
		type: "worker",
		category: "labor",
		pattern: /\b(daily wage|labour|labor|worker|mazdoor)\b|मज़दूर|मजदूर/i
	},
	{
		type: "business",
		category: "self_employed",
		pattern: /\b(business|shopkeeper|self[- ]?employed|entrepreneur|vyapari)\b|व्यापारी/i
	},
	{
		type: "unemployed",
		category: "job_seeker",
		pattern: /\b(unemployed|job seeker|berozgar)\b|बेरोज़गार|बेरोजगार/i
	},
	{
		type: "salaried",
		category: "salaried",
		pattern: /\b(salaried|teacher|employee|naukri)\b/i
	},
	{
		type: "homemaker",
		category: "homemaker",
		pattern: /\b(homemaker|housewife)\b/i
	}
], H = [
	{
		tag: "scholarship",
		pattern: /\b(scholarship|fellowship|chhatravritti)\b|छात्रवृत्ति/i
	},
	{
		tag: "agriculture",
		pattern: /\b(farmer|farming|agriculture|kisan|kisaan|crop)\b|किसान/i
	},
	{
		tag: "housing",
		pattern: /\b(housing|home|awas|house)\b|आवास/i
	},
	{
		tag: "health",
		pattern: /\b(health|medical|hospital|swasthya|insurance)\b|स्वास्थ्य/i
	},
	{
		tag: "pension",
		pattern: /\b(pension|senior citizen|old age)\b|पेंशन/i
	},
	{
		tag: "education",
		pattern: /\b(education|school|college|padhai)\b|शिक्षा/i
	},
	{
		tag: "employment",
		pattern: /\b(employment|skill|rojgar|rozgar|loan)\b|रोज़गार/i
	}
], ie = {
	एक: 1,
	दो: 2,
	तीन: 3,
	चार: 4,
	पांच: 5,
	पाँच: 5,
	छह: 6,
	सात: 7,
	आठ: 8,
	नौ: 9,
	दस: 10
};
function U() {
	return {
		personalInformation: {
			age: null,
			gender: null,
			state: null,
			district: null
		},
		occupation: {
			type: null,
			category: null
		},
		economicInformation: {
			annualIncome: null,
			incomeCategory: null
		},
		socialInformation: {
			category: null,
			disabilityStatus: null
		},
		interests: [],
		consent: {
			profileCollectionAccepted: !1,
			asked: !1
		},
		missingFields: []
	};
}
function W(e, t) {
	let n = e.match(/\b(\d{1,3})\s*(?:years?\s*old|yrs?|saal)\b/i) ?? e.match(/(\d{1,3})\s*(?:साल|वर्ष)/) ?? e.match(/\b(?:age|umar)\s*(?:is|hai|:)?\s*(\d{1,3})\b/i) ?? e.match(/उम्र\s*(\d{1,3})/), r = n ? Number(n[1]) : t === "age" && /^\d{1,3}$/.test(e) ? Number(e) : null;
	return r !== null && Number.isInteger(r) && r >= 1 && r <= 120 ? r : null;
}
function ae(e, t) {
	let n = e.match(/(?:income|annual income|salary|kamai|aay|आय)\s*(?:is|hai|around|:)?\s*(?:rs\.?|inr|₹)?\s*([\d,.]+|एक|दो|तीन|चार|पाँच|पांच|छह|सात|आठ|नौ|दस)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार|crore)?/i) ?? e.match(/(?:rs\.?|inr|₹)\s*([\d,.]+)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार)?/i) ?? (t === "annualIncome" ? e.match(/^([\d,.]+|एक|दो|तीन|चार|पाँच|पांच)\s*(lakh|lakhs|lac|लाख|thousand|k|हज़ार|हजार)?$/i) : null);
	if (!n) return null;
	let r = n[1], i = ie[r] ?? Number(String(r).replace(/,/g, ""));
	if (!Number.isFinite(i) || i < 0) return null;
	let a = (n[2] || "").toLowerCase();
	return Math.round(a === "lakh" || a === "lakhs" || a === "lac" || a === "लाख" ? i * 1e5 : a === "thousand" || a === "k" || a === "हज़ार" || a === "हजार" ? i * 1e3 : a === "crore" ? i * 1e7 : i);
}
function oe(e, t) {
	for (let t of B) if (t.pattern.test(e)) return t.canonical;
	if (t === "state") {
		let t = e.trim().toLowerCase();
		if (re[t]) return re[t];
	}
	return null;
}
function se(e) {
	let t = e.match(/\b(?:district|jila)\s+(?:is\s+)?([A-Za-z]+(?:\s+[A-Za-z]+)?)/i);
	return t ? t[1].trim() : null;
}
function ce(e) {
	return /\b(female|woman)\b|महिला/i.test(e) ? "female" : /\b(male|man)\b|पुरुष/i.test(e) ? "male" : /\b(transgender)\b/i.test(e) ? "transgender" : null;
}
function le({ message: e, pendingFollowUp: t = null, existingProfile: n = U() }) {
	let r = M(e);
	if (!r) return {
		updates: {},
		updatedFieldNames: [],
		isCorrection: !1,
		hasForbiddenSensitiveData: !1
	};
	if (te(r)) return {
		updates: {},
		updatedFieldNames: [],
		isCorrection: !1,
		hasForbiddenSensitiveData: !0
	};
	let i = t?.field ?? null, a = L(r), o = {}, s = [], c = W(r, i);
	c !== null && c !== n.personalInformation?.age && (o.personalInformation = {
		...o.personalInformation ?? {},
		age: c
	}, s.push("age"));
	let l = oe(r, i);
	l && l !== n.personalInformation?.state && (o.personalInformation = {
		...o.personalInformation ?? {},
		state: l
	}, s.push("state"));
	let u = se(r);
	u && u !== n.personalInformation?.district && (o.personalInformation = {
		...o.personalInformation ?? {},
		district: u
	}, s.push("district"));
	let d = ce(r);
	d && d !== n.personalInformation?.gender && (o.personalInformation = {
		...o.personalInformation ?? {},
		gender: d
	}, s.push("gender"));
	for (let e of V) if (e.pattern.test(r)) {
		e.type !== n.occupation?.type && (o.occupation = {
			type: e.type,
			category: e.category
		}, s.push("occupation"));
		break;
	}
	let f = ae(r, i);
	f !== null && f !== n.economicInformation?.annualIncome && (o.economicInformation = { annualIncome: f }, s.push("annualIncome"));
	let p = [];
	for (let e of H) e.pattern.test(r) && !(n.interests ?? []).includes(e.tag) && p.push(e.tag);
	return p.length > 0 && (o.interests = p, s.push("interests")), {
		updates: o,
		updatedFieldNames: s,
		isCorrection: a,
		hasForbiddenSensitiveData: !1
	};
}
function ue(e, t = {}, n = []) {
	return {
		personalInformation: {
			...e.personalInformation,
			...t.personalInformation ?? {}
		},
		occupation: {
			...e.occupation,
			...t.occupation ?? {}
		},
		economicInformation: {
			...e.economicInformation,
			...t.economicInformation ?? {}
		},
		socialInformation: {
			...e.socialInformation,
			...t.socialInformation ?? {}
		},
		interests: Array.from(/* @__PURE__ */ new Set([...e.interests ?? [], ...t.interests ?? []])),
		consent: {
			...e.consent,
			...t.consent ?? {}
		},
		missingFields: [...n]
	};
}
// src/ai/services/contextManager.js
function de(e, t) {
	switch (t) {
		case "occupation": return !!e.occupation?.type;
		case "state": return !!e.personalInformation?.state;
		case "age": return e.personalInformation?.age !== null && e.personalInformation?.age !== void 0;
		case "annualIncome": return e.economicInformation?.annualIncome !== null && e.economicInformation?.annualIncome !== void 0;
		default: return !1;
	}
}
function fe(e, t, n = []) {
	let r = new Set(n);
	return (e === S.ELIGIBILITY_QUERY || e === S.SCHEME_DISCOVERY ? [
		"occupation",
		"state",
		"age"
	] : e === S.CITIZEN_PROFILE ? w : []).filter((e) => !de(t, e) && !r.has(e));
}
function pe({ conversationId: e = null, initialLanguage: t = "en", historyLimit: n = 12 } = {}) {
	let r = {
		conversationId: e ?? `conv-${Date.now()}`,
		language: t,
		currentIntent: null,
		lastTopic: null,
		citizenProfile: U(),
		pendingFollowUp: null,
		awaitingConsent: !1,
		pendingConsentUpdates: null,
		skippedFields: [],
		answeredFields: [],
		previousAssistantResponses: [],
		selectedScheme: null,
		lastSearchResults: [],
		lastSearchKey: null,
		conversationState: C.ACTIVE,
		historyLimit: n
	};
	function i() {
		return {
			...r,
			citizenProfile: {
				...r.citizenProfile,
				personalInformation: { ...r.citizenProfile.personalInformation },
				occupation: { ...r.citizenProfile.occupation },
				economicInformation: { ...r.citizenProfile.economicInformation },
				socialInformation: { ...r.citizenProfile.socialInformation },
				interests: [...r.citizenProfile.interests],
				consent: { ...r.citizenProfile.consent },
				missingFields: [...r.citizenProfile.missingFields]
			},
			skippedFields: [...r.skippedFields],
			answeredFields: [...r.answeredFields],
			previousAssistantResponses: [...r.previousAssistantResponses],
			lastSearchResults: [...r.lastSearchResults],
			selectedScheme: r.selectedScheme ? { ...r.selectedScheme } : null
		};
	}
	function a(e) {
		e && (r = {
			...r,
			language: e
		});
	}
	function o(e, t = null) {
		r = {
			...r,
			currentIntent: e,
			lastTopic: t ?? r.lastTopic
		};
	}
	function s(e) {
		r = {
			...r,
			selectedScheme: e ? {
				id: e.id,
				name: e.name
			} : null
		};
	}
	function c(e = [], t = null) {
		r = {
			...r,
			lastSearchResults: Array.isArray(e) ? e : [],
			lastSearchKey: t,
			selectedScheme: e.length === 1 ? {
				id: e[0].id,
				name: e[0].name
			} : r.selectedScheme
		};
	}
	function l(e) {
		r = {
			...r,
			awaitingConsent: !0,
			pendingConsentUpdates: e,
			citizenProfile: ue(r.citizenProfile, { consent: {
				...r.citizenProfile.consent,
				asked: !0
			} }),
			conversationState: C.AWAITING_CONSENT
		};
	}
	function u(e) {
		let t = r.pendingConsentUpdates, n = ue(r.citizenProfile, {
			...e && t ? t : {},
			consent: {
				asked: !0,
				profileCollectionAccepted: !!e
			}
		});
		return n.missingFields = fe(r.currentIntent ?? S.SCHEME_DISCOVERY, n, r.skippedFields), r = {
			...r,
			awaitingConsent: !1,
			pendingConsentUpdates: null,
			citizenProfile: n,
			conversationState: e ? C.COLLECTING_PROFILE : C.ACTIVE
		}, n;
	}
	function d(e = {}, t = []) {
		let n = Array.from(/* @__PURE__ */ new Set([...r.answeredFields, ...t])), i = r.skippedFields.filter((e) => !t.includes(e)), a = ue(r.citizenProfile, e);
		return a.missingFields = fe(r.currentIntent ?? S.SCHEME_DISCOVERY, a, i), r = {
			...r,
			citizenProfile: a,
			answeredFields: n,
			skippedFields: i
		}, a;
	}
	function f(e) {
		if (!e) return;
		let t = Array.from(/* @__PURE__ */ new Set([...r.skippedFields, e])), n = fe(r.currentIntent ?? S.SCHEME_DISCOVERY, r.citizenProfile, t);
		r = {
			...r,
			skippedFields: t,
			pendingFollowUp: null,
			citizenProfile: {
				...r.citizenProfile,
				missingFields: n
			}
		};
	}
	function p(e) {
		r = {
			...r,
			pendingFollowUp: e,
			conversationState: e ? C.COLLECTING_PROFILE : r.conversationState
		};
	}
	function m({ message: e, conversationState: t }) {
		let n = [...r.previousAssistantResponses, e].slice(-r.historyLimit);
		r = {
			...r,
			previousAssistantResponses: n,
			conversationState: t ?? r.conversationState
		};
	}
	function h(e = []) {
		return !Array.isArray(e) || e.length === 0 ? [] : e.slice(-r.historyLimit).map((e) => ({
			role: e.role ?? (e.sender === "user" ? "user" : "assistant"),
			content: e.content ?? e.text ?? "",
			timestamp: e.timestamp ?? null
		}));
	}
	function g(i = t) {
		r = {
			conversationId: e ?? `conv-${Date.now()}`,
			language: i,
			currentIntent: null,
			lastTopic: null,
			citizenProfile: U(),
			pendingFollowUp: null,
			awaitingConsent: !1,
			pendingConsentUpdates: null,
			skippedFields: [],
			answeredFields: [],
			previousAssistantResponses: [],
			selectedScheme: null,
			lastSearchResults: [],
			lastSearchKey: null,
			conversationState: C.ACTIVE,
			historyLimit: n
		};
	}
	return {
		getSnapshot: i,
		updateLanguage: a,
		setIntent: o,
		setSelectedScheme: s,
		setSearchResults: c,
		requestProfileConsent: l,
		resolveConsent: u,
		applyProfileUpdates: d,
		markFieldSkipped: f,
		setPendingFollowUp: p,
		recordAssistantResponse: m,
		trimHistoryForProvider: h,
		resetContext: g
	};
}
// src/ai/utils/responseNormalizer.js
var me = /* @__PURE__ */ new Set([
	"personalInformation.age",
	"personalInformation.gender",
	"personalInformation.state",
	"personalInformation.district",
	"occupation.type",
	"occupation.category",
	"economicInformation.annualIncome",
	"economicInformation.incomeCategory",
	"socialInformation.category",
	"socialInformation.disabilityStatus",
	"interests"
]);
function he(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) return {};
	let t = {};
	for (let [n, r] of Object.entries(e)) if (n === "interests" && Array.isArray(r)) {
		let e = r.filter((e) => typeof e == "string" && e.trim()).map((e) => e.trim().slice(0, 60));
		e.length > 0 && (t.interests = e);
	} else if (r && typeof r == "object" && !Array.isArray(r)) {
		let e = {};
		for (let [t, i] of Object.entries(r)) {
			let r = `${n}.${t}`;
			me.has(r) && (typeof i == "string" || typeof i == "number" || typeof i == "boolean") && (e[t] = typeof i == "string" ? i.trim().slice(0, 100) : i);
		}
		Object.keys(e).length > 0 && (t[n] = e);
	}
	return t;
}
function G(e, t = {}) {
	let n = e;
	if (typeof e == "string") try {
		n = JSON.parse(e);
	} catch {
		return {
			ok: !1,
			message: "",
			intent: t.intent ?? S.UNKNOWN,
			language: N(t.language),
			profileUpdates: {},
			followUpQuestion: null,
			conversationState: C.ACTIVE,
			provider: t.provider ?? _.GEMINI,
			requestId: null,
			error: {
				code: "MALFORMED_AI_RESPONSE",
				message: "Assistant received an invalid response format. Please try again.",
				retryable: !0
			}
		};
	}
	if (!n || typeof n != "object" || Array.isArray(n)) return {
		ok: !1,
		message: "",
		intent: t.intent ?? S.UNKNOWN,
		language: N(t.language),
		profileUpdates: {},
		followUpQuestion: null,
		conversationState: C.ACTIVE,
		provider: t.provider ?? _.GEMINI,
		requestId: null,
		error: {
			code: "INVALID_AI_RESPONSE",
			message: "Assistant received an empty or invalid response. Please try again.",
			retryable: !0
		}
	};
	if (n.error) return {
		ok: !1,
		message: "",
		intent: t.intent ?? S.UNKNOWN,
		language: N(n.language ?? t.language),
		profileUpdates: {},
		followUpQuestion: null,
		conversationState: C.ACTIVE,
		provider: n.provider ?? t.provider ?? _.GEMINI,
		requestId: n.requestId ?? null,
		error: {
			code: typeof n.error.code == "string" ? n.error.code : "AI_PROVIDER_ERROR",
			message: typeof n.error.message == "string" && n.error.message.trim() ? n.error.message : "Unable to reach the AI assistant right now. Please try again.",
			retryable: typeof n.error.retryable != "boolean" || n.error.retryable
		}
	};
	let r = typeof n.message == "string" ? n.message.trim() : "";
	if (!r) return {
		ok: !1,
		message: "",
		intent: t.intent ?? S.UNKNOWN,
		language: N(n.language ?? t.language),
		profileUpdates: {},
		followUpQuestion: null,
		conversationState: C.ACTIVE,
		provider: n.provider ?? t.provider ?? _.GEMINI,
		requestId: n.requestId ?? null,
		error: {
			code: "EMPTY_AI_RESPONSE",
			message: "Assistant returned an empty response. Please try again.",
			retryable: !0
		}
	};
	let i = Object.values(S).includes(n.intent) ? n.intent : t.intent ?? S.UNKNOWN, a = Object.values(C).includes(n.conversationState) ? n.conversationState : C.ACTIVE, o = n.followUpQuestion && typeof n.followUpQuestion == "object" && typeof n.followUpQuestion.field == "string" ? {
		field: n.followUpQuestion.field,
		question: typeof n.followUpQuestion.question == "string" ? n.followUpQuestion.question : "",
		optional: n.followUpQuestion.optional !== !1
	} : null;
	return {
		ok: !0,
		message: r,
		intent: i,
		language: N(n.language ?? t.language),
		profileUpdates: he(n.profileUpdates),
		followUpQuestion: o,
		conversationState: a,
		provider: n.provider ?? t.provider ?? _.MOCK,
		requestId: n.requestId ?? null,
		notice: typeof n.notice == "string" ? n.notice : "",
		error: null
	};
}
// src/ai/services/geminiAdapter.js
function ge({ apiBaseUrl: e, endpointPath: t = v, getAccessToken: n, transport: r = null, enableBackendAi: i = !1, timeoutMs: a = y } = {}) {
	let o = typeof r == "function";
	return !o && !(i && e) ? {
		provider: _.GEMINI,
		isConfigured: !1,
		async generateResponse(e, t = {}) {
			return G({
				provider: _.GEMINI,
				language: t.language,
				intent: t.intent,
				error: {
					code: "GEMINI_BACKEND_UNCONFIGURED",
					message: "Gemini AI backend proxy is not connected yet. Switch to mock mode or connect the FastAPI /api/ai/chat endpoint.",
					retryable: !1
				}
			}, t);
		}
	} : {
		provider: _.GEMINI,
		isConfigured: !0,
		async generateResponse(i, s = {}) {
			let c = s.getAccessToken ?? n, l = typeof c == "function" ? await c() : null, u = {
				"Content-Type": "application/json",
				...l ? { Authorization: `Bearer ${l}` } : {}
			};
			if (o) try {
				return G(await r(i, {
					apiBaseUrl: e,
					endpointPath: t,
					headers: u,
					signal: s.signal
				}), {
					provider: _.GEMINI,
					language: i.language,
					intent: i.intent
				});
			} catch (e) {
				return G({
					provider: _.GEMINI,
					error: {
						code: e && e.name === "AbortError" ? "AI_REQUEST_CANCELLED" : "AI_PROVIDER_ERROR",
						message: e instanceof Error && e.message ? e.message : "Unable to reach Gemini backend service.",
						retryable: !0
					}
				}, {
					provider: _.GEMINI,
					language: i.language,
					intent: i.intent
				});
			}
			let d = new AbortController(), f = !1, p = a > 0 ? setTimeout(() => {
				f = !0, d.abort();
			}, a) : null, m = s.signal, h = () => d.abort();
			m && (m.aborted ? d.abort() : m.addEventListener("abort", h, { once: !0 }));
			let g = String(e).replace(/\/+$/, ""), v = t.startsWith("/") ? t : `/${t}`;
			try {
				let e = await fetch(`${g}${v}`, {
					method: "POST",
					headers: u,
					body: JSON.stringify(i),
					signal: d.signal
				}), t = await e.text(), n;
				try {
					n = t ? JSON.parse(t) : {};
				} catch {
					return G(t, {
						provider: _.GEMINI,
						language: i.language,
						intent: i.intent
					});
				}
				if (!e.ok) {
					let t = n?.error;
					return G({
						provider: _.GEMINI,
						error: {
							code: t?.code ?? `HTTP_${e.status}`,
							message: t?.message ?? "AI assistant service is currently unavailable. Please try again.",
							retryable: typeof t?.retryable == "boolean" ? t.retryable : e.status >= 500 || e.status === 429
						}
					}, {
						provider: _.GEMINI,
						language: i.language,
						intent: i.intent
					});
				}
				return G({
					provider: _.GEMINI,
					...n
				}, {
					provider: _.GEMINI,
					language: i.language,
					intent: i.intent
				});
			} catch (e) {
				return e && e.name === "AbortError" ? G({
					provider: _.GEMINI,
					error: f ? {
						code: "AI_REQUEST_TIMEOUT",
						message: "AI response timed out. Please try again in a moment.",
						retryable: !0
					} : {
						code: "AI_REQUEST_CANCELLED",
						message: "AI request was cancelled.",
						retryable: !0
					}
				}, {
					provider: _.GEMINI,
					language: i.language,
					intent: i.intent
				}) : G({
					provider: _.GEMINI,
					error: {
						code: "NETWORK_ERROR",
						message: "Network error while connecting to the AI backend. Please check your connection and retry.",
						retryable: !0
					}
				}, {
					provider: _.GEMINI,
					language: i.language,
					intent: i.intent
				});
			} finally {
				p && clearTimeout(p), m && m.removeEventListener("abort", h);
			}
		}
	};
}
// src/ai/services/aiProvider.js
function _e({ provider: e = _.MOCK, apiBaseUrl: t, endpointPath: n, getAccessToken: r, transport: i = null, enableBackendAi: a = !1, timeoutMs: o, mockResponder: s = null, customProvider: c = null } = {}) {
	return c && typeof c.generateResponse == "function" ? {
		provider: c.provider ?? _.CUSTOM,
		isConfigured: c.isConfigured !== !1,
		async generateResponse(e, t) {
			return G(await c.generateResponse(e, t), {
				provider: c.provider ?? _.CUSTOM,
				language: e.language,
				intent: e.intent
			});
		}
	} : e === _.GEMINI ? ge({
		apiBaseUrl: t,
		endpointPath: n,
		getAccessToken: r,
		transport: i,
		enableBackendAi: a,
		timeoutMs: o
	}) : {
		provider: _.MOCK,
		isConfigured: !0,
		async generateResponse(e, t) {
			return G(typeof s == "function" ? await s(e, t) : {
				message: "Mock AI responder ready.",
				intent: e.intent,
				language: e.language,
				provider: _.MOCK
			}, {
				provider: _.MOCK,
				language: e.language,
				intent: e.intent
			});
		}
	};
}
// src/services/apiClient.js
var K = Object.freeze({
	MOCK: "mock",
	BACKEND: "backend"
}), q = Object.freeze({
	MOCK: "mock",
	VERIFIED_BACKEND: "verified_backend"
}), ve = 15e3;
function ye({ dataProvider: e, apiBaseUrl: t = "", useMockData: n } = {}) {
	return e === K.BACKEND || n === !1 ? {
		dataProvider: K.BACKEND,
		apiBaseUrl: String(t || "").trim(),
		useMockData: !1
	} : {
		dataProvider: K.MOCK,
		apiBaseUrl: String(t || "").trim(),
		useMockData: !0
	};
}
function be(e, t, n) {
	let r = t?.error;
	return e === 401 || e === 403 ? {
		code: r?.code ?? "AUTH_ERROR",
		message: r?.message ?? "Authentication required or expired. Please sign in again.",
		statusCode: e,
		retryable: !1
	} : e === 404 ? {
		code: r?.code ?? "NOT_FOUND",
		message: r?.message ?? "Requested resource was not found.",
		statusCode: e,
		retryable: !1
	} : {
		code: r?.code ?? (e ? `HTTP_${e}` : "API_ERROR"),
		message: (typeof r?.message == "string" && r.message.trim() ? r.message : null) ?? n ?? "Service is currently unavailable. Please try again.",
		statusCode: e ?? null,
		retryable: typeof r?.retryable == "boolean" ? r.retryable : !e || e >= 500 || e === 429
	};
}
function xe({ apiBaseUrl: e = "", getAccessToken: t, timeoutMs: n = ve, transport: r = null } = {}) {
	let i = String(e || "").replace(/\/+$/, ""), a = typeof r == "function";
	return {
		isConfigured: a || !!i,
		baseUrl: i,
		async request(e, o = {}) {
			let { method: s = "GET", query: c = null, body: l = null, headers: u = {}, signal: d, fallbackErrorMessage: f } = o;
			if (!a && !i) return {
				ok: !1,
				data: null,
				error: {
					code: "BACKEND_UNCONFIGURED",
					message: "Backend API base URL is not configured yet.",
					statusCode: null,
					retryable: !1
				}
			};
			let p = o.getAccessToken ?? t, m = typeof p == "function" ? await p() : null, h = e.startsWith("/") ? e : `/${e}`, g = "";
			if (c && typeof c == "object") {
				let e = new URLSearchParams();
				for (let [t, n] of Object.entries(c)) n != null && String(n).trim() !== "" && e.set(t, String(n));
				let t = e.toString();
				t && (g = `?${t}`);
			}
			let _ = `${i}${h}${g}`, v = {
				...l === null ? {} : { "Content-Type": "application/json" },
				...m ? { Authorization: `Bearer ${m}` } : {},
				...u
			};
			if (a) try {
				let e = await r({
					url: _,
					path: h,
					method: s,
					query: c,
					body: l,
					headers: v,
					signal: d
				});
				return e?.error ? {
					ok: !1,
					data: null,
					error: be(e.statusCode ?? 400, e, f)
				} : {
					ok: !0,
					data: e?.data ?? e,
					error: null
				};
			} catch (e) {
				return {
					ok: !1,
					data: null,
					error: {
						code: e?.name === "AbortError" ? "REQUEST_CANCELLED" : "NETWORK_ERROR",
						message: e instanceof Error && e.message ? e.message : "Network error while communicating with backend.",
						statusCode: null,
						retryable: !0
					}
				};
			}
			let y = new AbortController(), b = !1, x = n > 0 ? setTimeout(() => {
				b = !0, y.abort();
			}, n) : null, S = () => y.abort();
			d && (d.aborted ? y.abort() : d.addEventListener("abort", S, { once: !0 }));
			try {
				let e = await fetch(_, {
					method: s,
					headers: v,
					body: l === null ? void 0 : JSON.stringify(l),
					signal: y.signal
				}), t = null;
				try {
					let n = await e.text();
					t = n ? JSON.parse(n) : {};
				} catch {
					return {
						ok: !1,
						data: null,
						error: {
							code: "INVALID_API_RESPONSE",
							message: "Backend returned an invalid JSON response.",
							statusCode: e.status,
							retryable: !0
						}
					};
				}
				return e.ok ? {
					ok: !0,
					data: t,
					error: null
				} : {
					ok: !1,
					data: null,
					error: be(e.status, t, f)
				};
			} catch (e) {
				return e && e.name === "AbortError" ? {
					ok: !1,
					data: null,
					error: b ? {
						code: "NETWORK_TIMEOUT",
						message: "Request timed out. Please try again.",
						statusCode: null,
						retryable: !0
					} : {
						code: "REQUEST_CANCELLED",
						message: "Request was cancelled.",
						statusCode: null,
						retryable: !0
					}
				} : {
					ok: !1,
					data: null,
					error: {
						code: "NETWORK_ERROR",
						message: "Network connection error while reaching the backend service.",
						statusCode: null,
						retryable: !0
					}
				};
			} finally {
				x && clearTimeout(x), d && d.removeEventListener("abort", S);
			}
		}
	};
}
// src/services/citizenProfileService.js
var Se = "/api/citizens/profile";
function Ce(e = {}) {
	return ue(U(), {
		...he(e),
		consent: {
			profileCollectionAccepted: !!e?.consent?.profileCollectionAccepted,
			asked: !!(e?.consent?.asked ?? e?.consent?.profileCollectionAccepted)
		}
	});
}
function we({ apiBaseUrl: e = "", endpointPath: t = Se, dataProvider: n, useMockData: r, getAccessToken: i, timeoutMs: a, transport: o = null } = {}) {
	let s = ye({
		dataProvider: n,
		apiBaseUrl: e,
		useMockData: r
	}), c = xe({
		apiBaseUrl: s.apiBaseUrl,
		getAccessToken: i,
		timeoutMs: a,
		transport: o
	}), l = U();
	return {
		dataProvider: s.dataProvider,
		async getProfile(e = {}) {
			if (s.dataProvider === K.MOCK) return {
				ok: !0,
				profile: l,
				dataSource: q.MOCK,
				isVerified: !1,
				error: null
			};
			let n = await c.request(t, {
				method: "GET",
				signal: e.signal,
				getAccessToken: e.getAccessToken,
				fallbackErrorMessage: "Unable to retrieve your citizen profile right now."
			});
			return n.ok ? {
				ok: !0,
				profile: Ce(n.data?.profile ?? n.data),
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			} : {
				ok: !1,
				profile: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: n.error
			};
		},
		async updateProfile(e = {}, n = {}) {
			let { consentAccepted: r = !!e?.consent?.profileCollectionAccepted, signal: i, getAccessToken: a } = n;
			if (!r) return {
				ok: !1,
				profile: null,
				dataSource: s.dataProvider === K.MOCK ? q.MOCK : q.VERIFIED_BACKEND,
				isVerified: !1,
				error: {
					code: "CONSENT_REQUIRED",
					message: "Citizen consent is required before saving personal profile details.",
					retryable: !1
				}
			};
			let o = {
				...he(e),
				consent: {
					profileCollectionAccepted: !0,
					asked: !0
				}
			};
			if (s.dataProvider === K.MOCK) return l = ue(l, o), {
				ok: !0,
				profile: l,
				dataSource: q.MOCK,
				isVerified: !1,
				error: null
			};
			let u = await c.request(t, {
				method: "PUT",
				body: o,
				signal: i,
				getAccessToken: a,
				fallbackErrorMessage: "Unable to update your citizen profile right now."
			});
			return u.ok ? {
				ok: !0,
				profile: Ce(u.data?.profile ?? u.data),
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			} : {
				ok: !1,
				profile: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: u.error
			};
		},
		resetMockProfile() {
			l = U();
		}
	};
}
// src/services/mockSchemeCatalog.js
var Te = Object.freeze([
	{
		id: "demo-scheme-farmer-001",
		name: "[Demo] Krishi Sahayata Yojana",
		description: "Demo sample record for agricultural assistance. Connect FastAPI backend for verified government schemes.",
		governmentLevel: "Central / State (Demo)",
		state: "Madhya Pradesh",
		category: "agriculture",
		department: "Department of Agriculture (Demo)",
		beneficiaries: ["farmer"],
		benefits: "Demo seasonal input support (unverified sample placeholder).",
		eligibilitySummary: "Demo rule: Requires occupation = farmer, state = Madhya Pradesh, age >= 18, annualIncome <= ₹2,50,000.",
		demoEligibilityRules: {
			occupation: ["farmer"],
			state: ["Madhya Pradesh"],
			minAge: 18,
			maxAnnualIncome: 25e4
		},
		applicationProcess: "Demo placeholder: Apply through verified state agriculture portal or CSC once backend is live.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [
			{
				id: "demo-doc-id",
				name: "Government Photo Identity Proof (Demo)",
				description: "Demo sample requirement for identity verification.",
				mandatory: !0,
				acceptedFormats: ["PDF", "JPEG"],
				source: "Demo Mock Catalog (Unverified)"
			},
			{
				id: "demo-doc-land",
				name: "Land / Cultivation Record (Demo)",
				description: "Demo sample requirement for agricultural applicants.",
				mandatory: !0,
				acceptedFormats: ["PDF"],
				source: "Demo Mock Catalog (Unverified)"
			},
			{
				id: "demo-doc-income",
				name: "Annual Income Certificate (Demo)",
				description: "Optional sample document if income verification is requested.",
				mandatory: !1,
				acceptedFormats: ["PDF"],
				source: "Demo Mock Catalog (Unverified)"
			}
		]
	},
	{
		id: "demo-scheme-scholarship-002",
		name: "[Demo] Vidyarthi Scholarship Support",
		description: "Demo sample record for student education assistance. Connect FastAPI backend for verified scholarships.",
		governmentLevel: "State (Demo)",
		state: "All States",
		category: "education",
		department: "Department of Higher Education (Demo)",
		beneficiaries: ["student"],
		benefits: "Demo tuition & study allowance placeholder (unverified).",
		eligibilitySummary: "Demo rule: Requires occupation = student, age 16–30, annualIncome <= ₹3,00,000.",
		demoEligibilityRules: {
			occupation: ["student"],
			minAge: 16,
			maxAge: 30,
			maxAnnualIncome: 3e5
		},
		applicationProcess: "Demo placeholder: Submit online scholarship form with institute verification once backend connects.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [{
			id: "demo-doc-student-id",
			name: "Student Institution ID / Bonafide Certificate (Demo)",
			description: "Demo sample proof of current academic enrollment.",
			mandatory: !0,
			acceptedFormats: ["PDF", "PNG"],
			source: "Demo Mock Catalog (Unverified)"
		}, {
			id: "demo-doc-income-cert",
			name: "Family Income Certificate (Demo)",
			description: "Demo sample document for income threshold check.",
			mandatory: !0,
			acceptedFormats: ["PDF"],
			source: "Demo Mock Catalog (Unverified)"
		}]
	},
	{
		id: "demo-scheme-women-003",
		name: "[Demo] Mahila Sashaktikaran Assistance",
		description: "Demo sample record for women empowerment & livelihood support (unverified).",
		governmentLevel: "State (Demo)",
		state: "Madhya Pradesh",
		category: "women",
		department: "Women & Child Development (Demo)",
		beneficiaries: [
			"woman",
			"homemaker",
			"business"
		],
		benefits: "Demo livelihood and skill support placeholder (unverified).",
		eligibilitySummary: "Demo rule: Requires age >= 21, state = Madhya Pradesh, annualIncome <= ₹2,50,000.",
		demoEligibilityRules: {
			minAge: 21,
			state: ["Madhya Pradesh"],
			maxAnnualIncome: 25e4
		},
		applicationProcess: "Demo placeholder: Apply through verified district center or state portal.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [{
			id: "demo-doc-residency",
			name: "State Residence / Domicile Proof (Demo)",
			description: "Demo sample requirement confirming state residency.",
			mandatory: !0,
			acceptedFormats: ["PDF"],
			source: "Demo Mock Catalog (Unverified)"
		}]
	},
	{
		id: "demo-scheme-business-004",
		name: "[Demo] Udyam Micro-Business Support",
		description: "Demo sample record for small business & self-employment credit assistance (unverified).",
		governmentLevel: "Central (Demo)",
		state: "All States",
		category: "business",
		department: "Ministry of MSME (Demo)",
		beneficiaries: ["business", "self_employed"],
		benefits: "Demo micro-enterprise working capital guidance (unverified).",
		eligibilitySummary: "Demo rule: Requires occupation = business, age >= 18.",
		demoEligibilityRules: {
			occupation: ["business"],
			minAge: 18
		},
		applicationProcess: "Demo placeholder: Register business details on verified portal once backend connects.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [{
			id: "demo-doc-biz-plan",
			name: "Basic Business / Enterprise Summary (Demo)",
			description: "Demo sample summary of business activity.",
			mandatory: !0,
			acceptedFormats: ["PDF"],
			source: "Demo Mock Catalog (Unverified)"
		}]
	},
	{
		id: "demo-scheme-housing-005",
		name: "[Demo] Grameen & Shahari Awas Sahayata",
		description: "Demo sample record for affordable housing assistance (unverified).",
		governmentLevel: "Central / State (Demo)",
		state: "All States",
		category: "housing",
		department: "Ministry of Housing (Demo)",
		beneficiaries: [
			"family",
			"worker",
			"farmer"
		],
		benefits: "Demo housing construction subsidy placeholder (unverified).",
		eligibilitySummary: "Demo rule: Requires age >= 18, annualIncome <= ₹3,00,000.",
		demoEligibilityRules: {
			minAge: 18,
			maxAnnualIncome: 3e5
		},
		applicationProcess: "Demo placeholder: Submit application via local municipal or panchayat office.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [{
			id: "demo-doc-awas-income",
			name: "Income & Household Declaration (Demo)",
			description: "Demo sample household income proof.",
			mandatory: !0,
			acceptedFormats: ["PDF"],
			source: "Demo Mock Catalog (Unverified)"
		}]
	},
	{
		id: "demo-scheme-senior-006",
		name: "[Demo] Varishtha Nagrik Pension Yojana",
		description: "Demo sample record for senior citizen social security pension (unverified).",
		governmentLevel: "Central / State (Demo)",
		state: "All States",
		category: "pension",
		department: "Social Justice & Empowerment (Demo)",
		beneficiaries: ["senior citizen", "retired"],
		benefits: "Demo monthly pension support placeholder (unverified).",
		eligibilitySummary: "Demo rule: Requires age >= 60, annualIncome <= ₹2,00,000.",
		demoEligibilityRules: {
			minAge: 60,
			maxAnnualIncome: 2e5
		},
		applicationProcess: "Demo placeholder: Apply through verified pension portal once backend connects.",
		officialWebsite: null,
		applicationUrl: null,
		source: "Demo Mock Catalog (Unverified)",
		lastVerified: null,
		isDemoData: !0,
		documents: [{
			id: "demo-doc-age",
			name: "Age Proof Certificate (Demo)",
			description: "Demo sample document confirming age 60+.",
			mandatory: !0,
			acceptedFormats: ["PDF", "JPEG"],
			source: "Demo Mock Catalog (Unverified)"
		}]
	}
]), Ee = "/api/schemes";
function De(e = {}, t = !1) {
	return {
		id: e.id ?? e.schemeId ?? "",
		name: e.name ?? e.officialName ?? "Unnamed Scheme",
		description: e.description ?? null,
		governmentLevel: e.governmentLevel ?? e.level ?? null,
		state: e.state ?? null,
		category: e.category ?? null,
		department: e.department ?? null,
		beneficiaries: Array.isArray(e.beneficiaries) ? e.beneficiaries : [],
		benefits: e.benefits ?? null,
		eligibilitySummary: e.eligibilitySummary ?? null,
		source: e.source ?? (t ? "Demo Mock Catalog (Unverified)" : null),
		lastVerified: e.lastVerified ?? null,
		isDemoData: !!(e.isDemoData ?? t)
	};
}
function Oe(e, t) {
	let { q: n = "", category: r = "", governmentLevel: i = "", state: a = "", beneficiary: o = "", department: s = "" } = t;
	if (r && String(e.category).toLowerCase() !== String(r).toLowerCase() || i && !String(e.governmentLevel || "").toLowerCase().includes(String(i).toLowerCase()) || a && e.state && e.state.toLowerCase() !== "all states" && e.state.toLowerCase() !== String(a).toLowerCase()) return !1;
	if (o) {
		let t = String(o).toLowerCase();
		if (!(e.beneficiaries ?? []).some((e) => e.toLowerCase().includes(t))) return !1;
	}
	if (s && !String(e.department || "").toLowerCase().includes(String(s).toLowerCase())) return !1;
	if (n && String(n).trim()) {
		let t = String(n).toLowerCase().split(/\s+/).filter((e) => e.length >= 2), r = [
			e.name,
			e.description,
			e.category,
			e.state,
			e.department,
			...e.beneficiaries ?? []
		].filter(Boolean).join(" ").toLowerCase();
		if (t.length > 0 && !t.some((e) => r.includes(e))) return !1;
	}
	return !0;
}
function ke({ apiBaseUrl: e = "", endpointPath: t = Ee, dataProvider: n, useMockData: r, getAccessToken: i, timeoutMs: a, transport: o = null } = {}) {
	let s = ye({
		dataProvider: n,
		apiBaseUrl: e,
		useMockData: r
	}), c = xe({
		apiBaseUrl: s.apiBaseUrl,
		getAccessToken: i,
		timeoutMs: a,
		transport: o
	});
	return {
		dataProvider: s.dataProvider,
		async searchSchemes(e = {}, n = {}) {
			let r = Math.max(1, Number(e.page) || 1), i = Math.max(1, Math.min(50, Number(e.limit) || 10));
			if (s.dataProvider === K.MOCK) {
				let t = Te.filter((t) => Oe(t, e));
				e.sortBy === "name" && (t = [...t].sort((e, t) => e.name.localeCompare(t.name)));
				let n = t.length, a = Math.max(1, Math.ceil(n / i)), o = (r - 1) * i;
				return {
					ok: !0,
					items: t.slice(o, o + i).map((e) => De(e, !0)),
					pagination: {
						page: r,
						limit: i,
						total: n,
						totalPages: a
					},
					dataSource: q.MOCK,
					isVerified: !1,
					error: null
				};
			}
			let a = await c.request(t, {
				method: "GET",
				query: {
					q: e.q,
					category: e.category,
					governmentLevel: e.governmentLevel,
					state: e.state,
					beneficiary: e.beneficiary,
					department: e.department,
					sortBy: e.sortBy,
					page: r,
					limit: i
				},
				signal: n.signal,
				getAccessToken: n.getAccessToken,
				fallbackErrorMessage: "Unable to search government schemes right now."
			});
			if (!a.ok) return {
				ok: !1,
				items: [],
				pagination: {
					page: r,
					limit: i,
					total: 0,
					totalPages: 0
				},
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: a.error
			};
			let o = (Array.isArray(a.data?.items) ? a.data.items : Array.isArray(a.data?.schemes) ? a.data.schemes : Array.isArray(a.data) ? a.data : []).map((e) => De(e, !1)), l = Number(a.data?.pagination?.total ?? a.data?.total ?? o.length);
			return {
				ok: !0,
				items: o,
				pagination: {
					page: r,
					limit: i,
					total: l,
					totalPages: Number(a.data?.pagination?.totalPages ?? Math.max(1, Math.ceil(l / i)))
				},
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			};
		}
	};
}
// src/services/schemeDetailsService.js
var Ae = "/api/schemes";
function je(e = {}, t = !1) {
	return {
		id: e.id ?? e.schemeId ?? "",
		name: e.name ?? e.officialName ?? "Unnamed Scheme",
		description: e.description ?? null,
		governmentLevel: e.governmentLevel ?? e.level ?? null,
		state: e.state ?? null,
		category: e.category ?? null,
		department: e.department ?? null,
		beneficiaries: Array.isArray(e.beneficiaries) ? e.beneficiaries : null,
		benefits: e.benefits ?? null,
		eligibilityConditions: e.eligibilityConditions ?? e.eligibilitySummary ?? null,
		requiredDocuments: Array.isArray(e.requiredDocuments) ? e.requiredDocuments : Array.isArray(e.documents) ? e.documents : null,
		applicationProcess: e.applicationProcess ?? null,
		officialWebsite: e.officialWebsite ?? null,
		applicationUrl: e.applicationUrl ?? null,
		source: e.source ?? (t ? "Demo Mock Catalog (Unverified)" : null),
		lastVerified: e.lastVerified ?? null,
		isDemoData: !!(e.isDemoData ?? t)
	};
}
function Me({ apiBaseUrl: e = "", basePath: t = Ae, dataProvider: n, useMockData: r, getAccessToken: i, timeoutMs: a, transport: o = null } = {}) {
	let s = ye({
		dataProvider: n,
		apiBaseUrl: e,
		useMockData: r
	}), c = xe({
		apiBaseUrl: s.apiBaseUrl,
		getAccessToken: i,
		timeoutMs: a,
		transport: o
	});
	return {
		dataProvider: s.dataProvider,
		async getSchemeDetails(e, n = {}) {
			let r = typeof e == "string" ? e.trim() : "";
			if (!r) return {
				ok: !1,
				scheme: null,
				dataSource: s.dataProvider === K.MOCK ? q.MOCK : q.VERIFIED_BACKEND,
				isVerified: !1,
				error: {
					code: "INVALID_SCHEME_ID",
					message: "A valid scheme identifier is required to view scheme details.",
					retryable: !1
				}
			};
			if (s.dataProvider === K.MOCK) {
				let e = Te.find((e) => e.id === r);
				return e ? {
					ok: !0,
					scheme: je(e, !0),
					dataSource: q.MOCK,
					isVerified: !1,
					error: null
				} : {
					ok: !1,
					scheme: null,
					dataSource: q.MOCK,
					isVerified: !1,
					error: {
						code: "SCHEME_NOT_FOUND",
						message: `No scheme details were found for ID "${r}".`,
						retryable: !1
					}
				};
			}
			let i = await c.request(`${t.replace(/\/+$/, "")}/${encodeURIComponent(r)}`, {
				method: "GET",
				signal: n.signal,
				getAccessToken: n.getAccessToken,
				fallbackErrorMessage: "Unable to load scheme details right now."
			});
			return i.ok ? {
				ok: !0,
				scheme: je(i.data?.scheme ?? i.data, !1),
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			} : {
				ok: !1,
				scheme: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: i.error
			};
		}
	};
}
// src/services/eligibilityService.js
var Ne = "/api/eligibility/check", Pe = Object.freeze({
	ELIGIBLE: "ELIGIBLE",
	NOT_ELIGIBLE: "NOT_ELIGIBLE",
	POTENTIALLY_ELIGIBLE: "POTENTIALLY_ELIGIBLE",
	NEEDS_MORE_INFORMATION: "NEEDS_MORE_INFORMATION",
	UNVERIFIED: "UNVERIFIED"
});
function Fe(e = {}) {
	let t = e.occupation, n = t && typeof t == "object" ? t.type ?? null : t ?? null;
	return {
		age: e.personalInformation?.age ?? e.age ?? null,
		state: e.personalInformation?.state ?? e.state ?? null,
		district: e.personalInformation?.district ?? e.district ?? null,
		occupation: n,
		annualIncome: e.economicInformation?.annualIncome ?? e.annualIncome ?? null,
		gender: e.personalInformation?.gender ?? e.gender ?? null
	};
}
function Ie(e = {}, t = {}) {
	let n = Object.values(Pe).includes(e.status) ? e.status : Pe.UNVERIFIED;
	return {
		schemeId: e.schemeId ?? t.schemeId ?? null,
		status: n,
		matchedCriteria: Array.isArray(e.matchedCriteria) ? e.matchedCriteria : [],
		unmatchedCriteria: Array.isArray(e.unmatchedCriteria) ? e.unmatchedCriteria : [],
		missingInformation: Array.isArray(e.missingInformation) ? e.missingInformation : [],
		explanation: typeof e.explanation == "string" && e.explanation.trim() ? e.explanation : "Eligibility assessment details are unavailable.",
		source: e.source ?? t.source ?? null,
		lastVerified: e.lastVerified ?? null,
		isOfficial: !!(e.isOfficial ?? t.isOfficial),
		isDemoData: !!(e.isDemoData ?? t.isDemoData)
	};
}
function Le(e, t) {
	let n = e.demoEligibilityRules ?? {}, r = [], i = [], a = [];
	if (Array.isArray(n.occupation) && (t.occupation ? n.occupation.some((e) => e.toLowerCase() === String(t.occupation).toLowerCase()) ? r.push(`Occupation matches (${t.occupation})`) : i.push(`Occupation (${t.occupation}) does not match demo requirement (${n.occupation.join(", ")})`) : a.push("occupation")), Array.isArray(n.state) && (t.state ? n.state.some((e) => e.toLowerCase() === String(t.state).toLowerCase()) ? r.push(`State matches (${t.state})`) : i.push(`State (${t.state}) does not match demo requirement (${n.state.join(", ")})`) : a.push("state")), typeof n.minAge == "number" || typeof n.maxAge == "number") {
		if (t.age === null || t.age === void 0) a.push("age");
		else {
			let e = typeof n.minAge != "number" || t.age >= n.minAge, a = typeof n.maxAge != "number" || t.age <= n.maxAge;
			e && a ? r.push(`Age (${t.age}) meets demo age range`) : i.push(`Age (${t.age}) falls outside demo age range`);
		}
	}
	typeof n.maxAnnualIncome == "number" && (t.annualIncome === null || t.annualIncome === void 0 ? a.push("annualIncome") : t.annualIncome <= n.maxAnnualIncome ? r.push(`Annual income (₹${Number(t.annualIncome).toLocaleString("en-IN")}) is within demo threshold`) : i.push(`Annual income (₹${Number(t.annualIncome).toLocaleString("en-IN")}) exceeds demo threshold (₹${n.maxAnnualIncome.toLocaleString("en-IN")})`));
	let o = Pe.UNVERIFIED, s = "";
	return i.length > 0 ? (o = Pe.NOT_ELIGIBLE, s = "[Demo Assessment — Not Official] One or more demo criteria do not match your current profile. You can correct your details and re-check.") : a.length > 0 ? (o = r.length > 0 ? Pe.POTENTIALLY_ELIGIBLE : Pe.NEEDS_MORE_INFORMATION, s = `[Demo Assessment — Not Official] Additional information is needed before full demo assessment: ${a.join(", ")}.`) : r.length > 0 && (o = Pe.ELIGIBLE, s = "[Demo Assessment — Not Official] All demo criteria match. Final official verification requires connecting the FastAPI eligibility engine and does not guarantee approval."), Ie({
		schemeId: e.id,
		status: o,
		matchedCriteria: r,
		unmatchedCriteria: i,
		missingInformation: a,
		explanation: s,
		source: e.source,
		lastVerified: null,
		isOfficial: !1,
		isDemoData: !0
	}, {
		schemeId: e.id,
		isOfficial: !1,
		isDemoData: !0
	});
}
function Re({ apiBaseUrl: e = "", endpointPath: t = Ne, dataProvider: n, useMockData: r, getAccessToken: i, timeoutMs: a, transport: o = null } = {}) {
	let s = ye({
		dataProvider: n,
		apiBaseUrl: e,
		useMockData: r
	}), c = xe({
		apiBaseUrl: s.apiBaseUrl,
		getAccessToken: i,
		timeoutMs: a,
		transport: o
	});
	return {
		dataProvider: s.dataProvider,
		async checkEligibility({ schemeId: e, citizenProfile: n = {} } = {}, r = {}) {
			let i = typeof e == "string" ? e.trim() : "";
			if (!i) return {
				ok: !1,
				assessment: null,
				dataSource: s.dataProvider === K.MOCK ? q.MOCK : q.VERIFIED_BACKEND,
				isVerified: !1,
				error: {
					code: "SCHEME_ID_REQUIRED",
					message: "Please select a scheme before checking eligibility.",
					retryable: !1
				}
			};
			let a = Fe(n);
			if (s.dataProvider === K.MOCK) {
				let e = Te.find((e) => e.id === i);
				return e ? {
					ok: !0,
					assessment: Le(e, a),
					dataSource: q.MOCK,
					isVerified: !1,
					error: null
				} : {
					ok: !1,
					assessment: null,
					dataSource: q.MOCK,
					isVerified: !1,
					error: {
						code: "SCHEME_NOT_FOUND",
						message: `No demo scheme found for ID "${i}".`,
						retryable: !1
					}
				};
			}
			let o = await c.request(t, {
				method: "POST",
				body: {
					schemeId: i,
					citizenProfile: a
				},
				signal: r.signal,
				getAccessToken: r.getAccessToken,
				fallbackErrorMessage: "Eligibility verification service is currently unavailable. Please try again later."
			});
			return o.ok ? {
				ok: !0,
				assessment: Ie(o.data, {
					schemeId: i,
					isOfficial: !0,
					isDemoData: !1
				}),
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			} : {
				ok: !1,
				assessment: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: o.error
			};
		}
	};
}
// src/services/documentInfoService.js
var ze = "/api/schemes";
function Be(e = {}, t = {}) {
	let n = Array.isArray(e.documents) ? e.documents : null;
	return {
		schemeId: e.schemeId ?? t.schemeId ?? null,
		documents: n ? n.map((e, n) => ({
			id: e.id ?? `doc-${n + 1}`,
			name: e.name ?? "Required Document",
			description: e.description ?? null,
			mandatory: typeof e.mandatory != "boolean" || e.mandatory,
			acceptedFormats: Array.isArray(e.acceptedFormats) ? e.acceptedFormats : [],
			source: e.source ?? t.source ?? null
		})) : [],
		hasDocumentData: !!(n && n.length > 0),
		lastVerified: e.lastVerified ?? null,
		isDemoData: !!(e.isDemoData ?? t.isDemoData)
	};
}
function Ve({ apiBaseUrl: e = "", basePath: t = ze, dataProvider: n, useMockData: r, getAccessToken: i, timeoutMs: a, transport: o = null } = {}) {
	let s = ye({
		dataProvider: n,
		apiBaseUrl: e,
		useMockData: r
	}), c = xe({
		apiBaseUrl: s.apiBaseUrl,
		getAccessToken: i,
		timeoutMs: a,
		transport: o
	});
	return {
		dataProvider: s.dataProvider,
		async getSchemeDocuments(e, n = {}) {
			let r = typeof e == "string" ? e.trim() : "";
			if (!r) return {
				ok: !1,
				checklist: null,
				dataSource: s.dataProvider === K.MOCK ? q.MOCK : q.VERIFIED_BACKEND,
				isVerified: !1,
				error: {
					code: "INVALID_SCHEME_ID",
					message: "Please select a scheme to view its required document checklist.",
					retryable: !1
				}
			};
			if (s.dataProvider === K.MOCK) {
				let e = Te.find((e) => e.id === r);
				return e ? {
					ok: !0,
					checklist: Be({
						schemeId: e.id,
						documents: e.documents,
						lastVerified: e.lastVerified,
						isDemoData: !0
					}, {
						schemeId: e.id,
						source: e.source,
						isDemoData: !0
					}),
					dataSource: q.MOCK,
					isVerified: !1,
					error: null
				} : {
					ok: !1,
					checklist: null,
					dataSource: q.MOCK,
					isVerified: !1,
					error: {
						code: "SCHEME_NOT_FOUND",
						message: `No document checklist found for scheme "${r}".`,
						retryable: !1
					}
				};
			}
			let i = await c.request(`${t.replace(/\/+$/, "")}/${encodeURIComponent(r)}/documents`, {
				method: "GET",
				signal: n.signal,
				getAccessToken: n.getAccessToken,
				fallbackErrorMessage: "Unable to retrieve document requirements for this scheme right now."
			});
			return i.ok ? Array.isArray(i.data?.documents) ? {
				ok: !0,
				checklist: Be(i.data, {
					schemeId: r,
					isDemoData: !1
				}),
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !0,
				error: null
			} : {
				ok: !1,
				checklist: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: {
					code: "INVALID_DOCUMENT_RESPONSE",
					message: "Document requirements response format was invalid.",
					retryable: !0
				}
			} : {
				ok: !1,
				checklist: null,
				dataSource: q.VERIFIED_BACKEND,
				isVerified: !1,
				error: i.error
			};
		}
	};
}
// src/ai/services/conversationEngine.js
var He = {
	occupation: {
		en: "What is your occupation (for example, farmer, student, worker, or business)? You can also say \"skip\".",
		hi: "आपका व्यवसाय या काम क्या है (जैसे किसान, छात्र, मज़दूर, या व्यापारी)? आप चाहें तो \"skip\" कह सकते हैं।",
		hinglish: "Aapka occupation kya hai (jaise farmer, student, worker, ya business)? Aap chahein toh \"skip\" likh sakte hain."
	},
	state: {
		en: "Which state or union territory do you live in? (Or say \"skip\".)",
		hi: "आप किस राज्य या केंद्र शासित प्रदेश में रहते हैं? (या \"skip\" कहें।)",
		hinglish: "Aap kis state mein rehte hain? (Ya aap \"skip\" bhi likh sakte hain.)"
	},
	age: {
		en: "What is your age? (Optional — you can say \"skip\".)",
		hi: "आपकी उम्र कितनी है? (वैकल्पिक — आप \"skip\" भी कह सकते हैं।)",
		hinglish: "Aapki age kitni hai? (Optional hai — aap \"skip\" likh sakte hain.)"
	},
	annualIncome: {
		en: "What is your approximate annual household income? (Optional — say \"skip\" to continue.)",
		hi: "आपकी अनुमानित वार्षिक पारिवारिक आय कितनी है? (वैकल्पिक — आगे बढ़ने के लिए \"skip\" कहें।)",
		hinglish: "Aapki approximate annual income kitni hai? (Optional hai — aage badhne ke liye \"skip\" likh sakte hain.)"
	}
};
function J(e, t) {
	return t[e] ?? t.en;
}
function Ue(e, t) {
	let n = [];
	return e.occupation?.type && n.push(`occupation: ${e.occupation.type}`), e.personalInformation?.state && n.push(`state: ${e.personalInformation.state}`), e.personalInformation?.age !== null && n.push(`age: ${e.personalInformation.age}`), e.economicInformation?.annualIncome !== null && n.push(`annual income: ₹${e.economicInformation.annualIncome.toLocaleString("en-IN")}`), n.length === 0 ? "" : t === x.HI ? `नोट की गई जानकारी: ${n.join(", ")}।` : t === x.HINGLISH ? `Abhi tak note ki gayi details: ${n.join(", ")}.` : `Noted for this session: ${n.join(", ")}.`;
}
function We(e, t) {
	return !e || !He[e] ? null : {
		field: e,
		question: J(t, He[e]),
		optional: !0
	};
}
function Ge(e, t) {
	let n = e.toLowerCase(), r = "", i = "";
	/\b(farmer|farmers|agriculture|kisan|kisaan|crop)\b|किसान/i.test(n) ? (r = "agriculture", i = "farmer") : /\b(scholarship|scholarships|student|students|education|fellowship)\b|छात्रवृत्ति/i.test(n) ? (r = "education", i = "student") : /\b(woman|women|mahila|girl)\b|महिला/i.test(n) ? (r = "women", i = "woman") : /\b(business|small business|msme|entrepreneur|startup|udyam)\b|व्यापार/i.test(n) ? (r = "business", i = "business") : /\b(housing|awas|home|house)\b|आवास/i.test(n) ? r = "housing" : /\b(senior citizen|pension|old age|elderly|retired)\b|पेंशन/i.test(n) && (r = "pension", i = "senior citizen");
	let a = t.personalInformation?.state ?? "";
	return !r && !i && t.occupation?.type && (i = t.occupation.type), {
		hasExplicitTarget: !!(r || i || a || /\b(for|in)\s+[a-z]{3,}/i.test(n)),
		params: {
			q: !r && !i ? e : "",
			category: r,
			beneficiary: i,
			state: a,
			page: 1,
			limit: 5
		}
	};
}
function Ke(e) {
	let t = e.match(/^view details for\s+([a-z0-9_-]+)/i);
	if (t) return {
		action: "DETAILS",
		schemeId: t[1]
	};
	let n = e.match(/^check eligibility for\s+([a-z0-9_-]+)/i);
	if (n) return {
		action: "ELIGIBILITY",
		schemeId: n[1]
	};
	let r = e.match(/^required documents for\s+([a-z0-9_-]+)/i);
	return r ? {
		action: "DOCUMENTS",
		schemeId: r[1]
	} : null;
}
function qe({ intent: e, language: t, snapshot: n, extraction: r, isSkip: i, consentOutcome: a }) {
	let o = n.citizenProfile;
	if (r.hasForbiddenSensitiveData) return {
		message: J(t, {
			en: "For your safety, please do not share Aadhaar numbers, passwords, OTPs, or bank credentials here. Tell me your state, occupation, or scheme interest instead.",
			hi: "आपकी सुरक्षा के लिए कृपया आधार नंबर, पासवर्ड, ओटीपी या बैंक विवरण यहाँ साझा न करें। आप अपना राज्य, व्यवसाय या योजना का विषय बता सकते हैं।",
			hinglish: "Security ke liye kripya Aadhaar number, password, OTP, ya bank details yahan share na karein. Aap apna state, occupation, ya scheme category bata sakte hain."
		}),
		intent: e,
		language: t,
		conversationState: C.CLARIFYING,
		followUpQuestion: n.pendingFollowUp,
		provider: _.MOCK
	};
	if (a === "asked") return {
		message: J(t, {
			en: `Before I note your profile details (${Ue({
				...o,
				occupation: {
					...o.occupation,
					...r.updates.occupation ?? {}
				},
				personalInformation: {
					...o.personalInformation,
					...r.updates.personalInformation ?? {}
				},
				economicInformation: {
					...o.economicInformation,
					...r.updates.economicInformation ?? {}
				}
			}, t).replace(/^Noted for this session:\s*/i, "").replace(/\.$/, "")}) in memory for this session, may I save them to tailor follow-up questions? Reply "Yes" to allow or "Skip" to continue without saving.`,
			hi: "इस सत्र में आपकी सहायता के लिए क्या मैं आपकी बताई गई जानकारी (जैसे व्यवसाय, राज्य या उम्र) अस्थायी रूप से नोट कर लूँ? अनुमति देने के लिए \"हाँ\" लिखें या बिना सेव किए आगे बढ़ने के लिए \"Skip\" लिखें।",
			hinglish: "Is session mein aapki madad ke liye kya main aapki share ki gayi profile details temporary memory mein note kar loon? Allow karne ke liye \"Yes\" ya \"Haan\" likhein, ya bina save kiye aage badhne ke liye \"Skip\" likhein."
		}),
		intent: S.CITIZEN_PROFILE,
		language: t,
		conversationState: C.AWAITING_CONSENT,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (a === "declined") return {
		message: J(t, {
			en: "No problem — I will not store your personal profile details. You can still ask about general scheme categories, required documents, or how applications work.",
			hi: "कोई बात नहीं — मैं आपकी व्यक्तिगत जानकारी सेव नहीं करूँगा। आप फिर भी योजनाओं की श्रेणियों, आवश्यक दस्तावेज़ों या आवेदन प्रक्रिया के बारे में पूछ सकते हैं।",
			hinglish: "Koi baat nahi — main aapki personal profile details save nahi karunga. Aap phir bhi scheme categories, required documents, ya application process ke baare mein pooch sakte hain."
		}),
		intent: e,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (e === S.GREETING) return {
		message: J(t, {
			en: "Namaste! 🙏 I am BENEFO. I can help you explore government scheme categories, prepare profile details, and understand required documents. What would you like help with today?",
			hi: "नमस्ते! 🙏 मैं BENEFO हूँ। मैं आपको सरकारी योजनाओं की जानकारी, प्रोफ़ाइल तैयारी और आवश्यक दस्तावेज़ समझने में मदद कर सकता हूँ। बताइए, आपको किस सेवा में सहायता चाहिए?",
			hinglish: "Namaste! 🙏 Main BENEFO hoon. Main aapko government schemes, profile preparation, aur required documents samajhne mein madad kar sakta hoon. Aapko kis service ke baare mein madad chahiye?"
		}),
		intent: S.GREETING,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (e === S.DOCUMENT_REQUIREMENTS) {
		let e = Ue(o, t);
		return {
			message: J(t, {
				en: `Common documents for welfare schemes usually include proof of identity, address/domicile proof, bank account details, and category or income certificates where relevant. ${e} Search for a scheme first to view its scheme-specific document checklist.`,
				hi: `सरकारी योजनाओं के लिए आमतौर पर पहचान पत्र, निवास प्रमाण पत्र, बैंक खाता विवरण और आवश्यकतानुसार आय या श्रेणी प्रमाण पत्र मांगे जाते हैं। ${e} किसी विशेष योजना की दस्तावेज़ सूची देखने के लिए पहले योजना खोजें।`,
				hinglish: `Aksar government schemes ke liye identity proof, address/domicile proof, bank account details, aur zaroorat padne par income ya category certificates chahiye hote hain. ${e} Scheme-specific checklist ke liye pehle scheme search karein.`
			}).trim(),
			intent: S.DOCUMENT_REQUIREMENTS,
			language: t,
			conversationState: C.ACTIVE,
			followUpQuestion: null,
			provider: _.MOCK
		};
	}
	if (e === S.APPLICATION_PROCESS) return {
		message: J(t, {
			en: "Typically, applications follow: check eligibility, prepare required documents, submit via the official state/central portal or Common Service Centre (CSC), and track your application ID.",
			hi: "आमतौर पर आवेदन प्रक्रिया में पात्रता जांचना, आवश्यक दस्तावेज़ तैयार करना, आधिकारिक पोर्टल या जन सेवा केंद्र (CSC) से फॉर्म भरना और आवेदन संख्या ट्रैक करना शामिल होता है।",
			hinglish: "Aksar application process mein eligibility check karna, documents ready rakhna, official portal ya CSC center se apply karna, aur application status track karna shamil hota hai."
		}),
		intent: S.APPLICATION_PROCESS,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (e === S.BENEFITS_QUERY) return {
		message: J(t, {
			en: "Select or search a specific scheme first so I can display its benefit details.",
			hi: "लाभ विवरण देखने के लिए पहले कोई विशिष्ट योजना खोजें या चुनें।",
			hinglish: "Benefits dekhne ke liye pehle koi scheme search ya select karein."
		}),
		intent: S.BENEFITS_QUERY,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (e === S.GENERAL_GOVERNMENT_INFORMATION) return {
		message: J(t, {
			en: "BENEFO helps citizens discover government schemes, prepare profile details, check eligibility criteria, and organize required documents. You can tell me your occupation, state, or age to begin.",
			hi: "BENEFO नागरिकों को सरकारी योजनाओं को खोजने, प्रोफ़ाइल विवरण तैयार करने, पात्रता समझने और दस्तावेज़ों की जानकारी पाने में मदद करता है। शुरू करने के लिए आप अपना व्यवसाय, राज्य या उम्र बता सकते हैं।",
			hinglish: "BENEFO citizens ko government schemes discover karne, profile details prepare karne, eligibility check karne, aur documents ki jaankari paane mein madad karta hai. Shuru karne ke liye aap apna occupation, state, ya age bata sakte hain."
		}),
		intent: S.GENERAL_GOVERNMENT_INFORMATION,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
	if (e === S.CLARIFICATION) {
		let e = n.pendingFollowUp;
		return {
			message: e ? J(t, {
				en: `I asked for that detail so we can match relevant schemes and check eligibility. ${e.question}`,
				hi: `मैंने यह जानकारी इसलिए पूछी ताकि उपयुक्त योजनाएं खोजने और पात्रता जांचने में मदद मिल सके। ${e.question}`,
				hinglish: `Maine yeh detail isliye poochi taaki relevant schemes aur eligibility check karne mein madad mile. ${e.question}`
			}) : J(t, {
				en: "I can help you search government schemes, prepare your profile (occupation, state, age), check eligibility, or view document checklists. What would you like to ask?",
				hi: "मैं सरकारी योजनाओं की खोज, प्रोफ़ाइल जानकारी तैयार करने, पात्रता जांचने या दस्तावेज़ों के बारे में मार्गदर्शन करने में मदद कर सकता हूँ। आप क्या जानना चाहते हैं?",
				hinglish: "Main government schemes search karne, aapki profile details prepare karne, eligibility check karne, ya required documents samajhne mein madad kar sakta hoon. Aap kya jaanna chahte hain?"
			}),
			intent: S.CLARIFICATION,
			language: t,
			conversationState: e ? C.COLLECTING_PROFILE : C.ACTIVE,
			followUpQuestion: e,
			provider: _.MOCK
		};
	}
	if (e === S.SCHEME_DISCOVERY || e === S.ELIGIBILITY_QUERY || e === S.CITIZEN_PROFILE || e === S.FOLLOW_UP_ANSWER) {
		let a = We(fe(n.currentIntent ?? e, o, n.skippedFields)[0] ?? null, t), s = Ue(o, t);
		return a ? {
			message: `${r.isCorrection ? J(t, {
				en: "Updated your details. ",
				hi: "आपकी जानकारी अपडेट कर दी गई है। ",
				hinglish: "Aapki detail update kar di gayi hai. "
			}) : i ? J(t, {
				en: "Skipped that question. ",
				hi: "ठीक है, यह प्रश्न छोड़ दिया गया है। ",
				hinglish: "Theek hai, yeh question skip kar diya hai. "
			}) : s ? `${s} ` : ""}${a.question}`,
			intent: e,
			language: t,
			conversationState: C.COLLECTING_PROFILE,
			followUpQuestion: a,
			provider: _.MOCK
		} : {
			message: `${s || J(t, {
				en: "Thanks for sharing your context.",
				hi: "जानकारी साझा करने के लिए धन्यवाद।",
				hinglish: "Jaankari share karne ke liye shukriya."
			})} You can now ask me to search schemes for your profile.`,
			intent: e,
			language: t,
			conversationState: C.READY_FOR_NEXT_PHASE,
			followUpQuestion: null,
			provider: _.MOCK
		};
	}
	return {
		message: J(t, {
			en: "I can help you find government schemes, check eligibility, or review required documents. Try asking about schemes for farmers, students, women, housing, or senior citizens.",
			hi: "मैं आपको सरकारी योजनाएं खोजने, पात्रता जांचने या आवश्यक दस्तावेज़ देखने में मदद कर सकता हूँ। आप किसानों, छात्रों, महिलाओं, आवास या वरिष्ठ नागरिकों की योजनाओं के बारे में पूछ सकते हैं।",
			hinglish: "Main aapko government schemes search karne, eligibility check karne, ya required documents dekhne mein madad kar sakta hoon. Aap farmers, students, women, housing, ya senior citizens ke liye schemes pooch sakte hain."
		}),
		intent: S.UNKNOWN,
		language: t,
		conversationState: C.ACTIVE,
		followUpQuestion: null,
		provider: _.MOCK
	};
}
function Je({ provider: e = _.MOCK, dataProvider: t, useMockData: n, apiBaseUrl: r, endpointPath: i, getAccessToken: a, transport: o = null, enableBackendAi: s = !1, timeoutMs: c, historyLimit: l, initialLanguage: u = "en", conversationId: d = null, customProvider: f = null, services: p = null, simulatedDelayMs: m = 350 } = {}) {
	let h = pe({
		conversationId: d,
		initialLanguage: u,
		historyLimit: l
	}), g = t ?? (n === !1 ? "backend" : "mock"), v = p?.citizenProfile ?? we({
		apiBaseUrl: r,
		dataProvider: g,
		useMockData: n,
		getAccessToken: a
	}), y = p?.schemeSearch ?? ke({
		apiBaseUrl: r,
		dataProvider: g,
		useMockData: n,
		getAccessToken: a
	}), b = p?.schemeDetails ?? Me({
		apiBaseUrl: r,
		dataProvider: g,
		useMockData: n,
		getAccessToken: a
	}), x = p?.eligibility ?? Re({
		apiBaseUrl: r,
		dataProvider: g,
		useMockData: n,
		getAccessToken: a
	}), w = p?.documentInfo ?? Ve({
		apiBaseUrl: r,
		dataProvider: g,
		useMockData: n,
		getAccessToken: a
	}), E = _e({
		provider: e,
		apiBaseUrl: r,
		endpointPath: i,
		getAccessToken: a,
		transport: o,
		enableBackendAi: s,
		timeoutMs: c,
		customProvider: f,
		mockResponder: async (e) => (m > 0 && await new Promise((e) => setTimeout(e, m)), qe(e.__mockContext))
	});
	async function D(e, t, n, r) {
		if (e === "DETAILS") {
			let e = await b.getSchemeDetails(t);
			if (!e.ok) return {
				message: e.error?.message ?? "Unable to load scheme details.",
				intent: S.BENEFITS_QUERY,
				structuredData: null
			};
			h.setSelectedScheme(e.scheme);
			let n = e.dataSource === q.MOCK ? "Demo data (unverified sample)" : `Verified source: ${e.scheme.source || "Official catalog"}`;
			return {
				message: `${e.scheme.name}: ${e.scheme.description || "Details available below."} (${n})`,
				intent: S.BENEFITS_QUERY,
				structuredData: {
					type: "scheme_details",
					scheme: e.scheme,
					dataSource: e.dataSource,
					isVerified: e.isVerified
				}
			};
		}
		if (e === "ELIGIBILITY") {
			let e = await x.checkEligibility({
				schemeId: t,
				citizenProfile: n.citizenProfile
			});
			if (!e.ok) return {
				message: e.error?.message ?? "Eligibility service is unavailable.",
				intent: S.ELIGIBILITY_QUERY,
				structuredData: null
			};
			let r = n.lastSearchResults.find((e) => e.id === t)?.name ?? n.selectedScheme?.name ?? t;
			return {
				message: e.assessment.explanation,
				intent: S.ELIGIBILITY_QUERY,
				structuredData: {
					type: "eligibility_result",
					schemeName: r,
					assessment: e.assessment,
					dataSource: e.dataSource,
					isVerified: e.isVerified
				}
			};
		}
		if (e === "DOCUMENTS") {
			let e = await w.getSchemeDocuments(t);
			if (!e.ok) return {
				message: e.error?.message ?? "Document information is unavailable.",
				intent: S.DOCUMENT_REQUIREMENTS,
				structuredData: null
			};
			let i = n.lastSearchResults.find((e) => e.id === t)?.name ?? n.selectedScheme?.name ?? t;
			return {
				message: e.checklist.hasDocumentData ? `Here is the document checklist for ${i}${e.dataSource === q.MOCK ? " (Demo mock data)" : ""}:` : `No verified document checklist is currently available for ${i}.`,
				intent: S.DOCUMENT_REQUIREMENTS,
				structuredData: {
					type: "document_checklist",
					schemeName: i,
					checklist: e.checklist,
					dataSource: e.dataSource,
					isVerified: e.isVerified,
					language: r
				}
			};
		}
		return null;
	}
	return {
		provider: E.provider,
		dataProvider: g,
		isProviderConfigured: E.isConfigured,
		getContextSnapshot: () => h.getSnapshot(),
		resetConversation: (e) => {
			h.resetContext(e), v.resetMockProfile?.();
		},
		async processMessage(e, t = {}) {
			let n = M(typeof e == "string" ? e : e?.message ?? "");
			if (!n) return G({
				provider: E.provider,
				error: {
					code: "EMPTY_MESSAGE",
					message: "Please enter a message before sending.",
					retryable: !1
				}
			}, { provider: E.provider });
			let r = h.getSnapshot(), i = P(n, e?.language ?? r.language);
			h.updateLanguage(i);
			let a = Ke(n);
			if (a) {
				let e = await D(a.action, a.schemeId, r, i);
				if (e) return h.setIntent(e.intent), h.recordAssistantResponse({
					message: e.message,
					conversationState: C.ACTIVE
				}), {
					ok: !0,
					message: e.message,
					intent: e.intent,
					language: i,
					profileUpdates: {},
					followUpQuestion: null,
					conversationState: C.ACTIVE,
					provider: E.provider,
					requestId: null,
					structuredData: e.structuredData,
					notice: e.structuredData?.dataSource === q.MOCK ? T : "",
					error: null
				};
			}
			let o = z({
				message: n,
				context: r
			}), s = F(n), c = le({
				message: n,
				pendingFollowUp: r.pendingFollowUp,
				existingProfile: r.citizenProfile
			}), l = null;
			if (r.awaitingConsent) {
				if (ee(n)) {
					let e = h.resolveConsent(!0);
					await v.updateProfile(e, { consentAccepted: !0 }), l = "accepted";
				} else (I(n) || s) && (h.resolveConsent(!1), l = "declined");
			}
			s && r.pendingFollowUp?.field && h.markFieldSkipped(r.pendingFollowUp.field), !o.isFollowUp && o.primaryIntent !== S.CLARIFICATION ? h.setIntent(o.primaryIntent) : r.currentIntent || h.setIntent(o.primaryIntent);
			let u = h.getSnapshot(), d = [
				"age",
				"state",
				"district",
				"gender",
				"occupation",
				"annualIncome"
			];
			if (c.updatedFieldNames.some((e) => d.includes(e))) {
				if (u.citizenProfile.consent.profileCollectionAccepted || u.pendingFollowUp || c.isCorrection) {
					u.citizenProfile.consent.profileCollectionAccepted || h.resolveConsent(!0);
					let e = h.applyProfileUpdates(c.updates, c.updatedFieldNames);
					await v.updateProfile(e, { consentAccepted: !0 }), u.pendingFollowUp && h.setPendingFollowUp(null);
				} else u.citizenProfile.consent.asked || (h.requestProfileConsent(c.updates), l = "asked");
			} else o.primaryIntent !== S.SCHEME_DISCOVERY && o.primaryIntent !== S.ELIGIBILITY_QUERY && o.primaryIntent !== S.CITIZEN_PROFILE || u.citizenProfile.consent.asked || u.citizenProfile.consent.profileCollectionAccepted || h.resolveConsent(!0);
			let f = h.getSnapshot();
			if (l !== "asked" && !c.hasForbiddenSensitiveData) {
				if (o.primaryIntent === S.SCHEME_DISCOVERY) {
					let { hasExplicitTarget: e, params: t } = Ge(n, f.citizenProfile);
					if (e) {
						let e = await y.searchSchemes(t);
						if (!e.ok) return {
							ok: !0,
							message: e.error?.message ?? "Scheme search service is currently unavailable. Please try again later.",
							intent: S.SCHEME_DISCOVERY,
							language: i,
							profileUpdates: {},
							followUpQuestion: null,
							conversationState: C.ACTIVE,
							provider: E.provider,
							requestId: null,
							structuredData: null,
							notice: "",
							error: null
						};
						let n = JSON.stringify(t);
						h.setSearchResults(e.items, n);
						let r = e.dataSource === q.MOCK, a = e.items.length > 0 ? r ? `Found ${e.items.length} demo scheme record(s) (unverified sample data). Select a scheme below to view details, check eligibility, or inspect required documents:` : `Found ${e.items.length} verified government scheme(s) matching your query:` : "No matching schemes were found for those filters. Try broadening your category or state.";
						return h.recordAssistantResponse({
							message: a,
							conversationState: C.ACTIVE
						}), {
							ok: !0,
							message: a,
							intent: S.SCHEME_DISCOVERY,
							language: i,
							profileUpdates: {},
							followUpQuestion: null,
							conversationState: C.ACTIVE,
							provider: E.provider,
							requestId: null,
							structuredData: e.items.length > 0 ? {
								type: "scheme_list",
								items: e.items,
								pagination: e.pagination,
								dataSource: e.dataSource,
								isVerified: e.isVerified
							} : null,
							notice: r ? T : "",
							error: null
						};
					}
				}
				let e = f.selectedScheme?.id ?? (f.lastSearchResults.length === 1 ? f.lastSearchResults[0].id : null);
				if (o.primaryIntent === S.ELIGIBILITY_QUERY && e) {
					let t = await D("ELIGIBILITY", e, f, i);
					if (t) return h.recordAssistantResponse({
						message: t.message,
						conversationState: C.ACTIVE
					}), {
						ok: !0,
						message: t.message,
						intent: t.intent,
						language: i,
						profileUpdates: {},
						followUpQuestion: null,
						conversationState: C.ACTIVE,
						provider: E.provider,
						requestId: null,
						structuredData: t.structuredData,
						notice: t.structuredData?.dataSource === q.MOCK ? T : "",
						error: null
					};
				}
				if ((o.primaryIntent === S.BENEFITS_QUERY || o.primaryIntent === S.APPLICATION_PROCESS) && e) {
					let t = await D("DETAILS", e, f, i);
					if (t) return h.recordAssistantResponse({
						message: t.message,
						conversationState: C.ACTIVE
					}), {
						ok: !0,
						message: t.message,
						intent: o.primaryIntent,
						language: i,
						profileUpdates: {},
						followUpQuestion: null,
						conversationState: C.ACTIVE,
						provider: E.provider,
						requestId: null,
						structuredData: t.structuredData,
						notice: t.structuredData?.dataSource === q.MOCK ? T : "",
						error: null
					};
				}
				if (o.primaryIntent === S.DOCUMENT_REQUIREMENTS && e) {
					let t = await D("DOCUMENTS", e, f, i);
					if (t) return h.recordAssistantResponse({
						message: t.message,
						conversationState: C.ACTIVE
					}), {
						ok: !0,
						message: t.message,
						intent: S.DOCUMENT_REQUIREMENTS,
						language: i,
						profileUpdates: {},
						followUpQuestion: null,
						conversationState: C.ACTIVE,
						provider: E.provider,
						requestId: null,
						structuredData: t.structuredData,
						notice: t.structuredData?.dataSource === q.MOCK ? T : "",
						error: null
					};
				}
			}
			let p = {
				conversationId: f.conversationId,
				message: n,
				language: i,
				intent: o.primaryIntent,
				secondaryIntents: o.secondaryIntents,
				profile: f.citizenProfile,
				pendingFollowUp: f.pendingFollowUp,
				history: h.trimHistoryForProvider(e?.history ?? []),
				__mockContext: {
					intent: o.primaryIntent,
					language: i,
					snapshot: f,
					extraction: c,
					isSkip: s,
					consentOutcome: l
				}
			}, m = await E.generateResponse(p, {
				...t,
				language: i,
				intent: o.primaryIntent
			});
			return m.ok ? (f.citizenProfile.consent.profileCollectionAccepted && m.profileUpdates && Object.keys(m.profileUpdates).length > 0 && h.applyProfileUpdates(m.profileUpdates, []), h.setPendingFollowUp(m.followUpQuestion ?? null), h.recordAssistantResponse({
				message: m.message,
				conversationState: m.conversationState
			}), {
				...m,
				structuredData: null,
				notice: m.provider === _.MOCK ? m.notice || "Demo AI mode: Intent detection, profile extraction, and follow-up flow run locally. Real Gemini responses and verified scheme data connect via the FastAPI backend." : m.notice
			}) : m;
		}
	};
}
// src/services/mockChatService.js
var Ye = Object.freeze({
	isDemoMode: !0,
	simulatedDelayMs: 650,
	demoNotice: "Demo mode: Simulated assistant responses are shown. Verified government scheme data & eligibility checks connect in a later phase."
}), Xe = /\b(andhra pradesh|arunachal pradesh|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal pradesh|jharkhand|karnataka|kerala|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|punjab|rajasthan|sikkim|tamil nadu|telangana|tripura|uttar pradesh|uttarakhand|west bengal|delhi|jammu|kashmir|ladakh|chandigarh|puducherry|mp|up|mh|rj|gj|wb|tn|ka)\b/i, Ze = /\b(10th|12th|school|college|b\.?tech|b\.?sc|b\.?a|b\.?com|m\.?tech|m\.?sc|mba|phd|diploma|iti|graduate|graduation|postgraduate|undergraduate|engineering|medical|polytechnic|class \d+)\b/i, Qe = /* @__PURE__ */ new Set();
function $e(e) {
	return new Promise((t) => setTimeout(t, e));
}
function et(e = []) {
	for (let t = e.length - 1; t >= 0; --t) {
		let n = e[t];
		if (n?.role === l.ASSISTANT || n?.sender === "assistant") return (n.content ?? n.text ?? "").toLowerCase();
	}
	return "";
}
function tt(e, t = []) {
	let n = e.trim().toLowerCase(), r = et(t);
	return r.includes("kis state mein rehte hain") && (Xe.test(n) || n.split(/\s+/).length <= 4) ? "Samajh gaya. Aap abhi kya padhai kar rahe hain?" : r.includes("kya padhai kar rahe hain") && (Ze.test(n) || n.split(/\s+/).length <= 6) ? "Dhanyavaad! Yeh Phase 2 demo preview hai. Jab real scheme database aur eligibility engine connect honge, tab main aapke state aur padhai ke hisaab se verified scholarship options dikha paunga." : /^(hi|hello|hey|namaste|namaskar|pranam|good morning|good afternoon|good evening|hlo|salam)\b/i.test(n) ? "Namaste! 🙏 Main BENEFO hoon. Aapko kis government service ke baare mein madad chahiye?" : /\b(official link|apply link|deadline|last date|kitna paisa|amount|rupees|rs\.?|verify|verified|exact scheme|real scheme|list all schemes|guarantee|confirm my eligibility)\b/i.test(n) ? "Main abhi Phase 2 demo mode mein hoon. Main koi unverified scheme naam, amount, deadline ya application link nahi de sakta. Verified government scheme database aur official eligibility engine agle integration phase mein connect honge." : /\b(scholarship|fellowship|stipend|chhatravritti|student|padhai)\b/i.test(n) ? "Bilkul! Main scholarship schemes ke baare mein aapki madad kar sakta hoon. Aap kis state mein rehte hain?" : /\b(eligibility|eligible|patrata|qualify|criteria|check my eligibility)\b/i.test(n) ? "Main aapki eligibility samajhne mein madad kar sakta hoon (Demo flow). Kripya batayein: aap kis state mein rehte hain aur kis category ki scheme dekh rahe hain (jaise education, kisan, health, ya senior citizen)? Note: Final verified eligibility check agle phase mein connect hoga." : /\b(document|documents|required documents|kagaz|paperwork|certificate|aadhaar|aadhar|pan|income|caste|domicile)\b/i.test(n) ? "Aksar welfare schemes ke liye identity proof, address/domicile proof, bank account details, aur zaroorat padne par income ya education certificates ki zaroorat hoti hai. Har scheme ke exact aur verified document checklist ko real database connect hone ke baad dikhaya jayega." : /\b(scheme|schemes|yojana|yojna|government|sarkari|welfare|benefit|benefits|find government schemes)\b/i.test(n) ? "Main aapko government schemes discover karne mein guide kar sakta hoon. Aap kis subject mein madad chahte hain — jaise Scholarship, Eligibility Check, ya Required Documents? (Demo mode: verified scheme listings agle phase mein judengi.)" : /\b(profile|my age|income|farmer|kisan|occupation|unemployed|woman|women|senior citizen|student|differently abled|state)\b/i.test(n) ? "Shukriya apni jaankari share karne ke liye. Main is session mein aapka context yaad rakh sakta hoon (browser storage mein koi sensitive data save nahi hota). Aap kis tarah ki government service ya assistance dhoondh rahe hain?" : "Samajh gaya! Yeh Phase 2 demo preview hai — abhi main sirf basic topics (schemes, scholarships, eligibility flow, aur documents) par demo guidance de sakta hoon. Real AI assistant aur verified scheme database agle phase mein connect kiye jayenge.";
}
async function nt(e, t = {}) {
	let n = e && typeof e == "object", r = n ? e.message ?? "" : String(e ?? ""), i = n ? e.history ?? t.history ?? [] : t.history ?? [], a = n ? e.language ?? t.language ?? "en" : t.language ?? "en", o = n ? e.session_id ?? e.sessionId ?? null : t.sessionId ?? null, s = n ? e.message_id : null, c = typeof t.delayMs == "number" ? t.delayMs : Ye.simulatedDelayMs;
	c > 0 && await $e(c);
	let f = r.trim().toLowerCase() === "/simulate-error" && s && !Qe.has(s);
	if (t.simulateError || f) throw s && Qe.add(s), Error("Unable to reach the demo assistant service. Please retry sending your message.");
	let m = tt(r, i);
	return g({
		status: d.MOCK_DEMO,
		sessionId: o,
		replyMessage: p({
			role: l.ASSISTANT,
			content: m,
			status: u.SENT,
			language: a,
			isDemo: !0
		}),
		notice: Ye.demoNotice
	});
}
function rt(e = {}) {
	return { async sendMessage(t) {
		return nt(t, e);
	} };
}
// src/services/conversationService.js
var it = /* @__PURE__ */ new Set();
function at(e = {}) {
	return rt(e);
}
function ot({ apiBaseUrl: e, aiProvider: t = _.MOCK, aiEndpoint: n, enableBackendAi: r = !1, aiTimeoutMs: i, historyLimit: a, dataProvider: o, useMockData: s, initialLanguage: c = "en", sessionId: f = null, getAccessToken: m, transport: h, delayMs: v, customAiProvider: y = null, services: b = null } = {}) {
	if (typeof h == "function") return { async sendMessage(t, n = {}) {
		let r = n.getAccessToken ?? m, i = typeof r == "function" ? await r() : null;
		return g(await h(t, {
			apiBaseUrl: e,
			headers: i ? { Authorization: `Bearer ${i}` } : {},
			authContext: n.authContext ?? null
		}));
	} };
	let x = Je({
		provider: t,
		dataProvider: o,
		useMockData: s,
		apiBaseUrl: e,
		endpointPath: n,
		getAccessToken: m,
		enableBackendAi: r,
		timeoutMs: i,
		historyLimit: a,
		initialLanguage: c,
		conversationId: f,
		customProvider: y,
		services: b,
		simulatedDelayMs: typeof v == "number" ? v : 350
	});
	return {
		provider: x.provider,
		dataProvider: x.dataProvider,
		isProviderConfigured: x.isProviderConfigured,
		getContextSnapshot: x.getContextSnapshot,
		resetConversation: x.resetConversation,
		async sendMessage(e, t = {}) {
			let n = String(e?.message ?? "").trim(), r = e?.message_id ?? null;
			if (n.toLowerCase() === "/simulate-error" && r && !it.has(r)) throw it.add(r), Error("Unable to reach the assistant service. Please retry sending your message.");
			let i = await x.processMessage(e, t);
			if (!i.ok) throw Error(i.error?.message ?? "Assistant service could not generate a response.");
			return {
				...g({
					status: i.provider === _.MOCK ? d.MOCK_DEMO : d.SUCCESS,
					sessionId: e?.session_id ?? e?.sessionId ?? null,
					replyMessage: p({
						role: l.ASSISTANT,
						content: i.message,
						status: u.SENT,
						language: i.language,
						isDemo: i.provider === _.MOCK,
						structuredData: i.structuredData ?? null
					}),
					notice: i.notice
				}),
				aiMeta: {
					intent: i.intent,
					language: i.language,
					profileUpdates: i.profileUpdates,
					followUpQuestion: i.followUpQuestion,
					conversationState: i.conversationState,
					provider: i.provider,
					requestId: i.requestId
				},
				contextSnapshot: x.getContextSnapshot()
			};
		}
	};
}
// src/hooks/useChat.js
function st({ config: n = {}, conversationService: o = null, phase7Services: s = null, onMessageSent: l, onAssistantMessage: d, onProfileUpdate: f, onNotice: p } = {}) {
	let { apiBaseUrl: g, aiProvider: _, aiEndpoint: v, enableBackendAi: y = !1, aiTimeoutMs: b, historyLimit: x, dataProvider: S, useMockData: w, userId: T = null, sessionId: E = null, initialLanguage: D = "en", getAccessToken: O, authContext: k = null } = n, [A, j] = a([]), [M, N] = a(""), [P, F] = a(!1), [ee, I] = a(null), [L, te] = a(D), [ne, R] = a(() => U()), [z, B] = a(null), [re, V] = a(C.ACTIVE), H = i(!1), ie = i(A);
	t(() => {
		ie.current = A;
	}, [A]);
	let W = r(() => o && typeof o.sendMessage == "function" ? o : ot({
		apiBaseUrl: g,
		aiProvider: _,
		aiEndpoint: v,
		enableBackendAi: y,
		aiTimeoutMs: b,
		historyLimit: x,
		dataProvider: S,
		useMockData: w,
		initialLanguage: D,
		sessionId: E,
		getAccessToken: O,
		services: s
	}), [
		o,
		g,
		_,
		v,
		y,
		b,
		x,
		S,
		w,
		D,
		E,
		O,
		s
	]), ae = e(() => {
		I(null);
	}, []), oe = e(() => {
		H.current = !1, j([]), N(""), F(!1), I(null), B(null), V(C.ACTIVE), R(U()), typeof W.resetConversation == "function" && W.resetConversation(L), p?.("");
	}, [
		W,
		L,
		p
	]), se = e(async (e, t) => {
		let n = h({
			normalizedInput: e,
			history: t,
			config: {
				sessionId: E,
				userId: T,
				initialLanguage: L
			}
		});
		try {
			let t = await W.sendMessage(n, {
				getAccessToken: O,
				authContext: k
			});
			return j((n) => {
				let r = n.map((t) => t.id === e.id ? {
					...t,
					status: u.SENT
				} : t);
				return t?.replyMessage ? [...r, t.replyMessage] : r;
			}), t?.replyMessage && d?.(t.replyMessage), t?.contextSnapshot ? (R(t.contextSnapshot.citizenProfile), B(t.contextSnapshot.currentIntent), V(t.contextSnapshot.conversationState), f?.(t.contextSnapshot.citizenProfile)) : t?.aiMeta && (t.aiMeta.intent && B(t.aiMeta.intent), t.aiMeta.conversationState && V(t.aiMeta.conversationState)), t?.notice && p?.(t.notice), t;
		} catch (t) {
			let n = t instanceof Error && t.message ? t.message : "Message could not be sent. Please try again.";
			return j((t) => t.map((t) => t.id === e.id ? {
				...t,
				status: u.FAILED
			} : t)), I({
				message: n,
				failedMessageId: e.id
			}), null;
		} finally {
			H.current = !1, F(!1);
		}
	}, [
		E,
		T,
		L,
		W,
		O,
		k,
		d,
		f,
		p
	]), ce = e(async (e = M, t = {}) => {
		if (H.current || P) return null;
		let { inputType: n = c.TEXT, metadata: r = {}, clearInput: i = !0 } = t, a = m({
			text: e,
			inputType: n,
			language: L,
			userId: T,
			sessionId: E,
			status: u.SENDING,
			metadata: r
		});
		if (!a) return null;
		let o = ie.current;
		return H.current = !0, F(!0), I(null), i && N(""), j((e) => [...e, a]), l?.(a), se(a, o);
	}, [
		M,
		P,
		L,
		T,
		E,
		l,
		se
	]), le = e(async (e) => {
		if (H.current || P) return null;
		let t = e ?? ee?.failedMessageId;
		if (!t) return null;
		let n = ie.current, r = n.findIndex((e) => e.id === t);
		if (r === -1) return null;
		let i = {
			...n[r],
			status: u.SENDING
		}, a = n.slice(0, r);
		return H.current = !0, F(!0), I(null), j((e) => e.map((e) => e.id === t ? i : e)), se(i, a);
	}, [
		P,
		ee,
		se
	]);
	return {
		messages: A,
		inputValue: M,
		setInputValue: N,
		isLoading: P,
		error: ee,
		activeLanguage: L,
		setActiveLanguage: te,
		citizenProfile: ne,
		currentIntent: z,
		conversationState: re,
		aiProvider: W.provider ?? _ ?? "mock",
		sendMessage: ce,
		retryMessage: le,
		resetConversation: oe,
		clearError: ae
	};
}
// src/voice/voiceInputConfig.js
var ct = Object.freeze({
	TEXT: "text",
	WISPR: "wispr",
	NATIVE_MICROPHONE: "native_microphone",
	BHASHINI_ASR: "bhashini_asr"
}), lt = 45e3, ut = 2e4, dt = Object.freeze([{
	code: "hi",
	label: "Hindi (hi)"
}, {
	code: "en",
	label: "English (en)"
}]), ft = Object.freeze({
	productName: "Wispr Flow",
	integrationMode: "external_desktop_dictation",
	supportedPlatforms: [
		"macOS",
		"Windows",
		"iOS",
		"Android 13+"
	],
	unsupportedPlatforms: ["Linux desktop (native app unavailable)"],
	supportedLanguagesNote: "Supports 100+ languages including English, Hindi (हिन्दी), and Hinglish (configurable in Wispr Flow Settings → General → Languages).",
	shortcuts: {
		windows: {
			label: "Windows",
			pushToTalk: "Ctrl + Win (hold)",
			handsFree: "Ctrl + Win + Space"
		},
		mac: {
			label: "macOS",
			pushToTalk: "Fn (hold) or Ctrl + Opt",
			handsFree: "Fn + Space or Ctrl + Opt + Space"
		},
		mobile: {
			label: "iOS / Android",
			pushToTalk: "Switch to the Wispr Flow keyboard mic",
			handsFree: "Tap mic in Wispr Flow keyboard"
		}
	},
	troubleshooting: [
		"Wispr Flow must be installed and signed in on your device (not auto-detected by the browser).",
		"Click inside the BENEFO message box first so dictation inserts text at the cursor.",
		"If the shortcut does not respond, check Settings → General → Shortcuts in Wispr Flow.",
		"For better Hindi or Hinglish accuracy, select Hindi or Hinglish under Settings → General → Languages.",
		"You can edit any dictated text or switch back to keyboard typing at any time before pressing Send."
	]
});
function pt() {
	if (typeof navigator > "u") return "unknown";
	let e = (navigator.userAgent || "").toLowerCase(), t = (navigator.platform || "").toLowerCase();
	return /iphone|ipad|ipod|android/.test(e) ? "mobile" : t.includes("mac") || e.includes("macintosh") ? "mac" : t.includes("win") || e.includes("windows") ? "windows" : t.includes("linux") || e.includes("linux") ? "linux" : "unknown";
}
// src/services/audioRecorderService.js
var mt = [
	"audio/webm;codecs=opus",
	"audio/webm",
	"audio/ogg;codecs=opus",
	"audio/mp4"
];
function ht() {
	return typeof window > "u" || typeof navigator > "u" ? {
		supported: !1,
		reason: "Microphone recording is only available in a browser environment."
	} : !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia != "function" ? {
		supported: !1,
		reason: "Microphone capture requires a secure context (HTTPS or localhost) with MediaDevices support."
	} : typeof MediaRecorder > "u" ? {
		supported: !1,
		reason: "Your browser does not support MediaRecorder audio capture."
	} : {
		supported: !0,
		reason: null
	};
}
function gt() {
	if (typeof MediaRecorder > "u" || typeof MediaRecorder.isTypeSupported != "function") return "";
	for (let e of mt) if (MediaRecorder.isTypeSupported(e)) return e;
	return "";
}
function _t(e = 0) {
	let t = Math.max(0, Math.floor(e / 1e3));
	return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
function vt(e) {
	let t = e && typeof e == "object" ? e.name : "";
	return t === "NotAllowedError" || t === "PermissionDeniedError" ? "Microphone permission was denied. Allow mic access in your browser or continue typing/using Wispr Flow." : t === "NotFoundError" || t === "DevicesNotFoundError" ? "No microphone device was detected. Connect a microphone or continue typing." : t === "NotReadableError" || t === "TrackStartError" ? "Your microphone is currently in use by another application." : t === "SecurityError" ? "Microphone recording requires HTTPS or localhost." : e instanceof Error && e.message ? e.message : "Unable to start microphone recording. You can continue using text chat.";
}
// src/services/asrAdapter.js
var Y = Object.freeze({
	UNCONFIGURED: "unconfigured",
	SUCCESS: "success",
	UNSUPPORTED: "unsupported",
	ERROR: "error"
});
function yt(e) {
	return !e || typeof e != "object" ? null : {
		code: typeof e.code == "string" ? e.code : "ASR_ERROR",
		message: typeof e.message == "string" && e.message.trim() ? e.message : "Speech could not be transcribed.",
		retryable: !!e.retryable
	};
}
function bt(e = {}) {
	let t = Object.values(Y).includes(e.status) ? e.status : Y.ERROR, n = typeof e.transcript == "string" && e.transcript.trim() ? e.transcript.trim() : null, r = e.language ?? e.detectedLanguage ?? null;
	return {
		status: t,
		transcript: n,
		language: r,
		detectedLanguage: r,
		provider: e.provider ?? "unconfigured",
		requestId: e.requestId ?? e.request_id ?? null,
		confidence: typeof e.confidence == "number" ? e.confidence : null,
		notice: typeof e.notice == "string" ? e.notice : "",
		error: yt(e.error)
	};
}
function xt({ provider: e = "unconfigured", transcribeAudio: t = null } = {}) {
	let n = typeof t == "function";
	return {
		provider: e,
		isConfigured: n,
		async transcribe(r, i = {}) {
			if (!r || !r.blob) return bt({
				status: Y.ERROR,
				provider: e,
				transcript: null,
				error: {
					code: "INVALID_AUDIO",
					message: "No recorded audio was captured for transcription.",
					retryable: !0
				}
			});
			if (!n) return bt({
				status: Y.UNCONFIGURED,
				provider: e,
				transcript: null,
				notice: "Audio recorded locally. Real speech-to-text transcription is unconfigured until the backend ASR endpoint is available.",
				error: {
					code: "ASR_UNCONFIGURED",
					message: "Transcription backend is not configured yet. You can play back your recording or type your message.",
					retryable: !1
				}
			});
			try {
				let n = bt({
					provider: e,
					...await t(r, i)
				});
				return n.status === Y.SUCCESS && !n.transcript ? bt({
					status: Y.ERROR,
					provider: n.provider,
					language: n.language,
					requestId: n.requestId,
					transcript: null,
					error: {
						code: "EMPTY_TRANSCRIPT",
						message: "No speech was recognized in the recording. Please try speaking again or type your message.",
						retryable: !0
					}
				}) : n;
			} catch (t) {
				return bt({
					status: Y.ERROR,
					provider: e,
					transcript: null,
					error: {
						code: "ASR_REQUEST_FAILED",
						message: t instanceof Error && t.message ? t.message : "Speech-to-text service could not process the recording.",
						retryable: !0
					}
				});
			}
		}
	};
}
// src/services/bhashiniAdapter.js
var St = "/api/voice/transcribe", Ct = St, wt = Object.freeze(["hi", "en"]);
function Tt(e = "en", t = wt) {
	let n = String(e || "en").trim().toLowerCase();
	if (!n) return "en";
	if (n === "hinglish") return t.includes("hi") ? "hi" : null;
	let [r] = n.split("-");
	return t.includes(r) ? r : null;
}
function Et(e, t = {}) {
	return {
		provider: "bhashini",
		language: Tt(t.language, t.supportedLanguages) ?? String(t.language || "en").trim().toLowerCase(),
		mimeType: e?.mimeType ?? e?.blob?.type ?? "audio/webm",
		durationMs: e?.durationMs ?? 0,
		sizeBytes: e?.blob?.size ?? 0,
		sessionId: t.sessionId ?? null,
		blob: e?.blob ?? null
	};
}
function Dt({ apiBaseUrl: e, endpointPath: t = St, supportedLanguages: n = wt, getAccessToken: r, transport: i = null, enableBackendFetch: a = !1, timeoutMs: o = ut } = {}) {
	let s = typeof i == "function";
	return xt(!s && !(a && e) ? {
		provider: "bhashini",
		transcribeAudio: null
	} : {
		provider: "bhashini",
		async transcribeAudio(a, c = {}) {
			let l = Tt(c.language ?? "en", n);
			if (!l) return {
				status: Y.UNSUPPORTED,
				provider: "bhashini",
				transcript: null,
				error: {
					code: "UNSUPPORTED_LANGUAGE",
					message: "Selected speech recognition language is not supported by the current BHASHINI ASR configuration.",
					retryable: !1
				}
			};
			let u = Et(a, {
				...c,
				language: l,
				supportedLanguages: n
			}), d = c.getAccessToken ?? r, f = typeof d == "function" ? await d() : null, p = f ? { Authorization: `Bearer ${f}` } : {};
			if (s) return bt({
				provider: "bhashini",
				...await i(u, {
					apiBaseUrl: e,
					endpointPath: t,
					headers: p,
					signal: c.signal
				})
			});
			let m = new FormData();
			m.append("audio", u.blob, "recording.webm"), m.append("language", u.language), u.sessionId && m.append("sessionId", u.sessionId);
			let h = new AbortController(), g = !1, _ = o > 0 ? setTimeout(() => {
				g = !0, h.abort();
			}, o) : null, v = c.signal, y = () => h.abort();
			v && (v.aborted ? h.abort() : v.addEventListener("abort", y, { once: !0 }));
			let b = String(e).replace(/\/+$/, ""), x = t.startsWith("/") ? t : `/${t}`;
			try {
				let e = await fetch(`${b}${x}`, {
					method: "POST",
					headers: p,
					body: m,
					signal: h.signal
				}), t = {};
				try {
					t = await e.json();
				} catch {
					t = {};
				}
				if (!e.ok) {
					let n = t?.error;
					return {
						status: Y.ERROR,
						provider: "bhashini",
						transcript: null,
						error: {
							code: n?.code ?? `HTTP_${e.status}`,
							message: n?.message ?? "Speech transcription service is currently unavailable. Please try again or type your message.",
							retryable: typeof n?.retryable == "boolean" ? n.retryable : e.status >= 500 || e.status === 429
						}
					};
				}
				let n = typeof t.transcript == "string" ? t.transcript.trim() : "";
				return n ? {
					status: Y.SUCCESS,
					provider: t.provider ?? "bhashini",
					transcript: n,
					language: t.language ?? u.language,
					requestId: t.requestId ?? null,
					notice: t.notice ?? ""
				} : {
					status: Y.ERROR,
					provider: t.provider ?? "bhashini",
					language: t.language ?? u.language,
					requestId: t.requestId ?? null,
					transcript: null,
					error: {
						code: "EMPTY_TRANSCRIPT",
						message: "No speech was detected in the recording. Please try speaking again or type your message.",
						retryable: !0
					}
				};
			} catch (e) {
				return e && e.name === "AbortError" ? {
					status: Y.ERROR,
					provider: "bhashini",
					transcript: null,
					error: g ? {
						code: "TRANSCRIPTION_TIMEOUT",
						message: "Transcription timed out. Please try again or type your message.",
						retryable: !0
					} : {
						code: "TRANSCRIPTION_CANCELLED",
						message: "Transcription was cancelled.",
						retryable: !0
					}
				} : {
					status: Y.ERROR,
					provider: "bhashini",
					transcript: null,
					error: {
						code: "NETWORK_ERROR",
						message: "Network error while connecting to the transcription service. Check your connection or type your message.",
						retryable: !0
					}
				};
			} finally {
				_ && clearTimeout(_), v && v.removeEventListener("abort", y);
			}
		}
	});
}
// src/hooks/useNativeRecorder.js
var X = Object.freeze({
	IDLE: "idle",
	REQUESTING_PERMISSION: "requesting_permission",
	RECORDING: "recording",
	PROCESSING: "processing",
	TRANSCRIBING: "processing",
	TRANSCRIPT_READY: "transcript_ready",
	RECORDED: "recorded",
	ERROR: "error"
});
function Ot({ language: n = "en", asrLanguage: o, onAsrLanguageChange: s, supportedAsrLanguages: c = dt, maxDurationMs: l = lt, asrTimeoutMs: u = ut, asrAdapter: d = null, asrConfig: f = {}, onTranscript: p, onNotice: m } = {}) {
	let h = r(() => ht(), []), g = r(() => Array.isArray(c) && c.length > 0 ? c : dt, [c]), [_, v] = a(() => {
		let e = g.find((e) => e.code === n);
		return e ? e.code : g[0].code;
	}), y = o ?? _, b = e((e) => {
		typeof s == "function" ? s(e) : v(e);
	}, [s]), x = r(() => d && typeof d.transcribe == "function" ? d : Dt({
		apiBaseUrl: f.apiBaseUrl,
		endpointPath: f.transcriptionEndpoint,
		getAccessToken: f.getAccessToken,
		enableBackendFetch: !!f.enableBackendFetch,
		timeoutMs: u
	}), [
		d,
		f.apiBaseUrl,
		f.transcriptionEndpoint,
		f.getAccessToken,
		f.enableBackendFetch,
		u
	]), [S, C] = a(X.IDLE), [w, T] = a(0), [E, D] = a(null), [O, k] = a(null), [A, j] = a(null), M = i(null), N = i(null), P = i([]), F = i(null), ee = i(0), I = i(null), L = i(!1), te = i(!1), ne = i(null), R = i(!0), z = e(() => {
		F.current &&= (clearInterval(F.current), null);
	}, []), B = e(() => {
		if (N.current) {
			for (let e of N.current.getTracks()) e.stop();
			N.current = null;
		}
	}, []), re = e(() => {
		I.current &&= (URL.revokeObjectURL(I.current), null);
	}, []), V = e(() => {
		ne.current &&= (ne.current.abort(), null);
	}, []);
	t(() => (R.current = !0, () => {
		R.current = !1, z(), V(), M.current && M.current.state !== "inactive" && (L.current = !0, M.current.stop()), B(), re();
	}), [
		z,
		V,
		B,
		re
	]);
	let H = e(async (e, { hitMaxDuration: t = !1 } = {}) => {
		V();
		let n = new AbortController();
		ne.current = n, C(X.PROCESSING);
		let r = await x.transcribe(e, {
			language: y,
			sessionId: f.sessionId ?? null,
			userId: f.userId ?? null,
			getAccessToken: f.getAccessToken,
			signal: n.signal
		});
		if (ne.current === n && (ne.current = null), !R.current || n.signal.aborted) return null;
		if (j(r), r.status === Y.SUCCESS && r.transcript ? (C(X.TRANSCRIPT_READY), p?.(r.transcript, {
			provider: r.provider,
			language: r.language ?? y,
			requestId: r.requestId ?? null,
			durationMs: e.durationMs
		})) : r.status === Y.ERROR ? (C(X.ERROR), k(r.error?.message ?? "Speech could not be transcribed.")) : C(X.RECORDED), t) {
			let e = Math.round(l / 1e3);
			m?.(r.notice ? `Recording stopped at ${e}s limit. ${r.notice}` : `Recording stopped automatically at the ${e}s limit.`);
		} else r.notice ? m?.(r.notice) : r.error?.message && m?.(r.error.message);
		return r;
	}, [
		V,
		x,
		y,
		f.sessionId,
		f.userId,
		f.getAccessToken,
		l,
		p,
		m
	]), ie = e(async () => {
		if (!h.supported) C(X.ERROR), k(h.reason), m?.(h.reason);
		else if (S !== X.REQUESTING_PERMISSION && S !== X.RECORDING && S !== X.PROCESSING) {
			V(), re(), D(null), j(null), k(null), T(0), te.current = !1, C(X.REQUESTING_PERMISSION);
			try {
				let e = await navigator.mediaDevices.getUserMedia({ audio: !0 });
				if (!R.current) {
					for (let t of e.getTracks()) t.stop();
					return;
				}
				N.current = e;
				let t = gt(), n = t ? new MediaRecorder(e, { mimeType: t }) : new MediaRecorder(e);
				P.current = [], L.current = !1, n.ondataavailable = (e) => {
					e.data && e.data.size > 0 && P.current.push(e.data);
				}, n.onerror = (e) => {
					if (z(), B(), !R.current) return;
					let t = vt(e?.error);
					C(X.ERROR), k(t), m?.(t);
				}, n.onstop = async () => {
					if (z(), B(), !R.current) {
						P.current = [];
						return;
					}
					if (L.current) {
						L.current = !1, P.current = [], C(X.IDLE), T(0);
						return;
					}
					let e = Math.max(0, Date.now() - ee.current), r = n.mimeType || t || P.current[0]?.type || "audio/webm", i = new Blob(P.current, { type: r });
					if (P.current = [], i.size === 0) {
						C(X.ERROR);
						let e = "No audio was captured. Please try recording again.";
						k(e), m?.(e);
						return;
					}
					let a = URL.createObjectURL(i);
					I.current = a;
					let o = {
						blob: i,
						url: a,
						mimeType: r,
						sizeBytes: i.size,
						durationMs: e
					};
					T(e), D(o), await H(o, { hitMaxDuration: te.current });
				}, M.current = n, ee.current = Date.now(), n.start(250), C(X.RECORDING), F.current = setInterval(() => {
					let e = Date.now() - ee.current;
					T(e), l > 0 && e >= l && (te.current = !0, z(), M.current && M.current.state !== "inactive" && M.current.stop());
				}, 200);
			} catch (e) {
				if (z(), B(), !R.current) return;
				let t = vt(e);
				C(X.ERROR), k(t), m?.(t);
			}
		}
	}, [
		h,
		S,
		V,
		re,
		z,
		B,
		H,
		l,
		m
	]), U = e(() => {
		let e = M.current;
		e && e.state !== "inactive" && e.stop();
	}, []), W = e(() => {
		z(), V();
		let e = M.current;
		e && e.state !== "inactive" ? (L.current = !0, e.stop()) : B(), re(), D(null), j(null), k(null), T(0), C(X.IDLE);
	}, [
		z,
		V,
		B,
		re
	]), ae = e(() => {
		(S === X.REQUESTING_PERMISSION || S === X.RECORDING || S === X.PROCESSING) && W();
	}, [S, W]), oe = e(async () => !E || S === X.PROCESSING ? null : (k(null), H(E)), [
		E,
		S,
		H
	]);
	return {
		isSupported: h.supported,
		unsupportedReason: h.reason,
		recorderState: S,
		isRecording: S === X.RECORDING,
		isRequestingPermission: S === X.REQUESTING_PERMISSION,
		isProcessing: S === X.PROCESSING,
		isTranscribing: S === X.PROCESSING,
		isTranscriptReady: S === X.TRANSCRIPT_READY,
		durationMs: w,
		maxDurationMs: l,
		asrLanguage: y,
		setAsrLanguage: b,
		supportedAsrLanguages: g,
		recordedAudio: E,
		recorderError: O,
		asrResult: A,
		asrProvider: x.provider,
		isAsrConfigured: x.isConfigured,
		startRecording: ie,
		stopRecording: U,
		cancelRecording: W,
		discardRecording: W,
		cleanupActiveCapture: ae,
		retryTranscription: oe
	};
}
// src/hooks/useVoiceInput.js
function kt({ language: t = "en", asrLanguage: n, onAsrLanguageChange: r, supportedAsrLanguages: i, maxDurationMs: o, asrTimeoutMs: s, asrAdapter: l = null, asrConfig: u = {}, onTranscript: d, onNotice: f } = {}) {
	let [p, m] = a(!1), h = Ot({
		language: t,
		asrLanguage: n,
		onAsrLanguageChange: r,
		supportedAsrLanguages: i,
		maxDurationMs: o,
		asrTimeoutMs: s,
		asrAdapter: l,
		asrConfig: u,
		onTranscript: (e, t) => {
			d?.(e, c.NATIVE_MICROPHONE, t);
		},
		onNotice: f
	}), g = e(() => {
		m(!0);
	}, []), _ = e(() => {
		m(!1);
	}, []), v = e(() => {
		m((e) => !e);
	}, []), y = e((e, n = {}) => {
		typeof e == "string" && e.trim() && d?.(e, c.WISPR, {
			language: t,
			...n
		});
	}, [t, d]);
	return {
		isListening: h.isRecording,
		isVoiceGuideOpen: p,
		recorder: h,
		openVoiceGuide: g,
		closeVoiceGuide: _,
		handleVoiceTrigger: v,
		submitWisprTranscript: y
	};
}
// src/services/bhashiniTtsAdapter.js
var At = "/api/voice/synthesize", jt = 2e4, Mt = Object.freeze(["hi", "en"]), Z = Object.freeze({
	UNCONFIGURED: "unconfigured",
	SUCCESS: "success",
	UNSUPPORTED: "unsupported",
	ERROR: "error"
});
function Nt(e = "hi", t = Mt) {
	let n = String(e || "hi").trim().toLowerCase();
	if (!n) return t.includes("hi") ? "hi" : t[0] ?? null;
	if (n === "hinglish") return t.includes("hi") ? "hi" : null;
	let [r] = n.split("-");
	return t.includes(r) ? r : null;
}
function Pt(e, t = "audio/mpeg") {
	try {
		let n = e.replace(/^data:[^;]+;base64,/, ""), r = atob(n), i = new Uint8Array(r.length);
		for (let e = 0; e < r.length; e += 1) i[e] = r.charCodeAt(e);
		return new Blob([i], { type: t });
	} catch {
		return null;
	}
}
function Ft(e, t = "audio/mpeg") {
	if (!e) return null;
	if (typeof Blob < "u" && e instanceof Blob) return e.size === 0 || typeof URL?.createObjectURL != "function" ? null : {
		audioUrl: URL.createObjectURL(e),
		isObjectUrl: !0,
		mimeType: e.type || t
	};
	if (typeof e != "string" || !e.trim()) return null;
	let n = e.trim();
	if (n.startsWith("blob:") || n.startsWith("https://") || n.startsWith("http://")) return {
		audioUrl: n,
		isObjectUrl: !1,
		mimeType: t
	};
	if (n.startsWith("data:audio/")) return {
		audioUrl: n,
		isObjectUrl: !1,
		mimeType: n.slice(5, n.indexOf(";")) || t
	};
	if (/^[A-Za-z0-9+/=\s]+$/.test(n) && typeof URL?.createObjectURL == "function") {
		let e = Pt(n, t);
		if (e && e.size > 0) return {
			audioUrl: URL.createObjectURL(e),
			isObjectUrl: !0,
			mimeType: t
		};
	}
	return null;
}
function It(e) {
	return !e || typeof e != "object" ? null : {
		code: typeof e.code == "string" ? e.code : "TTS_ERROR",
		message: typeof e.message == "string" && e.message.trim() ? e.message : "Unable to generate spoken audio right now.",
		retryable: !!e.retryable
	};
}
function Q(e = {}, t = {}) {
	return {
		status: Object.values(Z).includes(e.status) ? e.status : Z.ERROR,
		audioUrl: typeof e.audioUrl == "string" && e.audioUrl.trim() ? e.audioUrl : null,
		isObjectUrl: !!e.isObjectUrl,
		mimeType: e.mimeType ?? t.mimeType ?? "audio/mpeg",
		language: e.language ?? t.language ?? "hi",
		provider: e.provider ?? t.provider ?? "bhashini",
		requestId: e.requestId ?? e.request_id ?? null,
		notice: typeof e.notice == "string" ? e.notice : "",
		error: It(e.error)
	};
}
function Lt({ apiBaseUrl: e, endpointPath: t = At, supportedLanguages: n = Mt, defaultMimeType: r = "audio/mpeg", getAccessToken: i, transport: a = null, enableBackendTts: o = !1, timeoutMs: s = jt } = {}) {
	let c = typeof a == "function", l = !!(o && e);
	return {
		provider: "bhashini",
		isConfigured: c || l,
		async synthesize({ text: o, language: u = "hi", sessionId: d = null } = {}, f = {}) {
			let p = typeof o == "string" ? o.trim() : "";
			if (!p) return Q({
				status: Z.ERROR,
				language: u,
				error: {
					code: "EMPTY_TTS_TEXT",
					message: "No assistant text was provided for speech synthesis.",
					retryable: !1
				}
			});
			let m = Nt(u, n);
			if (!m) return Q({
				status: Z.UNSUPPORTED,
				language: u,
				error: {
					code: "UNSUPPORTED_TTS_LANGUAGE",
					message: "Selected spoken output language is not supported by the current TTS configuration.",
					retryable: !1
				}
			});
			if (!c && !l) return Q({
				status: Z.UNCONFIGURED,
				language: m,
				notice: "Spoken audio generation is unconfigured until the backend TTS endpoint is available.",
				error: {
					code: "TTS_UNCONFIGURED",
					message: "Text-to-speech backend is not configured yet. Text replies remain fully functional.",
					retryable: !1
				}
			});
			let h = f.getAccessToken ?? i, g = typeof h == "function" ? await h() : null, _ = {
				"Content-Type": "application/json",
				...g ? { Authorization: `Bearer ${g}` } : {}
			}, v = {
				text: p,
				language: m,
				sessionId: d
			};
			if (c) try {
				let n = await a(v, {
					apiBaseUrl: e,
					endpointPath: t,
					headers: _,
					signal: f.signal
				});
				if (n?.error) return Q({
					status: Z.ERROR,
					language: m,
					error: n.error
				}, { language: m });
				let i = Ft(n?.audioUrl ?? n?.audio ?? n?.blob, n?.mimeType ?? r);
				return Q(i ? {
					status: Z.SUCCESS,
					audioUrl: i.audioUrl,
					isObjectUrl: i.isObjectUrl,
					mimeType: i.mimeType,
					language: n?.language ?? m,
					provider: n?.provider ?? "bhashini",
					requestId: n?.requestId ?? null
				} : {
					status: Z.ERROR,
					language: m,
					error: {
						code: "INVALID_AUDIO_RESPONSE",
						message: "Speech synthesis returned an invalid or empty audio response.",
						retryable: !0
					}
				});
			} catch (e) {
				return Q({
					status: Z.ERROR,
					language: m,
					error: {
						code: e && e.name === "AbortError" ? "TTS_CANCELLED" : "TTS_REQUEST_FAILED",
						message: e instanceof Error && e.message ? e.message : "Unable to synthesize speech.",
						retryable: !0
					}
				});
			}
			let y = new AbortController(), b = !1, x = s > 0 ? setTimeout(() => {
				b = !0, y.abort();
			}, s) : null, S = f.signal, C = () => y.abort();
			S && (S.aborted ? y.abort() : S.addEventListener("abort", C, { once: !0 }));
			let w = String(e).replace(/\/+$/, ""), T = t.startsWith("/") ? t : `/${t}`;
			try {
				let e = await fetch(`${w}${T}`, {
					method: "POST",
					headers: _,
					body: JSON.stringify(v),
					signal: y.signal
				}), t = e.headers?.get?.("content-type") || "";
				if (!e.ok) {
					let t = {};
					try {
						t = await e.json();
					} catch {
						t = {};
					}
					let n = t?.error;
					return Q({
						status: Z.ERROR,
						language: m,
						error: {
							code: n?.code ?? `HTTP_${e.status}`,
							message: n?.message ?? "Speech synthesis service is currently unavailable.",
							retryable: typeof n?.retryable == "boolean" ? n.retryable : e.status >= 500 || e.status === 429
						}
					});
				}
				if (t.startsWith("audio/") || t.includes("octet-stream")) {
					let n = Ft(await e.blob(), t.split(";")[0] || r);
					return Q(n ? {
						status: Z.SUCCESS,
						audioUrl: n.audioUrl,
						isObjectUrl: n.isObjectUrl,
						mimeType: n.mimeType,
						language: m,
						provider: "bhashini",
						requestId: e.headers?.get?.("x-request-id") ?? null
					} : {
						status: Z.ERROR,
						language: m,
						error: {
							code: "INVALID_AUDIO_RESPONSE",
							message: "Received an empty audio stream from speech synthesis.",
							retryable: !0
						}
					});
				}
				let n = {};
				try {
					n = await e.json();
				} catch {
					return Q({
						status: Z.ERROR,
						language: m,
						error: {
							code: "INVALID_AUDIO_RESPONSE",
							message: "Speech synthesis returned an unreadable response.",
							retryable: !0
						}
					});
				}
				if (n?.error) return Q({
					status: Z.ERROR,
					language: m,
					error: n.error
				});
				let i = Ft(n.audio ?? n.audioUrl, n.mimeType ?? r);
				return Q(i ? {
					status: Z.SUCCESS,
					audioUrl: i.audioUrl,
					isObjectUrl: i.isObjectUrl,
					mimeType: i.mimeType,
					language: n.language ?? m,
					provider: n.provider ?? "bhashini",
					requestId: n.requestId ?? null
				} : {
					status: Z.ERROR,
					language: m,
					error: {
						code: "INVALID_AUDIO_RESPONSE",
						message: "Speech synthesis response did not include playable audio.",
						retryable: !0
					}
				});
			} catch (e) {
				return e && e.name === "AbortError" ? Q({
					status: Z.ERROR,
					language: m,
					error: b ? {
						code: "TTS_TIMEOUT",
						message: "Speech synthesis timed out. Please try again.",
						retryable: !0
					} : {
						code: "TTS_CANCELLED",
						message: "Speech synthesis was cancelled.",
						retryable: !0
					}
				}) : Q({
					status: Z.ERROR,
					language: m,
					error: {
						code: "NETWORK_ERROR",
						message: "Network error while connecting to the speech synthesis service.",
						retryable: !0
					}
				});
			} finally {
				x && clearTimeout(x), S && S.removeEventListener("abort", C);
			}
		}
	};
}
// src/hooks/useVoiceSettings.js
function Rt({ initialLanguage: t = "en", initialAsrLanguage: n, initialTtsLanguage: i, supportedAsrLanguages: o = dt, supportedTtsLanguages: s = dt, voiceResponseConfig: c = {}, onDisableVoiceResponses: l } = {}) {
	let u = r(() => Array.isArray(o) && o.length > 0 ? o : dt, [o]), d = r(() => Array.isArray(s) && s.length > 0 ? s : dt, [s]), [f, p] = a(!!c?.voiceResponseEnabled), [m, h] = a(!!(c?.voiceResponseEnabled && c?.autoPlay)), [g, _] = a(() => Tt(n ?? t, u.map((e) => e.code)) ?? u[0].code), [v, y] = a(() => Nt(i ?? c?.defaultLanguage ?? t, d.map((e) => e.code)) ?? d[0].code);
	return {
		voiceResponseEnabled: f,
		autoPlay: m,
		asrLanguage: g,
		ttsLanguage: v,
		supportedAsrLanguages: u,
		supportedTtsLanguages: d,
		setVoiceResponseEnabled: e((e) => {
			let t = !!e;
			p(t), t || (h(!1), l?.());
		}, [l]),
		setAutoPlay: h,
		setAsrLanguage: _,
		setTtsLanguage: y
	};
}
// src/services/audioPlaybackService.js
var $ = Object.freeze({
	IDLE: "idle",
	LOADING: "loading",
	PLAYING: "playing",
	PAUSED: "paused",
	STOPPED: "stopped",
	ERROR: "error"
});
function zt() {
	let e = null, t = null, n = null;
	function r() {
		n &&= (n(), null);
	}
	function i() {
		if (r(), e) {
			try {
				e.pause(), e.currentTime = 0;
			} catch {}
			e = null;
		}
		let n = t;
		return t = null, n;
	}
	async function a({ messageId: a, audioUrl: o, onStateChange: s, onEnded: c, onError: l }) {
		if (!o || typeof Audio > "u") return s?.($.ERROR, a), l?.("Audio playback is unavailable in this browser environment.", a), !1;
		i();
		let u = new Audio(o);
		e = u, t = a;
		let d = () => {
			e === u && (r(), e = null, t = null, s?.($.STOPPED, a), c?.(a));
		}, f = () => {
			e === u && (r(), e = null, t = null, s?.($.ERROR, a), l?.("Unable to play the synthesized audio.", a));
		};
		u.addEventListener?.("ended", d), u.addEventListener?.("error", f), n = () => {
			u.removeEventListener?.("ended", d), u.removeEventListener?.("error", f);
		};
		try {
			return s?.($.LOADING, a), await u.play(), e === u && s?.($.PLAYING, a), !0;
		} catch (n) {
			if (e !== u) return !1;
			r(), e = null, t = null;
			let i = n && typeof n == "object" && n.name === "NotAllowedError" ? "Browser blocked automatic audio playback. Click Play to listen." : "Unable to play the audio response.";
			return s?.($.ERROR, a), l?.(i, a), !1;
		}
	}
	function o() {
		if (!e || !t) return null;
		try {
			return e.pause(), t;
		} catch {
			return null;
		}
	}
	async function s() {
		if (!e || !t) return !1;
		try {
			return await e.play(), !0;
		} catch {
			return !1;
		}
	}
	return {
		getActiveMessageId: () => t,
		play: a,
		pause: o,
		resume: s,
		stop: i,
		destroy: i
	};
}
// src/hooks/useAudioPlayback.js
var Bt = Object.freeze({
	IDLE: "idle",
	GENERATING: "generating",
	READY: "ready",
	UNAVAILABLE: "unavailable",
	ERROR: "error"
});
function Vt({ voiceResponseEnabled: n = !1, autoPlay: o = !1, ttsLanguage: s = "hi", ttsAdapter: c = null, ttsConfig: l = {} } = {}) {
	let u = r(() => c && typeof c.synthesize == "function" ? c : Lt({
		apiBaseUrl: l.apiBaseUrl,
		endpointPath: l.ttsEndpoint,
		getAccessToken: l.getAccessToken,
		enableBackendTts: !!l.enableBackendTts,
		timeoutMs: l.ttsTimeoutMs,
		supportedLanguages: l.supportedTtsLanguages
	}), [
		c,
		l.apiBaseUrl,
		l.ttsEndpoint,
		l.getAccessToken,
		l.enableBackendTts,
		l.ttsTimeoutMs,
		l.supportedTtsLanguages
	]), d = r(() => zt(), []), [f, p] = a({}), [m, h] = a(null), [g, _] = a($.IDLE), [v, y] = a({}), b = i(/* @__PURE__ */ new Map()), x = i(f), S = i(0), C = i(!0);
	t(() => {
		x.current = f;
	}, [f]);
	let w = e(() => {
		for (let e of b.current.values()) e.abort();
		b.current.clear();
	}, []), T = e(() => {
		if (typeof URL?.revokeObjectURL == "function") for (let e of Object.values(x.current)) e?.isObjectUrl && e?.audioUrl && URL.revokeObjectURL(e.audioUrl);
	}, []);
	t(() => (C.current = !0, () => {
		C.current = !1, S.current += 1, w(), d.destroy(), T();
	}), [
		d,
		w,
		T
	]);
	let E = e(() => {
		let e = d.stop();
		e ? (h(e), _($.STOPPED)) : (h(null), _($.IDLE));
	}, [d]), D = e(async (e, t) => {
		y((t) => {
			if (!t[e]) return t;
			let n = { ...t };
			return delete n[e], n;
		}), h(e), await d.play({
			messageId: e,
			audioUrl: t,
			onStateChange: (e, t) => {
				C.current && (h(($.STOPPED, t)), _(e));
			},
			onError: (e, t) => {
				C.current && y((n) => ({
					...n,
					[t]: e
				}));
			}
		});
	}, [d]), O = e(async (e, { shouldAutoPlay: t = !1, forceRetry: n = !1 } = {}) => {
		if (!e?.id || !e?.content) return null;
		let r = e.id, i = x.current[r];
		if (!n && (i?.state === Bt.GENERATING || i?.state === Bt.READY)) return t && i?.audioUrl && await D(r, i.audioUrl), i;
		if (b.current.has(r)) return null;
		let a = S.current, o = new AbortController();
		b.current.set(r, o), p((e) => ({
			...e,
			[r]: {
				state: Bt.GENERATING,
				audioUrl: null,
				isObjectUrl: !1,
				language: s,
				error: null
			}
		}));
		let c = Nt(s || e.language || "hi") ?? "hi", d;
		try {
			d = await u.synthesize({
				text: e.content,
				language: c,
				sessionId: l.sessionId ?? null
			}, {
				getAccessToken: l.getAccessToken,
				signal: o.signal
			});
		} catch (e) {
			d = {
				status: Z.ERROR,
				language: c,
				error: {
					code: "TTS_REQUEST_FAILED",
					message: e instanceof Error && e.message ? e.message : "Unable to synthesize speech right now.",
					retryable: !0
				}
			};
		}
		if (b.current.delete(r), !C.current || o.signal.aborted || a !== S.current) return d?.isObjectUrl && d?.audioUrl && typeof URL?.revokeObjectURL == "function" && URL.revokeObjectURL(d.audioUrl), null;
		if (d.status === Z.SUCCESS && d.audioUrl) {
			let e = {
				state: Bt.READY,
				audioUrl: d.audioUrl,
				isObjectUrl: d.isObjectUrl,
				mimeType: d.mimeType,
				language: d.language,
				provider: d.provider,
				requestId: d.requestId,
				error: null
			};
			return p((t) => ({
				...t,
				[r]: e
			})), t && await D(r, d.audioUrl), e;
		}
		let f = {
			state: d.status === Z.UNCONFIGURED || d.status === Z.UNSUPPORTED ? Bt.UNAVAILABLE : Bt.ERROR,
			audioUrl: null,
			isObjectUrl: !1,
			language: d.language,
			error: d.error,
			notice: d.notice
		};
		return p((e) => ({
			...e,
			[r]: f
		})), f;
	}, [
		s,
		u,
		l.sessionId,
		l.getAccessToken,
		D
	]), k = e((e) => {
		n && e?.id && O(e, { shouldAutoPlay: o });
	}, [
		n,
		o,
		O
	]), A = e(async (e) => {
		if (!e?.id) return;
		let t = x.current[e.id];
		t?.state === Bt.READY && t.audioUrl ? await D(e.id, t.audioUrl) : await O(e, {
			shouldAutoPlay: !0,
			forceRetry: t?.state === Bt.ERROR
		});
	}, [D, O]), j = e(() => {
		let e = d.pause();
		e && (h(e), _($.PAUSED));
	}, [d]), M = e(async () => {
		await d.resume() && _($.PLAYING);
	}, [d]), N = e(async (e) => {
		if (!e?.id) return;
		let t = x.current[e.id];
		t?.audioUrl ? await D(e.id, t.audioUrl) : await A(e);
	}, [D, A]), P = e(() => {
		S.current += 1, w(), d.stop(), h(null), _($.IDLE);
	}, [w, d]), F = e(() => {
		S.current += 1, w(), d.stop(), T(), p({}), y({}), h(null), _($.IDLE);
	}, [
		w,
		d,
		T
	]);
	return {
		isTtsConfigured: u.isConfigured,
		ttsProvider: u.provider,
		audioByMessageId: f,
		activeMessageId: m,
		playbackState: g,
		playbackErrorByMessageId: v,
		handleAssistantMessageCreated: k,
		playMessage: A,
		pausePlayback: j,
		resumePlayback: M,
		stopPlayback: E,
		replayMessage: N,
		interruptAllAudio: P,
		resetAudioResources: F
	};
}
// src/hooks/useChatWidget.js
function Ht({ defaultOpen: n = !1, autoSendVoiceTranscript: r = !1, inlineDictation: o = !1, onOpen: s, onClose: l, onOpenChange: u, onMessageSent: d, onProfileUpdate: f, config: p = {}, services: m = null } = {}) {
	let [h, g] = a(n), [_, v] = a(""), [y, b] = a(!1), [x, S] = a(""), C = i(null), w = i(null), T = i(null), E = i(""), D = i(""), O = Rt({
		initialLanguage: p.initialLanguage ?? "en",
		initialAsrLanguage: p.initialAsrLanguage,
		initialTtsLanguage: p.initialTtsLanguage,
		supportedAsrLanguages: p.supportedAsrLanguages,
		supportedTtsLanguages: p.supportedTtsLanguages,
		voiceResponseConfig: p.voiceResponseConfig,
		onDisableVoiceResponses: () => {
			w.current?.();
		}
	}), k = Vt({
		voiceResponseEnabled: O.voiceResponseEnabled,
		autoPlay: O.autoPlay,
		ttsLanguage: O.ttsLanguage,
		ttsAdapter: m?.tts ?? null,
		ttsConfig: {
			apiBaseUrl: p.apiBaseUrl,
			ttsEndpoint: p.ttsEndpoint,
			enableBackendTts: !!p.enableBackendTts,
			ttsTimeoutMs: p.ttsTimeoutMs,
			supportedTtsLanguages: O.supportedTtsLanguages.map((e) => e.code),
			sessionId: p.sessionId,
			getAccessToken: p.getAccessToken
		}
	});
	t(() => {
		w.current = k.interruptAllAudio;
	}, [k.interruptAllAudio]);
	let { messages: A, inputValue: j, setInputValue: M, isLoading: N, error: P, activeLanguage: F, setActiveLanguage: ee, citizenProfile: I, currentIntent: L, conversationState: te, aiProvider: ne, sendMessage: R, retryMessage: z, resetConversation: B, clearError: re } = st({
		config: p,
		conversationService: m?.conversation ?? null,
		phase7Services: m ? {
			citizenProfile: m.citizenProfile,
			schemeSearch: m.schemeSearch,
			schemeDetails: m.schemeDetails,
			eligibility: m.eligibility,
			documentInfo: m.documentInfo
		} : null,
		onMessageSent: d,
		onAssistantMessage: k.handleAssistantMessageCreated,
		onProfileUpdate: f,
		onNotice: v
	}), V = e((e, t, n) => {
		r ? R(e, {
			inputType: t ?? c.VOICE,
			metadata: n,
			clearInput: !1
		}) : (C.current = {
			inputType: t ?? c.VOICE,
			metadata: n
		}, M((t) => {
			let n = typeof t == "string" ? t.trim() : "";
			return n ? `${n} ${e}` : e;
		}));
	}, [
		r,
		R,
		M
	]), { isListening: H, isVoiceGuideOpen: ie, recorder: U, openVoiceGuide: W, closeVoiceGuide: ae, handleVoiceTrigger: oe, submitWisprTranscript: se } = kt({
		language: O.asrLanguage,
		asrLanguage: O.asrLanguage,
		onAsrLanguageChange: O.setAsrLanguage,
		supportedAsrLanguages: O.supportedAsrLanguages,
		maxDurationMs: p.maxRecordingDurationMs,
		asrTimeoutMs: p.asrTimeoutMs,
		asrAdapter: m?.asr ?? m?.bhashini ?? null,
		asrConfig: {
			apiBaseUrl: p.apiBaseUrl,
			transcriptionEndpoint: p.transcriptionEndpoint,
			sessionId: p.sessionId,
			userId: p.userId,
			getAccessToken: p.getAccessToken,
			enableBackendFetch: !!p.enableBackendAsr
		},
		onTranscript: V,
		onNotice: v
	}), { cleanupActiveCapture: ce, startRecording: le, stopRecording: ue, cancelRecording: de } = U, { interruptAllAudio: fe, resetAudioResources: pe } = k, me = e(() => {
		if (T.current) {
			try {
				T.current.onresult = null, T.current.onerror = null, T.current.onend = null, T.current.stop();
			} catch {}
			T.current = null;
		}
	}, []), he = e(() => {
		me(), de?.(), E.current = "", D.current = "", S(""), b(!1);
	}, [me, de]), G = e(() => {
		v(""), fe?.(), E.current = "", D.current = "", S("");
		let e = typeof window < "u" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
		if (e) try {
			let t = new e();
			t.continuous = !0, t.interimResults = !0, t.lang = O.asrLanguage === "hi" ? "hi-IN" : "en-IN", t.onresult = (e) => {
				let t = "", n = "";
				for (let r = 0; r < e.results.length; r += 1) {
					let i = e.results[r][0]?.transcript || "";
					e.results[r].isFinal ? t += `${i} ` : n += i;
				}
				let r = `${t}${n}`.trim();
				E.current = t.trim(), D.current = r, S(r);
			}, t.onerror = (e) => {
				(e?.error === "not-allowed" || e?.error === "service-not-allowed") && (v("Microphone permission was denied. Please allow mic access or type your message."), he());
			}, t.onend = () => {
				T.current = null;
			}, T.current = t, t.start(), b(!0);
			return;
		} catch {}
		b(!0), le?.();
	}, [
		fe,
		O.asrLanguage,
		he,
		le
	]), ge = e(async () => {
		let e = !!T.current;
		me();
		let t = (D.current || E.current || "").trim();
		E.current = "", D.current = "", S(""), b(!1), !e && !t ? await ue?.() : t && (C.current = {
			inputType: c.VOICE,
			metadata: { dictationMode: "inline" }
		}, M((e) => {
			let n = typeof e == "string" ? e.trim() : "";
			return n ? `${n} ${t}` : t;
		}));
	}, [
		me,
		ue,
		M
	]);
	t(() => {
		h || (me(), ce?.(), fe?.());
	}, [
		h,
		me,
		ce,
		fe
	]);
	let _e = e(() => {
		pe(), B();
	}, [pe, B]), K = e((e) => {
		g((t) => {
			let n = typeof e == "function" ? e(t) : e;
			return n !== t && (u?.(n), n ? s?.() : (he(), l?.())), n;
		});
	}, [
		s,
		l,
		u,
		he
	]), q = e(() => {
		K(!0);
	}, [K]), ve = e(() => {
		K(!1);
	}, [K]), ye = e(() => {
		K((e) => !e);
	}, [K]), be = e((e) => {
		e.trim() || (C.current = null), M(e), _ && v("");
	}, [M, _]), xe = e(() => {
		if (!j.trim()) return v("Please enter a message before sending."), null;
		let e = C.current;
		return C.current = null, R(j, {
			inputType: e?.inputType ?? c.TEXT,
			metadata: e?.metadata ?? {}
		});
	}, [j, R]);
	return {
		isOpen: h,
		inputValue: j,
		messages: A,
		isLoading: N,
		error: P,
		uiNotice: _,
		activeLanguage: F,
		citizenProfile: I,
		currentIntent: L,
		conversationState: te,
		aiProvider: ne,
		isListening: H,
		isDictating: y,
		dictationText: x,
		isVoiceGuideOpen: ie,
		recorder: U,
		voiceSettings: O,
		audioPlayback: k,
		setActiveLanguage: ee,
		openChat: q,
		closeChat: ve,
		toggleChat: ye,
		openVoiceGuide: W,
		closeVoiceGuide: ae,
		handleInputChange: be,
		handlePromptSelect: e((e) => N ? null : (C.current = null, R(e, {
			inputType: c.SUGGESTED_PROMPT,
			clearInput: !1
		})), [N, R]),
		handleSendMessage: xe,
		handleRetryMessage: z,
		resetConversation: _e,
		clearError: re,
		handleMicClick: o ? G : oe,
		confirmDictation: ge,
		cancelDictation: he,
		sendMessage: R,
		submitWisprTranscript: se
	};
}
// src/assets/benefo-launcher.jpg
var Ut = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAP/BAADASIAAhEBAxEB/8QAHQAAAQUBAQEBAAAAAAAAAAAAAAECAwQFBgcICf/EAF8QAAEDAwMCAgUHCAMJDAgFBQEAAhEDBCEFEjEGQSJRBxMyYXEUNnWBkbPRCBUjQlSTocEWM7FFUlViZYOj4fAJFyQmQ3KCkqKy0vElNDU3Y3N0wkRTV2SFlRhWlMP/xAAcAQACAwEBAQEAAAAAAAAAAAAAAgEDBAUGBwj/xABDEQACAgEDAgMFBAgEBQQCAwAAAQIRAwQhMQUSE0FRBiIyYXEHNHKBFCNCkaGx0eEXJFJTFjM1YpIVQ7LBovAl4vH/2gAMAwEAAhEDEQA/APHuvLvWW9VaxeUNTvAPzldN2C4Mf1rveuabrmtvJe/VbwOJkj5Q6QftW11NfupdX67RqtDmDU7rB/8AmuWLqVk1rDXtzh53EL9i6SEYYoKvI+hdnuomZr2rSG/nS+kf/uD+KnbrmszjVL367g/isOluLTu8JacqdriIzK3qMHHYU2RrmrnB1a8Ef/Hd+Ku2+u6lcsDLvVrxu0foy2u7H8Vz24+YT21XN4Kbsg0FWaNfUtctapc7Vbwtccbbhx/mpG67qoiNVu3A9jWP4qKg9lRgo1oJcMFUa1J1m8MIJEzKeCg3TI7EbA1rUniDqN4PhWP4q9Z9QalTperq6lekHH9a78VzjKmZB5yrVJ5cFo8KEtmh1sqNo3+rU3etbqd2WnJHr3fiprfW9WL99PULogcg1j+KzLa+cCKLwCDiU65outor0XbgeQrIY4N9jigs6ajruo1AQL663d5rH8VJc3uo3dFoGo3jXDyrOj+1c3b3D3NDwYJ7StW0rGnALwZyZS5dLjg+5RRU8d7E7Ne1G2ItrnULoDiW1nH+aytV/PFAG8tdTvXNJmBcEn+1aV7Z07lm4CD5hUbe4FE/J7loc2SPEqXpoz4STEcXHYwXatq4eD+dLzd3Hyh34qRus6u0Z1a9HxrO/FP1nSfUD5Xbg7ZmBwsgVH1KZL5Dh2Wfsgm7W4RdGo3WtakE6peR/wDOd+Kl/Pes7capd/vnfisplUbQ3yUoqg4BUpYwaTNSlq2sTJ1S7/fu/FTu1fVjAOqXke6s78VktqERCl9bEAkSVPZF8RQjgjrOnOs9X0uuWG+un0iOTVM/2r0zTeo6+qWtO4p39wTUBlpq5B+1eE03OB3Nct7pzqa60u5ax1QFm4QD5QAsOp0GPL78VucnqXToamHdHk9hN/fnHym5/eH8UfLr7vdXB/zp/FZ9pd/LLVtxTcHFwBMH3qyX8QuX4EVs4o8RkxyxS7J+RP8ALr39quB/nXfilGoXox8quf3h/FViSRBSidyjwcfoKWfzjfyP+G3I/wA4fxQdQvePllwP86fxVY8ofnhHgY35Crkm+X3w4vrj96fxQNQv/wBtuP3p/FVkI8DGvIbuotfnC+/bbj96fxSHUL/9tuP3p/FVkI8DH6B3sn+X3/7ZcfvP9aPl9/3u7j95/rUCEeDj9Asn+W3va7uP3n+tHy6+/bLj96fxUCWJR4MPQCb5dfft1wP86fxR+cL39ruD/nD+KruEFIjwYehZF7UWfzhf/t1z+8P4o/OF/wDt1z+8P4qshHgw9CSz+cL/APbrn94fxR+cL/8Abrn94fxVZCPBh6AWfzjf/t1z+8P4pPzjf/ttz+8P4qvBieyEeDi80BZ/OF7+13H7w/imi+vQZN5c/vT+KgQjwcfoBZ/ON5+23X7x34o/ON92vrn94fxVZCPBxeSAs/nC/wD265/eH8UfnG//AG65/ef61WAlLsKPBx+g0VbJhfXu4H5bdc//AJp/FSu1G/Ize3B/zp/FVIIKVK8OP0LFceCf84Xv7Vc/vP8AWj84Xv7Vc/vP9agQjwIehPeyx+cL/te3Q/zp/FJ+cr//AAhc/vXfioExwMyj9Gx+gWiz+cL79quf3h/FN/ON7vze3X7w/ioA4kx5pHNO6SE60+L0C0TnUb2cX1z9dU/ik/OF+eL2uf8AOn8VXIB7IAA4UvDiW6QrlaosfL9Q/a6370/ij5fqH7XW/en8VAhL4eP/AEik/wAv1D9rrfvT+KPl+oftdb96fxUCEeHj/wBIEx1C+HtXlx9VU/imnULwuB+W3Q/zp/FROAPKTaxMsGNq6Jpk/wAvv/1b+6j/AOa78UfL9R/b7r9478VXkjDeEbnqP0fH6Fi4LHy/Uf2+6/eO/FKL/UJ/9euT8ajvxVbc9ALyj9Hx+gFr5fqH7ZcfvT+KQ6hqA/8AxtwP86fxVfx+5BnadyFgxrlBZP8AnG//AG64/eu/FJ+cb/8Ab7n9678VWQpeHF6AWfzjf/t91+9d+KPzjf8A7fdfvXfiqyEvg4fQCz+cb/8Ab7r9678UfnG//b7r9678VWQjwcPoBZ/ON/8At91+9d+KPzjf/t91+9P4qshHg4vQCz+ctQ/brn96fxR+ctQ/brn96fxVZClYcd7oeyz+ctQ/brn96fxR+cb/APbrn94fxVZCl4cXkho8ln843/7dc/vD+KPzjff4Quf3rvxVZCXwcfoKuSz+cb7/AAhc/vXfimvv79w/9euD8arvxUCQ8FMsOLzRLJfzhfji+uPqqn8UfnK//b7n96fxVdqa3+anwcfoQWjfXvJvLn96fxSfnPUP226/ef61FU9kqNHgw9A4LX5xv/265/en8Uo1G/8A2+5/en8VUQjwsXoL3lg6hfz/AOvXX75w/sKPzhqH7bcn/PO/FQEEJEeDi8kSpORP+cL/APbrr98fxSjUNQJgX11++d+KryEtPDijwcfmixlh1/qIH/tC5Pu9afxSN1HUB/8Aj7kf50/yKgIMlEQlePEv2SUTu1G+J/8AXbl3+dd+KT84X37Xc/vT+KgQo8OHoWIn/OF9+13P70/ij84X37Xc/vT+KgQjw4egE/5wvv2u5/en8UfnC+/a7n96fxUCEeHD0An/ADhfftdz+9P4o/OF9+13P70/ioEI8OHoBP8AnC+/a7n96fxR+cL79ruf3p/FQJYKPDh6ATjUL/MXlyPhVP4po1G/kzf3X74/io2tk5TC0SmWKHoBY/ON9+33P70/ij84337fc/vT+Kr7QjaFPhQ9ALH5xvv2+5/en8UfnG+/b7n96fxVfaEbQjwoegFj84337fc/vT+KPzjfft9z+9P4qvtCNoR4UPQCx+cb79vuf3p/FH5xvv2+5/en8VX2hG0I8KHoBY/ON9+33P70/ij843/7fdfvT+Kr7Qkgo8KHoBZ/ON/+33Q/zzvxR+ctQ/wjc/vX/iq0EISvHjXKAsO1HUJ/9fuP3r/xWv0hqGof0r0JpvLgtOp2sj1p/wDzm+9c+cwtno/526Ef8p2v3zVg6jjj+iZKXkCPn3q2D1brjTmNTuuf/muVGzujTf6t5DmEwd3b4K71mdvV2uk8/nO64/8AmuWCHl0jj4L0en3wwXyPo0PhRoalYUmtNa0LnNiXGVmte0ODS6DC0bW69Q0MqGabsGVBqFiHD5TRjb2CeMnB9rIlH0GNgNknhS0fEJnCqCpDdpPiTqFQkETwtEG/MqLrqgc8Q4gjuCr7KrL2iLesRJw091k03AEbjypi7aQ+m4hzeFPL2AW4p1LSqab8RifNS0ahH63Knt61O8plly39N71RrA0KuyMdiroZf2XyBfZU7yJ81ds7wB/q6zhsPmsanVB5JlSteHOAJVvc+fMmjZrMNu/11P2HKW2rydznSqlpf0w31dzO0cT2SVwaTtzcNOQtGLN3PskibOgoXT5aS4QPJSXNnb3LfWyd8SIMLHt7j9HLjE8K7Rry4Q/CeWJXaIl6BRrVGuNpdABj+JWNrWk/J6nyi2adhW/ctF1TimGl4OCoKFZrB8mvQT7ys2bEsu/DKOx2caXu5fyDBT2OJzMLT13SnsqOr2Q3s9ohqx/DVc3xbSDkFYHs6ZDVFptUiMqTcHbXHsqZeAcTPCkFSYClTpEFynHmlbDXuFQzIwfJV21SDClANQEk8K1PYRnW9IdS3GnXQpXVxFAkNG7yJ/1r1C3rMuaQr0KrXMcf5f614KIEPqPiIhdh0f1S2yu2Wl3Uf6tx557D8Fz9TiT9+JwupdNjni8mP4j1AgAbh2SggvkeSip3FK5216Dt1NwP2yntMZjKwnkZQcHUh55Sc4RM5S480CjCIMJCYTyJMpjxAQKx7Y2ymkyZCcySxNIgwoIEUsNUSdjzKAFdEYUZMJSTCaTKCQmUIQpGjaYISSEm8IHVschIDKVRYyFnw7fekQhKwBCEIAEISgSglKxufNG4jEpSCDgJpa49kFkYtPckQgIUNDgkc7alTanZNHgSXIesHkmOJdwUITCgMFKSSUpYRlNQAIQhAAhCEACEIOAgBHJqHOKAZQWR4BCEIJA4QHZ4QeE0coIfBJIQ8QEg5TqnCBY8kSEISscEIQoAEIQgAQhCABCEIRIIQhMx4vcEISHhQhQad0+5JumRCKfBTRyUwyY+m3lMLcp7TEpCEEMH5YSo09+Gx5piCJOwSggcpEIFFJlJMmEoEpdoBlBbGkg2jyQ1u0kpUIGYJHJUjkAhqEISssQIQhQAIQhAAhCEAKOU5NHKHOIMKUFjxjuExwjvykDiUJgBCEIAEIQgAQhCABCEIAEIKTcVFgDuEiCZQlYAtfo/52aH9J2n3zVkLX6P+dmh/Sdp981Yuo/c8n0BHzx1lVP9LtcE86ndfeuWLSMOlafVwqN6v17dn/0pdfeuWUTGV3NM/wBVGvQ+ix+BEzg15iYVuyuCD6mo2WkQCVRDgWklPbWwGgwQrWvMdjtRsXMIfRy05MdlVBYWBrOQIJ81oW99TB9TWOKmJVa+shaPFSmf0dTIjslxzaXaypw8xtJwCkLxHKqF3qi1rzyZClL4IHnlaYPtdsVqi1Qe1rt2Z85WgBRvafqnEAt8QPvWU17cSpd4bD2PggzClpt2goSpTqU6h9YCwTj3qSmc7p+pWy6jqlDfUIDhxjyWe/11Cp6tw2ngT5K2GS9gsuGpA5V6yvWmmaFQTPcrL3Mw1x8RTm1dshvKse635CqNOpTfRM0wSzufJWLW+b7PCrWl6x1ubaqYmPrTDRfSd6wAbeAtOPNt2kPd2bVtdDfukkyrtei25p7xAd5LAo1hSeHTk5AWja3xc/JJd5SrpRU1sQx7K5a71FwwNAO2fcsLVtJfZ1X3NAesafIcLerMpahTPhLKjTGPNV2VBTDba4Jg4M91jz4VkXbwyuS8zlqTmtdueMnhqe7++/greraW23cbyiZaCVRFV7gKm0RCwyh2bCFhjxOW8J3rGl0KsKr+QkY/ed31IUm9hS9vG2SJjhS0qu5w2iHAzKqNMNUjXkRtO33qWhWttjvukurX25Gm3rYYQTvnvMr0W2rUrmi19B80yJleAtq1GeJr5cvQujesPVWwsL/dtw1joJWHNgfxJHn+r9OjNeJj5PQBgQDwkSMmo3ezLS2RhK1r9klZTyrjXIslI4khNz70ISEaCT5ok+aEKaIoJKByjaT3QoJ7Rx4TU4+wmoGUdwQhCB6Q4D3JCwgTASjhOd7JUN0SlRFACVCEoAhCEACEIU0AJWpErUNUNDkVCEJUy4YXOnlDXEmCUpZyU1ntBSBIm1OyckdHdMhJckaE6Gpp5wpDtCT5oQhAoIQhAAhCEACEHhNk+aCUrBwCSISpEDpUCEIQSCABKJjKN/uQD3HQEPMhN3SlPsoFUaGIQhKxgQhCgAQhCABCEIAEIQgmgQhClsaOzBIeEqQ8IQVQ1uOO6VzQDhA5Sngz5JgEaQDlIYcZSNDjkCUFrp5hACEnjySJwGE1AtMEIQgKCSCE9NACcgePoCE0ubPtFODmeL4YUN0M1Qh4STKN04hIixoqwQhCUcEIQgAQhK1ACIT9s8IiMKaC6I3OIOGpgc5zslSPcEyB5KUqFbsczlOcIOEjOU5yklDUIQgkE6BtJTU4ewUANQhCABCEIADwmpx4TUrAEIQoAFr9H/OzQ/pO0++asha/R/zs0P6TtPvmrF1H7nk+gI+c+tKsdW67n+6d1965Y28luAtLrWqT1frggf8AtS6+9cFjl5AgLraV1jj9D6LH4ESF5HIQCSZhRBxcfgpm4C1X3bMZMl9a1rYgED2ieyvWV2GMNFzfWUqhgE8tWW52Q05b3CWnXfTJ2iG8geSVu9gY/UdOfaVDWY8uYDLY96hY6QKh54Wlp9wKg+T3vsuBAPf3KndWLrN5cXONM5Ep45K2EasZvJIUjKkOk8KBh3OEEEJXuh0dlcpoV7bF2hUcXh9Mw1vIV9wttQpuiBVAkfELGaJI8ZHuVj1vq272BoIhG3Nk9tkbH3FDeyq0lwOFZa+WgzzyrdSlTv7feyGvAwG8H7Vn4Z4H4qA8e5XQydy3Josh5xt57LTsLunVYaNYQR5rFFV0jbBHc+SkbXlwIHBVidcEOJqViaVTncCp2PHq97DEKpRuqddvyasA2RLT5nySH11Cp8neINT2fetGLN5MhI2La5c5oLMRyrVdtK7ol9PDxx7ysOnVqUsPlpHKuUrktYfVvO6MSr5RTj8yue5NSuA9xtL6kIcIlY2p6SLR4r0HE0z+r2W3cNF1Ra5pHrG/aq7KgeHWtz7L+CeywZsfiJ+qK1HY5jeXSI2gHIUjajY8IhW9U06pbP8AW0mfo3HJPCzS5zhNOHLCn2OpCNFjee6lp1IVZp3tycjsnh0KU2mHG5cdUBG0v2yFLTrVaLGuo1SCCDKpCqeAAfipKLyyScynTvZidq3vc9T6N6wNwylZ3b5qE7S4uHHku32eqMh3gflfPlG4NGpTq0qpY8GRB79l6n0b1WzUQyzvarBUDQAJMmAufmx07R5nqvTbXiYkdlIRIKcWsDvGYb2KaAZMcHIKzpnm+2tmL+qU1nKfBghNa0gyU1kUKeUx3tBPIMqN3tBQWIfI80joSIQM3YIQhAoIQhKwBCEKABCEIAEQfJCJcMkqUyQ2kdkrUB24xKVEuB4rcEIQkRYCHGBKTeEP9kp0rIbobvKRztyRCkRuwQhCknuBCEIFBCEIJStghBMGCk3BA3agJCahCCUqBLBSJWkcIJeysQ45RvKV/CYgEKSISIQoYAhCFFgCEIRdgCEIUACEIQAIQhAAhCEDghCEACQ8JUKUS3Y1gIBlN7j4KQKJwLTHdMQPBhIeU1rnDyS7p5QGwpa3kuhM2DzSuyMJEDdyDYPNLtA5KBylIB5QMmmhYaeHJrxiBlKABwlJjKAsYAfJHCePEJCY/wBoDySslLuBCEKBkqBCEIJBCEIAEoMJEsSghukPDhHKQmThROJnBShzoTJi3YryE2Cg5ITlJKViAEFKhCBgQhCABCEIAEISOQDFkeaE1OHCCEwPCbB8k5IXbVDVkhBAMhRnlSbiRJTNoPKUBsEuwtzpD52aH9J2v37VjNG0ytnpD52aH9J2v3zVi6j9zyfQEfM/WhnrHXwDxql0P9O5YYf49q1+tiR1nr4B/urdj/TuWO2Ac/aunp3+rj9D6RFLsRKTsypWukDOT2hQ7muIBKc4HAY7haLYUSE54KXaoJq0zuc8lSNrbkJpbgTFwLqcnaWcLQo3TL1pt7rGIbKycvfzx3UvrHthwMluRKm1yRQXllXs6ktP6KeZUTP0o3M4nlattXpX1H5PcmXEyCVmXNGpp1d1tyw+IOPkVMZp7CuKseHEPiE1z5eQ50NOExtbyz8U7cHulwCttIC9SdUtSAx0g5Vm4osvaIuaJ/TfrNCzd8xL5hWLe6FB3rJIHkFNuwIqIdRBby5x8SmY08+9T1rZl5SdeW4DSMkDuqVOtE03khwWiM1XzAsCq01BTc0gNMh/kfJalvdU7xgtax9W+fC/zWJJfLHHwkyQp6dQgQDAHHuQ5egstuC9VY+jULXmQDG7zU7awaWlvihJSr0dQpihUb42iA7yVZlR9Cs6hUZhvDlsxahTVPkrqzXpXNNj9zD4jyFLWZSvW7x7bMwsoPa7LCQSrVCoykRUJJI596tklJOuQapbFhtyxzDaXUCO/msPVNMq2dWpWtwH0yZaVuPbbXjfWBgDgoW1G1GPta7Q8gkCVjy4/EjtyVSi1uc80D1e8HxnkJpd5GVb1TT61gPXzDXOgNCo+sbgACVgi23TVCkjXuB45VhlUDBGVVZUcTDgBCk3AuTSdIEi1vYCwkcHKu2V98gvm3tu7dtMkLL3mCAeVNSIaIbz2Q13RplUqb7Wtj2TpHqu31q1NtcVAyu0+zK6cEhgIOBA/hK8E0rUquk3Lbq3cQ5rpdHdevdL9RW+v2FPxltZohwjkrBlwvEu5HlOp9OeJvLDg32ndy6EZ80Uabi3Y4AOTjgx5KpOzi/kJB80jmyZlKhSQNSEwnbQgsB80bANBlKlDQEbQgBEIKFFACEIUdrfAyjYIQhHayexixiZTCZxCk7JAwAzlTQJbjWcp6EJeSxJIUD3oTHuIOEm8+5CQSdDTylkpEJqEbsEIQpIBCEIAEIQgATTMpya7lA0eQJkykQhA4IQhAAgYMoQgWb2B3spqc72U1BK4BCEJbJBCEKABCEIAEIQgAQhCABCEIAEIQgcEIQgASOwlSOypQDM+aRwMzKckdwmAahCECvkEIQgihRynJo5TkDw4BNfwnJr+EDoVhgbfNNd7aVpiD5JDkylY6BCEKBgQhCABCEIAEoMJEIB7ibfel2YmUJx9gKUR2oZt96VCExNAhCEACEIQAIQhAAkclSOQQxEu73JEKGQhd3uTXeIylSKLCTaFGBCEHBhCglO0C1+j/nZof0naffNWQtfo/52aH9J2n3zVi6j9zyfQlHzD1s8O6y6g25I1S7J936dyxWuM5K2OuPD1h1D6v2m6pdh3v8A0zlhteIXSwS/VR+h9Ij8BPuaHjMJxqsac5VcmSMJahAZxlWJiosGoHtBiB5oGMhQUn/oyCn0Xg8phiZlYcDnunGs4x2yqzZFR0KV04QBZob6p3NqBhaZhaLaLdUty2o4NfT5Pd3uWPTLwZCsU3vaSW1djgJaAeShbcCsr1KZtrg06jXHySU3hzjHZa4bR1i2Je4NuWiPDgkhYz3Pt6hFalsjGe6thJeZBPvnIT9425Eqs2dsz7SlDtoAVqlbIfBftb2pbAPDZYMFvxUtzZiqw3dv4pyYys5rnOMDjurdpfPoVgGOiiDDh2UN07Fi9yGk8OEjtyj1pmGFTarZlgZcWJJY4y9VC8DbiPNXwmizt7i9Qe5vsOIPmFp07ile0iwtDajclx5KwqdRwMM4VhtR7dr8CDKHz3IRRsvNeWugk481Kx8uJL4EJocy7pS3+sVch9I7KmfiteHLaJ7DSpViCKm6AO3mrBpsu6LqlKGVMlZlOpIgcKxTrVKcPacEZTzi58FbRNRd8qabW8G4iQCfOFjX2nizqiAS3zXQFlOtSFa3J9YM45VWnXbdB9rdMbuOATyseWHdbfKKpKjnnPYXeEynB4lS6jp7rOuW5FPsYUFLa4kBwWVJrkVKyf1nvUtNwH6ypmQYlPY48wmbohwLVOs6k8tI3td7uFsaNr9zo1c1reoQ1wyO0rDpvCnbUa0ZMApZJTVFE8alFp8HvPT2st1iwFYFoqMAgTkkLVJMkznyXh3TXUF3otxT9XVimXiZK9j0rVKOp27bijVYSRtdHmsGXG8bR5DqWheGXci+OMoUZfU2v2CSnNnaJ8lByhyEgMnlKgAQhCAGnlCDyhK+QHADbMIgJR7KRMMmNIgoTsd0Y9yAbYDhEg8BBcI4UUnzUdpJKhNM7AcpsnzKCbYr+U1HPKE0VuTHd7ghNBM8pymSCSBCEJRQQhCABIeEp4TZKCVyElEykQgsoEIQgAQhCABISQUqRwM8IAWRsEpqPcUIAEIQkAEIQgAQhCABCEIAEIQgAQhCBgQhCCQQhCADc1Bc2Ew8oPClAKNpMTKSoIMBM44SyTymIYiEIQKOAAElNSyfNJygaELFHKcmbT/fIgjvKB1GhxcAkcZbKRHuUMdgOEIQlJiCEIKBgQlIzgdkgB8kyQrBCWD5Ig+SUYRKBKRPZwUIBPCOQlwRHZMSyUwAeUiEKQBCEIAEIQgAQhCABI5KkcghiJQAkThwghCEBInHhNSsYPehCFAAtfo/52aH9J2n3zVkLX6P+dmh/Sdp981Yuo/c8n0BHzl6TdPcerdZvtPaPVu1O6FTH/xXLimv4dtgO4Xa9VXlWx6y15jwX29TVLs7Qe/rXLn9V0Z9JztRtn76DnB7W+TSJWzSz/VRT9D6LB7Ga+o2PBlxx8ErXOIh3ZRzTNUv3AA9k8mT4ThaRyUQGQEMxtnsVHuIwSlFRvGcKU6Ak9btO0ZKkbVkQRKrT4yVI0zkJt3yA+XDkwnMczcS/cXAS2OxTCCeUtNp3H4KALVvWIc2sCRU5kLQvaLNStQ4FvrzmDysqkHNAaSp6NWpb1xXDpA7KQKThWou2PlhHDT3Um9xbLhC19Qo0r+3F3SbFZokNPPvWHVFVp8Qgg5U45+otFhtbbgOicfUp6dSDtj9F3CqU2FwnCe2oWu2lXOSaFcdtjVsLssqOZcBz6LhAA5Cj1GxfSaa9JwqU3j9X9X4qu0mRUBIkRlWrK6NFj7Sr4m18gnslUqYqfbsUKdXbTgvz5KdpLmg75EwQmajYPp3DatFpNOOyZHq37g7BWvu747FqSRo2zvUP9Y0wPJX3kXlPfTgPp5cD3CxzVDmDJU1C5dbuDgTtPKWLcd0SWi4tlgwfelY6rME5Uj6TbykK9Iw4KmypUa+H4PBWvHlsVmjRr1KT2mmcbhuHmrldjK49fbDZUErKZUwrNtX9S/eSSPJTkTk+9clLi2iYn5VTNC6bNRniBPdYV3ZVLOs6aRDTxHC37ij61ovKbhPcDySNcy8pllYgOaO4WPJHu3E7aOdBDWzKe2qCDDXNRe2te1qOAbIGfjKj9cKlIO2wVQpeTEmTMeYKlkOEO4VZjw4QOVJJaOU6dlT4LVOXNDnSY7LpelepK+m39Kk+q4UZdLR74XLU6sN7p7Ku2oHgZ4lLkj3qiieKOWLi1yfQ9nf0L1guLauHtiY7xwrQLiN5EryDovqduj3tO1uXudSqBrSScAAyV6tY3TL+3+U2tQbXAGIPdYckVE8d1DRS08+9fCWWDkkwfJOTXEDY7OcJyRbnPBCEKQGnlAOYSkFJB3oAchBMJNwQSk2DuU2QlJlNdjMhMi5OkSDhNDMn3cJocfNG4paYlMe/wBgD3qNKXE8pEEAgkDlCa/hNHkeK3AcpyaOU5EgkCEJCYS0xaYqWCm7gkNSEBTHEGE2Cj1hSkghBKTsahCEDghCEACCYyhK5phAXQNdPKd4TyVGBCUmFFlb5FIZPKYeUsE5CRFli4BCEJQBCEIAEIQgAQhCABCEIAEm8pVHImEDpD5CVNbynEQgBN0I3TykckUoAJEpCQkPKRMAIQhArBCEEwgKBDOClAkShoIBKCyAiEm4JQZQOCEISslAhCFAwIQhAD2EAIPKaDCXcEyYCpHYwlSP5QDGjPCe3AMqJpiU4EnlQiuPIIQhMWAhCEACEIQAIQhAAhCDhAAkcjcEhMoIbBOHCalkIIQp4TUpISJWMCEIUAC1+j/nZof0naffNWQtfo/52aH9J2n3zVi6j9zyfQEfMnWjnf0z6gIOfzrd85H9c4KDTdRYG/I6zPWUnkgtJ8ypeszPWev/AErd/fOWOdjBsHtOOD5K/D/y4fQ+gKSUVY7qLTDpz2V2CaTuAP1VlmoYDgfDwumtLluoMOm3z2k1BsaT2PZYepacdPuYJJaYiRhalN1Roi1JbELiQ0Oc7B7Ia4DIGCo/E52SIHZO7/gp3JaolJEnKdvgABQB0uIlOyMhM5MgstMCT3Sted2DCgL5AnlDHEHhFkNFxhkyXJfWbHgnIVdj3B0YSk+tG339lO5JqUbl1I+vMbewIkFSXtiLy1F3ataHGdzFRZL2CnMAcFWba+uLCvvpkHeA0g8Qi6IbM6g5xbunAw73HyUggv3cFW9V07Y46hZkmlU8VVoGAe381nMecSR8QpU0QmXPWGA0mU4ZEB0Rx7lVLuM/BStcRgqwRpcs0rO7bXihcDeD4fequoWT7F+0ndSe6G+YTKQbHq2nxE4MrUtXi4pixuiC52GuPYojNxla4IjK+THEtgTwpzVFRuwHhQ3trUtbjY7dtmJIhI0bSS3ntPda1kUi1F2yvn2ztpwzuJ5WjVs6dxSN7av27sub5wscOYWy4ZVmxvG0n0y9xLP1mqVJx4IJnVYpggZmFJTqbsEfxTrujTLflNF3g5hVKdWDwtGPJa2INJtw6mRtOPJSVBvYKtKZHMFZwq+sOwzICt21wbcD1mQ5E4p/CRJWtiQMp39Ese39JkSf4LEu7V9o403ez2wt6s3cPlNsYkCQE11Kjdt9VW9oDlYpwvgzzi0YFMEQWmVM124bTgqO6tqlpVg7h8QkL4MmOOQqk6KZK0W2wABKc07XTHxCrscHEGVKXjzVkZWhU9i1SqOBBa4jy9y7rofrV1k/5Beh72AeEzwR7158x4U1KtUBLW4cDIPchLkxxnwZNThjqI9rR9GU3irRbVGWOyz3JzKkgSJPmvPOhus3Pps0y9cCWvDRud5r0KmRUG6QPhwVhlFxdHkNXpZaWbT4JEJocZjCcijCnYIjMoQgkR3CRK445CaCO5TJF0OBUj2jbuKXw+aR7vDDUVYOLbGE7WzCGmeyR3soZwm8hvIchCFWVx5BNfwnJCAeVMXRYIOU5JASqZOxZKxCYSHsh/A+KDwFMeCUqQiTb704CUFK+SeRu33pUIUACEIQAIRI7p0BAN0MDshBquMgpS0NIhRk5JUWJJ2SNMiUhEoZ7KVKxRpAnLQUIPKEFq4BCEIAEIQgAQhCABCEKaJrawQhClAlYJICXw9yjw+aiixcDSIzKQye6ceE1FCiTHvTTJPKcRKQiEwCIQnQIygVsahCEBQJwAhIBKUyMCEEiobwU2Xe5ObEFBZFNCQE2RnHCeo+5+ChjMXsD5oQOAnAAhRQRVMahO2hNUDghCEACEoEpdoU0Ao4SP5SpHZypAiJgwntE90hYCZypGtACkWhpEJEpMlIgYEIQgAQhCABCEIAEHhCDlADUJdoSEQgWgQhLAUMEIhKQEiUYEIQgAWv0f8AOzQ/pO0++asha/R/zs0P6TtPvmrF1H7nk+gI+X+tXgdZ6/H+Fbr79yw27mv3OOCVq9bk/wBNeoPpW7+/cstrpHCvxbQivke9r3UTkUy4OcMTlalnUpatb1LG7guH9WeO6ygQBkSpKVV3rBUmHN9lWWNFtMz9RsqthXIqMLWTg+aqUaxqA+rMHzK62rRo69amlVLW16XsjbyuUqW9W1qutH0tmxWRkXpi0w1pAe6XTyE99QjDftUDSzxQ/MJS84ACaxluWGniVK07jt7QqweOwynsdPuKkiyxQDIycpzHgOMear03ESCMpWvyVNsLLzXiE9rmvEv7KrTMZKm3AtgKLvYS7NCxvPVVGsqk+qMgjso9R0xzWmvZ0z6p2VWp1Jb6ogweVf06/O/5HWB9QcEz/JFdu4r4MZm5p8RgDhTeslokyrWqadUtKocA00X+IOHCz6b/ABEKxTvYhFtkDKtU6gY3cBkcSe6o7/CcO+tPY5xiO2eUOVFXnZsU3s1Kk6hdCHgeHKx64rUKuyszaGcFTUxXFUV9wlvAlX7j1eoW5EAVWDjbymjKtzRGexkh+9pczk9lJRe9xh055UQZUtXmm5uewUtN22DP8VqjNSGqy/Y3It6g9YfDPfyU13Sc93rrc7mAkkrOc5rnNBOCrtjdOp1DQfBpOUOTjwQ3Q2nVGXdyp6bw4ZUd5QbSqmrTzTPkoW1O4wAtcJrtIUrNGlcGk7a0w0qWvTLqQrUjLu4Wa15nxcK5a3Gww8+HsllTIkrQ6oG6iwh2agzErGuLerbVDRqNIHxW1cMFNzatv8DCS4ojUKQ2bPX4iVlnFfEjNKOxkMcAACnhzSMqKs17KxY8EEFBcRAgqi2+TPL3S1TU7HCFVpnEt5UjDgp1IWWxdp1TTLXsw5pwQMr1PofquldUGWN9cbagJa0O8uy8jaSGq5aXT7evTuqJc2owgjMT9aTLFPdGDU6eGpjTPoUOa3GJHKkaZErk+leqLfVKYo3FRwrNaJnuT7+66hhLTtgwDCofoeTz4pYpdtbEhJlISThNJMynb5wgoezGPA2prU9/sprUyLYcAd04KBMZSoUOVDAQDgoAA4QhR3ACEISiqNMEJR9SQ8qUrGBCE0kh0hT2gK7hJKA6TEJyL7dhXKhG8JDynISvchSp2MQlg+SIKCzYRCEdwgBp5T2EnCa72ikYTuU0VyfkOfyE0AEpzsuQq2wSsAAMBCEjuULcO3ehDyhCFND8AhCFAAhCEACEIUoAQhCluhlwCD7MoQosiPBG8kZShBZJlGz3ph7HO4CanP8AZCjHKCHs6FJhJMpXCe6TYfNACJSSeUkRhCCEggnhG16EOJhA9q6Fa1yUscUjpgRKfOBnsgbZEbmkNOUN4KV/slI3goJFYSRlN7n4JWclDeT8FBI1pMxKlHdMHdSNjblCdkpUIExPPKYoZIIQhQA4eyShpkwU1OHCmwFfjhNkoeT5poJlMRYqXcfNIhBIIQhAAhCEACEIQAIQhAAhCDwgASOSSfNK1BF2IhxIiCnJr+FDdAlQSUJome6dMZUN2SCEbt3ZG7aoAFr9H/OzQ/pO0++asiZWv0f87ND+k7T75qxdR+55PoCPlXriW9a9QS7+6l3j/PuWVTfPC0uuZ/pp1AXGf/St5985YjKh3QFbif6uL+R79bxReNSBCcxzlE2CJPKVr9p+tN3MWa2Llu+4p1Q+3E1GmW57K/f2DeoLZ1zbvDLmg2ajDiT5BZbK3q3AgEOOAQVPZ3Nxa1t7ajmguk7TG74qHNkQn28nPVaVRr3FzHNc32mkZHxSB52rptX0r5ba1NTs4B9pzYxMQY90LlpJpF4MOBiCrMc75NUWmtiWm8jlStcZVNj3nJGFLTrs3ZOVd3VwDLQeZSkg1N3aFCK9M4lODw4wMqO5kFkVPDEqSnUwq0hS0iCPghMVrYs06pDwp2wHbpg9lUphpMk8KZhxE90zlaENK2uKNzSNheE7ahlrhzuWdf2dXTblrakEf8m7z+Kla6HBp8sfFXaLxqVu+yvAC/8A5N/cKIyoZUY7qpd4nEe+FLSPh3DhR3tnVsqht3tO44bJ7KKlUcw+qcfEOfgnXvbidtI0WPJ4VilWfRqsqsA3t4ng/FUW1A3IOFIXl20t7IZXJ0tjTrW7b+kbq3A9eMPaeFhtrHe6mWRtMH4rSta9RmJjzjkp99ZUa7De0RyJe0diO6shOuS+GVNUyiwB4yYKkbV8Hq2nPmqznCk31gkiY4UtJzexmPJaHJKI8tzTsLkOItKpEOxuKbd2r2VjRZJp87+32qrTeJc0kgOxI5C0NPr0azX2Nw4wBgz4kYnUrYi2dFWm+MTIBifNSMqR8VFcsNpUcx4MTg8qJtR4Pq6hAJGMrVaa2LUalpc7SaTzO7+CkuaD6ThWpSWSOFm03ECCfrWjZ3NMM9XXG9h4nz7JO1VYkobDrm1bqIMuay5GBHEjzWMab6TnUqgIe0kO55WpWbXsnipTfvB/WJkpLi2F40VKRPrY3cyMLNmg0u5GWcDNY4zCmZVExOVTFX9KQ4wRzhSscC7cO5VK9TPNFv1hPGVYp1N0NJhVab9ni5UjHydwxlT52UdqNXS9Tq2d2LkOkW5Du+fcvZNB6ktNaotcyo1tRpaSJjsF4bTe2mHPPccea2OnNdr6HeMuKYAa8jcDwAlkr3MOr00c0X6nuznAnDpjlMkLN0HV6Wt2wuKUS0O3QPfj+1aW5jxvZwMKuO/J5eeB43Uh5I2xKaklKnSohKgQhCrfJDk0wQhChEKTAkDlICDwUpAPKTDeyftQ4sgJJCQmUilKgDcUSEJfD2CkAbynJreU5Vy5K5cghCFBAkhBIhNSbgn7UWJDolJtMjCTd5I3FHaMD/aKa3BkpSZyUIaFcbHSESE1CqcUSlQ6QmkyUIUpUFb2CEIUgCEIUUAIQhFACEIQlQAiJQkcS1FEpeYsQhICSJJS9pRQz3BMl08JHOIMzhG4KQFdujIwmEE8J7ngiMpoMIFu2OCE1xJ4KTxeaBhTykQhArBBEoQcICOzHAhEhNGeyFD2RYnboV2WwEQUiduCixrEgpE4kEJqLJT3BOBEJqFA46QmoQpuwBKATwkRJHChbugFDSeAjafJIxxg57p4MjKagGuBMQE3aWnIUhwJTXHdwpIoSQiZTSIStQFioQhBIIQhAAhCEACEIQAIPCEHhAMalBhIhQxUOkJp5QhRdjAkqHg+SVIRPKgBGOaDkpHOEnKdtb5I2t8kANgkgjhbfSHzs0P6TtfvmrGAjhbHR/zs0P6TtPvmrF1H7nk+gI+TeuHT1t1AB21W8++csemdrpcFqdbOnrjqHaDjVrz79yyCA5w8RGVOFt44/Q9/xFFouJOCpWiQFDhoGZUrXCEydcivcmFRrRuepaThUEnIKq7m98qSkdogcIbT4KJGjY3zrU+rrGaDsEHMqr1HoluKbLyyEM5dHH2JW7dsc/FXbC8ZTa62ryWVPCZ4ATRaQ2HM4vtZyDnBh2bh8Eoot9veQD5LT6l0d1hU+U0A02lT+rLeyxfWeraKbneJ3iHwVqlZvVPdE7WMnDiQpASx/hVem4Qp2e0FNiy2WxOHSJhSsBDZGZUDHgBObULpymK7ZZpF0Gf7VKyoAcGVVBIp7gcqanBAJQ2K+C050ta4HIKm9Y7eytRMObz71UbEwOOVMxwHHxULcXZGt6ulrdq6QDcsECMLBqU229Q0a7IrNw4K9Rqupncw7cyYwrl5aU9QtzVYGmo0THcqVLtdDKafJjseDiI+tTio0EQZVL1TbZ5ZUdtc7t705u4Ogq3uTFklyjQ3mZaFZs7l1Cs1zPGx+Kodn7FRZUIAHkpaDgkckyhbOyzrFh8nZ8rtGl7XGSJkCfcsu3qN57x9q19PrMpVCyo4ljvCQT2Kq6jYChVFSi39GwmSOPcrIZL2kaoZU9kRtcNwJMQnsc1rjVHtTgqs14qO3NOE4EB0A8LRF3sNT8jWovZeW5ZcGapkNWd6qtbVXMuAQ8+xPkpKZG5rgSCFpeC8YKVQgvbw48p4Ze10x4yXBQ/WAnspKm40trD4pwq7w+nXis0tIxCnpF2QY93wWrlDu47F63uRUpCjcGcRHvQfX2j97cNHf3FUgHh0wFft7sOYbaoA7cZz2Vcko7sqnTVIhvrKlWAuLVuAZqEHkLMO1lVzWv8AZJkfBaZNS1rermaZxjhNvbGnef8ACKLckk4WWcXHdbmPLCioHSACeVJTO3uq5a7dDvCG4hSsc0kDKr7kZ5Ki0C1zdpOSp6dSoBtMA+cKo0tlTscFKlZRJ0zp+mOo7zS6wptrRTefHI7SPwXr1hfUb+1p1qOWOaDIHdeBUqhaHAHkLq+juqfzc9lvcvqerc6MmQMqvzOZq9Msy7lyeuAcGUswoKVdlagK1s4PYTAPn71K8cSeylHAacXTHTKEjRASpHyVPkEISOyFC5BchIRz3TNoTmiJVj2Q72Qu33o2+9KhJ3MTuYm33o2+9KhHcw7mIBCVCFHJHIIQhADUuOyaeE1WotQ5/HCajPmhAAhCEACEIStIAQhCRgCEIQAIQhAAhCEIAQhCVPcATamcpyE6QyGsJiCOE4+yhB9lQySJ/CIKH8KQcD4KaIlsRwUikf7JUagUEIQgmwQhCABKOUiVvKCFyOkDsmuIJwlLQeUhEYCiXBco+YiEJRylQLkXb70hEJyR3CZospDUoE90icOFCJDb70bfelQpoBpEd01xgcJ54TUvDARgMHHdSAYyUNMBNdkpkA8wWxKjQhSAESgCEIQRQIQhBIIQhAAhCEACEIQAIPCEHhAMahCFDFQIQhKMCEIQAIQhAAtfo/52aH9J2n3zVkLX6P8AnZof0naffNWLqP3PJ9AR8k9aVWt636imP/at19+5YxLX1JK0+uvnt1D9LXn37lk0u0lLin+rj9D3jfulkwCIMqZvICq7tplP9eSRAKYWL3LJ5UlMmQJ7Ks2oXGCrNN6CuQ5tR4cYKmbVcRJHxVaSanBVmm3cNvY4UOynuo0bG5o1aH5vvINM5YeYXN69pp0y5c2CWVXS18fwWvQ8DztOWDBWm2la61afJbpo9a2drvimi3Rpw59+04P+rEu481N6yGBxxPBS31rUsL9+l1tpa3hygkv8AIhmPsVqmbO6yx60NExhJTrPcfC3EqJtYgbCOPclpvLTAHKsb2K48l9rzG1wgKak8EDHHCqioXtAKla4CAq7Ys/iLjTiQpGOAVNtTKma/CaLorkWjUDXgNGIyrFpcmjcNrAg7MwTgqjT4UgcBlNdorcqL9/p9C+pm7tXl1QHc5oEQsgGHlzgZ7gha1rdhlQEA7AIePNN1fTw9ny608NPu1QpUMp7GcHTkKek8AgKvRqetBZEFuIT2PPEI7hJFoicgK/RrivbmwqtDGuHtcrNEwADlWKZMDZ7asTrcrUu2SZXutPOnVC2m4vpHh8d1XokuJyCW91t03MvLf5FcsAqO9l091jXVvWsKhtY3F2ZWnHkR0IZFNUT0KrYa4CYMEKeXkA0iC49iVQpNfUG5uAOR71ZZ6wZBTyaYnnZrV2t1FshgFdvLDwRHms1/rA7bUHq3MwQThLSubintDp3zkx2VyvbU9SptuLZzmupja8EclNDL2uiyM+9WUwW1BAeZCWnU2sO1xJBUJcGvNNgAcMFOYI8x9S1X3bjUbNs6lc0xRe6HxymbnWVQ0i07OziqbH+rIqN7DurbXG/pMZ+s0c+ar+DkryQsiv7D1jflNB4IiSAqLXAAGeVpGr8jd6mtndhVr6wMG4oyGjOVkyY+13Hgw5YUrGU3s/WOVYDm8hUGuw1WKT+VWnRhlyW2vAgtySrDHAgEYyqTHhTsfIx3Up2U21ueg9EdWmjUp6feODKezax5M4yvR21A9ocCCDEOB5ELwG2q1KFQmkYdTy0/UvSOi+sX3r26bd5qBgIx5AKWcvW6VSXdDk7kyHbfrQSQYlKC1jt0EyPJIckxKiPBya9RwQgeSEhUEDyQhCABCEIAEIQgBCYSSUruExyePA8eB0lElMTgDCakNSA8JqcQY4TUACEIQAIQhAAhCErAEIQkYAhCEACEIQAIQhAAhCEEoEITX5GFKGHSBykc8QkH9XnlNHChgOADhJCckHCVNYrEcJEJhYVIkPCUERQRyhADpOClDTu4KBhNrk7YUsHyT0Csj2FBGzJT5HmmviPrQCW43dPCJlIhBegSjlEHyQAZ4UEjkjuEqQ8IYw1LJRB8iiD5KEQxwTH1A0whvtFJUTCj2ODsFOIaOyjp8JzlAyF3N8k05OEiFJIIQhAAhCEACEIQAJslOTYPkghigklKkHKVAIEIRI80Egg8IQeEANQiD5IUMVAhCHeyEow3eJhOTJHmlpnBygByEIQALX6P+dmh/Sdp981ZC2OkAf6WaEI/una/fNWLqP3PJ9AR8gdckO616iLc/8Apa8+/csTeQI7rW62Lm9a9RA/4WvM/wCfcsIv8YGeVTgknGL+R7tbQNEFpA3FPESIKqhxge9SscU/mVsst9pSsfBjyVUP8UKZmcpyuRO2pLipBUIEBV2YcVIDkKO6hC0yqGiNoB93dTMqVW+Oi4gtMlVWkcqdpEe1tjI958kXZW5pccmjcafadQ6e6s1rWXbWnPMn6lwRpVqFw6nXDQWuLYyJXYW9Z9A+ttn+qqOOWjv8UuuaJbatYnULUOFxy9reMIs26XUXGpM5MbG1IIyeAShpLny7wqEHc8srS11M5QHBuQ6QrISbLy+wECQZTg585CretO0bXQn0nuIlxnKsWz3FluiyKkOglWWPJGFSbl0qxRJiJUTlXBWlXJcY4wJ4UoG7gqpvzjhTU3+9KplLaotUqe0ySSPitCyuC0mjWaHUqmCCchZ1NxPBUoomr4XPhp5IR3JiRn2sdqunsoVW3NF8U3nGFRpkVB60GD5LctXtfTNjdOaaLTLCeVl6lYGxuHGm0+rdBblTGdFkpKXAjXgNDuSOylG8ODw4tKqMDQ6XmD296npOLiZI5Vj3WxRVFkuqFvrWk728Ky6my/oje0Cqwe15qm9xaAAcd1Nb1i072SSEqbg7JhkWOVsoP/4K80XMAPv7qTeWsg8nhal3at1K1FWmz9M2Z25WM5zg4vcJLcGOJWmOTvN0Wpq4k7TLtxMx2VihcOtjuDRtcciVQpvzuKnNRpbDhIKYHa4LlzbPuG+vtwGk5OJ/sVEVCQabRwYJ96vWF862GwNOx2Mpt/YtYDcWzXbC3cSOAVfjzfsssx5G9pEFOo5rYflSMr1GvBY/YIVSlUBa5pdJBT2uJzK0+VktUzYqi3vqQLm/pGjBnkptpXqMeaNdocHGPiqVGoaTmvaRuHHxWjdUmXVt66m6KpGQ3zVfbfIkoKRRv7R1Bzq1N0ifZjhR0HCQ5x7yT9StWlYvb8mrmRwZ5lQXVq6lHq2+Ek7ismSPhyryOfnxdu4byfZVhp/RwOeyq0wOG5HZWR7OOyW0YWyw2o8BoJ9k8+auW91Vt7hlegS1wI74InvCzG1dwETyrTH8PHtDgKbsolwev9G9QO1OiKNyGCs2YaHe/C6clzXS7yC8J0vUrjTLtl3QeZJ8TV670xrtvrNkwvqsdVja7b5ge9ByNbpu190NzcnxSUkhMbtNEmo6HD38pA+RISnM86JUJjHEnJT5Hmppk0wQiR5pJCKYUxUIkeaJHmimFMR3CY5PPCY5PHZDx2QiUOIEJEKSRd5KRCEACEIUMAQhCigBCEJWgBCEKABCEIAEIQgAQhCABCEKUSgQhBwhjcoa7iUiccghIGkJbFWyFHCVIEqUBCYyUm9vmlcJEJmw+YTWQSISJVDYAmuIATkyp5oQeYzc5EnugZEoTF6BCEIomx44QkkIkIGTFQSByhBiMoW5I31oHBTS8kyCglvkkKlpIhjmcofyhnKR5zwoFBntJ7vJMZynPImUDIRCAZQgkEIQosASgE8JE5piUWA1CUiEiABCEKQBCEIAR3KRK7lIgVjkJNwSyCglMEjkqRyhkiIdkQEISgN2hKGgZSo5QAJCYElO2nzCRzZbEhADS/iFs9IuJ6u0KP8ACdr981Ypb2nhbHR2ertCjvqdr980rL1Bf5LJ9AR8d9db/wCmvUMnH52vMf59yxGRuErc6+qNHW/ULW5H53vR/pnLCpkO5WLAu3FC/Q9037pZLgCIUrIJmYVclohTUQHGSVb3FbZMJBnlS06mQIUTqgENblPZkypv1EluTMy+ZUwyVCwOGe6kaXTlSVssASBlSMzgjjIPkog9sJ7XgIM8uSZkOdvzu7lWbW5NCuH0y58+GoDwAqTHZxwpGvc0ksxuEGO6CVJw3RB1PoLW0vznYtFSkJ9Zt5krlnN2CHeH3L0CxumUabmVmk0n5LDyYXN9UaK632X1u0mjWduDj2nMJoyo6eDP4yMWmMxJyp6fhdEqtTdtDHEEBwkKYPJdLVPc2WclwO25jup6bwGqk2sJId9SlFTtKNxJqi02DncpQcDKrtLdoUzS0hBkZboOjurQeRAlZ7XBpEKwyoDEqaKn6l0kGJMxwtC2qUru2NpWDXOLS0Od+qslrwZUtOrtaWtMEpbFU+3kpXVCvbVDTqMIYHYd5pKJJeZMZW9XbT1KxbaOhjxG0nuR2WBUbVtqop1aZa+ctPIhWQyeTLXurRYqEzG7lSU9ww15E8woN24TBEKVj4KeUk1RRLZly1q1KVSWPcGn2gDyptUsRcUDc24aAIJDcSqtJ7Bz3Vu1uhQc6mYex2IOEsZdo2PUOMkjDY4ey7BUvhgZlWtZ00USK1o71lP++HA9ypUmbmtJPxWmGRSRvttWWqbvDHKv2V36ilsqDdTcdpB96zKb4wpmPDxs8sq36CqTux1/pdSyfuafWNrYns1V2MdO1xP2rVoV2VaLreu4gOEByz9Rt32dVu3IqDc0+bfNX4ctxpmqE1NbjmtDhLDlqlt6+2oKrXeFvPxVVznMEtM4mAnB4oho9oO8RV7aa3INW4tvldJtzQc1rmguIHdFtWbcUjSqQ1xEZHKo2N3Vp1SD/VuEfBW6tD10XNq5zgzL4HHxWeW6qQk4d5Xq0H27y2IGIKWlUIERyrjK9C4peqqva0knYT+uqVWm62qmm/HlPcLLNOHJyNRDsdj6fHwKtMcBBjI4VJj8c4UzXBTGSozOq3LgeQdwcQStXQtYfptxSeKjw0VBugxhYRccQp6bg2G/3yazM0rPd9P1G21S2p16LmEESRIlWwNuF5J0r1NV0q7p0qv9SMFxXrFnc076j69hDqZAIc1HG5ytVg8OXcibESCkk+aSIOHyPglTp2ZE7CT5pzc4TUAkcKSQJPmiT5oQgBQcocIhIgknlAAhCEACEIQAIGUI4QArhBhG33pCSTJRJUWLK/IXb70iJKEMI35ghCFWxgQhCABCEIAEIx3S+GJU0AiEnKVCQAMplUxCekc0O5QyUxGfFOSAAcJUjBghCFBAIQkJhACoTdxRuKmiaHJlThBqQkdkGVKRKVMa32UIb7KFJcCBkwhHeUyFYJRykSjlKMhwymVDA+CkHKjeJkIQ5GwyCVI044CjaIlSNLYymZDHtMZhI5oKbvPZAeZUURQ0iDyhDiS5ClEoVvCVNkhElQ0SBcZ4Rud5IkokpqQBud5JQ9w/VRuCN3kppAIXuP6qcDIkpslElK16AOQmlxShxIlLVAKml8EiOE5uTBTS0byoTsBXdvgkSvEED3JFIrBA5QgcqFuQmOSOSpHIY4iEISgCR2MJRykfygBGkzylMnukbynJkA3uVr9GfO7QfpS1+9asmFrdH+Hq7QY/wnan/TNCx9QdaTIvSL/iSkfGfXDwOueowP8AC959+5ZDXtAJgLT68a7+nPURkGNWvPvnLHpPBIBXOwyvHH6Ht0rgWxUaSBAU1NwmIVcFsCApWPAPI4TOVlbfkTscAYhTMflVmmXSntw+UdzoUuNqYTw/CrNG5oJUu0BsypTZVZYa8KUEEiFXa4CPepmvMjCtjLYp53J2cqRjgHwoGv8AEl9aWPGE1izexeLxAMSVctn2t1b/ACO/bLM+rzGfNZrH4wgS8QZ3TII7IfBXHI4O0czrmnO0i8dQ2udTOaZ8gqrKjNo2nJ5heg1rO31q3Fvc0gaxYQ2qRMfUvP32T7S/fRqNILXEf+SSMqlR2cWRSiqHMABDjlWqQDzwMKiHjxNp5cHZhW7bdsLyQrHKglOy03kBStMHKrCpmcQpg8kCMpHK3aMrl5EweN0KdrhiVWa0EgypyA0jKZSsrk6RcpuEHCkp4hwwZ5VZjs4CkY8gxHKkpbs0KNzscIOZ5U99aU9Speto+GtT596o08QrtrX+T1cGQ7BHmEC48u9Mx31HMqGi9pDm4PvTmuE5WnrFmHNbd2tMNO7xNHEeax2uLRDQSQYPuU2PLfdFxjh5KVjgTJCrNftGCpabiCJCEzNwaVrXZVJo1mTSPs/Hus7U7F1lVJoOBY/IHkpfBEhvh7A+at0aguqfqLgAns8j2QnU+01afUKL7JGOSNsgQU6mTPKdd0n2F2aRBfTfndxyomPJc4kd8ZWmMrVm982y3TcBAhX6bmX9D5LWA9Y3FN3kAsxrzJMKUPc1wqtkPAgH3Ju5rgXu7WNuLZ+n1TTqOBdx8VD7lqup0b+3cajA6u1uHeZ7LIIqNquY9kGYOFphmclua4VNWiSk7bUAV/TLj1T3Nfmm6ZAWax5BIIiFZpuLsE+HumcrREtti7eUhSc2rQH6N+QT/wAmpqT6F9S9Q5viaMVPNV7W5LQ6g4g0zwHFLVo1LOKtEn1ftYVbSaplWSEJLdFYh9JwoOp+IDJCkj1ZAJyVaxfh1V5aHkbi7kkqkHhjiHt8QPM8qma8Pk4eoxuD24LDHbnKZhM8qFjnY7qVr4OcKUzLVOiyxzgRDiF2/RnVFxaXHyS7qb6NUhgEDC4RhqHvhWLaq9tRrwXAsMh27hPZTlSfB73G1o8W7fkHyCceAuL6K6lqXk2t9V9Y4CGuLu3ku1p1PW0w4d+PeFPdSORmg4SsRCEJ1urEUrBCEIJBCEIAEIQgAQhCABCEKGSCEIS3QVQIQhDlZAIQhKAIQhAAhJISqaAEh4SonEKQIg4jgpQ508pHCCQkUgTITG+yUreUl2TW1jkIQlZAIQhQAJHcJUIQcDEJzvZKiTjrdWKQJ4SEmEIPCA8wb7KEN9lCC0EIgHuiIwpsigSjlOHCFAyQIKE17oCEMMPKEgJPISpgBCEIAEIQgAQhCABA5QgcoAdA8gkIA4CWR5hISDwUqsBEIQmAQ8JW+yhCHuAreUsd01CVRoBXcpEkjiUqKYrBA5TkHhQtkCiCRyRCixgQhCgAHKR/KUchK8SVKVgMbynI27cymnPClbAOWx0gB/SzQjH90rX75qx35AhbHR8f0v6f92p2v3zVi6gr0uX8L/gOj4s66cB111GP8r3v3zlhskOW112Qeu+oiO+sXh/0zlitw7K5OHaEH8j2vclGkWabp5UjTJCgYRypWOEq60VE7XEFTtMjlQNh3BSs3ScoFk6LI3bFIzcRkyq1MumC4qxO0Kbopk6RNw0eakY8lQh0hTUgAMouypMnp5MqUNDjJ7KFj2zhPDoMSnUmVzZNTIAU9EwJICpsJ4KnbkcqzubKnwW6bqnrA5j4c07gT2Ck1jTqOuW7ri1p/wDCGAHGJhVmkkAEiJ+tWLe4fb1w9jy2UOK5H0+fwZb8HCuj1zqWwse0kO8ypab9jvV9l1HVejC6tfzjptNrXMBFUM5cTmf4Lk2h0ta4EPnIVLZ1O5TtrgnODtCsMdjBVIv/AEm2eFMwkd1KZRJlym8gmVK6pxlU6bvFEqcngSni0iuTsuUnnbKla9xIjzVWmSGlT08NlPF2VsuscRkqwx7QJnKosfPJVgHsptGd8F+2uttRrKp3U3mHSOAoNTshbVBXtmTTqc4wFHPhDQeeStKyuaTWfJqoD2uEAO7KR8eXylwYDJEg8lTB8iZwpL+yfZ1iWNJbyD8VXaZZjKKFltuWyQAATlPa4QIlRMc1wUocGCVC5ozzknuXXMZf24pPaDV4B7rCLDTqupuEFnYrWtrhzKge0kEdwpNSsWXtI3VrTa1/Bg5PvV0JU6Z0NLqu9dsjKYHzEZTqdRwqQ4Y7KOkXEy4wW8p8l3lAWiLTNLk3yXQ91GH0zB5hT3dv8stvWUgPWEdvNUGPMSe3CsWdVzHCCQeShPtdjYs3Y16GaWvpAU3e13CkY93bstDULL17fWWzYqA7nRyVmh29sAQWnxBaoSjJWbFLv3RZ2io1ri6C0rQtLttSmaVUSIgSsplSTI4UrSTkOg+5S2vIC347Ko2pBFPuVYrijdU99MZ5UdF7Lul8nrOlwED4pjd2nV2tI8BICqlFTjvyZ9RjWWNMZJY6CpA6VYuLdtxT9bRIaeYCq+w6J3e9VbrY8/lUsNp8FphdCmbUFJst7qtRLhyE+m8ucoszzZetKla2rU7ii872uDgAvVej+pKd/bNbXdNWmANpxgBeSU3lrt0mQMe5aGm6hV064FzRruplwhzm8plurM8orIu1nuBa2SWHByfikWToWsW+rWlJ9F0OmHZySTz/ABWv6ymSPDHnKvi9qOc49s6EQg84QmJBCEIAEIQgAQhCABCEKGSCEIShYIQhKyAQhCABCEKaAaQS4FOQhSAIQhADHNJMhMkKWRMJpAlSMlYN9kpQYKIgJEjVAuKHTKVNanJWRVAhCFBAkhEhMJgSgGRKftSGpDnEEQEyISEzx2QJ7oGir2BBQhA3agbxCUAiUDCN3uQMNjKceUgESmumcFSkQ2SAhKofF5pdxCKHXBMBGSonmSj1h7gpJk8IpkghCFIAhCEACEIQAIQhAAhCEAENRAHCEKbIbpCd4SoAlwSuwVBEXYiEIQMESiClbylUNgN2iZKcNhMSkdykb7SaLsVjnOHbsk3A4CQZKcGgmAlaGGwUQU8iDCRLQDUKQDzRARQEY5TjgwU6Am1QcIAR3EJoEIE90qklIFrdHH/jfoX0pa/etWQVrdH/ADu0I/5UtT/pmhY9d90yP/tkMj469KunO0v0g9QsPB1W7cPePXOK5cMMbp5XtnpL0a06n1zWrktm5oandN8ME/1rsrxWvbVaFZ1Cs4hzXQZER7lxlFqMV8j1mPLDLiU4bhTfDoKlnxYUbhTIDYyO6Vha0wMJroO5lpjg1sk8qam4cjuqUncMqw3AwhSYrlZM15NSYVkkmJCpseJb8Vcc8QFLdlU2x/BACk3loCimSnnsmiI9kTsJnlOa8momUiTkp0tD0/cUzZYdAhzSpGHiSoWlpEFSEgNkcp7oR8E5dtEgqUS8A4VUGWZU7O0eSbvszypumX7W9+T1Ays3dSf4IAnxGFz/AFXoJ02o29a+BVzHl9a1Nx37ZxEq7QdSv7Wrp90fC7j/AGKjts06bVOMvDk9jz8GYcftUzTKm1zTH6NfeobudQqmW4xHI/kq+6mx21vCS+10zfKabJGv2uk91aad8GVVYWkiVaDmgCFLcbK5SVFqnERKmY4bYn3KpTepmEKU35FPeW2wBMqZr5gyqjXCFKx0ugKbrcqm1wi4HT9ilaAxranLjwqzXBo+OFZY4bRKtTTRmlKjRY75ZQ+S1GgPj2ieViXNq+zrercSA4mJESrbawBJnxU/E33rQuWjVrI1Kv8AX0wNg7k91JdDIssO3zMNh7g8KYmQJVWnuYSyqCHe/up2ugAP5lBW4JKmWWPAAbEK3Z1X0XguANMmCPiqPhAEp7HgkMjHmh7mfu7HfoS6vpptwbijtIdjCzWmGtnI7n3rasXtcfk9zmm7zVHVbBtvcGq0k0XGRHHuVkJ0djT5454UuSBpECSnsqbXyO6iljhuAx2TqLgU7mnsx2lF0aFtdOo1S53DhCj1GzbbgXNMNhwyAog5nB7q5Qrsqg29Uja7EnsnhkUWW4svZLcxqbx278KdpA7lO1Cyp2tQFpJptMtIUDHB3jPHZaoyUlsdB+9ui7TdtdvZgq4S27pFjsuaN0rLDpbhTUapZ4yJI4RwVbrksWlwKFY0KxOREKzeUmBgq24xE8JlUNvrcVQB8oYOySyu9kUK8gcZVc4uXBl1GDxYNDKdVzqflClpOAKS7o7Hesp5B7hR05hVd3keczRcHTLbaobJjspKTN7dxKqtPhk98Kek4N4KdehnlwdDoGvVdIuaVVrS9m5oIHOCvWrC/pajasr0mjLQTxheGMe1v/SXVdI9SP0+7ZZVXD1NQbTJwE/c1wUtqa7fM9RRxhMoVGVae9jpxIhPjd4jyFcjNTTpghCFIAhCEACEIS2ACO6DHZJEoiEWAqEIUACEIRQAhCEUAIQhKAJCYSpHcJiRN0JN6a4TCSAgmhwd4ylTWtAynKGSLM4S7QkHKclbIewgEJUISiiEx2Sbwg8qMgSmoahxgiJSgANwUyAlkqbJGjkpUQhA0eQQhCBxRkpdoSDlOQMkJtSFgPdOSFwBgosKQ1zYHKalc4n4JExIT7gifchCmwBCEKABCEIAEIQgAQhCABCEIAEIQgOQBhwSuyU3vKVBCSQIQhBIreUqbnsjx+aO2wFdykGDKM90IWwUDO6kZ7QUbE9vKGAPmTCQAnnsn95QlAEIQgAOBKbUMgJTwfgmu4CCPMahCEFgLX6Pb/xv0AT7Wp2v37VkLX6OJ/pfoPu1S1H+laseu+65F/2yA8C6lua9j1prppAQ7U7zeIzPrnLjuuumaVxbu1/T2AteW1KgBgzB3Y+OF0vVxJ6w13B/9qXn3zlBpjmukXcOtarTSLSZzPK52NeJCP0Lum61YpeHLg8greGp4R+scjj4JO4W/wBW9MXehXlRzmh1rWcXUnN4DRAC51rOFlnKUZUz0fd3ccFpme/Cs03h44VKn4XQrbPDkd0KVld7jzAft42qcP3QFUaJfMYlWKYImU9tEMsCoNwAUrXgnKrtTm4ITKZXKVKi4w5xhPjxKClypf15R3mduyVogTPCla8RCiY4kQlYY7KyxCyBAT6ZO7kqEVCMDupaTtuDiUFU3TJ3Yy3lTsDSyd3j/sVedxBU1IgHKfupFTd7F9ttZ6xpz7W82OuWN20xMccLz26tKtpXfb1abmvY4zPC7ZrmMea0l1w32QO4/sSa/pNPW9Pfc2rGi5Y0Of5mP/MJXj27joaTUKb8NnE0twOSSrVJ2YOVUAq0nupVWkObggqdh8AccGVTdlk9ti1TcPJTsePJVGSTMKanyrE9iiy2xwjhSg4EYKrsOFKwlpmE0G/MpkywHEDKssqAtACq7zt4UlNzieFYpWIy2GtgOgbuytW9c0KoqN9odvJU/WdlJTflW1aKm+12i5rNpRu6YvLJhgGAO8eZHxWLvJgVWlrgO4hbVpdOt65qPEsfgN8lW1nT3A/KaEBjyCYVSTTLoZPGRVaXNYC7M8KRrSAGk5OVC0kiC0yCnNeQYJyn7/Iqybl1vie1rfZnKu0X0L0OsrkeFploVKlU8I+CcSQ3e32w6PihMTFleGfejPvbZ1jcvpPaRSGWGeVHTOAQMLeuaFPUbEiIqMaQueIfb1vV1O3dXLg7McqzRUkWpbUGPaCVj/74Qe3vUZeB3GU5gJMwlRE3saFF9CvR+T3OXDDAPMrKrUH2rnU3MIbMhWmGAXdwVoObR1CyFPAqgZPmr8U+w06bU9q7GYjX4UzTIxyOFDUpPoktqAgzBlDSWunzWxSUlZslurNC2qmi8Pp+0faniFau7ald0xXpeEn3xws2m+MFWre4FOoNzjtKSfyKrLdrcUqlAW9USe0qGpRqW7juHhPEZS3dudhuLZ2Tx71PbVRdUzSqZdgAqmUe/dGDXaWOZWiBrhEEKZrhjCgqUX2rjScARMyE+m4+ShXZ5zI5L3X5FkElwLsN/mrDCC4O4d+qqniMYVimnKLrc73onqKoanye+q+1hsBd60kjd+q7heHWNw+hcMuGVHNNM8BemdJa9Tv7QUKzz6wAwCrYSoHUlvydOhNDAWB7XfWnbg4Y7K1O1ZSk0twTgBHCanAhVzvyJGoQhWeQAhESiClAEIQgA3A9kIQgAQhCABRkndyeVIojyfigCQ8FI3Iyo09jicQgAf2TE+p2TFKHXA4cJ4AjhMHCeCI5VciGEBKkkeaJHmopkCOTXP2mMpzkx3KlIlDgZEpiJHmhOSCEIQwBCEJRo8gnwPJMbgp8jzQWIICESPNEjzQMIeFCS6VKcnCIPkpQWRhKnv8AZTFIWCEIQAIQhAAhCEACEIQAIQhAAhCBygAQm1O6VvshBWrsVCEILAQhCABEnzQhAAnBhImUwe0noCwgDgJWmHBEEcgpW+0EMAc8A8Ia8eSRx8RSdwlAfM5CEIgnhACHg/BNdwE48H4JruAgjzGoQhBYIVr9G/PLQB/lS1++asg9lr9G46y0An/Clr981YuofdJ/hkCPnXq+qT1hrwAH/tO6H+lcs1rvFvbiOGz4Ve6w8PWOve/VLv716zKR9/Kw4UlGLXoct+hpXluOpdKqaTVO1xbFEt53RheT3um3Om3xs7ljmYBBcInC9QoVK9vVZUoO8TThV+udAodQ6Z+dNOAbVts1c8wD+CXUYkl3I9N0vXLPDwZfEjzLbscBMx3U4cYwotjg5zScsdtMe5LTqAHaQsNtG9tKVMmZvCnDzHKrmoJ2pwJGZVviESltsWA+YgqWXQD5Ks0nzlTtPhj3hF3uU3ZZY4qT1zidoAVZpJJIUtMS+SYwppit0WGFwEqWm6QSVE0giErT4Ce8p16lMtmWWAHKkB8QlRUD4cpxPiEKxNMS22WGvgwp2unhVG+asUyDOYUopbJwZwZB8xyrVvcuoVKdVsAMIPx+KoiZmVIT4IPdNfkUpuLTRU6l0JpZU1SwD3bnF9UHPPl/Fcs1zdxDWkN8iZyvQ7K7a4/JK7N1F7drh7ly/UnTrdMrtq0ARSqglo9481TKPadWE/FjfmjMp1J4U7TAKq02lvvTw87oSpiN7Wy2xxjCmY93BVdjmgDKmYJzKs7mUS9UWA8hsKei/IKrHDJUtMxGEXIqnJ0W2GST5qdgIJKqs55U1N6uhKyhSe5apv21JmQVftH030n21YuNN5nB4PZZYyJBVhj4aRmTwrK2K/GnjlaK2pWhtbnxAlp/WHdVg2H+HhdBb+r1K3NjcSK0bWGMTk8/UsWvbmzrGg9wlhgqj4ZbmqU1kipQ/MGOfx5Kdji8hxxtER5qsHASeynpkBWRd8FM2W7ar6qsKtM5BBg8Jb3SnXTHX1B+cuc3tPuUNKJyeVctqpocvPqSchWN7DaXVSwOnwc8T4g4g8qzTeCcFXNU0ynSaLujllVxj3fFZlNxYTIAjslUmdhtT96L2LTTtfvP2KWm5wqCqHeKeOyrsqbgMKZhxhOpOym3B93mWrq1pX5dVpbhWGXCfCsh7ofDm7SMLUtarreoKtM4nxylvrOhc0vlVESBytEJnT0up712soMzkJ5cCPDyoqJIlrk4EB2OVa5Nlj2dGjZXJowK+WkRCa+gaH6WgXGST4jMKs1zSJqD4K7aVw8G3OZGFFqL2JS7t2Ttcy9ploeQ/lQuimQ0AggKN7Kmn1xWnt/arwpNvaXrKY8QEEpZPe0cXX6O33wIW1DiVO2pkDzVUu8ew8twrDG7nAkwiMr5PP5LiTUnFx8lr6bqFWyrMq2+0PbPPBxBWQwbe8qVj3gSwmQm7t9ipyZ7BoGtUNWsQ23LBUp4qBazdhaC2Z4MryLQNaqaRW30j4HkF8+cr1Swv2ahatuqTTD4Vqm5PtH7u/gtITd2YhOVy22I4QIQhFkhJHCJd7kJJSgLnuhAAImUsDzQAiQuAwSlTXMkzKAHDIlBBET3QMCErnAx7kAIojyfipJHmozyUAIlaQDJSIQDHPIMQmoQgePAS7siXIQgB6a53Ycp0jzTCMzKACXIGfaQhADXRuwnDKQtkylbgwgAdh8BKBKR/wDWfUlBhBK5AiEiUmUiC2lyCEIQCryBCEoQMKCAiQkIjukJAQI02xXewVGzgpxdLSITRhEdiEmKhCEFgIQhAAhCEACEIQAIQhAAgcoQgBrwTwlaIaAUqEACBkwhAwZQLJWKWkJCCOUpdMe5DjJQEVQiEJCY7IGAe0nnBCRrS7xJzmzGUWI07B7im7nJX9k0YSjjsfWhIXR2SjIlABLuyVrjMd0iB7Y+KAHHg/BNdwE48FNfiAgjzGoQhBYIVrdIY6v0L6UtT/pmrJK1ukR/xv0D36la/ftWPX7aTJ9JAj5y6y+eGufSl3965ZQO3ha3VxaestdBH91Lv71yyAQZWDBvGP0OTOVMnY5xIIMHstDTrkMufk9Qj1NXD58oI/ms6iQMnkKZwDhAB+K0beYYM88E1ODOX6/6e+Qak3VLWk75PWJB2+zP1Lk6VNrt1GTD/ECvZ7dlpqtm/Sb4tLI3M3TkjnP2LyvqHSbjRNQqWdzQ9XsJNM9iuXqcfhStHsMOdanH4kTOaCfEefJSt4UTX7nmTClbHAKpi7Q1prYnZHdTA9gqrST34Vim4RBGSFbF7FTdFiiQW5TpBf4SoKROcp7A6ZBTWxJyLR8LTBTqZ3CFFLy2SU9hIiFEZUUSk7LDHRhStMuCrkwRKlFRoI2qxSSJ7kWRwpJPYqFjiVK3PKtW5nnJWSUnGMqdpEAKuABwpG8BF0xOdyanDam4E4960S231S0q2FyWk1B4CeQsoEg47qdkDxD2xwrHT5Ix5XjnaOU1awq6bdusXNcKIO5rv9arNO4n4LvNWsqWuaY1rA11ek7vg/wXC1KL7eo+k9sPYdpBWWce1nQySU0pR4HskgZKtMf4No5VVgJGDHuUtKWvBKVSdlU/hZca6WbXKxTjGeFSLsz2VinUZhWxlbMrl6lhrhuOVYYRCqsLCZjlTMcADPKsT9CpuuCxScTyrDaopw4ZVNhICmacZ7K6M/Iob2LlKo8VG1gTMyfs/wBa0Li2pXtqajQ01m9gMnCz2P3MAHAVi3rC3c2sCS4GCFE0pD4c7xtRfDMSag3Goza8cBSMcdsnlbOsWVGrQ+XW4kD2o5WGHYlzYPl5KtS7C7J8VeRapOOCrdIgyDkHsqLDEAnlWKbh2UqTbM0muGaNE0ag+TVz4K3hzwFi6hZXFrXDdrhTJMHHmtJjmvMcECZVu5DdQthQqHxgeDsnujfotX2Lw5nOMdBg891KwgCZUFzRqWdd1Kq2IICc1w2iO6ZS9TozLdN4481ZoPYHBjj4XYhUaanDQ6Ce3CZS3KIZXCVoZqVp8nq76IJaefIKo17SZaZWxRLKhNOqOeJWZf2rrKs4lvgIncPitMcio62HIs0b8xWGMRMqZjyHyMR5Kq1xIkGRyE9jyYJPKOOSyUnHk1qJbesNvVdOJHnKgo1alhXdTdME4ULHmmQ+ngjn4K8w0r+jkAvHcoaYiamqaJa9P17PlFMiYyoqb/BB9rsoaFw62qOp1ZAGArVeiD/wijx2Qos8/wBR0aj78CSnUgKRjvFAPKr05PIH2qRsNO5NF15HDc0luWwHthzcLquluoH2dZtu+qdjyJk8Lkm1S4bXHCnZU2+JoyFaovlFfidlUe103tuGitSO4HMp4IIkLi+j9fBLbatXOWnBXZNzAY9sKyMr2ZpclJbD0JNr5jGEsOPEfan2G2BAMJIcOY+1LIHtKAtAcmUke8pcHhJ9aAsVI4wJTd480OcCIQRYesPklHjycJgE9pTgduCIRv5IZbi7B5lMPJUgMiUm1vkggjQiHd0ICWwIQhA8eAQhCAE2hKBCEQTwgAQja9EEcoAEQhCADvKEIQDToEIQgZXW4IQhA8QSHhKkdwgcSSg5QhAAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAISFwHKAZEhACoQhAAlakStQA9vCVI3hKlYCVGjbKjUr+AEyGjkIAYcpwPDUvg8khEGUAKDKBgymyQiSgBxePMJpJdykgJUE0CEIQShD2+K1+kvnhoH0naffNWStfpAA9X9P/Sdp9+1Y9fvpMi/7ZEo+busPnnr0f4UvPvnLJbyFrdX46x6gB5/Ot5989ZTZkQsGDaMfocfIqJxAKmZwoQSeVKwgkLQZ27JWurNbupmSMp/Ueit6q0kV6bR8qpUnAkjJODymgv3t2mBGVc066fb1TTc7wPcJCrnjU1TOn0zW/oudd3DPHru3fa1XUq7Sx7DBlDWDDmvXd9edMPBr67aA1Ld4bUf22nIIH1Lg9zjFNzYdMgDiFyMlwl2s9I49q93dE4ImE5sk8lQ8FTMdDseSN0I5UTsa4H2ipWEtdBKgZUcMBSsLpkhOmVylZY34ATx7Khb3Kla7yPZCW5XJWTMy3OU4e0ExrnbRhPYHOMwrSm3dE7HwGgKVlRQRwPJPYn7vIrkq3LJfxhS03SIVRriTCnaSANqsS82UuexNmQpQdgL5UbDIlSMIByJT2VW2i1b3VW3LKlFkteDuAPdVep9C/ONF2q2bQHhu5zG4JIJUzA6fCYHlCuWN4KFQtqAPpOdDu0Imu9F+kzvHLslujz2nVc8l5ZsI5B+xWGuGB35Wv1LoTrKp8upSbWo7B+KxmzvcDEchY/h+I2ZJ0mmTnhSsiR8FW3HbMYnlT03DBJTrizJMsMOeVOH5GO6rNcZgBSt8QM8wmTZR3lxjxHAU7HCOFSpGIjsrAcS3AVsJVuyuUqRepPAgAKRriXQMKrRcQACFZaZCtu9ymTjVl+0r06Q9TWyKmBKzdXsfUV21meKnUG8RwJVhwFQgzlpV6g6ldUDaVjtE+FzeQAplFMu0+ZT/AFcuDAp4cQ7PlKnYIkovLZ1rU9VUmJlh81FTqv2yACR9qqtJhn9x0T0ydxyVYo1HB4lxP1qtScXHcVM0lpBAVq3MspcNlnUNMZqVuLmm8b6QJI84ysDa8ML3CC0xAW/TuKtN4c2CDhwVfUbB5qm7ocObLm8gIao7Oj1vjLw/MzaD5wVaBBExwqTHPJJa0eePJTU6pfhuQeVKdGh0WRUkh3krjKVPUaLqVSNwbAJVKnULBt2g5lSNqkAvYIc05HZT3BiyyhLuWxmvo17ao+hUpzt4PmvS7H8mv0+31rTvLP0TdRV6NVofTqstgWuaQCC2DkEEFchVoUtRotdTkVhGOy/bf0ct2dC9PNPP5stfumryftb7TaroMMa06T7m+fkb9Vq3CMZR3s/IJn5Mn5QrR/7n+p84/wDVVNT/ACZfyg6Bmn6IepSDyPkvC/Z1C8V/iR1D/ah/H+pi/wDUJ+h+Ndb8mX0+XFEO/wB6LqNrgMj5JkpbD8nD8oKn+jreiHqUM7E20r9k0I/xH6h/tQ/j/UiWuc1TR+OD/wAmT0+seHM9FHUTgc4tk4/k1en10H/el6kEc/8ABCv2NQo/xH6h/tQ/j/U5GTTRm74Px2Z+TV6e/wD9KOo//wDVU7Pyb/T0Bt/3qOov/wDWK/YJCf8AxJ6h/tQ/j/URaSCPyHsfyd/T1aXDan+9X1CI/wD25Xd6B6F/TRVtxSvfRnrtFzJy+35/iv09Qj/ErqC/9qH8f6jw06h5n5sD0Jel3aAfR/rO6c/oO32p/wDvJeloZHo/1n9x/rX6SIT/AOJ3Uv8Aah+5/wBRvBR+bh9CXpbIE+j/AFj9wPxSf7yPpa//AE/1n9z/AK1+kiFP+J/U/wDah+5/1JWJI/NsehL0tbo/oBrP7n/Wh3oS9LQ46A1n9z/rX6SIR/id1P8A2ofuf9RuxH5sf7x/pd//AMA1j9yPxSt9B/pcnPo/1iP/AJI/FfpMhH+J/U/9qH7n/UnsR+a9X0NelW2A9Z0BrY3cFtsXf2Ssy89HvXdqC656O1ynHJfptcAfXshfp2kIB5ymx/afr1K54Yv96/qR2I/K2vpmqWUsvNOuaLm8+spPbH2hQNmcyv1NutPtLsGnd2NCtTONtSk1w/iuZ1j0TejrWw4al0VpNYn9b5Mxp+qAuli+1WKf6/T19JX/AAoXwr8z81zgZTF9269+SV6JNaY75Hp15pVV2S+zuiBP/NcHCF5b1J+RLrlsH1elOr7S6aJLaN7RNN5929kg/W0L0Wk+0bo2pdZJPG/+5f0sieKV7HzIhd71X6DPSn0eHVNW6Sun0WSTWtB69kDv4ZMfUFwbhDi0iHDBB5EL2Gk6lpNdBT02RSXyZHa0qEQg4Ge/uR8FsUk+P3kAhCFICyfNIhCABCEIBAhCEDhE90bD5oQgZO1QcIR3hD/DwgZKgSjuk3E/BKO5QSRPxwlHCSolHCAFQhCABCEIAEIQgAQhIcBACoTA8zwnteUAEHyQnbymkyZQAIQhAAlHBSIQAw+9ID4gAU4tBMoawbkEN0OPKEQQhAJ2CVqa7hPHCCRzeEqRvCQuIMQlYA8mQhI7xRKUIAjHJT6nshR+fxTtxdz2QAg4SoQgZKgQhCCQQkkTCVAAtbo4/wDG/QfpS1+9asg9vitfoz55aB9KWv3zVi1+2kyP/tkB83dYmes9fI76rdx+9f8AisdrnBy1+sIPWOvZ41W6/hVcsgDxT5rn4X7sfocfJJMstJjKe1+0qL+9Cc0Q6Dla0rRRRM2qSZHZWGEuIJweygaQMxyp2Yh3uUrYWSNO1r0r63qaNdgGjXaRJ8zwvLOo9EuOnLo06ha/1mW4IIBJ8/cAvQKbnM/SCdzHSD5KfqjTmdUaG+sWl9zbMe9juXYEhoP1LFqsPiwdcnoula/vj4OT8jyIEP8AZMwpqY8X1JptalvVdSuS5j2jgiJ+pI2qXeIiCMQuZ3Vszc1uWGYKkFQnAVdhkzKlYfFEqxPYSUkiwxykb5hQTAICe0mJTQkmVuexaBcBypaTiOVVaS6Mwpmkg8q27KrstNMmVIwKsxymY73qRXJPYkYCHKaYaIVcTPKmZ4hkwp7mzPKq2LNJ3mpM7sKBpggSpidpB5VkHZXdInY4jlI+S7aDDXHKYJmZ5T2Z5VpT3Nmgx7dSt/zXeU5pgQ0+Z7fxXHajptTTbs0nOkCZHlkj+S6trxg8RHHbKlvbCjr+n1GEBtaiJaWjLsd/9u6qyY+9bHQwZo5Y+FPyODL4bAB2ypGOBiCkuqLrasaFRjg5gGCInEpWODnYACzRaK8j37WXKYkgqZgMkqtTdGJUzHY5TplLSjuT0gcqw0FrVUpuIEqw15gYVkdyibvcs0nTyrLCZ5VOk4/3qsMcSeFpiqRTa4Zbpg8p7S7cOx5wqrXHdElTUXEPGcjCsgkkZJtp2jTuKFLVbXIAqUWkD4rnAx9Co/cMAwt+jU9WS5vfJEqLVdPbXp/L6WIAMDhU5o0rR0cWTx8aT5RmUnNgEKdskyOFUDy526Insp6TsxKIGabpbllhAnOVbtq4DDTrNBa7Cos27v8AWp2w+AeVfSYsMzxPujyUr6wdYXDntI9W47YVRoFN5DJg5XSN9Vqlt8kuAGObw7kkwucrWxovILiCJEHuqZqj0OPMtRjUkx247pjgQpWuEAT7SrAbTu3bj5Spg+T5fBKmiJOy/bVfUVmBhmSJX7e+j3HRGgD/ACbbfdNX4c27yHgj2pGV+4no7EdEaBJ/ubbfdMXzP7SHccH1Yjb7VH0OmQhC+WCAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhADSCSjaU5Ciq4AZtPcJdmclOQhRoLIq1FtUQWMcO4cJB+pcB116CvRx6QWvqa507Qp3jxHyy0Hqa3/SLfb+D5C9ETXcq3DqcukksmGTi15pkp0fFvpB/I96r0Q1bzoa+brVsyXfJasU68eTSfAT7sHyXgGqaXqei31XTdXsK9nd0XbalCuwse0+8Ffqa6kHEkwZ7ESFx3X/om6K9I+nutOptKp1qoaW07pgDa9P4O8vdwvonQ/tH1emmsfUF3w9f2v6MreO90fmxI7n+f8eEL1/0t/k29V+jetV1PSWVNX0IAn5RTZ+ltx/e1GD+DmyPOF5BIIkGV9j6Z1bS9WwrPpZKS815r6oVRBCELpCtUwQhIHT2QQKhCEFiVoEIQgmKaYDDpRVwEIOeUDjR7KePZTmtGyVGTBhADXtJQMBKTKEACEIQAIQhAAhCEACR2cpUIAYlanSPJH1IAEIQgAQInKEIAU7YwkQlaghukNkTEpzWncojIdz3UrcclAq97kV+ITHcynOdPZIOUDJUN5wFICk2hN5QSSBwHKQuHKaB5lBiIlFAO96AZMKMSnAwZSgJBBMpUEyZSEx2lTQ3AqEg3HIb/FIXEY2/xR2sixyE3cf71OQl6koaAQ4lOQhFEiHt8Vr9GfPLQPpS1++asg9vitfoz55aB9KWv3zVi6j90yfhkCPmrq75468e350u/vXLLHIWp1f88NeHlqt3965ZTSdwXNxfDH6HBlyTucQRCkYAfEVE7sVKz2StcQJhtOAVO32R8FWp7A0GMqw14gfBOVNsUOzsgQTlXLGsbS4bDv0e4bgeCFSHKnp+Iie5yoapCYsrw5FOPJh+kTp9tcN1ywoEteYJZxyPxXnxcXP3NERgj3r2u0NC7pv0i7na7xMI4xn+S8w6p0GroGq1aNRk0qp3NPx/8lxtXheF3XJ67FqI6vT+NDZrZmPTDjkBPa6HxKZ6pw8THSO/uStAL1QpUqFmmuSy3KnbG33qBnCkYfFlStuCltlmnG0E9k/dmAopEANUlIjvyrYvchNkrR3MqamM8qDdLg3sp6ZamcqKpbMmg+YT2eyod4Ekdk9lTERCaLtCPgmafEFZkYkqq0gkEKWSXDKvi0kVN+6WZaMSnNeAYnlQhwjKVmSnTKi5Tg4JU7Kxt61J9IkA4eAVWp4hPySIEwZVkXTKnJwl3Ib1ZYUri3bqNvTDi0AVNvIbAErj6RDC7cYgwJ7rv7W6YN1G4pucysNjoK5rqbSKlnc/KmU5oVTIWTJiUXaOpCUdXj74PdeRmCQRLSCeAe6maYAPvUFPs5xnyUrHB4hIjK5dyLLHCIU1N+JMKrTMTKna4REKyLSM74LdGpPMKw145VKm5o4CnDxCvU1RnnOiyx3jU9I5kqvTc3Bjsp6bmzEK1Nmeb8y2D4TBVyyrhsUKpHq3eazw4bTCk3EbTEqxq1TEjqHgl3RItV091rUdWZScaRdgg4hU2CDJOScLo6Wy/t32lZ+0vADfisK7tKtjX9XVEtkgH4KnscHTN03HPFTQjZD4VimBySQq7DJ3HlTNdLYTJuzM2kT0nRUDx+qZ+Km1K3pahampSpfpWjxecKqwgAK5b1Nr90w0Dxe8HH9sJp01Q+l1LwTryZzdNoY8gzLcFOB8ZWprlg2m0X9q07HCCP4LKZIPiGTwszVbHo++PanHct0GmWu94X7jejz5kaB9HWv3LF+HNF8bRPcL9xvR58x9A+jrX7lq+ZfaN8OD6yKk7R0qEIXy8AQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEhEpUIqwE2hJsCchFAV69pRrUX0qjQ5jwQ5rhII74K+XfT3+S3SumXHWHo2tBTuo9ZdaYIDKvm6l/emP1eD2jg/VLuCoKoBbA5J+3zH2LodL6xquiZ1m0kqfp5P5MKs/KyrSq0Kr6Nam+nUYS1zHtLXNIJBBBTF9i/lJ/k+Ueora4686Otms1aix1W+tmCBdMEeMDtUAH1gea+Oy1zTteIcPaHkf5fBfor2d9otN17SrNj+NbSXoxHERIAAlQvScCUCEIUDw4BCEIHBCEIAXcU13M+aU8JpJPKABCUNJSEQYQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhAAlHcppMIaTlBD4AMDsmeUOaZwE5vCVA0UqE2hKGiUIQTQ4hsYKgJIOApSYTIQQxuTyEkS6E+AUbRMwggWfcm7hlKeFG32iigH7ilBlNTm8IJQqEIU2TQIQhA8klwCEIUCiFa/RuOsNBPlqlr981ZC1ujvndoR/wAp2v3zVh6in+iT/DID5r6v+eWvN8tVu/vXrLHK1OsSP6aa8Zx+drz72oP5rJLwBIK5uL4Y/Q4EuSc8BSNcGiCq7HgwnuPC1RFnKkWaY3kjdClpiMeSgY+DEqdjge6sMjk2x7cSSpG1ABKjPCVnslQxoNJblqnUgiufbHCl13Q7bqXSjUcQ26oyQdu7cNpx9qgpgGnscYVqyuXWdUVN25rCDHn/ALQFXkxeJBo39P160ea3unseP1G1Lau+3f7TSQ5szt+tNb4SSMjsu99IHTTKN3+fdPaRTudpqNa2Q3LW/wBmVwIJIgg4JXCy4/Cn2yPQZE+5OPD4+ZM2t4fYhS0zOVWYCOVZYIElIuSl8EgJnlStdBhQsI3SpN0OhaFwUt0WGvE5T6b+VCwBxG5TNDMiVKEcrJG1BKma8QqbQQSQMKdvshWR4K5yosMdJU5nB96gZ5qQ1BiCmKlPYs03dihr/EG+RlQseSU9gO4q9NUVzZc9ZDcKSm/vlQNEBqlBg7uysgUzl3bFlrjwG5PB8vetCjTt9UtjYXYk0stf5rLFQgbhzGFZtanqx60GHjkJnHuVInBmeGe3HmchqFrUsbyrbVRtDSNp8wVCz9Hndz2Xca1p9rrdg24bRArgEO28yDhcTsNOrsrYDZBnsVhlHtZvztdqnD4SRjpHxU7eAqlN04GYU7XkAE90IwSk2qLlNsiVI120xyq9KphTMMmSr4tUZpqi3TcI4UzHjlVqakZ5K2LM85F5jgWxhWKbx3bKptdABU7HblcnRRObTLYq+JuwbXDIKmv6TdVti5vhdTz8SqoEeL3Kzp9Q0qpDx4Xc+9Em5Fum1Kxz7JcMw4qNwWw/yUjHz4f1u609bst4Zd2jTGSY9yzKYbAqzkjKRLc1aioSqPBNS5z5qyDtPmDyPMKox4yQe6na6YlXIxybZfpFtamaNYF1I+y3yWDqtm+zruMgsIEFa9KoZ8LsK0y3ttQtqlCuBIBAJ9/+wVWSF7nV6braXgZHszmaXhjf3OF+5Xo6n+g3T/0ba/ctX4bVKNWi9wqg7g4gA++F+5Po6+Y3T/0ba/csXyv7RvhwfWX8jsx2R0yEIXy8AQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEJpeAmPrAcFAEqY54HdQOr+FQvuPegCy+sOFE6sDIMEeRVV9f3qF9dQ2luwLVWqx4IeRABgRP2L43/Kk9DzOntSPXnTdps0/UKm29o0RijXJkVG+TX8x2cV9cOr8rH6j0jTOqNGven9Zo+us7+i6jVZ32nBIPYiZnthdv2e6xm6Jro6nH8PDQc7H5tiIlpaQcjbxB8vchb3XPSd90T1XqPTN+JqWlZwY4CBUYRua5vuLcrB/kv07pc8dVhhmhupJP96sqap0CEIVxKBL/wBGUkiQJyU4YO2Duz4Yz9nKWcowXdPgs5G7v8VdR0H6NurvSTqg0rpjTHVy07ateodtCkPNz+PqGT7l6j6IfyV+outfUa71m2rpOjvIcyiRFxXbzgfqA+Zz5AL7G6Y6R0Do3SqOjdN6TRsLSg2BTpNGT3cTyT7yvmntL9oGDQ3pun+/k3t+S+nqSlfJ+anWHT1XpTqnVumal38pdpl2+1dWDNgqFvJ29hPHwWOGweV2fplDv99nq0kz/wClK3/2rjl77pmWWfR4suR+9KMW/rSFSoVroSOMmUIW8kEIQgAQhCABCEIAEccoSP5QAbgeyE1K1ADkIQgAQhCAEIkRMJuwj9aU9ESgh8AwQOe6cgCEIHXAIQhBIIQhACOSJXcQmjhArFTWshxKdBSgFBBEOSnt4TQDJTgIQShUIQgdAhCEEghCEEMFr9HAf0u0HH907X75qyFr9HEDq7QZP907X75qx9Q+6T/DIlHzN1kP+OWv5/ureffOWU0SYWp1lI6y18z/AHVvPvnLMpiSDK5ONvsh9Dzc+R4AHCkiQEzA7qRpBxK0J+aK5tVQ9ol0hSMcQSPJMYIMJ7QZPxTKbKWWJBTqfBTByR5J9MYKsi7K3JUTt7YlSFo8LhzPCY2I5TxUAPExlTdFff5I07Y07yyr6XeBtRj2HaHcT2/jC8i17Sa2janWsnUyxjHEsPuPAH2hemsL2vZcNeBmfemdaaKzqLRBc2rGm4Z4neHxYj8Fh1mBZF3Lk9H0fWfpUP0ab3hweS79rQ+PqUgfLfIlR1/0VQFzY9VLXNPcgwlPYg85XIuje3s16EwcW5JlTMMkFVmgmArNMARlWxn5Mo+RI10OhSNcZKjAG6ZUrWjJlWJla5JGvHs5UzfZVenkyrDTiCrYvYTJuOY53E8qZucKEQHNEzKkB2u4TGaTXBPT5UzDLpULOVYYQG7k6FnwS7pbA5CfTkhRU8gnzU1LGFcil7Eu0ho4wpmENMjk91A92BCexxEYlW43TKZNWW6Fw63qh4eWteYeIwQqHVWk020Pl1jRAa7Ltv60nCt0jTlxqd+J7K3YXNF02l00ua7AB4S5samtuTVpdQot4ZvaRwA8LQW98H7FOCXgO7RCv63otXR7na7xUnwQ4DBVF3hcBGCsa9CM8Xp5PG2S0yeyna4zBVemYMQpx7SmjFPJZZY44VimYJKqtdHZStJGJV0PdK5zRdaQRAUzDtiVTpnhW6YBHtK6MmzJOTfBaa4OAgKyzxHaeFTAgAAqek8zKdSoo79zQtLltPfaVcsqYHuCxtTsnWFw+i0eBx3g/wAleDfWDJyDIK0vVMvrV1Cpt9Ywe0e8Ikr3TN+m1Hj3hnt6M5igADBjKlyDzhQvY+nUILC2DkHspi6QPf3Sp1tZXk57X5FmkByO6ll7Nr2n2DulV6ZJMKxTe149W/hpkq1FG/EXTLOpae2/tRqLG/pIBMea/aP0dfMbp736Zan/AETQvxetaxp3LTk0S72Z/kv2k9H4H9CtCjj83W0fu2r5X9pMOyOD6s9XodatVDt81ydGhCF8rN4IQhAAhCEACEIQAIQhAAhCQmAgBUJhqZiEF6Xvj6hdj0Jm/wCCXeEd0fUByEzf5BKH+Y/ipTT4AchJuHdMdUaP1lIEiQuA5UDqwGZ/ioX1h/fIAsurABQmuZ5VV9bPtKF1fPtIAuPrnzULq5jlU6lef1lF67B8SALjriByoH1j5qo+v/jKF9b/AB0AXH1z5qF1xzlVKlwe4P2ry/0ien7o7oH1lo2qNW1RkgWltUENd/jvg7fhBPuW7Q9P1PUMjx6aDlLyItHp1/qlpp1tUvb+6pW9vSaXPq1HBrWgdyTx9cfxC+ePSh+VNbUDX0X0dsFeqPDU1Gq39GCP/wAtp9r4nHuK8U669K/WHpDuXP1rUCyzDv0dlQllFscYOXH3n6oXHAR3+ryX172d+z2Gn7dR1N90vRcL6+odyLWq6rqeu31bVdWv693eXB3VK1V5LyeInyjsIVQYJQDAPuSTOV9PxwhixqENkv3C9r5BH+3MKWhb1rqvTtrWjUrVapDWMY3c5zjwABk/2r6G9EX5JOudR1KWs+kJ9TS9OgPbZNH/AAiuPJx/5Mfx9wXI6v1/Q9FxueqnT8l5sc8X6K9H3VvpB1Vmk9LaVVuXkgVapBbSot/vnvjwj3ZJ7BfY/of/ACYOlegG0dW14UdZ1thDvWVKUUaDgP8Ak2HuDwTnuIXq/THRmgdHaXT0fpzT6Fja0hhlJgG4+bj+sfec+9bTaZaI3z9S+He0Ptrres/qMS7MXouX9SdlwNbT2s2gcdpSnhPj3pjjDSfILxNU0iLs/Nf0zgj0sdXe7Vaw/iPwXFrtfTPn0tdXN89Wrj+K4oiDC/V3Rv8Ap+H8Ef8A4oAQhC6RFpAhCEB3IEIQgkEIQgASP5SpHZygBqVqSD5JWoAchCEEdyBCEDKCQStRt96UCEEpAhCEDAhCEACEIQAjuUhwJSu5SHIhArE8XmlaSDkoQgYQCJSoQgAQhCCUCEIQSCEIQALV6R+d+g/Sdr9+1ZS1ekfnfoP0na/ftWPqH3Sf4ZEo+Z+ss9Za+P8AKl4f9M5ZLCZhanWRI6x18/5VvPvnLLpkHsuTjfuR/ceZm9yQCU9ntQmNT2kAq6O2xTMsUy0Ce6mY4KuMjClptPKYqk9ice0U9uMKJhJyVMzLSShS7TPKVbEjRLVIwta0giZTQQ0INUs4bIKHNlfeoomouaZdt5VzTbk0KrmVHQx4hUaNWBBYpGQ8EnnsofvclcNTPBkWbE6ceP7nJekDps6VXbqjXbrZ07sebj+AXGsLZluQeCvbja2/Udg7TLzbtMEOdngryDWLB+lajXsarCNjnFhjBE4XL1OPsl3Lg9utRHWY454ceZBMD4J9M8e9QwRtJeDu5A7J7SRx5qhRKZzSexO32lK3gqAVGhwBUzXjKtTpFSlXJNRMGVI5wkEeaga8AKRrgXgR2VkXsEpposYDgnzJlROIP1KQQ0ie6sTvYyye9lljgE4PMAYyVEJA96laAQrI7lbbZYY8NbhS0zKpsJIIJUtJ5aeVYpWyiUqZbnsVPTc2AVU3biFOz2VdHZlbfcTtMk4UtMeIGTM4KgY4BTB4HCsi1e5XSlszQubejrdi6xDtr2ncJXC3tKpaXL7OsZdSMMPmF1trXfbV21Gn9ID4j+qQm9T6TSvbalqVvSDazXBjhHJJWbNDfuidGOT9Mw0/jj/FHJU3AmVaYZMqpTpu3lk+yYKsUznCoUvI5snTLLc4Kex5ccqFhO4BTUwBmFapGSUrZZZgKxSMH4qs0jbhTUSZGVYnQkpJF2YUtLMKs5xHdT0SYGU9mdyTZapkzCuUnBu0O4BCo0yZVlj55TrgjxHj96PJNq+n+vom7pRvmXLni6Xy0eGP4rprO6bWq/J3jcHchZOqWHyaoX0mEUzJEpKp2dTxVq8HiQ5XJXomXQpxjICr0i1o3gqVtVpOVclaMMpryZaoHdUZPmMr9q/R6I6I0Ef5Otvu2r8VbcB1Vm0dwv2r9H3zI0H6Otvu2r5d9pe8cH1Z2+h/HM6JCEL5QejBCEIAEIQgAQhCABCEIAFBfXVCytKt5dVm0qNFpqVKj3ANY0ZJJPAAU65z0jCeguoR/ky5+7cmhDxJKF1exK3ZzNL8oj0H1ZLPSr0s4AcjU6X4pf8A+4b0IAmfSp0wf/5Kl+K/HLTr59B5osIFMOI2ntn/AFLUqU3EirT2gHlfWcX2b6WSUvGe6XkuTBrtTk08e+CtH68//wBw/oQ//VLpn/8AqNL8U5n5QXoUqENp+lHpgl2Gj85Usn7V+QoqS+CQfqVim47XARBxwtH+GOma93O/3I4P/EM6vtR+xdh6UPR5q7hS0rrXQ7uocBtG/pOdPw3St1l9Re0OpVA9pzuElv28L8XqYeXh+5sg8916H0T6TOtelrikNE6m1S0jIFK6cG/YTCxZ/sum3+o1Cv5pr+Rr0XXlnl2TjR+sBuSR2jsRlQPrtPJXxj0L+V71npFRlLrO2o65aEhr6tPbTuGDzEeFx9xglfT3R/pB6Z9IGkt1jpnUWV6ZA9Yx/hfSPk9vLT/BeH6v7Na/obvVQqPqt0eh7lLdHWGu3byq9Su3zVZ9aBtOIxCgfcNXBAuPr+9QuriclVqly1V3XLScoAturt81C64EGCqrqwdMEAgTJXNdWdf9KdF2rrjqLWaNp3bTJDqr/c1jZLj7sfFXafT5dVNQwxcn8g86Opc8vIDeTj4/61x3XPpU6P6Btwde1Vjbl7SaVnT8derHYM5HxdC+fevvynte1p1ax6LtqmlWhBYLmoWuuXe8D2WSPifrXi93e3moXFS7vrqrXr1nbqlSo8uc4+8nlfSeh/ZvqNTWbqT7I/6fP+hHckeqekb8orq/q71mn6KXaLpb5btovPrqw/xn9vgPtXkrvEZcZceSckoAAMgRPMYlK4AiV9c0HR9J0vGoaWPal5+Yq3FalTQ6FsdMdJ9SdZ6kzSemNIub+6qGNlNnhb73OOGjzJ49625tVh0uJ5s0lGK82HbZjnkgmJE57Dz+C9H9F3oH649KFRl3YWZstI3Q+/uGwwj/ABBy/wCI8PvXv/om/JJ0bp80Nc9Ib6WqXwh7bJhPyek7tPeoR74avo21s7W2t6dvb29OlTptDWsYAA0eQhfJvaL7SIRcsHSFbX7T4/JDrY849F3oA6H9GVJlxaWYv9Vj9Jf3IDnzGQwcMGewn3r0ynSYx+8DMR8ApNo8kQF8m1Wq1Guy+NqZuUvmAqEIVIAoqnsO+BUqiqew74FQ/iQH5s+mb/3t9XfS9dcW72iuz9NBj0tdXEf4XrLi+V+rOjf9Pwfgj/8AFACEIXSFcbYIQhBHawQhCBwQhCABCEIAXcUhMoQgBO4CVwgSEe9BM8oEcbYiUcpwAjhEBBYkCEIQMCEIQAIQhAAjHdCRwJ4QAOicJEbXeaOOUCsQ4MJUHJkoQMCEIQAIQhBKBCEIJBCEIAFq9I/O/QfpO1+/aspavSPzv0H6Ttfv2rH1D7pP8MiUfMvWY/446/j+6t5985Y7eVr9ZuP9MeoJ/wAKXn3zlkNOZC4+J3CJ5WbLDcNTmxhRguxhSsDcLQmihvzJgRHKkpz2UQHYKehzBQ5UJJ7EjeQpaZhp+KgJG7w8FSj2UvcZXK2Sh08px4HxUTDuAAzCe8ujAU7GfJIkHClpAxPZRUocBJ5U5gENYcKxLYzOW9k9rWqW7tzSPOVR690Qavp9tq1rQ3VWgsqFvHhafwVyl7MLQ0i4inUsnkGm9rmva4Tg4P8AAlJlgpQo7XQ9YsOpWCb92a/ceJMAoGrTqMcKjzI3DjCeHgnjhdD11oL9J1R/yWgGW1WXtPOJH8yubLmNETwMrjS/VSpnpM2PwpV5DnGakqwwFQsaAd7uD2VhT3FO1C0sypTzjyUVPwmVPLdoM5VseCtyVD2OhuU8PzlRN5TyfFCsW25Q5WWQ8xwrFMjmf1Sqgc6MKam4w0EccqyLoRuiZuThPaFHTMSQnh5JTRe5lmqZNmArFM+HJVZp4lTtMhaIu2CdEjJx8VYZgSoaamp+9OnRX3VuSNYXkEBaFnespvFO4LSx0N8R96pUn7eDhD6baxEngzMKX7yoqjlyYpeJi5XPzRmdT6Q6xvZtWO9U8ySMhY9PLsLv7cW1/YO066aKlWC1ru/2rh7u2qWN4+yc3aWce9smP7Fky464NuoxxnBZsXD/AIDqftBS7R/ffxVcOLTDuVI0uJGOUQ3OP3bltoAZIKlpHw9+VAz2VPR5CsK57MsNktHdWacqBgAOPNWKbmgwSnW+xU9tyemccqWnPZQNIBJnlT0+FYiic+7Ys0A1rhUDgHBaDhT1K3fQc0bg0uz7lmURux71bouDKgLCZOMeSntst0uolppql7vmYL7eraXDqLhtaPNPazEhs+9dBq9g65shXohoqj2vgufYS39C7DmyCn7q2NmfHCEouK2krLVviqz4hftb6PvmRoP0dbfdtX4o2zmmqxoMmQv2t9H3zI0H6Otvumr5d9pXw4Pqzs9C3lNnRoQhfKD0YIQhAAhCEACEkprngcFAD0khROrGMKJ1xAiUAWC9g81znpBrgdD6+TwNNufu3LVqXD1zXX9dzuidfETOmXP3bldpleaH1X8w4Pxf1C3pb3XVty45j4lWdHv3maNeCDgSqtGsGONJ/DiRHvlLUom2O9uAcgr9O4dscfy/kRkUcykq5Nipbtp1JZ7JEypKZA7hVdMu2V6ZpPf4x3Ktmkabx6/I7QtmKW+54PqujeklstmWaXte5WmVXUntc2cFVKTmnE91cGzaIKv2b34OTfarjydfoGqCqwNqnPbPC7voLrnW/R91HR13RLhzRO24o7op16X6zHfHsexC8h0q7FKuCThdnZXlK4pAtIBGIPdU5tLi1WOWHKrjJNNPf8/yPZdI6ktRjUJ/Ej9F+nOqbHqrQbHqDTXF1C+otqtnkE8tPvBkK+65kSBxyvA/yV+oq9x0nqmg16pczTbsVaJJktp1GkkfDc0n613HWnpl6H6J3UdU1dtxejiytpq1j8QDDR/zoX5v6n0LUYOp5NFp4uXa3+7yO/F2jvn3WYHI8uy5jqz0idJdE0TX1/V6NB4kiiDurPPuYO3vML5y6z/KW6t1ttSz6apjR7ZxMPB31j79xw0/AfWvIbi6ur66fd3txUuK9TLqtV5e93xcTJ+tex6R9muoz1k6jPsj/pW7/P0B5Ip7HtvXv5TeuamKmn9E2v5rtnHb8rqAPruHuHss/iV4rf39/qd0+91G7q3NeoSXVKlQvcfrOVDKJ7L6r0voGh6RjUNNBfWtyO62RtgO8k73BKWgn398pGsLyGNlxJiBz9i7DUYLn+IjVMSRzPeFLbWt3eXFOztLetWr1nbadKkzc95nhogk/UF656L/AMmbrv0gep1LUaTtA0p8EV7phFaq3/EpHJb/AIzoHkCvrT0beg3of0Z0d2i6Y2rfOA9ZfXEPrPPuJ9ke4cLwXXfb/p/Srxad+Jk9PJP5ssUfU+b/AEWfkj9R9TPp6t15UfpFhIeLSn/6zVHkSZFMe8y7PZfWvRvQvS3Qmls0npbRaNjQYAHBjfE8+bnHLj7yuhpggklPXxnrHtF1Drsu7VTfb5RWyX9RiMtxAHxwl4H1wnoXC7dqAEIQmAEIQgAUbvZPwUiYfZUeaA/Nb0zg/wC+z1f9LVv7Vxe2V23pn/8Aez1d9K1v5Li1+rejK+n4PwR/khXKmN2kIT+xTF0iO4IKIPknDhB4U0ONQhCUAQhCABCEIAEIQgAQjtKRADxwhNQgmxyE1K1BKYqEIQSCEIQAJC6E5vKYeUAEyggluEJJd2QRQqEIQSCEIQAIQhBKBCEIJBCEIAFq9I/O/QfpO1+/aspavSPzv0H6Ttfv2rH1D7pP8MiUfMfWmeseoPpS7+/cshgiAtfrVs9Z9QAGP/Sl1984rHpgh0yuLi+CK+R5LI2WIOApW4IULjwU8AnMp07ZRbZZYRKlaR2VZkyM8qwzBIUt0VylQ4HPBUzXDao8I3ho80L3uTFOSRIwluPNStlx5+1Qtf3hTNMgHhNFb0ZZScidjYIEjCfI9ZCjYCDHKWCHASrk6EstNIBDuynpnawVKRAc8/wUES2CFYpUw2HfZ7ky3QybXBNq+mN6i0SpSBaK9Fm0Yye//wBq8ZuLV1vXrWtQO3MJGRHGP5L2uyuzbVWuqRAPMcg4/muN9IfS9S1unaraN3W7qjSXe5xz/aubrNPvaPadP1L6npU38cOTgWuIADuysDdtmVA5hY/cSDuyPgpg/wDRgwsSq9iuU3Y4F0bpUgcXNx2ymM9lSgeFXRboTkfSJKlOHSoqWMKV2YViZD2WxNTOJJwpmHBVVriMeasMA/vlajPNsmZwpGcqNphsp7DOU8VuVttk5GAFOwy0KtxBlWWeyFeheSWmY+vCmYRkKs13iAjurDIkmU6ZkcnZM3hSsd6uXESDjCiZkKUHsQpsjv7WiSi59sceJ5zhT61pdHVLR17RgVQxtOAMyJJPw8Sga2Tk5VqxvHWt02GjILfiDH4KZR74bGnQ6iGKfh5fhl/BnE7Hs3ioMgnPkOVKzkd4ELc6i0b5E913QG6lUcd/uBj/AFrEpAGCz2VhXdHko1GHwZ15FhnCnodlABDZU1F0AGFbFtmOb3LLXAHKnZkyqwyVPTE9090Z5skLiDyrNFxjKrBpMFXKYAHCuiZYydsntyBlWrdxp1fE3DlBRAAVulVIdJg/FWRVkTlXJdoXIFY0XtO14HIxysnXNL+S3brmm3wO8WPetOm4E7gAFcFFt3auoPeeCGglNKKR0+n6qOaP6LlfPD9DlLYNFVlSREhftb6PTPRGgfR1t921fioLF1ne+qqE+sDhHlEr9qvR58yNAH+Trb7pq+WfaXtHB9X/ACO/0GM4OcZ8nSISTCNwHdfKD0YqQkDkqN9YNUL6s5lAFouA7qN9UAe0qb63+MoX1szuQBbNbJyo31+fEqZrgE5UNSuDw5AFt9cxhyhfWMe0qprY5UL6480AWn13f3y57rusT0Xr2f7m3P3blovre9c/1xWno7XRP9zbn7ty0aT/AJ8PqgPxzMEknkEkfaVeo1W3FL1TyN3AVCo6SQPM/wBpT7cgGT2X6Zwu4Q+if8DJGbi2iU06lo+GnxzPuW/ZV2Xtt6t0h7YGVkAW1xRDK07mnw5TKFzcWlbBh8jaO0K66ZTqcMM8O2a2Z0DGOackBTyduTj3KO3qNuqIqgchJTe4u9WcLXGfceB1mCWim4TL1s8NIBwtnTb0UKrae4kEzlY1FgBBOVbFLbUbUBgK69qM+DVS08u+J6TpHU2u6XZ3Npo+q17SletDK7aVQtFRrZImM8udwQFRqkFxJM5nxCSf9vrWPpl4GtayZPvWvPrGgj4pMWlwwm8kYrufn5n0XQ6qOqwpp7gZ8kMI3TBSkEHhLtqPeKLaZLyQA1oku+A7q2c44k29l6m5xTEJ2yYJ+ASg7nDaC6cQBmV676PvyYvSR1oaV3fWZ0PT3kH114yKjm+baftfbC+pPRr+TZ6OvR8xt2NP/OuqN5vL3xlh/wDhs9lnxA3e/gDxfWvb3p/Sk4Y34k/SPH5sdQ2tnyf6O/ycfSN6RHsuaenjSNNqQXXl8C2R32Mglx+qPevrL0bfk3+j/wBHzKN42xbqmpMaCbu8AcWu7lrfZb9WfjyvUW0G0mhtNoYBwB/tlTMENAmYC+QdX9sepdcb7pdkH5Lb95NJEVO29WRtgAdh3UwAA4SoXl6CxB9SVCFIAhCEACEIQAIQhAAo3YbKkUbvYKjzQH5semcg+lnq76Vrfy/BcaBK7H0zf+9rq76Vrfy/FccDC/V3Rv8Ap+D8Ef8A4ohpMCCEw5Ke53uTF0WR2ocOEHhA4QeEyGGpEqQ9vikAdBRtKUcITpJkMTaUbSlQhpAmNIIQnHhNSskWPCU0CMJ49g/FMLoPCgHsgkJeUwZdCeOUAhdpQBCVCBqBCEIJBJuCVNQQ2O3gZMphcEESk2oIsUZSpOGgoQSKhCEEghCEEtAhCEAgQhCCQQhCABavSPzv0H6Ttfv2rKWr0j879B+k7X79qx9Q+6T/AAyJR8y9afPLqD6Uu/vnBYrPaWz1mf8Ajp1B9KXf37ljjErhYZe7H6Hj8hKDPPZTU27gFC2IU9N0AQru5IobpWSFuyCfqUjHGSoKlSSAcwn0yZKhysyznZISfWFoUjGSMqIe2Sp2E7eUXRle/INVlg8IPvVdnZWmtJaIVkBGkT08xKeGBz8qOnI2qwwCZhWeZPaibYdmApafEOTWkkY4CfTbuGVekT2E49XEkT2A96uV7enq+lVNIu2DeQSxx49yp7GgSeeytWFYsqeL4fUjJDxI9pv6dq5aDURn5N0zxTU9KraZeVLaoWltMkNgqAs2jbOF6d6SenaNewbqVlSaSyWuIPcgn+S8zeGVWMcTtc05HmuDPC8MnFnpNXjUJ90Phe6FZxlSBw4UXuShQnuZSYO2iWqYEkAlQMzKkaTHKujyVzbJmbZz2UzT4dzeFWZypmP/AEe0cK2PJRIsNd4RPdTMIjCgHAUlL2vqTx5KWycEkZVhjhACrA9lM3lXlLk7JGnxyOysMmFWb7RVmn7RTRK5Fim6BlSggwq6mYnKXwTtIBBSkg1Q5ntAfUogSTypmgEZVkCmnJNI0aIZqFo+wugHF7AB9n+tctrNi7Sbs0XNG0uO2MyOxW/bVXUXtqRgBT6tZM1axbVY3fWYQHRhZ80Nzs45LW4PCfxrz8zkpBYTPZFN7oB7KG4o1mPDd23a6CPNT0W7xJ81THk4M3JScJcosU3F3KtsBBwqrRt+xWaDiQCT5q1FMmyw1wAAVhnCpAnfEqzTJOCVbEpiXLeoJ8RwrJLP1DKo0REwrlLPKsQuTdFqjwPerlJzm7XNMAHKrUGzwrNEgHZUGDwrVutzHLui7i6JdXsWXFFl/TaNzY+PK/X/ANH7y3ojQZ5GnW0/umr8jrepTaBQqtDg6BnyX61dG1RT6R0amzgafbfdhfKftK3WD6v+R9F6FqFq4uT+I6Q18wo33HvVM1xPKhqV47r5Sd4tvrz3UL7jESqhr45UT6480AWn3HvUb6+VTfX96hfcZ5QBbfWHmoXVgJyqjrjnKhNeZygC264gcqCpWB5Kq1K8d1C6vLSZ9kSf8X3lAF2pX965/rOvu6S1ts86fcD/AEblznVvpm9GvRbajeoOsrChWbj1TKwrVT8Kbcg/FfOnpS/Lt6WZZX3TvRnSV9qFS6o1Lc3d6/1FJu4EbmtG5z+ePAPeeF3el9E1+qzQyY8b7bW4niQex8Uh49aWHmJn6ypmEA4VNlQSGkHcJBJjOTEeWIVmm8L9A4bWOL+ST+VGCeSmyw2oXVW0wyNnfzV+4oNrhtdroqAez5rNB3OgK7b1vVM8ZkK5MfFkuHZPeyawvK1s0PqE+qOAByuhZSY6kK7JyJAPK5q7t9jTXo+JpHmtLQNSDHi3uX4c1XY5dpyeqaGOsXa17yNu13VDBxCtlzxUDCJHmoHljAH03Y5MQCfrPC73oH0PekX0ivY3pbpe8uabjm5qN2UWjzL3bWkfAyrM+t0+ixPLqJKK+bo8XHTZJ5HghFuRy9Cr6pwAy4/wXW9O2Gqa5Wo2Wladc3tzVO1lKhTLnuI5gCZX016NfyF7Kh6q/wDSVrzrqp+tp9h4KYM/rVY3O+ADfKTyfpnpL0e9IdCWLbPpbp+x05sAOdSpgOcB5uyT9ZK8F1f7SdFpF2aFeJP14j/c9b0Tp2s08+7K6XofJfo//JD606jFK96zuKehWj8+ogVLl494B2s+BM+YC+lfR56CPRv6OzTraPotOvftEm8uf0tbd5tkQz/owvRNrfIJ0DcD3hfLOre1HU+sy/zORqPonS/ceubXkhraFJmGMAHAjsnhoaIASoXArexRNo4RwlQpAEIQgAQhCABCEIAEIQgAQhCABMd7KemH2VHmgPzX9M4A9LPV30rW/kuMXaemf/3s9XfStb+S4tfq/ov/AE7D+CP/AMUQxHT2TYd5J6F0nG2CAcIQhNRFhATXAYTk1/ZFILFkpRkIgbSYQOEPYFuCSSlTCkbGHnKTaENyEqEADAhI5kiUqR5IbgqWtgEDADu7p0AIHAQooAQhKOChkpjS4DlIagBSETymkCeEpLHesCTcE3YUbCMlAo7cEoeAmwPJEDyQA/c1wEo+CaAITkDIEIQgegQhCABCEIIewIQkcYaSEEoVCQcJUENgtXpH536D9J2v37VlLV6R+d+g/SVr9+1Y+ofdJ/hkSj5j6x8XWev+f50uvvnLIPtLX6v+euun/Kl3965ZAB3Lg4p3ij9Dx85JSbJOwUo9nCikBsJ7XDbE5TGGc7YokhS0wdwwmUxn4KamCpRme7JWvG2MSpASWxCjFMST2U7NobAOUwrH0zHZWab4KgpiDLsKbEiFbBUQWKTd8nuFIzMptAclObyVdTGRPTHq8jsrDDMH3quHDaRKnpCQE8U0tyVyWXAQDjAUjHA1G/BRuGB8EUz4ldEWRoto07q3r2dWCKokEiYwV431foVTRdQDHA+rqAGdu3sPJeuNNUEVKRMtPHuWf15og17RDc0p9bR8lj1mDxF3nqOl51rsD0stmt0eM03y4NHA7qbnhMdbutnuoOBBpuLDPmDB/sStIDYK5CVKiuUpJ+9yPHKnYQDkqu0ycKXsD5q6PBVLImiYNBcSCpWRBUDHEYUtPJI7q1NFNkrcnCnYYAUTAQJKkb5qyLVFcp7UTtfA4UjDuMqD9UKWliJTR5MsuSwzkqwwiDlV2YJU1MjsrFKiEydjiRCmBgKrTcRyrMjanTsWZKH4GFKwgnlV2kbQpabhITx5KHsWhlsBWLG8NrUjbO/MKmxxn4KZrctdy4Dw/BWUnsWYs6wTWSPkUeptKrMrC8pDcxw3HHCyqfh27nY5J8l2trUZe277W4wXDaCuWvtPfZ3L6FXh2QVkeNY5OzRrcSzx/SoefJCGkncB4TwYUrB4kwb2MbTjhS0x4h7kUnvE4eRNOmWabcZVlgkKs3knzVmi47VfHgSPBLSbD5V2l7Z+CqUMn4qy0lriT5QrY8FUtluW6RyB5qz6ptWGh20tPIVOi8GBOQr1MEtD6eSSrlwZnyXrWmadVrnZMgL9YOkq8dK6MDz+brfH/QC/KC0e41GmpiCF+qHS9wB01pB3f3Pt/wDuBfLvtMTccH1l/I9f7KypzTOgfXyoXXHKqvrkiQeVAa+SNwJ9xlfILPbVZcNwIUFS45ysrU9e0rSKJr6pqlraUwJLq1ZrAPtK816k/Kd9DvTZdTuOsqN9Wp8UdPY+u4/AgBv/AGl0NN0zWap1hxSl9E2UZNThwK8s6PW31jExg4HxVapWIdBwV8r9SflwWb31KXRvRdaqIhtfUK4bPv8AVs/8S81138qD0q9QTTOtU9KoOmW2VFrSB5bjn+K9NpPYLq2r3yQUE/XZnNl1zRxdXf8AI+5NX17SdBs3ahrOp2dhbMGa11XbSYPrcQF411j+WH6D+lzUo23U1TXLmng0dLpetAd3HrCAwf8AWXwL1/c67f6k+/1jV7/Un3OWuu7h1Qgc43Ex8IXKeMiH8jsTn4r1Gi+zzDj+95Lry8hdR1KcKUIrfj5n171Z+X1rVzuodE9GWtoDhtxqFQ1XH402QPtMLw/rH0++lzryrUb1F1pfm3dH/BbN3yW3/wCpSiT7zK85p4AUrfaK9doOgdL0L/VY4380crNrc2T4pFqo+pUfLT4pmZ5PvlNvrJmpUPW0TFVghwCUEggj6lLb1DRqAtEtd7a7ssHfGooNHqnp81+TOb9U/eYZG3BU1J4BjgrR1fTqjf8Ah1qD6moYkZBVTSNH1XXbpthoumXd7dVDtbStqLqj3HyhoJWOeSGJfrWkl67HZyP9qL5G03lxgAmVOyeYwV716NPyFfT710Kd3qOh23TNhU2u9fq9Ta8tP/wWy/6nBuV9Wejr/c7PRX036u8601C+6mu2w5zKkULcnt4GEk/W4j3Lzuv9sOldPuLyd8l5LdfwCOnyZNz8+Oken+ouq9RZofTmhahq95UkNtrW3fXfnAJABge84X0P6Ov9z69LnVFwzUOrLm26YsnEO9XVd6242+QYx0N+Bd9S/RTpjoPpLouwbpfSfTdhpNowg+qtaDaYJ8zAyfecreDcRtj614PqH2g6zPa0cFBevmdDwVKCjPyPB/Rr+R76IvR/6m5u9Mq9RajRh3ynVoqsB/xaQhg+sE+8r3K0taNpSFC3oMp02QGta0NAHkAOFMGmchOAIXidVrdTrpvJqJOTfq7GjixxfcluAEDhKhCzJUqLAQhCkAQhCABCEIAEIQgAQhCABCEIAEJNwiUbgo7knQCppmeEGoxvtGPiqmpavpmkWtS91O+o2tvSEvqVXbWtHvJUuLl7seWFFovY3lzRHMlc91X1n0z0XpdTVuptYt7C2YDDqjgC4/3rW8ud7hleCelX8sDRdLqVdL9G9uNTuWy039ZpFFh48DTBf/2R8V8sdWdZ9Vdb6k/V+qNYuL65cSBvf4KQ8mN4a34QvddA9gNf1Nxy6peHj/8Ay/cSnRZ9IuuWXU/X2v8AUWmF5s9Rv6txQ3jaQwnBI7f25XPJACCEq/QGkwLTYIYY8RSS/LYruwQhC0gCEIQAIQhQwYIQiQlF3BN9WPNLIghKir5GjsIGgGZSoRITJUSwQiZQpIBCEJBgSjgpEoPKCRh5SSNwTtoPKNoQAp7pjuE9NeDKhpgNbynJoBBTkIAQhCkYEIQlJpjAQHmU9RlriZhPCAFQhCABCEIAE13KcmkElQD4DyW10d87tB+k7X75qxY49y2ejiP6XaEf8p2v3zVk6j9zn+GQI+YOtMdZ69H+Fbv716ymZErV6zIPWmvieNVu/vnBZYgCJXmsLvHFL0PE5ZJvYUjMeSkp57JsA5CkpN2lXxfkZu3uYrTDjhWKXH1KFsl0wrNFgd3TIHChWSDBU7I8lAPbPxVmmAFZFWzO4seGlSsEkY4SNI4hTMDB7RhXcDxhaJqI8OVKyAYhQMMnHClZJdKvi1RNUTOENBnn3KanMBM2khrT2U7WYAT2Q4tEpmAE6mMyQlAxJUrGAEJo8EU2TUQPbDiCO3mrVFzapdQc0erdy08FUsteAOFbpl23c0QR3TdvcmmX6bPLT5ISj5O/3HlPpE0MaXrJvbYNbRrOdVLG4EOdP81yzmg1S9rsEYC906j0W11zSHPe0vr06YaABJMR2+peI3FIWzzQdh7DlpwQPguHqsXhS+R6fXRjkitZH4Z7/TyojYIJ+BUv6rVGBB+KkOA0KuGxx6tWh7OVLTdklRARJT6aZbvYWyy0ktUrfZCiZ7KlHshWLkpmStIIAU7WzBHZQNVinlqsKm/IUOO+B5qdnhOfNQNbNTlT4GZTxESrclbh2VK58O2nuoWODjJUrmbngq1IRtMssA2iU9rZcIUbajQACQpGuyCO6sgVZPeVInY5sxCnYPKPIKszkqZkwmKEyw2oWPlpc2e4MEKxf2LdYsDcQ0VqTdsgZdHdUyHBhP8AYrljc+ouqTQ4erd7QUSh38mzSamOGfh5Phlt9PT+JyTHuNbZU9sYIKtCNxhavU2k06FX5datBZVedxH6ojlZDRsbJxxE91nxR7SjW6aelnLHP62TCfNWqHCqtM4IiFaoxGCr0c+Bctg3cccKSm6TnzVe0Li5xIVmk2AZ5VkBMpaYxsgjlXaL5wMKjbvl+12MK1TkOPktCMj5L1uS2oJO7M5X25S/K79Geh6DY2VrS1LUK9vaUaLhRty1oe1gBG5xEwfJfEVIsOS4farVKpSfULnMBcTM/UuL1n2d0vXex6u32ttV6HR6f1PP07u8BpX67n1Drn5aGu3gdS6Y6QtLQkHbVvbh1Z0+cM2j6pXi3XX5SPpt1Kq6jc9aXFpRqcUdPpstmD6wC/8A7a5OgykXSAGGJwm6rp9K+s/WhodUbjiVXp/ZbpegV4sS/Pc6uk6nqOouWDNP3nxW3G5zeodQa1rdY3Gr6tc3tQmS6vVfUIP/AEnFNpOLiIMjyI4/l/BUHU6lKsWPYWiRzjsrVJzWOAL118eCOJJQhS+SObLJN2sjezrcui4Y32QR8BytC2La1OH5BWdTcC4AtELRoOpOYGzsJ44/mtcKbtsoT59CavY0dStfk1yGue0Ha53Ix2+1ec3dobG9faVySWGGujn4r023tq9xVpsoh7qpdAa0Hc/3COf7fcuutvyX/Sz6RzRuenuh79gcDNe9abSkZjIdUjd9QJXL12t0ukXdnmor5s7nTJZtTj8Gatx4Z4FSLwXsgfGeB8U9jXMdskn3+fkvs7oj/c1+p7t9Gt1911ZWI5fb6bQdXcPd6x4DQfiF9CdD/kMegLpB7Lu80Cv1Ddtyauq1nVGuPmaQhh+sFeT1vt70rSQ7cUnkl8tl+86ePpOae09j8zelekOq+s7sWPSnT+oavWJAiyt3VgPeS0ED6yve+hPyD/TZ1T6utrlOy6ZtnwXm9qh9Ye7Yyf4kfUv0r0npnQtAs2adoelWmn2tP2KNrQbSY34NaAB9ivigAQd3HmJ/jyvFa77QdbmXZpccYfPds3YejY//AH3Z8s9Af7n96L+n2Nqda6pqHVNVrtxpVKht7YGOA2mQ77XFe/dIejToXoOzFl0h0ppelUgIi1tmU3O+JAz8eV1QZHfHwS7PJ38F4zWdT1uul3ajI3+Z14Y4449kVsMbTIBLSBPuUjRDQPJAECJSrEtlQ4IQhSAIQhAAhCEACEIQAIQhAAhCEACEIQAISEwk3KL8gHJDwk3GOFDVu6dCk+rcPZSYwFxLnQAB3J7Ii+7gCQ4HKir3VC1pvrXFVrKdMFznOcA0AeZPC8Q9JP5WXQ3Rz6ul9Pka/qjCWubbPHqKbv8AGq+yf+iT74OF8q+kb02deek2o+hrWquoabPh0+2JZRP/ADm/rx5lev6H7E9S6zUmvDx+suf3cko+o/Sf+Vn0T0qKmm9J/wDp/U2y3dSMW1N3vqfrR3AlfJvX3pb669Jl2656m1p9W3k+rs6M06FMe5o5I8z/AKlyTgHnc/xE8yjaTGV9l6F7GdN6LG4R75/6pb/u9AbGcBPSbUq9bGKiqEYIQhOQCEIQAIQhAAhCEACaeU5IRPdACJyTb70qhkNAeE1OOUm33oRKBqVAEIUgCEJcdigBEIQgAQhCABI7JlKkcRwFFk0IhCErHjwCEIQMCEIQFsEIQgAQhCABCEIAEIQoaASYWt0b4urdCA76naffNWS6AOVr9GNjq7Qc/wB0rT75qw9R20k/wyJSPl7rMf8AHTXj56peffOWUzMk9lrdYtP9MtfPlqt5985ZTBJgLzODaCPCZNiZmIhTA91C0EHJUzey0RQsdmPZ2Vum0jIVYEB0RwrdI4n3KxImTEDAXn4qw1hAwowwgzKnbJETyrIOmVqNhTa4nKnIwAR3TWt2gA8qbZuyrSaoexrZUrAA7b2UdMQYKkZ4TJV0VYOkWmknKmHACrMeIUzXSE9ESVlieFMwmCPJQN4VhgGPgnjuQo0OYe5CtBx2wBCrtDt7YcAPJTsJJiZyrYLcqbSe5Zs7inTqNo1QYqGJXmXpI6bbp9469oUiGuLZd7iD+AXpTGtdkgBzDgkKDqPTPz1o9wwuLavq/CdsyQqNbiWSFo9H0nIsuKWiyP4vh+p4GHmYMY7qWZAKlvbSpaXdW2uKRY+m6MznAUTZjIhcTjYzZVLG+yS3RIn0+Uxvsp9PlTHYzvYs0+E9rju29gmM4ClIAIgJ09ypyslZwrFP2FXbwFMCREFWWVuO9kjPaJT0mzuClVkRZbElMcFWWuxkqvS7KzA2jCsToyv1FDmyp6cESOyrsbLlPlrg0J4y3K3ZYpmRKc17g6OyYPA2U6nlxTlbdMsBx28qWi0NO9sbh5qIeyimC57SXkAcjzTp2JN72jZtPVX1B9rUBktgLmrqwqWtarSqNOJLZ+K121DQrMrUnSWmS33K/rVszUbNtzbCHMyQe6XIkt0dTEl1DA8U/ix8fNHI0w8Yf7RVuk0tGVBUqNpVfG3xTwVcgAB0cpI29kcaK7bXoT0MPMKZr/0sOValVAfMKxta54ccK6MWuSqbUlaLIgOBKs0yXkbe6gY1j87uFapn1cANGePerXJRVydfXYo7G9y1Spta2XDKnosAfgLpOlvRd6SutGsf010RrF9TcfDVp2jm0j/nHDb/ABXrHTH5FPpr1d7amoWVhpNM5Jubtrn/AALWgwubqvaDpui/52aK/NM14emarUb4oNniNEGeIV+12iWOjxcBfXGgfkD06Zp1OpuunET4mWNrH/ae4/bH1L1Tpn8kP0KdPlj7np6rrFZn/KajcuqT8WN2sP8A1V53V/aJ0jDah3T+ir+Z1NN7O6xTWa+1o/NPXOn7y8vRT02yr3D3NBLaIc8zwIDWk/2rselfybfTR1Z6r81ej/VBScQPXXVIW9MDzJqEfwlfqjovRnSXT1NtLQ+mtMsGsG1ot7VjIH1BbTabAMMH2LyGs+0fNNtaXAl823f9D0f/AKJjzPvy8n5/dG/7n56QNSfTr9Y9WaXo9E+3RtKbrmsPdJhn8SvcOkPyG/Q5oDmP1j8569WbybquGMn/AJrIx7sr6SLGHBaD9SUNaOAF5fWe1vWNau2WZpei2/ua8PR9Jhd9tnI9M+i70fdHUxT6a6P03TyBG+lbtDz/ANLn+K6gUqcABgAHZTbWnkBAaBwAvP5MuTNLuySbfq3Z0IYoY/gikRtY1ohojEYTwBCWB5JVUo0WAhCEwAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhADXdlWurujaUn3FxUZTpU27nue4ANHmSTgK0Y7qrfWVte0altdW9OtSqNLalOo0Fr2nsQcQkaTfvbK/IDw/wBIv5WvQvSTK9l001/UOpMkBtA7Ldh83VTz8Gg/Ecr5b9IHpy9IXpHqPZrGrutrN8xZWZNKiG+RAy8+8r1r09/kvP0dtz1h6ObN9WyG6rdaawEuody+l3Le5bz5YXzIQ4EhxMznEZX3f2K6R0HNgWq0q78nm5cx/LgmgInHCUDxF2JPPvSwPJEAcBfTKpULYJ7SQEzuE8cqUDGnkpEITCghCEACEIQAIQhAAhCEACEIUACEIQnYAlCRCkBAZSohNL4MIAceEzhBelZ4wgBWEnlKgN2oQAIQhQStxrnEOgFJGZSv9tChuyUCEIUDoEIQgkEIQgAQhCABCEIAEIQgBDgJSMA+aEIAQtB5Wx0aI6u0Ef5TtfvmrFJO+JW30c4Dq/Qcf3TtPvmrF1FXo8n4ZEpny/1l88eofpS8++csmn2Wt1j88uoPpS8++cshrST5BeXw/CvmeGyKyUg7pjCmZiJTGtO3mVKwAkDutEZUIkSK1S9lvuUFNoc6OynpiMBWrcGiRnCmbwoaf81ZY1pCs7aBbD2OAACna6SCVCxoBUoExt7K1K0RTZNTxU+v+SfBUTSNynp5dlXR2RLhYrAeIVpgO0fFRANnCmZwFYtyKLH6oUrO3wUbvZCkZ2+CaPInnRM3kKemCVA3kKXcWK2Iko0iYuA75Vm22sHjbIPMqm3O0lW2ta9oDohWKKfJOnyzxZFmj8UeDzn0jdLii86lbta1pc5zp+pee7tz5+pe/wCs6dT1bSK9m/xuDfCSOF4dqFkdMufk1RpkEmdsd4Xn9VieOe3B6fqChqsMdZh4fP1IBwYUg7JrGmSRkJzSCcKlHIkrROwjzUncKAZICnAyPcrFGjPRM10AKQGTKi7SpGeymQjlvRZp8N+KVRU3FSqyLKskqRJTIwJVgcKrTBDlabwFYZXLyHs9pTOgQ5Vw6CFLM4KmPIjkWaVUOxITm8lR06f96MqVgh0nhW2VTZYb2JGFMHADA5UDHdgpwAYJPCZOhe9eQ5sOPjHhOHfBaGn1wwvs6mQ/A9wVFjd+6Mhd96CumdI6v9LnTPTmvW/yiw1G+bRuKWW72beJBB5Cr1WeOmwyzT4im/3Fumlkhng8fm9zznqHRnsqetotwSIHl71oaF0h1p1KKdDQelNX1F7vC35LZ1Kkn6gv1v0P8n/0QdPtpfmv0faM11Eyx9W3FVw+BdJXc2Wl2Gn0hRsbOhbsHDaTAwD6gvlmf7S3zpsN/U9Vn9no58jyd1Xyflh0h+Rp+UL1Q9h/oBV0mgf+V1WtTtwPftlz/wDsL2fpX/c5OpasVuruu7K3JEOpWFs6rH/TeWf91fejWEPk8x9qkXD1Ht31bOmsclFfJf8A2y3F7PaTH8XvfU+Y+mvyC/RBopa/V6mray8RvFav6umf+iwD+0r13pj0Heijo0NPTvo90W1qM8TavyRr6oI7h7gXA/WF36F53U9X12td58spfmdLDoNPp/8AlxSIKdMNaB6sCBxCeGkFSIXNavk19qQwz/sEAeYP2J6FHaiRMeSVCEyVACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAhQc4SoUV6gRubMtIJB5Xyj+Ur+Tmyo269IHQ1i8VATW1LT6bMP/vqrAMbu5HfnsvrJRVKYqMLXtlpBBaYMhdTo/V9V0TVR1OllTXK8mvRkpn5THHPZAIPBlfQH5UnoRb0Zqh646ZtNmj6k8/KaFNvhtqx7jyY7sOxkcEAfPrSJx3H+39oX6W6L1rB1zSQ1ODz5+TXK+pEo9o5ODiBCahdlIWxSZMpEIUkAhCEACEIQAIQhAAhCEACJCE12MqAHSPMIUUyYUjSMhCVAKhCFIAm1MkJyIb3lADUDBlOhvvRDe0oANxPISjukSjgqCSOSMAJZlBIBTZG4FRZKVDuMFB4CH+2PghCVjJAhCFBIIQhBIIQhAAhCEACa8EjCchADWAgZTkIQAIQhADTyFs9G/O7QT/lO1++asWpwFr9GuP8AS7p8f5UtfvmrF1F1o8n4ZAj5j6xH/HLqD6UvPvnLLYDC1escdZa+f8q3n3zlmB4AwF5fDxH6HipolbgcKSm3xfUomuLo8KnpyXAR2WntRUk0S0hDip2BRMaQVYp/DhXxSoGKwQcqyyIncFE0buwUgpwJlPy6IXJIHAKakZwq7GyeSp6WHR7lckqH4JaYyccKZvtApludzZI5UlPn7VdFJgTAEZUrPJRjIlTN+HZStiKJ+WhSMIwo2cj60TB+JTpFMtnsW2iSDKkcJVdjiDCnYd2E8XTFTslY3DcqZhI7qJpiAngkkBXrYTyss2znUrgPBEEQV5/6R9AZRqUdQZScQ/ducOBEld6IBbOZUWu6fT1TSa9FzA4hh2z2WPV4VOGx6LomWMlLSS4e6+p4NRIDc4BylDHNzEglWdTsX2l9UtXtLQ0w3yUbB+jG4nuuGvd+Iz5sbjOcZcoGNyD5KYOkqJnCkbymUnZzZSaZN+qpB4RCY04hPdyrBJPzHsPuUoduUdM+5PZ3TRfqVTdokphxcBIVlvh5Mqsz2lKPirU7KGtrJwN0HhSAbiMprPZHwTmDxcpo8lUtlZapOAKA6RhyhBI7qZpY0ZGfcrEUuSlsyenx7YnyUwGBKhYxjm7sqVgaO6dFNKL2LFEuZu2nBC9V/Jn3H069GEDP50Zn/oleUsd5d8L1T8mRxPp36MbOPzrS/wC6Vg6uk9Dlv/TL+TNejm1qIfU/WkAwPOAnBrhyR9iRuQP+aFIvzPW59N5EjMpUIQklwSCEIUgCEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAhMdkm73JtV4YJPC5/qfr7pHouwqal1Vr9hpdtREuqXNyymI/6RE/2+5EISyS7YJt+iRDko7s6Ld7kbvcvHeivysPQl1/1NW6V6b6xoVLxjg2ka7HUWXJjik54Af/D3AjK9cbW3GAO3MiPxVmfBm0zUc0HFv1QkMsMtuDuiwhCFWWAhCEACEIQAIQhAAhCEACQ8JUh4QBj9S9O6V1PoN7oGtWzK9je0TRrU3f3pBkjyPvX5v+kfom/9HXWOodK3zi8WtQ+pqR/W0jlr/rBE++fJfpoR4eSD7l83flj+jZmrdMUOv9PpD5Xo7xSuy0e1bPPJ/wCa6D8CV7r2B66+l9QWnyOseXZ/KXkyU+5bnxtuzEJQZTYPcfD3j/zn7EreF+h4/NitCoQhMKCEIQAIQhAAhCEACEIQAJHCQlQgBgpkOmU5rYySlSPPHvUMlCoTWjPJTkIGCEIUkAhCEACUECcpj84SR71DJQ6AlLQBKaDtx5pzj+qlGGuy6UISEwJQMhUJAZEpUE+VghCEEAhCEEghCEACEIQAIQhAAhCEANc3ctXo4R1hoHu1O1P+massnMLX6Px1hoQ/yna/ftWPqKvSZF/2yGSPmLrH55dQfSt5985ZbHOP/ktbrFn/ABz1/wClLz75yyme0F5vCl2x+h4/IkTNnEqxTIBEqEctUjfaVy5KJcFim8EmVKzxCRgqCjGVYp+wr1wIOpud5qwzIVWn/NWW+wfgmjyKiVgG2e6nYwbdwGYUFPh3xVqn7H1LQhh1uIbCfTw+D3TaHBTm5epQFjjClZx9SiUtPhOQyeSACFIKYdBUf6oUgftAVi+ERokDC0yVZpgbQYVZji9sZ5U7JDOU0BGiYROVIWGAW4yoJiFYY6RCuRUhwBMZ4VikWt/rPZggjuoBynuD3Q0OPi96H73ul+HPLDNZIco899JejVKdRl/bt8DjnHC4ZrgYpnkL3LqCwGq6OaXi303Tzzlq8Sv7OpZXdWk4eJsgrgavD2ZD0evhHNjhqsfElv8AXzGs528+9SCAVFSmWhTVAARHms6PO5SQHIhSDPKgHCsN4Cv/AGSi2PZyns7pjO3xUlNCFlwSUwS4AKQgtTaftiFI/wBk/FWR4KnwS0nDYJTweSFG3hPbwVZHkz5OCVhkie6npAAzCgp+034KenwVYjOuSxvAZgJ1IyMtgpuA0GFI0zCYaS2LFNonhep/kyiPTx0ZH+FKZ/7JXltPlepfkzOA9PHRg/yqz/ulYOq/cc34JfyZZpfvEPqfrSz2R8ApVEz2R8FKvzSj6fEEIQgYEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABMqOLSIn6k6R5qhq2q6fpNu681HULe0oU2y+rXrNpsaPMlxgfFQ03tHn95DaW7dFwPJ7FLuM918+ekD8tz0IdD1KtjZ65U6jvqe4ep0tnrKYcOxrOIpgfWT7l839d/7oR6RtdFW16I0Wy6foOkMuK36euPLBAbPu2mV6Dp3sr1bqSTxY2k/Nqjn5+p6fT8u38j9ANX1/TNEsqt/q2q2ljb0gd1a4qtp02/FzoheJdcflpeiXpFtS30m+r9R3jJAZYM/REjzquAbHvEr86+pvSB1r15eC+6w6k1HV63P/CaznNZ8GYY36gqVu4EkQJdyvoXS/s0wwan1HI5L/TH+pwdR7RzlthVfU+jPSp+Wx6YOrbOvbdEvtumbQtndb0xWunN8/WOG0H3hoXyZ1F1L1H1Nf1b/AKo1u/1O5qO3Grd3D6rifOXErtrP1dBj6Lx/WA5Bhc31TojaFwLmjkObJzOV7jB0DQdMSWmxxVefL/eZo6rLr8VSfvIwKFapTcytTe4PY7c105aQZBB7Zyvrz8mn8t3XukK1p0b6Vr2vqejVHNpW+qVTvubQcbXnmqyO87m8+IYXx+Knqw1pHKnph0EBxAdyJwR71V1Xouj6xhePPG9uVyvzM+m1ebTT9x/U/cLSdbsdcsLfU9KvaV1Z3LG1KNei4OZUa4SCD3ERlaDSS7nC/N78jH8pa86D1+z9GXVmoF/Tep1hTsqlR8/IbhxwJ7UnuOR2MHglfo3b1hUc2J8QkYXwLrnRc3RNW9Pk3T3i/VHtdHrIa3H3RLKEIXINYIQhAAhCEACEIQAIQhACbR5LK6n0S06g6fv9EvKYfQvrd9Co12cOELWTKpAbJMe9TGbxPvjytyUflj1BpNxoGu32h3QIq2FxUt3yO7Xkfyn4EHuqLeF6/wDlV9M/0f8ATBf16VIMo6xQpXzY7vILHn7WR9QXkDeD8V+qeg6xdR6fh1N7uK/f5iy5FQhC7IoIQhAAhCEACEIQAIQhAAhEjzQoY0eQQRKEKEQxA0hKlSJiAQhCABKOUiFBIPGUwp7hI5Tdh80ow1ueexTiZStaAE1+CIUohipCJwlQhjREAjCVCFAwIQhAAhCEACEIQAIQhAAhCEACEJCYQAdwTwtfo1zT1hoZP+E7X79qxiZWx0eI6u0GB/dO0++asfUPumT8Mh4cnzN1j889d+l7z7yosql7a1esgT1lr30tdn/Sv/FZVLLl5zDvBHj58k4AJypqbBuUA5VijytEeRCWmweJS03FvAUdPgnzKlZ3VqaKJj6fJU7OPqUDOSfNTMcOPcmXIqRMz2PrU9M4A7QoKYln1qZmSB5K9cEk9IQCFIzDwo2ESn7huCcCyBIM+SfTZDeFXbU7qxTqCMlSLN7kwJxClZBMOCgDhOCFKCSeQpQraJhDXbWxBU7XeCFVElysM4KtgJaHMwIUgMNwos9lIzcYkKwWTssUSS2CpqWHtPccKJmCZUoYJDt0EJkK/IsUPAXtacPOQRK8z9Img/Ja9W/t2OaKkPOQV6ES4PkEqDqGxOraVVpFgJbTj65J/msWsw+JDu8z0PRsqz4p6TI/mvmeIggUmlvJ5Tmkl0nyUt3bOt7p9uWxtcQAmCB4RyuKcrPHw5dkvIVTj2Ao6TQX+LgBSSJgKyPBQwa4jsnseThNS0wVbjMmTksUiCp3RtVWkYkqeSWp63KZcEzDgAeSkENdyoaZ8IUpy4BMyiXBYplnkpafBUNMYmQpqY/jlWIrXJLALMqSiAByowNzYHKkpAxHkUyIlsy01zphpXqX5Mjd3p36NLjkarT/AO6V5W0OnC9S/JjD/wDf36NmP/atP/ulYeq/cs34ZfyZo0n3iH1P1uHb4BSKJvA+AUq/NJ9PQIQhBIIQhAAhCEACEIQAIQhAAhCEACEIQAIQhAAs/qC/bpWiXupvpetbaUX1ywGNwaJI+uFoLD64x0brf/0Ff7sp8UVOai/NiZJdkHL0Pi/q38sr0h686pa9OafZaDbvlrXUya9cdpLnAN7cBo+K+U/SZ1b111Pq77vrDqnVdUG52319Zxp48mOdAXQ29w8VDBy6dv8A1io+qtMpazpPq6bAa9KS8jngr9I9P9nen9Ngv0bGrVe958WeD0/UZ61y0+dvd+6eVMeQ7PbEhXKZByq94xtKuabexUtPwtk8RyutFmSUXCUoehcpPkgTyVpUGcQVk0jBB960aD3taCf7Vpi1Rnce41aJLwGkzHZXBQo3lB1tcUy5vIAMGVk21ZzXh3ZalruqAOYYc05kwpaU1Qkc88ORZY8rZ/NHBavYHT7upTe07QfBjsqlJ8OyvQde0kalZPqikDUa0gGOSvPm03Me6m7DmyCDzhZ5QUWdPIoyXiY+C1SrOY4Oa8tcDII5B81+rH5H3pVf6VfRFp17qVQO1fRXO0q+JMl76YG2of8AnMLCffu7Qvyha4EyMwvtr/c2tdq0eouremn1B6uva0LxrRgF7XODjHnDmj6l4b2/0GPP0x5f24O1+F8o2dEzyx6lRvZo++UIQvhh7YEIQgAQhCABCEIAEIQgATKgBAkfD7E9I4IYHyR+XDpMXHS+t02AOc24tHP742vZ/Eu+1fLPvBkSY+Er7P8Ay2LJtToHR7x0Tb6mIP8Azqbgvi9ghjR5AA/UIX6F+zfM8vQ4J/stomXAqEIXvisEIQgAQhCABCEIAEjuyVI4ExCAE96VuQgjwwhoIEFACoQhAAkcSOEpMJDnhADd58k8SRJTC0lPCABBMfFKAeUx3tlIOhPWR2Cc1084UTvaTxwgB+6OEx5kgpUKUQwQhCGTEEIQoHBCEIAEIQgAQhCABCEIAEJAQUqABMAmfinprO/xQFCHC2OjvndoP0na/fNWO/kLY6OH/G/QvpO1++asPUvuc/wyLlFVufM/WHzy1/6Vu/vHLJpGCStbrLHWWvx/hW7+8csqkw8ea89g2hF/I8ZMlaZG5TUXS5Q7S3wjhTUQWmVoSsRFkcKWm4YxzhRNgmOylYBE+RTRi7KZE7AITgAms4TletxUyan7Ce2Q7CYzAAUrQZwFYtgY9m6VMGyQZUbSQQICkJKYCZlMf338E8sx7pUTHGFYaZaE5VPkdSaJyrADAfNQxwnHwkQUy2YsuCw0CcFSsqAeGFVDyHQrNNoJlWwZUyUYIKmY7GVCWgiE5o7JyEydplxMqTxdj/BVqYcCrLXFohMmMKHO4Vi3knaXHPmoGmTkBS03hhklLOPci3TZfAzRyXwzzDrrRa2n3jr0cPdMgecfiuWpg7+Iz9q9i6004appU0QHPY0kgnyH+peQvY6lXDHBeezQ7JtHa6zgisi1OP4Zqx2Wu55CkbECQo3jx+4J7XDhLHk4cnWw6dzo4Tmd0yQ1+E8YBhXwMcpJvYkoGTBVpobtVOlhTyQyVYJLgsMAIgJd/jGPcm0pGAnim5zpQUS4JWRkZU9OXEDzChY3xAKYDbkdgrUVrkuCkGFrk/G4kdyq/rHECVNSEwU4Ti27LLBJC9Q/JnB/3+uiwD/dVn/dK8ubUY3mZleo/kzkf7/PRTm99Vp/90rB1X7jm/DL+TLdN94h9T9bGeyPgpVC13A7Qn71+aLUeT6itluPQmb0bzE/yQne6JsehQOrvna3aT78KvdaxY6fRNfUby3tqbcufVqBjQPiSpi+91HdkWlyX0Ly3qT8pX0M9LB7dT6+0v1rDBp0Knrn8+TCV6Jpup0tTtLa+tqjX0bqm2tTcARLHCQfsKty4M2FJ5INXxaIU4u0mXkIQqhgQhCABCEIAEIQgAQhCABYXXUHozXJ/wAH1/uyt1YXXQnozXPo+4+7Ktwf82P1X8yvMrxyXyPyWo3EVadOe/P1uWtb1KdOu9juHiJ78Lnbc+P1pOQY/n/NbFu5tV7Tuhfq3B8Ci/RfyPlCk4tZI8p2v3nIdZ6I+yrC7awbapgEDyj8VzrdzqYY+Q0hes39hR1O3NtWiWHwnPcfw4C8x1K2qWV6bN7R7RAMyqZx7ZHczSjqMf6VHzaTI2EiPeVoW5djPZZzcmB2yrtOoAIlMnsc+aUXRp2gaStCiWgz71kWlTPKusqEGRkK2HqZ8hvWrmiPF9i5Pq7Q6tJztRpAOZu3OPxGVvWlTcA5shx7FaNalTv7J9lU9st88JpY+4v0uapeFPhnkvrAyHMMbjmV9nf7mtptWr1t1RqrGEUbfTaVInsXPqGP+4V8ja3ob9NrBji4AyAY4X6SfkDejW56L9E1TqPVKLqV71VcfLWscILLZo20hnzEv+DgvCe3eshp+kTxv4ptJfTzOz0jSTWu+UUfT6EIXwU9uCEIQAIQhAAhCEACEIQAJDwlSHhAI8D/ACzmg+imi4tBLdRpEY9xXw8BBPxK+2vy0rgs9GVlbB+31+psbHnDHH+S+JTyfivv32Zf9Hb/AO5g0CEIX0QQEIQiwsEIQgAQhCkAQhCABCEIAEjsYSofygBgB805vKRAIHKAHJjgZ5TwQeE08qLJoGkl21DvbKBgykPJclGE25lOJBiAgiIQpSJW4IQhMElYIQhKwiqBCEKBgQhCABCEIAEIQgASEwlSEA8oARvBKccJAABCUnz7IIEPCRnf4pZBQAAgfka/kLc6OA/pboX0na/fNWG+ZwFt9HkjqzQT/lK1++asPUV/lJ/hkWN2kfMfWBP9Mtd9+q3c/vHLPZgCFqdZMYOsdeg8arefevWW3heew/BFfI8ZPkld5qVnspjG7lIxnaVog/Irveh9IncR5KxT9kqFoAcpqfslXRVlbVskpk7iOykUQw4qRrp7KyOxWlRM3sp2EyFA32QpaRzk9012STfrhStAMymDbEnlSD3KxIh7D6bPNSgxhRsdJAhOPB+KYqm9yw0h31JTlwlRtJEQpQOMKbEcrHgCQVPTcQ4ZwmAgYhPY73J4SoRkxfjCc0mJUbMhOBhWp2KWAThPcSCFFTdKlqOAAwpJTJKae7a8Q1uVCx6kG0HcCQ445TWI5J7FoUadzbupVo8Q25Xj/U+lHTNUJIljhIH1u/Bet0qhY5pJ4IK5n0jaUa9g28oUS6o0+I/aubr8VR7ken0D/T+nzwX70N19DzRplp3jxSkaw8qOiXuJDz4hMhTCQBlcyO255xy7km0JGc8qRhL0xPpf1nuWiCMzVMmYACApiBsHxCgZJfCtbd49WmcqdCy4H03EMBBzJUknfz2TaBDjEDCcf6xSUS4JmESCeVMMzKrs5VlnBVqK1ySASAFPRcYgKCYbg5U1JOnZMpeRK4QR716r+TK2fTt0VGT+dGGAePCeV5WYwtLSb++0u8pahpt7Wtbm3dvp1aLyx7DHLXDIPwVOq071OCeFftJr96onFNYskcj8j9m9R13SNIoOutV1O1s6DPaqV6zKbB8SSvOeo/ypvQV0xup3vpI0uvVaJNOzqfKCP3YI/ivyx1TU9S1qq241bWL3UK3epdXD6rvtcSVCwllJrKZ8K+daT7M8ad6jO39FX87PQZvamdVjhR+heu/l/ejC0BZoOi6vqjjOxzmNotP2mf4LzbqD/dBOr7kvZ0z0bplk3gVLqu6s4H3tbH8l8iMAIJLQZ5kcqxTa0Q4EgjiOy9HpvYPo+mdyg5v5v+hysvtDrcqq0voezdRflZ+nfqkPo3HWlTTqTv8AktNost4Huc0F/wBrl53ddVdRa7duq61reo373cvu7l9U/wDaJWG1xcYcpxLYgx8F6TS9J6fpV24cMY/RIwvX6lzjklNtoh1WwdTr+spgwSCYML9eegmR0foRP+D7f7tq/JpzWXVuGO+3vK/WboRjm9IaICTiwt/u2r5p9pUFCOBLbeX8j6B0xQy/5mDvu/gdEhCF8pOwCEIQAIQhAAhCEACEIQALC66+Zeu/R9x92VurC67E9Fa79HXH3bldp/8Amx+q/mJkdQbPyFo1QGuB7O/mr1rWPrgGnHxWLTqAuqMJOCf7VftHhrQ4SfeV+qsLuKf/AO+R8npqS/8A3zNxt16mo12STh0HssDrjRqVRrdRtgG7mbzHmSfJa9CsCDAad2M9ldbRbWtPkjmteHA8nhTNe78zodKzQxZ5Y83wTTX0fl/E8rY4sxPKnpEkgkpdUsDp18WODxT7b1FSIOdxntlVJ7E5cTxycZKqNK2O1ytt3OcI/tWfQLuQeFcpEkZcJlWxlWxllTdGxb72MBBB9y0Ld5rPD2mC0QQs7S7HUdUuqdhplpcXVxUgNp0mF73OnhrWgkr6o9Cf5HHUOtPo9QekttXSdNEObYMxc1/+fE+rb5j2vhyud1Xr2i6Ni79TJX/p/af5Fun0OfXT8LEtjh/Qh+Tvd+mvqC21PVrZ1Dpqyrg3VwWx8oIId6mme5I5PYHzX6LabZW9hRo2lpTbToUKYp02s9loAgAeQAACrdP9PaP01p1vo+h6dRs7O2YGU6VNm0NE+Xf4nK1tomYyvz57Q+0Gbr+q8Z7RWyXoj6HotL+i40pO5VuxUIQuEbAQhCABCEIAEIQgAQhCABNcYj3pyjqzAjzUS4JR8wflx6ixmhdMaSHeKreVriP+YwN/+8L5EBkT5z/qXv8A+Wj1ANQ9I2naDSqE09K09rqg8qlVxcf+y1i8Ax24X6O9gNO9P0PFa+K5fvIk/IEIQvatWI1YIQhRRFAhCFJIIQhSAIQhAAhCEACH8ppflDnSQobolKwSEE8Jw5QTHARZNCCWiEoaTlITIRuIwEpIbXSkPCUvQpoi7FPASIQpHWyBCEIsE7BCEKG7JBCEKABCEIAEIQgAQhCABCEIAExxzHZPSESEAM44TwkDY5ynIGS2GkmVsdHEnq3QQT/dK1++asd/GFr9HNP9LtB+krX75qx9Q+55PwyHR819Y/PHXj2Gq3n3r1ktIJkLV6x+d2v+/VLz75yyKfC87gV40/Q8bldMtMUlMSVCJjBUlLdPKti6ZUt2WBnhS0+NvdQ0+fgpWOG6VbGbsRumSAjcVIz2VCPbKmZ7KuK07J6RjbPmnQd/HdMZ7I+Kl/WCmxkiVnACkZgwVG3kJS4+sIVqexVOXkWGuBIypCZGFXZwpWzCcSW+5OOxUzXgGJUBMNTmmSEFbLO8Hkp7HyYUQDYyp2ccBNEW7H0hzPCngBuFC32TCduMQro8EErCQcJ5O6D5KKiSXZTw2X5MJiG6J2EDMpRwD5JgaAIBKGD34UiVZYBaWz3Tru3+W6dWoPiXMME9kwQBA5UloD6/a4yCEuWCyQ7WdTpOqej1sH5S2f0PFtbsH6ZqLqRA9kZ+oKBmGDcu69I+mOpXDL0Mlm4NOPcuCp1DUBJAEEjHxXAmu2TRb1jSLRauUb2luh5InlPYDuJhNLQBJUrOE6l2o4UmPb7SnedoA81XGeFYZAMnKle87Fe6JKZ2AEKQ+0CmgiACE8ichWsplwSM5U1JxcYUNMKw1m0khWLgqHyWmAFYoklRNfLCNo+KloN25KdLzJ5ZOGyZKs0YAGVUdzzypaYIxJTxdjOJabSc90k4UzGunaRwoqb/ANH6vPiVqkIpAH7e6ti6Ms4IVrg4QDJUzdzRxyq1BpEn3qyCXH4JkUslpzOQrALj7IlRUoOVZZsbAJ5UrZ2WKNot2oIc2B5L9auiD/xT0aD/APgaH3bV+SNtUJqhoPeF+tvQojpLRhzFjQ+7avlX2nxqOD6yPZ+y+SVTj5eh0CEIXyQ9cCEIQAIQhAAhCEACEIQALA6+IHROuyedPuB/oyt9R12CpScxwkOEEJ8c/Dmp1dOxZLui0fi1SDml3hPJ7e9aFBztoG132L9gh05ohjdpFnj/AOC3zny96U9PaH30ezx/8Fp/kvqWL7TXGCT0/HzPLP2bt2pn5G2r9hksdPwWnQFc7agY6D7OCv1g/MGhzP5os/3DfwSt0HRhxpVo3M4pN/BWP7UK50//AOX9iuXsv3b95+SWv9GazrdobjTtEvbh7gNop2r3knyEBVNC9Bnpi16sxmm+jXqBwJhrn2T6TT/0nwv1/wDkdu1gpU6NIN8tuFMyi1oGwAR2iP7FgzfaXqZu8WGK+rb/AJUdKfRVm7XOW6W5+ZnTH5DPp41+q384aLZaPSOXPvLprXD3wzcSvc+hv9zz0OxfSufSD1jc6mW5da6dTNCkT5Go4l5+LQ0r7Ea0tJPmnrhaz236xrI9nidsfSP9eTRi6NpMe7jb+Zw/Qvoe9Hvo4thbdIdLWViYg1hT3Vn+9zzJJ/2K7FjHNbAaQfqU6F5bNmyaiTnmk5N+be50oYoY1UVQgHuR9SVCqr0HBCEKQBCEIAEIQgAQhCABCEh4KACR5qOvVZTpl73ANbkk9oSucA3d5CV576duuKfQnoz1jV2PDbqrTFpaicuq1MCPgJcfcFdpcE9Znhp8auUml+8m0nufC/pi6l/pd6TeodcZUL6Va9fTpEn/AJOn+jb9RDJ+tccMcoL9w3yXSZJIyT7/AKoSEyv1f0/Sx0Wmx6eHEVX7hHu7HSEJqcOFuIBCEIAEIQgAQhCABCBnhE5hAAg8IQgBqP1QE+G+SIb5KKsm6Gt5SkSiB2SOnEIoLEgoSS/zRnuigsOxCVCFI6iCEIUMkEJM9kqUKBCEIJBCEIAEhIHKVNf7KAHJJnhNl3mlbwgByEIQAIQhAIEIQgZREPCYO/xTzwmDv8UDJUO7BbXSGerNCA/wla/fNWLIAWv0eT/S/Qo/wna/fNWLqD/yk/wyJR81dYD/AI4a+3y1S8++csimcwtjrH549QfSl5985ZFNuZXn8W2OJ4icm3uWBwn05mVHMO2qWmS3hOhW2lsStOztypabcxPKjI3ZKkpkzPkrI8lKk29yQCHFTMEhRNG7J7qVmGkq8HsTNbtAEqT9YKMGYUn6wTR3HjwSt5CUj9ISkZk/BOPtSrUUT5HtwMqVpaRgyoH8qSkfcnIfBZd7KdT5CbEiE+mMqGVMmGE4PIEKL1jt0QFLATcIUkZUMTCkY7eOFAzgj3Ka3MSmjJgS0zsMwpGkvdIEKJzjISh5acd0zk0xJPcsQQJLlIwDaMqDxEJ9P2QrUBP4uduPiptxY5rmtz8VCHjbtlPL8AjzU2SpOC2KvVlgdV0t+5skQQPrAXjlw1trf1rXblriI+te6MaK7fUvPtR/avJ+r9I+RdQVnxAI3D4kri6yDjPY9J1XGtX03FqY7zi0n/ExnkHhPZwoGNduO/8AviFOzhUb1ueVnu7RMwACYUpMNBhQU3E4UzuAFZAV8EgyAVMMBQt9kBTjJA9ytZTLglpggSW/xUoe4mCyB5yoQNxDZPCmjAE8KxcFXayVjYac8qdhA96rtMtUzBkJk/IlckpMkfBWKZGMKtOAVZZyE8eR5OkT0z+ka4ZjsrAc4PECWlV6ZbInEnsrTSHRCsKJIfSEAqQA+cKPgQpGkOLR5JkyntRNbtdu5xKsVGQ6ZVQPcKjYPuVtpLxDk464LdmQarNo4IX64dDD/ilpB/8A2VD7tq/I+0AbUb2X639CmekNGPnZUPu2r5X9p/Gn/M9Z7K795voQhfIz2QIQhAAhCEACEIQAIQhAAkI3CClQhqwGbHThwj4I2AJ6FHavQBuweQRt96chCSXADdh7lKBGJSoUgCEIQAIQhAAhCEACEIQAIQhAAhCEACEIQAJDwUqQ8FAETiQ0xgjzXxt+Vj16zqTqaj0Zp9zvs9FBfWDHYdcuEf8AZbj4yvoP03ele09FvRd1qzzTfqNww0dPoOOalYjBImYbgn6h3X591NXu9TvKt9f1n1rm5e6pWqP9p7nEkk/Xu+1fTPs76BLVah9Ryr3YcfN/2PPda6n+huMIvfn8ihUpOpvLIye3+3uhNLg120nK0atEPpbx7UrPcBvOMjC+4YeDpaLUrV4VkTFAnulQOEK82sETCEjhKCA3JQZTAITm8IAVCEIAVuEkZlCEACEhMI3FACoQh+MIAJHmkcmwiErYyQqEIRY3agQhCkYEIQosAQhCgAQhCABCEIAEjhIhKhADMzEJwEBKkKACcwglNf7QSxwPNADiIj3hCV3P1JhJBQAsjzRI80za5G0oHiP5TYjuhoIlEkoGEK2ejvnfoI/ynaffNWMe3xWz0d88dB+krT79qw9S+6T/AAyBHzV1kY6x18j/AAreffOWW18iNsLV6v8Anj1BP+Fbz75yyRyuDi+GP0PDv4ibyPdTUgCcqERhTU3QVbFbiZCVmSQpGJgzlPYrUiokaSCFOCNsBV/xUzeFLAlBIhTNyZ8lD5KdnBUw5CySk4ZlDSTMnumUsTOFJTEjjuVohuVzHkTynUzDk1vspWgzwnKk3ZaDxCko+NxAUFMSMqahiqIUMJcjy2KhB7KVjweVXdO48ypGYcm8hSYY4UtEwCogpGeyfioAlGeUp5CYw+JPPITIWVE4fAA2pzHN28Jg4RsPYp0yq2SlTNgRIUDW7RJ7JwdJAVod3buyw2oRUZtGJyuZ9IGnGqyndNEE8wO2V0UEODgDhLq1t+crHbsnbKxarF3Rs9P0HJHUQyaOX7W6+p4ufF4W4M/xStJECeynvqHyS8fS4IcT/FVwCIx2XNjxTPOajHLFNwlym0TMwMKbls+QUTe/wCl/UPwTx5KCVpAAlStf4gNsqAZa1S0uQrWVS5J2k+swrDQDy5Vx/WH4qVjE8CGWGNbHtKZoAGDKrsYYEKUuggJkVrklkAAFTtdnCriIHCnbzhOiwla5xdEcK0wljR5lQMeOMSpGnwyMqxCSRYpbqhh2Ap6QbBjJBVai6S9S0ZEpkUyW5PHiB8lYpvChbBIUh8Ld3vViJSNC2cHVGzjhfrf0N80tGH/7Gh92F+R1J4hhZHIyv1y6Ij+imj//AEFv921fKftPe2D6s9Z7MpJzN5CEL5KevBCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQkJA5ICNzf74fagBr5HDiFldQa/pvTekXeta1fU7SztKTqlWpUcIDR/afcp9U1Ky0q0uNS1G7p29tbtNSpVe7aGtAzJPZfAf5Uvp51z0iarT6e6eqvt+lbR59nDr2oP13/wCIP1W/Ek5Ab3PZ72f1HXdWscNoftS8l/cyarVQ08PmYvpy9Kl/6W+qqusVC+hplu00bC1PLKfdzoxvcRJ+odlwVpXbSbLjBI7lUdLrsNFttWdO7IT61N9vWBrHwH2V+lOn6DD0zTw0+BdsIqq9WeE1mSWuTyyXvJ7m5TqncAIc0iVDc08l7G8lVbe8DGgAq2xzqkAfFbm1Dc19D136Pk8KXwv+ZCAQIIgoSmZ8XKRWLdWe5v8AZQIIJ4QhSQJtjlIcHCcmkieUAEnzQCZ5QgcoAchCEAI7lNdhpISv4SP9hADxwEHPKBwPgmP4CAHwPJBbPCazgpygkaQRyhOMQmoDcEIQoLAQhClkghCEoAhCEACa4kEQnKODu4KAJEIQgASFCCgBr/aCd5Jr/aCd5IAc7lMPKe7lMPKAHITQTKR8yIQXUqHHhMHf4px9lJ2CBUIe3xWz0d88dB+krT79qxj2+K2ejvnjoP0lafftWHqX3Of4ZEo+a+sPnl1B9K3n3zlkDutfrH55a/79VvPvnFZC4GFNQj9Dw0yUcKeltIAnKr9lNQcAVohwVMs4GE5nJUbnAFvvUjCJKYRuiZSM7fFRnAmQnsI8PxVkdgtMmJIOFJucFGTLk9xiCUwraRIDjLcqRjycDCY17DiDKcz2p7JoFUmnwTM4T2+aiYRCkaREeSexCalIfCm3NYYHPmq7Z3BwBgqSHOdkR8VKAlZuJk8pwOcJgDgeU9ozMhSBK15hSBxLcKJvEKQCGypIbVD6ZJ5UhHccqNnn5qUmEFLJGH9HnlSMedrVE3LTCkZ/Vj3IIHlxIhDTBlNBDuE5gBOU/c2BKxxc6Ae2VcsntAdReJDpyqRbsaS3kp9J5YxtUHxTEJpJyjRs6fq1pNRHIvz+h5z1ppJtdQqVmgiACfr/APNYQpyB4uAvS+t7FlzafK9uSzgDygfyXmdEl4LgeOfcuNkj2zo6ftDpVh1KyQ4mrQ5mcHsp2tlknhQtG0yVM0+Db5q2J5+SfA6nHZTtEZUDGlvKnB7KSrtZMxw/vVI1zpEqOmW+XCkGchWR2Eyb8FhrtrZTvbyeyhaTGVK1wLVYntQqTsnptBCmbAdCrsJEAKwwjupRYK328q22GMBaq23xSOFYH9WAnQr4JaUDg8qxuAHKr0mkqfaSPgrCtRaJWOgwphVDhscJAULGzH2KVlIOccwmssXBZt37HtJ9iR9S/XjoWT0jo5P7Db/dtX5DUWGpUFMmIK/Xrob5oaN/9Dbj/RtXyj7Tltgfzl/I9N7NL38jN9CEL5OeuBCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCE3cPJADkJrnhokyozdUgSCeFFhYtUw5hIELn+ses+nOidGrdQdS6nQsrKgPFUqOGT2aB+s4nAb3Xl/pr/ACp+gvRix+m2Ff8APXUDWuDbG2eNtI4zWqcMA8suPYL4g6/9LXWnpU1j87dU6k6qxm4W1tTO2lQB5DG5j4nJ/gPZez3sXretSWTKu3E/N818jh9Q63g0accfvT9PQ9P9NX5Q+r+lK9dplg2pYaBQfNO3aYfcEcOqxzHZvb6l5e+zparaerqtHg9nPuWJZk+QAAgALXs67g4BrTtX3fp/StN0rTx02ljUVz6v5v5s8TLqGaef9Iyu36HJVGVdOvmUXu/q3zJ8geF0lVzL7T23LWS5jZLfLhL1Xo9GpSdd0QS8FpJA+1Y2kapUpVtjhup+zt9y6Ud4pI3zqH62Pwy5+pJvLHhgOSdwK2LS6bAbGYglUdTtRRDatJh2uAM9gobStsdvLgSOwTIzZ8bwteHwzaqUycjIUJxPuT6VwKrYfwU2o0gkeeU8JOWzPa9H1q1eFd3xx2/Ij3OStJJykLgDCVrhKsOq3b3FdykgclLzwgtJEIIFHGEIAgQhAAhLykGTCABNqdkshDmlwkdkE1Y0Ocldl09kg4QXAGEDR25FkjhG53kgZyEERgoGuwknlCEIJBCEIAEIQoYAhCFFACEIUACEIQAIQhA0XTGP5CNzvJK4E58kkFwwgWW7F2g5KCABhKMBBE4QA53APuTCDKe/IDfJIgaPIxA5QhA4pIKRCEAIe3xWz0d88dB+krT79qxj2+K2ejvnjoP0lafftWHqX3Of4ZAj5r6wz1nr30rd/ePWSMrW6w+eWun/ACrd/evWSzkrgYbcYr5HhJyV0SgQJ5UjBkHzTP1U9nI+C0xVIrbJy3cRmIT28n4prfaTwADKZFc1aFBM5KmZwFCOVM32UwkZJE4zlPqcBRNJ2gqR5OFKYsve4Ht9r6lMxQMyfqUwwE8XQhIzhPb3+CjY4QpWcSpTAnpGADKkJyO8qFvsgp+44Tg3RNwhknEppcZCfT5Upi9yFEh0TwpmkRyoYl5Cl2gNBUlMm0SteBAUm7cVVEzhStc5pyOVNEKV7lhjo8Mcp7TDiO0KMdieUNeXOMoJexOAA05S0smdyjbluU+mzxQ3unWwpK8y3lSMjaBMGVEW7TE8pxbiVPcxVcX3IsarQZd6W9gJLgw/2yvHqlEW1avSgiXn+BXsdo4RUZUBIcIH2LzPqmzNnqT5a2Hvdwf8Y/gudnim3I9jrpLXdLw6rzja/kYoEmFKBBATGNkk9k5ztrsqqF+Z5SfJO0x2UzYJ4UDCHcBTBwaQFaxSRrfFHmntdGITRgyEkncAnUlwUNUWQ4Fvsp1MDbIxlRjDFJRP6OSE6RKW5OIaA4lSNOeVX3FxA7BTUhJM9k6Ib8iy0g4lTsdIAhVG+HlT03FOkFWXKcD3qQeIxwoKbvAHDkqWm7ElPVEPZEtM7TE91Ya7ByqxiZClpiWyghcF20MOb5yF+vHQ3zQ0b/6K3+6avyCt3Q9vxC/X7oXPSGi//QW5/wBG1fLPtO2jg+sj1Hs1zM30IQvkp6wEIQgAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEhnzARYCoTNxRvPc/wUdyAehNDpSF7hwEJp8BTHoUD7gU4LuO/GFynV/pY6A6EpG46r6x0rTWhs+qq12+td/zaYJe7j9VpVmPHPLLsgm39GJPJDGrm6OyVd9anTDnOwAck9l8wdZfl49GaeKlDonQb7V6jZAuLlhtqM+cO8RH1ArwDrr8pr0r+kF77e4146bYud/6tpoNJpaf76oPE77V67pfsL1XqaUnHw4+sufyRydT1zS6dV8T+R9s9d+n70b9D+ttr3V23t/SBmzsyKlT64w36yvij00fleeknri5r6FoZqdM6NlhpW1Sbiuw//mVYj/osge8rgbd7d4rNzUiXkgHce/Ky+rtJ+UPZfW7RwZzmMQF9K6R7B6DpT8TJ+sn6vi/ocOfWMvUYSxJdr+Xoc2KtSuTUrVXOe47i8wST55B+v+St2tR4bAcTB7lZjKnYiFbt3ACJ7r3OKMYxSgqPNzjJyd8m7YVakkytK3vHB0bu6w7N5aTJwtO2c1xBCujtyVSSZ0NGuKzBSqOMPIb8JXJ6xanTLkFrTDnTPmF0VCtTAEtMgiPipL+1p31m61NMOqtbhx/29yX4dzo6HNCL8LI7jL+DKNhds1CgbSo4fCeyzL2i2xu3U2CAciFS0+tUtL93rQWRI8lu6hTZfW7a9GHO2mfirFurNkcfe3gn+RDZ3O6oATytWtDqYLclcpQuPUVWl4MSuit7ykBTByHdlEZUxOn6iWgz+86V0xTSxuJg+UJoEFS1A6oC4YHvSQ3aBBlWxlZ9BT7laEalQBCE4AhCEAKOU0mDjKUz2TC1wMwgBU5vskJrQe6d7IwgZOhiQtkzKchASdgzBTnkHMJvCCZQNHgEIQgZ7AhCEACEIQAIQhAAhCFDQAhCFFAITAlN5yldwgAEBFAtw3e5DOEu0IAhFDKLEdzEoDczuQ8FyRoLQVA1LyHSEbk0AOElBB7BAJAhCEEghCEAIe3xWz0d88dB+krT79qxj2+K2ejvnjoP0lafftWHqX3Of4ZAj5q6y+eGu/St5969ZXD4HktbrD55699K3f3rllrg4N4RfyPBTXvWSfqhPZyPgkYpGrS3QhK32lIkAEJ44URlYjdjRypm+yoRzCmb7KsW5SiRnsj4qU9lG0eEYT/JBDlRMwDdwlk7o7JG+19SX9ZMiB1Pkqwz2VXp8lStMFMluD2LDfZCcO3xUW6YUgzEZyrBb7tiRxO4KVjh5KGp2hOYgR7Ew5lSn2AoGeypZhowmQj3FZypX5cxQh8HyTnv4Kayv4di00y2SkZxPdNpvJAxhPJ2txCgsfCJW8IYT6yJULXvnmQpm4G5MKSuJ3DKeHCIKiYSTkKR/Ciya2ss2jg2pnjlcx19p+6m67a0CC6D9a6G32wQQdwyCoeobf5bpBccmBEeaz6hXHY9b0CtRo8ukfNbHlDHbWkJXTG6Uy4a6lVbSPBlSkg0wJWSB5RqUG4S5Ww+mTAypTyFG3gfBTiFayCYcJp9sJGP/gnUgHul6EVtWTj2CprceAgJm5gAACka+IVydkrbcIIflT0u6hadzuO6s08cp47CqHc7Fd7EqakJpnzUL39vJTMf4QnT3IQ+2cT4SZgq2H0+OFUY8B5wpd0uTtkS3LtNrCJJlSNADcKszAU1N5w08IW5KjsWLdp3j4r9f+hfmhon/wBBb/dtX4/0x5BdFQ6867o0xSpdZa62m0ABo1OsGtAEANG/AXk/av2Zye0fhrHPt7W/K7v80dXpmvXTu5uN3+R+vyF+RA9IHXbgN3WmvfVqdf8A8Slp+kTrtuG9Za99epVz/wDevHf4Y6r/AH1/4/3Ot/xJj/0fx/sfrkhfkq30i9eR88tc/wD6jW/8amZ1/wBcPEu6z1wE/wCUa3/jUL7MdW//AHl/4/3IftLBf+3/AB/sfrIhfk/b9f8AWjapb/S/Xdr/APKdf/xLn+puvfSHbXO+n1x1AxhGANTr/wDiUS+zLVR5zL/x/udDTdWjqdO88Y7rys/YBC/Gun6TvSDEf066gn36nX/8Snb6SfSBsl3XWvT9KV//ABqH9mmp/wB9f+P9zL/xBD/R/H+x+xqF+PFL0j9fnP8ATrX/AP8Aqdf/AMSkZ6R+vyfn11B//U6//iR/hpqf99f+P9xf+Iof6P4/2P2DQvyCZ6RevA2f6b6/Iz/7Tr/+JSs9JXXcfPTXvr1Ov/4k/wDhjq/95f8Aj/cX/iPH/o/j/Y/XhC/I5npE66OT1nrp/wD5Ov8A+JTs9IXXEfPHXD//ACVf/wAaj/DLVf76/wDH+5K9osbddn8f7H61IX5MM9IPXG4EdYa5IOf/AElW/wDGuc65659IYLLy1666jpN2SQzVbkZBP+Okn9mupgredf8Aj/c6Gg6nHXdyjGmlfPJ+xJTXVGtIBOV+JLPSp6SxkekPqQkeer3Ef99XD6TOvK2wV+t+oK0CWmpqtwSP+2q19nWbzzr/AMf7leTq8cbacf4n7TVLmiwwazG/FwWfd9T9PWQJvdcsKEc+suWMj7Svxr/pZ1JeOm717UKwd7W+8qvn47nFPGo3tY/pq7nzzLif5rRD7M5yfvahf+P/APYzT66kvdh/H+x+uGoemL0YaQHvv+vdDpgdvl1N0fYVyOs/lXeg7R6Lqz+s2XW0wRZ0KlafraCvzKoPzK07NzqlN9tI2vaT9a6WH7NdLCN5M0n9Nv6lWHr0554wlHZn2X1L/ujPoz05ppdMdI9QatWDiJqtp21P6iXOcf8AqheV9R/7on6SdUdUodOdKaLo7OBVqOfdVAPta2fqPwXylrtk6xvPBMOJ5J81VpEDxOK6ek9iukYHcsfe/wDud/0E6jr9TiySxJ1R671T+Ul6a+tHuZq3XmpClU9qlavFuyPhTAXDuvbi6uHXN3WqVq1Qy+pVcXOcfeTkrHt7gCQ1v1q2K24guaV6vSaLTaKPbp8aj9EjgZsmTLvOTZs0ajPWNG0eHIxwtS1rwQASJJ7rCt6rfDkLUt3u8PC6kZd275Mc4to27e6DJC2WmlcW76VQDc8Q0LmKRJdnHvWqKoYGVKklzYiFbVoXHllgfeuDk9X099ndPa4RtMwoLfc7IcF2Wu6WzULJ98B+kIGRwuH2ijWLXyY4hZ3cJ0bdbj92OfHwzWpOIEGpB7rRs6/q/aPKwaDnuO4nC0KDzjlOpNs5slv9ToaVZ+8O3GIWrp9zNQ7jOCFztCvDA08LUtLqm0gASrXvsZ9lJP0KXUmnkAXtFoa0+Ex5qvoN8KdM0q7+IOV0ZYzULc0KwO3kAGMrir+gdLvX0nk7ZIbJRG4s7uPI9Vg8VfFE0NdsHW1wKtAA03eLCjsrgABxeZC2LOpT1TTHtdO4M28/FcwQbeq6m6fCYCmqZbnxx1WNZo+m/wBTrKFdlxQAa7xJ2RhZWlXIpu5GQtVwLoqeaePJ6PoetefEsEnco/yBCaOCmK47fJKhI32QlQAISjlMJIOAgByEySeyc3hBKViwEjwAcJC4zwjdPZA3aCEIQMlQIQhBL3BCEIAEIQgAQhCABCEIAEIQgZxpWJE8oQeQldg5QRFWwQke+OybvPkgsHpDwka4k5CV3CWgGMJmE55IGEM4SP4CKAEIQlsAQhCkBD2+K2ejvnjoP0lafftWMe3xW50h869B+krX75qxdRV6Sf4ZAj5p6wB/pnr/ANK3n3zllAE4C1+sM9Za+f8AKt5984rKZ7S4GndY4r5HgZskbjlSN7BRTGVK3MFXOVldlgERynAg4HKiBAwns9oIiJJ0LxUUzMNMqA/1h+KmaQWq1FN0ThwIEFOAOFFT9kfFTDhSK3ZKwy5LyTCjbMxKkZ3TIZDmclS08klRM7qamIBnumsiXA9OpkzhIGmRkJ1IQSnTEiSZ7p9NMaRuIKmY5vkVIjdsUCG5UgqMxmVGSHNKRlPuFNiN0T7mkiQirBADQmgSQpJ2xIUoRuyWkQG7Tgp3YBMa4F0+ae0zBHmpG7m9hzGuAJIUoOEjeISgQiwk6dDmkA5Up8+yhUzvYCCzyFotMzuwrbaba1saRPhGVWo5hW7PwnacwocU1Z3fZ7N4Wuxrydo8n1m1ZT1BjWjhv4KjtPrHAdl0XWVobfUWu2wdsY+r8Fz5IbLj3XOVqW5T1jTrDrJpj2iYUzOZ7KJmACnAkKy7ZyCVvJUgDmNBjCiplTzLcdlIdqHBxLZHClYTGVCBA3SpWEFshWRdbCVZMwkcKwxwgAnKrMMQpmkbk90Hw8Ckuk+SnYf0bQoxtPZOafDHknRXRM325VhoG6fJV6b29wSrLSHcCE12FEtMkn3KZ0CCFXYSFM0zkp1sOiyypAx3UjHHhV2eDIUrTuyE8GwZYBLhEqRjXNOe6YwACZypp4Td3yE7UWGPe1vhAiVLTh5Bc6PNVt4DcdypGyGYOUJkUqJQDua6m+SHBJrtuy8td7meJkcfFOpBwIJEK5S2VAWuI4U5Ye7sdLpGpWHO45OJbM8+qsbTrmkORmE4uAETlaHUNsLK6FWm0eMwSsp5LocDysqSJ1uBafM8aX0+hdouaGwSpGObuGeFUpgkAkqRpM8qaRhlFo0GuG057J1N7cd1VY50RIUzCAFbZFIvMdjAU9M+aptqNgAKZj57qU4+QUluWg/a90ZkKS8tWahppt6tOXbYB+z8FXaZMyrNOuWOa1pERmUuSKnFpo39L1S0urjk9dvkeO16b7e89U87Wg91coVC/jstbr7SG2uqPuqbfA8xP2/guesqxnaeAuTbhsjvdQ0yx5fkzetKhEAdlo0ahcfrWJbVgHLQo1fFIPdaMUrW5xMkKOht6nY8K9QuHUKjXt4gLHoPlgyr1B+QJmfNbINXZz80Wqa8iXquypV7L5YweJoBxnlcO12xxa53dekUWsuLd9oR7bTg8Lz3VbJ1nqD6XAeAcqrIlGXyOxqO7U6SGdcrZ/3LFJ4DRkZV2nUmAD2WTRIY0NHYq/QJJDp7IjNWctxtUzRoOduBWpQrVAsSg9xqciAtSnUEDPK0xkiiqNi2rh7ecrTpVg7D/OAsCzqhpIJWiytD5nAMrQpozzi2mkdDaVnPZ8lqDwulcv1LpwtHtq02/H7Vv2VYvYA5wkdwpL+2Zf2zqRbLhmfcoyq0mjboJdzeHI9mqX1OFo3Ia4MaJkK7TrGBOAqN1bPtr59ICGgd05jgQBnCog/Ux5sMsM5Qnyjcp1NrAS/Cv21XAIKw6TxtALsLUsXkuGREK9NWYuTetKz/ANUwRBVbXtLp6lSbWAIqNk4CkpXFGjkHkZVy2umuYRMnyTtWjXpNQtHmU38Pn9Dj9Ivq9rW9WHHbu2uBxha/UNhSrWvyyg0SNpO37Fma/ZPsL/5SGn1ThvP2gfzWrpF2LikLeofBVBAB7pk04JLk7mNrT5G/2Z7/AJGHp9d76oZ2Hv5XS2tc1KbmuPsGAudvrI6Te7trmMqmM/H/AFK1p93tuDD/AA9pSJq9wTeizLLHz/kbrcgqMtJMwpaVRlUGqO3YJCZM+a0RaeyPcYZrUY1ljwxw4QgcITFnaqFHKY7BkpxMJpIPIQIIDmfcnMIAMpAJ4QfDz3QSr8gQkSoLaYIQhBAIQhBIIQhAAhCEACEIQAIQhALkEIQgte+wh5CWpyE08hOqcj4IISoY4GQfJJIUiaWiMBBIN8095kCE1ogQlQA1oIEFI/Keo3ndgoAUZ4SwUjOCnnsl7UAw45SSE8gHlG1vkpoBsTBHmtrpAgdWaEDyNStfvmrHIA2x5rX6S+d2h/Sdr961YeofdJ/hkSfNnWR29Ya99K3h/wBK4LJY79aFr9Zgf0v10+eqXn3rysZnsrz+D4I/Q+eyfvUTEkgYTwSAE1vZPdyFYJ5ko4UtP2h8FE3JhSs9oJoi5AiXlTNGBlRD2yphwPirUUsePDAUodkCFEeQnjsVJBKz2lIMKOmR35UiZDIdT5KmOGj4qFndSSS0KUQ+CZnZPp+0QommIUlIy4pyu6HD2ipGOyo2+0fint7osqkyVrgBCkDmxyq+wp4ZAypQjdk0wQnPPdMHZSEThOgFpycypabhgeRUdMRhSMIiAPEpBFhucpxUbS+FI6IHmgsaTFIhSctjyUZ4CkbwUE+RJb85Vq2d4zA7FU6RKsUHljyQUI2aPL4OoxT9Gcv1/bPlt1A2jC4eqRWqNFPgz9oXpfW9ubjSy9onafx/BeZmWP2YBa4rn5k++0d72oh/mVm8pJMkZLWgO5TwZMKIOiAntcJUx4s8s9iRo8USrDHSDhVmuO6VNTJTIiyUOlpEKSl7H1qJnslS0vZ+tOuROCVrsgQpATvUTfaCkb7asItsnpuT2d48lCxx3QpWHumRBNT3MEloVinUmBCrgiIKlY4AhWRWwE3PdTUTHvUIMypKZIKYZFncpKbgBlQMcS6CpKYBdlNAGWWPB4Kst4VMY4Vmm/GSpFJmsc7gj7VYpghu0kKoILpBUrGmcEpo8gWmPPDjKmY5hcA0kKtTAlWGgAyFZYy9UV9bsm3VpvDA7b+BXES5o2kcdl6HRcSXUnHBBifNcZrNh8juqjyPCchZcq7HaPR5nHXaSOph8UdmvpwVmVWhkngJ1N+7xDgqrbPaW7TmVYYQMBJZwudkWmccqVpxyoGuGyU+m4HlNYlItAwOVPTcScFVJwIU1OJEmFK5Iki8znJVhvqgMnKpNJDoBlWGGW5AV6pK2LsiDqXTfzhoNaq1u6pSaSZGcA/ivJ6LgCWkw4che02tQVyKFQeBzS10+9eQ9QafV0zWKzXNIpuqO2n3Y/FcvVQUHa8z12LJLXdPhm5cX2v+dk1o/iTlaFN/iGViULiKggrRp1/EMpMTRz80O3k6C3qnaBKv2z5cCTgLFoVgGgytO0qNMO7wtUJI5eauTdoVIrCq0+ELM62sg00rym0bO5CtWtUBuw8hXLygNR0s0D7Y4B95CbMlKKaN/SMviSnp5cT/AIP0PO901HOB8JOFcoVDMBVLmm63uqlCoILDCktqmceazrZmfJgljdSNKg+H8rTomY8XCxqbwHiFo0aw4laEzPkgkaVu4h8zhatCqwjxclYtvWAhaFKq3B961Q3VmbtStm3QqsZt2uMrVs7mA4ObBPceSwKVVshaNvVf+oJnCuUqVMo/5e8TP6o0o1KYvaLSJOT9YH81zdKo0uLC4gtXolel8ptBQqQIz/H/AFLgtWsXWV66REmVlnHtn3eRuzRepxLUreS5XqSUajSdslaNtVqeyHQIWTSIjcCZWha1uGlNB+8jmeEpbo1qThVaGNeS73rQpEUy0B0EQsim4B47Ywrtu/eQJWpMSWO9ma17ToanZvoVT4tjgPtB/kuPt61W0uHW1YOZ6pxDF1NOu6lGJJ8P1LL6k06GOvKbZALXH6wFC917HZ6fJaqDwZNmuC7e026rp+Nr3s8Qznv+K5q2L7er6usCHBa3TuoUmV9r+C3b8EzqSxqUrht5RANMg9ks1Ts3wh42LsnyjR0qq1oIceVfIO7HC5fT7ydpJxK6Rr97Q4HsmxySfcdXo2q8K8MiXjCEMk+2habvc9GBEhNghP4R7Qz2UkdqGAwh3iQeUIBJIEIQgtfCBCEIElxYIQhAoIQhBIIQkKAFQmBxJhPQAIQhBF0CEhTN5mEFw88hK/JQGg8oPKCGxrnbeyVpkILQeUAAcIJFQhIeJQAqSB5IHCVADWt2905CEACEIQAhHC2OkWz1doeedTtfvmrIPZbHR/zu0L6TtfvmrB1H7rk/DIlHzZ1n87te+k7v716xqYkAe9bPWfzu176TuvvXrGpg4x3Xn8HwR+h89l8ZYDYTg3cUndOYrGJMkYIOVK321GPaT5B4KsjwVMUcqdmQFE0b2+SlA2wE6EY8cqQ8BMkEiCnQdwMKSCSmBKkZk5UbPaUn6wKkCSAAYCVvslMLzHCdTcdpMJkTLgnpQWyeeydTJ9ZkQkpOO3hKxxk47pigePbKc0+I/WmkyU5ncIBkjSSMpzCTgmU1oO3hK3EqSokHKe6MeKFGwERIU0jzUx5AkphmMpzWtDgQTKbT29wpByrCUTM4TwATlRUgRMhSt5QXMHKVnZROUrOQgUkAA4CkbG/3JiKXtz2UoaMu12O1ei250t9F4OBOOSvJtQo+ovKjP71xHv5K9iqM9Za1G+bV5X1PTFLVKoBxuKx5uT2vWcfi9Nwah/QzO4wnQNwwmjkKVoMql87HjmqY5vtFSscPJRHwkxkpzHyCmj8yrzLLSCIhSEhrRAVZvClnA25TrkGtiai7c5T03DuMqoxzvIqxTkn3q1CpE7XNmdoUzS3aYAVdStIjlSDQ8OJZ7IGVK1wbEjlRDLRCUNcXCAUyYjLbTjCe0mRlNHYJzXQYVq4IJ2EzMqZhgSoGPUjHyIUjEzXglWaTgQcSVVHsqaiYgKUDLDHOJyIVimT5qs6GvGeympvjCsjyKWGPAUzaiqsfOFK1wDU5KVk9R+0NcMGclUupNPbWtPlNMyWsOFO3xkyPZyrQfTrWr7Z8S8QkzQ74HX6HlS1E8OT4Zrb6o83oANlznHcOymZVdPCdf0/kl3UojMGFWFSRiDCwWUZsPgZHF82aDH+FStcAFRpvPkrLH4Vtmai0x5PClYXF2VWZV25JUtOuJ5VkeCuXJepvI7q3SfgLOZV3GVapvxKbkRl63rGBtaA5xn4LkvSXpzn29PUg3xU3EY4M7V09MAAEESCjXLNmsaNXovyWM3CPdlZ9TDxI/Q9J7O6hRnPTy4kjxm1rkndAn3rUoVS6CY57LEpP9VVq0gQRJj7Vo29Yw3C52LJ7pfq8dOvTY6K3eCxuOy0bSsOFiUKx2iAtG0qeeFqxT3ORnxo37VzgS5w+JWvZVgbgARx3WFaOAEjstC1e4PFQditfdcaMtvDOOSPk7Oc6yszbah6+m2BWG4rIoOwD7sruuqrFl7YUbsZNLwn/AKrl54w+raSD3hY5S7XR3tfBXHOuJo1aFYEicq3RrAvhZdF7QRInCu0KjZ4KthKziZFbNWk8AiFoUasARE+9ZFOqZOCrgrENENK0xk0Z8kaNulVeRILcLSsbh/m3lYdtXdtyCPiFfoXBblXxluU17p0dOtUIDnZlZXUumPumNvaWXR4vIKW2ufWN55WhbH1u6i/IPEKcvvw2L9HmWHLU/hZwArerft28YPuKtUKwncna5p3yG+qMl0OO4CFVoNzIzhZk6YmfTzwZO1mzRrbiJPAWhbVCxu5sk+SxKDy047hadtV8IkgLVCVmVw3NVlZxqtc0TC0C1t9Rfb1hioMbfdwsWjUcwtMd1p07ghhcOwkJ2u7YfE/CyKfock9lXR7r1daP0jjsP19101vcN1PT/kdVo3N7iVW6is2XtmbpwIqU/E3z4WRol6+k8Pq1QTTIDhPM/wDkoxT7rizv5JW46vF58kVcHT7o2dSIacFbmn3r3NpzkQOVD1FYsuqY1CmDAG7hZljd1GvaeOymu3YuywUJxzYXzudkQXNY8YB7IVfT7n11Ha4iYUzuQVohLuR6jBqI6nEskeRyUd0iUd05ZbGHlNJMpx5TSDKlEqxRwlSDhKhl/kCEIUEAhCEBQIQhAAhCECiQPJKhCCUCEIQDQJNre6VNcSOBKCY8juOCmvJjlK0kjIhI8EjCCXyI0ndynqNuHZwnoGFQkSoAEIQgAQhCABCEIAD2Wx0f87tC+k7X75qxz2Wx0f8AO7QvpO1++asHUfuuT8MiUfNnWXzv1336pd/euWTTBha3WInrHXG/5Uu/vXLKadvhXn8O8I/Q+ez+KyRqUOIMJrTiU4NJcFbF0xJcE7DIKVgMwkp4ElPZ7YT9yKW0SMMcqQmRhMDSe6dENhSnZFj6fA+KmHChYIAUpdtgJkxWPZ7SkGeExuDKezOVID8d+EMnPkgCTCfAAgJkyHwSsJA9ye0QQQo4JEBSMDgQHJ7K6HgHcT2TmscDJGEoc3A2qQZCLIBvspYPkhojuE7lBDjY8NJHCCx2MJ7TGIToPkmjyQ4qiSkBATgCAZTaaeCHSm8xlsSt4Cc3lMBhoPknB3fzTASNAPKeBtdCbT80+ZegkelDHCnICVrC4TKeMN2qAatOyxTcWsZIw4Ly7rOk5mq1I7mYXqLILGQcNyfcvO+v6YbqYqNHhcDB84WfU/Ce8zL9J6BBvyf9Dl6cwJUpJDgd0KKmZUjzBCyniKoka4bjlOp8FQNnfHmVOzgq1FRKPZUtISFCHjaZwpLeo13hHJUoFyTsBU9P2pULSCS1OBIPKdFqZYkEmE9V2VBuiFYTFD5JKZHCla7aq9MgGVNBdwnjwSiYVMjKlZJMqvBDmgqRr9phXRexW+SdpcDlTUyFWEkzKlY7BjspshFvdDRBT6bu7nQq4dgEqRrgQEDlnc5xGZVqllU2EYVmnUYMEp4tJ7kMmYRvUpIIUDCN0qZpbyThWWiPIkaYBPmVJQ3b5dAChEzI4TyXAA8JZVLYMcnifiejMLq6xLB8rpswSJhczTLGNgHnlehXjBfadVo7JIaSJXnNyypaXLqVZhEFYZpQbPS9S7NVDHrIraaS+kvNlllUeanZU96z2OIAPYmFZaTHKg41FzduAVq3AjIlUKZzlXKTtoTxlbK+xNlmYqcQrdN52wqIDnOkKwwloEq1MqaaZepDI8Sv2YDHgFxiodpHxWXSfkZ7q9TedpcDluR8UzppofTZvAzwyrydnlHW+kHStY3mmGsqtIaQI/WKyqFTY1jfJei+lHT6d7pFHVaR3OtyDU/xR/5yvLqdX1j9zTA5HvXByLw50e712OGTtzQ+GaTX7tzpLavgGVq2ziQFzdtUOznutu0qmBnsteOZ53UQR0FrVdHK0rWtIglYVpUJMStSzfBkla074OdkfodFZgXNB1s4An2hP2fzXmerW3yPVa1u5uDkDtK9Bsarqdbc05gR9oJXP9eaUW0/zrSb4XvDSR8EuaCb7jsaCL1ejeHzhv8Al5nM0nQAAcBX6FSOSsmnUEBXaTxAhyqT9Dl5IehrW9Rw54WgyqHACFjUqvZX6VXAICvjJlTTo1aNU8BX7SrnxZWPRqEZKuW9U7sHlXxk0zLP0NuhVIfjAWlQqOcWvJyPLCwbd7nZlaVtcMe/a4wAFqUk0Z3jcmWtftfl9u6swDcAPiYXF0nmmXMqA8wF3VOq0tdTL8bSf4LlNc0+pbA3AYdpJWecez3jrd/6fibfxw/iiBj8YJC0LesAILsrGpVRtDSc/wBqtMqluTiEKZzZQcGbYqboglXqdYtY2HnlY1CuCGhaFIlxHkVen3ISXa1TNek/5UBSGT5Fclqlq/Tr51RzSGVgHY7ESP5rpbWt6t8tOfNRa3au1a0JpNmqwwBPOCodp2djpedSX6Lk890N0i6bcWXydzg4PEQVg3trWsrx3rGuDN+D2hRabc1bauLZ7CH0zDgfgB/JdLqdJuq2BqMb+kY0YCdtyjZuwJJPFP8AIg0u63P9WTEBb07meErirOu6mWguh4w4Lp9PuhVAZuVkZ3VGzpmd6fK9PMvAuiESe6HeHlErQejaSFQkBlKgaPAIQhBIIQhAAhCEACEIQSCEIQK1uCEIQSCEIQMgQhCCQQkJgSkDgeyKAR4Jyk5wCVIkDQOAgAaIGUqEIAEIQgAQhN3AGCgByE0uHbKVACnstjo/53aF9J2v3zVjnstjo/53aF9J2v3zVg6j91yfhkSj5t6v+eeufSl5965ZB9tbHWIjrDXCOfzpefevWQzxSTyvPYH7kV8j57Pmh7BLfrUzWjcPgmNZIgGFJBa4CZVoklaocMBOY7xT5JE9jO8cqUrKZQaJmcJTwmNJBhKXGE6VCtErPZCe/kKNhMAKYtkSpFHt4KfT4TKYn2k8eHhOiR45To96jY7uVK0TlCAlYSIUvLk2k0FslPIAIKcVxYv6wUjSchMcIcIUjAMlShXFoaC4mFYpxGVEwTnupQ2BKmyCXc2Z5T2vDuyigDjupIiCFKZBI32ilZ3+KRnJTgwg+5MgHjLE8N8IhAaNqVvMJrAlpiAlHtI8lI2nLpmEMlElP2SntEifJNYIlqlY0SRGFHA6aumPY0Br2j4FcL6Q6JbVoHsNwH8PxXeUiDUc0iByuP8ASEz1rKVTiDx/t8FTqN4nt9DeXoWSP+l/0OAYQ0keRSuduMptNocwucMk5TmgQsSex42cHQ5jiXSpmO8M+agZn3e9TMMNM8BXozEgALSCnW7ADuHITWvaGp9Mxx3QSSsed5U4OI8lVaTulTBxkZ5TR2Y8WTA5DhyrLTuGcKCmAOQpN8+yrExXFkrBGFYBI4VXcQJUjarozCdSRFWTl5LhKXl4KY0gmU/EyE8X5iOLssM4KdTPn3TaeVIGtHClMjtZJuEQFKw8BRNY3mFI0wcJrC96LAInJUjY3KsXHcMqVj45TNElphUzQHNiVTFYg4CmbUwMqbIaLTA6NswBlSNdILXFV2vIyDlKHmZJRZDVqi7ahp303cELjOsLA212Llpw88/UutbV2MlpieVQ6ntBdaUyowS9kEkCfP8ABVZ41HuZ6DpL/SdNk0L380cO1w3lp9kDHxUzH4lUS90bXCHNfH1KZr3FsErEpNmBpcGhTqB3dWqb/esui6MyrlJ891dHbcp4e5oUqpB2yrTXA91nMcAZVmnV9ytjJFM5Iu0XeMCe6uUXF7XMCzKTnB/KvsJY3c3k8p4veypbNP6jtXsRf9OXVm6C5zHEDzgE/wAl4dc0HWF7Vs349W/aPsXvNm/fUdSIkFhBB94heSeknTm6d1C+o0HbWYHcRDvL7Fz9djW0onuejZP03pPdL4se35FC2qANDZWvaVQYyuctHlzHOPYGM+5a9pXZAB5hZccrMGpx1udLa1ACSFqWdUGM5lc/a1QSYK17A+MyeFtg2cXJE3Kdd1MesbE+z9qvazbjUtAqUA2XMaHgT3CyqMVIpkwJmfJbVrUFRlWntkOZxPC1UnHc19H1DxaqvKWx5MXGnULDy0wrdu8AcJuv2X5v1O5ZvJaKzwJHaSoLepAaTyey51tSo06nT+HllE06NQlwBWjTcQBtKx6NZu4K7Trg4laIyMTilsa9KoQ0SVetag5KxqVQ4DThXraocye60xmmjFkhUjatawJIV+hUAMSFiW7g0kg/Ur1B/rCJfBV0JIzSdHQUnt275yWkJmoWovrF9MN3PDSR/BU6dZ4AbAjznlaVu907hEO4VtdydjaHUPBqYy8nszz1wrU6xFXBY4gD3K6x+8c9grnU2mG1qis0kh7QSY95WRTr7DAEhZG+10bdXgWGbS89zXpGCDuWjRuHQ3PZYdKu+pG07crQpOcz2nzC0QyJGHtTNi2qzLpyrlOr8nArPy04hYtpcTU2haLazHODXiYzHvVvcprYSmvei91wY/UNrU029+V0AXMq+KZ4/wBpV7SNR8Yo1D4XghXbq1be2FUVQHENIZIy1clp9y+g/wBTWkua6NxwZlEH+yz0eT/M4YajHze5r6tYnT64rNb+jceVb0e8JeCXcFW7rZqelCiSN7GzIXO6fXNvcCg4R3kpo+66L9UlkUdRDy9DuW1BVbu8k4d1n6bdioCwwAP4rQfDMg8rTik3aZ38GX9KwLIuVyDO/wAU5JDR7KVWM1xVIEIQoqyQQhCmgBCEKABCEIAEIQgAQhCB1BsEIQglQYIQk/WAQDVC7ZBTGcqR2G4800ADKZECoQhKAIQkPCAFQmtJIkoBJcQgByY5vdPQiqAja2T5J6VCAA9lsdH/ADu0L6TtfvmrHPZbHR/zu0L6TtfvmrB1H7rk/DIlHzd1l879c+lLz716yWeytfrNoHV2ufSl3969ZFPhecw/DH6Hz2fxkw4Uo/VTR7MJW8hXijzypKZPn2TUN9tNETISFOaNwSBp2nBTmghuQnKWyQN2wpZPmo/JSIFJKXdK3JMptPlSp0SIwDOFMPZTFI3hAElOQ0QpTyFCzlWG8KbJTsR3tBSs4KYeQnt9gpkwasWmp/1Qq7fZVhvsBArx7WA5Up7KLspRyPgmQnaPZyVKmSAMpWe0UydhRL+on04wooPkpaYMCAo7qG8MlfiIUzB4QYUfcKVoMJ1KwUGK321NT9uExjJ7KQMggobsns3skA21XnsGhcn1+2LWk7/HK64kQ/4rkPSESLSnHd6pzfCe96TD/wDhcvzb/kjzyiSaRkofhojCRjyGBNncYWFHi8g9pJPKla+QQoRjCla5sESrFMyuBIPZUrFA3lTt7Ky0xWqHqZvLVA90ABSMqealbBHYtSfNPZgEqEEETKWn7UpkyXLyJtwcyPepGtmIUQIBypGuLTggJluFUWabD3UsRhQ03nuZUheZ4ViewrLFN4UjKmFXpnCe18iFKZBZD4alFTKhbwE7G6Smsr5dlgOJcDKnpkdwFXbwpaecFWd2xLdE+NymEADCrU8nKnLgBMhCdgtyam4EJ6gbUkYUjCcymSTJLFINf4ScjKnpbKlOpbvOCMKrT5JU1B4a7e4mGok1KPazV03VS0eshnXk/wCB531BbGy1NzOGniPNVmVIhq6L0gWjy+jeUacS8Se5AAn+wrk6b4ePeuXNtM63VsHgaqXb8MnaNEVA0DCno1dwwqO8gCVPRqY5UxnWxy3G2aDKni5VunU8Kz6b1cpvwPgtEWZ5wsusf3V+g9pgPdhZ9EhzSSYVukJEFWxZWk0XaDhTuA8eyuY9Kujm+0+jqDWkuZvE+4NJXS0NrXSrOoWjdT0q6tnhjy2k4tB7EhJqIXjkej9l8vhaiWCb92SPnu3rGAzeAWiCteyqTlYVzRNjc1rQkNfTeQRPZaNjWPYQPJcDHKmkdnW4afa0dRZVGASSVs2VZn98eVzFlVK2bKouljyW6PM6iHaqOjpVQGw0kyVsafUDHse844K5uhUmIPC3LeqC0NJkDt71vhK3Rhdwksi8jH9JGm0wyleUgZJLnHzXF0ngkP7RC9T6itzqGgVgGh5pNgT2+C8gpl4BY5xEFc7Ursydp6/WJanHDUx81ua1BzJGZKvNeARAWLRqDzCvMqgAQfsTx38ziZIW7NilUgBW6NbaVkUqxjlyvUKhInPPdaYbbGLJybNvUkEgq1Sqboysug8FuXGVboEAgyVojsY5o26Nbw7Fftq72wG5LRhYzKkPBB7K/a1nSMxlX45WZpRVl/UKI1SyNN3ttyZXD3FE2lw+1eMzAK720qTXJiDC5rq2wqMu/llKnsaQSSw8qnOq3R2tK3rdJ2S+OP8AFGVTeWECTC0KdUkgk91kU65MQIVynVbI8Q5SJpoyyx+Rq2tf9KcLRoPAqhxWPbOAPPdXWvic91fjaqimWJpGzSrn1u0RBOQue6l040Kxv6ILWkhxzjK1repDQfJWb2kzUdNqW+wPfEgd02RUrR0ej51DM8E+JL+Jm6FespkONSWvEFR6/aMoPp3dNpgrEtLh1tcC2qF3gcMLq6NSjqmn1qVQb3NnaXGSD7k6dw+Z0sH6jM9PLhlPSLyIJcCupoVadRgL44XCNBsK7qDjIBkZldTpF3TrU2sifqVuN1Rr0GR6PVPHLh7GxIPCEwtgiOE9auUejlFxsEIQpSoQEIQgAQhCigBCEKBqBCQzGEjQRyUB2schCEFyVIEIQgAQhJI81KVkONi8oSSPNKpEewIQhRRAJDwlQigGs9lDfaKchSlQAhCENWAIQhKAHstjo/53aF9JWv3zVjO/V+K1+kvndof0na/etWHqP3XJ+GRKPnDrOm49X65B/updfevWVTBBAK1+snf8cNcx/dS8+8eslhkgheaw/DH6Hz2fxk5wQD3TmCXABNfJe3CewRUGVemKSbSnMaEHlOp8lMnQk1YB5iO6cHEiENAk44UgbIMJ4uyqSAEOAI7KTcPsTKbIbylLYPPOFIiJqfKkkTCYzB+pO2+KU6JHhwPCka4RCYymQCZTw0jKAJGeasN4VduAArI4QSgPIUjWktIUalpqeCQax0Qp2sO0BMHKmb7IRZPyGhjjgBSBjtwwnU4mE8+3hT3MXtQ1zTEKSmwjxHhIRPdSNB2QpToO1DhtLTCloggZUbGkBTMGAmYyHticqxT2xHmoGNJPkrNOnxlNHgexzAQVK1jncIaBuhSUwUyVkVYx7YY4jzlcb6QnAWtCf74/2rtT7LlwvpGJFGgJ/X/mq86rHZ7zpke3oU5fN/yRwAI2x5pGiHQowTjKkaRu5XPR4ScrZIhntEFN3e5KHeMqSssMwMqUmQC0yq4J2zKlpO8OQnXJD3Q5+8kQpGc5TAQTCe3DlYVtUShxOAeFYpeEeLBVVpg8qeS4gnKZAlZN7UQnxJCZT4T5ghNY1ErSWlTtcODyq+6SApJA8SnuZHaiwwhObkGFCxxKkpOzEJ0LJUT0pnPkpHNMKEOjKma7cAnEUVZIHFoAUtMuVZ5O9o9ympk+aZPyK296JmuIMFP3nuodwD4UhMQVNk2WKbgeFYngeap0nQOFZDpIxwEBZK18CE8uPqnbeVEOYTmGCZyRwmRLXcGs2Q1LStu2XUg9wA5JzC8vqforgsdhwxHfleu2YJa5v9+C37V5b1Va/m3W6wa0hr3ErDqE48Hscv8AnOm48/LiqZAapeARwp6L4Cz6btrQwHHKtUXYVMNzgODT3NKi87ZVyk9sCfJZlOpB4wrVOotEWVuNPc1aVUQGzlXaVTCyqTvEOFep47q2L3KJbGjQqeMZWjZVS24NImBW8Cx6BIcDKv25/SCo7hsOHxVrppp+YabNLDnhkjymv3HiXpA006P1TeNcCWO3PmP8ULMsa5xB5C9G9MmksfSZq7W+3TYXf9Yg/wAAF5daS12HY7LzmfG8Waj6T1JLLWSHElaOpsbg4wFuWVcYdC5Wwc6eeFv6fUDvCStOGfmeU1eJHQ21UcmBlbNm+SACsCiYaOCtqxd4Wnz8l0Mcm9zjTjTp8HRWbfXMfYuz60D+1eQ67bDTNTqWgBA2hwJXrOmvcy7pvORg/YVwPpO09tpeULwEy7wk9kmrW3euT0/SJPN0yeH9qL2+hy9F5EwrlCr2JWZRf/FWqTljjL0MmWHbsjat6ggQeVcpVTwPNZVvVw0QArtF+frWqEmzm5E2a1F7wBnvK0KTyYKyaLpESr9F8DJWuMm0Z549rNVlQgBw7LStawIBgSsam+aYyr1u/aGme6shJtGCcDco1wAX9+FNe0Kd/YtpOdkyMe8ED+1ZNCq7aXDsVp2VZseLuRB98q+u6NGjpmf9G1SnLg8+rVDa3T6FQQQ8tAPJyrVOqIiIIyrnWOlNt7/5VTzuG6SOMj8VkMqhzA4nKwO1Kjs6jD2yc/J7o16FYCDKvUqxBMwZ4WNReDgO4V6nVgtyFdDY581RuW75AHCuUa5pPa4DwnBKyaNXAgq3TcXNhzscwtMVfJncaqS55MrqfT22T26hRzucSY8lNoWo06T2gNneQHDyWtfWzNT051BzTuDMQVxunXD7W9NKCCAHJIS7MlM9HmyLVaeOqjzHk6PX7BrH072iSQ/2o4CNGu309lRuQCrtmWanZm3qEbiR3XPCq/Sr02NT2Q8wAeVd3drp8Fk6zYlnfP8AE9CoVhVptccEhSgTwsXSLx1QspF2IW29hYNzDA7rVilezO7pMz1OBZL3WzEQhCuNDryBCEIIBCEIAEIQlexNiEgCSgZG4cJH+ylZ/VT5oG7mHKVIOEqCyLtAhCEEgmBpEp6FKFbpjQ0zKchCkTkEIQgAQhCABCEIAEhcAYKVRv5+KAHpUg4SooBriMfFbHSOertD9+p2v3rVjP5HxWz0h87tC+k7X75qwdRX+VyfhkSj5y6xAPV+uny1O7+9csqmAHABa3Wnh6w10D/Cd3965ZTBkFeZw/DH6Hz2fNlg+IglODQ14IPKaOU8+01XIUe0bjlOYIJSM9pObyfimCrBpO4hT0+D8FAzOe6laSG4Tx4Kpokpt8Mp+wHMprTDYCkHA+CYSkK32k9vidtTG+0paYG8KbFHt5hPngQExvtJ/cfFMBI2mJmSpQeEzhpI5SsJIBPmpW5KH/rQp6bRMKIgbgVPS9v6kMkB7UKZvshNDGyTClptBb8FACUXEviFNHjPuUVNm16lPM+aAHtAJypGHwcJjRDiE9nEJ0SSgS2FLTaQOyiblpU9uJlMxqHMGciFZpjKhgg5U9NpOU0eAJabJ8SfMNmEU5AA98JzGkwChug52QypDKHrPPlcF6R6gNOlkYI/iu8u/wBVi8z9ItdpuKdIHtP1qvO6x2z6JDH+i+z1vz/scUyXZKkaO8poAbgdk8cLm20fPvDoe3PKG5kqP1gacFPpkqxFXmTDDCZThULGAgDKjDiWOz2SkyxvwCm2iJcllhmCpRgyoWeyPgpGuJMEqyDbW4qSfIp9tW6UEcqoS3epWF4Eg4CsE4LIdiJTxEjPKq03bpypwSCCEWMiw0gnKeRI5UI805r3bonCdLYksUnFkgZT6DiSZUIJCkomDhNZXMsyBypGkQBKrufxzynscCnT2ILB2yDKcxwnlQktLsmE8bRw5SmUvknHiO4nhTb9wVVj3bonClaYbKZMlFpmApg+IhVWPBwVMDxCdgy0wyZTm+0VFTJlPDgHFSiUXGVoc0CBkLkPSJYsDxdfrOYX4Hvb+K6hjhvPuyoeoLRupaVWO3cWUyJ90j8Fn1MHKNo9V7Nyeojl0j/aTo8oDg3bmZAVilV7AFZxJYSwnIcR/AKeg8TyftXMhNx2ZnzYqd+mxrU3kCQFYp1Fm0qzojcrtEtLJIzC0RyGGcGalKp4h8VoUX7okrIo1GkwQr9B8ALRB2ZJQNa2ieeFep+IBgx3lZlu7BjlXRULAyO5yrvmK4KNMZ1jZ09R6Nv2VKRLmUnBh+1fObaxt6ppknDi37F9RNaLiyrWVVsiqIj4gr5o6is/zbr1zbPG2a9SPtkLk9Sxy7lJH0TRZFq+nY5r9jb9xo2NRzXNl2HLesKoaZDlydnVJquBdgD7Fvac5gcIdysmBs5Wsx1Jo621eHNBlblk4bWgu4XLWdUEAb8TC3rJwLYa9dTHJo8/nxnQ2z3kesa4eEg/UqPpKs2XfT1O8AE03En4AH8FNZO2PLSZlq07y2bqXTt3auALjTcGz57XFX5F4sKR0vZvN4ereOXElR4RTuAxgefOFoMcBBJ5VS8oC11C5siP6txMfWfwCWk5rsz2C40J9rcTdqdPLEnGXNmvQqtBaCVft6rS6JxKxqWyBmVetntDsmFqhkOXkxm5SqNHdW6b/esqm5pGHq9SeIC1wyGKcWatN/gGVetqnAlZtItNOSrVM+GWuWmEjHlhTNa3qY5GSVqUHBwHbErCtHQ0rUt6wDBJzC1wlSM7x2aGpWtK/wBPe6q4bw0gY+H4LzaoDRruomRBjK9Ft6p+Vt3E+qiDPC5Xq7TPk9466psG0mZB95Cz6iFLuR39Dl/T9M4y+LHx87//AMM63fmSecK9TcCZ3eysi2qefCvUao8Ueaqjk4M2TH6mzbVJjKutqS4ZWRb1IAgwrtOoSRlXrJRkkqdG7a1IIdMAfxXNdU2PyS4pXNAgTAcYwtq3rbsTkYS6jbjUdIuWAzUDXFv2KZ+9HuXJ1ekZlHL+jz+Gf/0Zej33q2gtduI7gq11DZh1FupNgvgGAFyemGrZV321clpZwCu3026F3Z+orw6WkNJTxl4ka80bsUngzyhk2TKGk3z97YnHddja3HyigXB8xGF5zD9OvnWj9wAdHPcrr9Iu6ZAptMnEq7DN/madJKWkzPH5Pn6nQIRzlC3rg7jj27AhCEEAhCEACEIQ0SIRIhKMN2DhCEqJoQYSoQmoa2gQhChjxdgmbzMQnJjsOMIQsuSRNcYTuwTX8KRQa6TCcmM9o/BPQAIQhAAhCEACaWh3KchACcJUIQAx/I+K2ekPndoX0na/fNWM/kfFbPSHzu0L6TtfvmrD1H7rk/DIlHzn1p87ddP+Vbv716yWdlrdZx/S7XPpW7+9esymByCvM4v+XD6Hz2fxkrZlOaSXCUN2kcp22CCOFaiKY5s7k9nJSMB3JzeT8USFkmOA8RxhTNDduVGCCcKSQOfJXR4FrYGbjPl2U49kfBR0yAMlSAE8KSuh7AJGFLAD8BRsBwpYMyggUjyUrGN2y7smnIwgPJaWiVIMla5rmEDsnUo4UNJjh4iDlTUwQTI5QiESNy7KmZ7agGHZU7D4p7QmGJW+ypGEhhhRtI2qWlAjdjKAFoSXGVI72hCRgG6R708e1KAFHtlSsYmAEuwFNTTIKY9jMKag2HHPZNa07chS0W7cp2NQ8tkhTNa8HwoYATJVhjJ4TRCrGMY7cMqyGQZQximawBsnhTJ7lmDG55FD1M6+qNbVkjAC8h69uvX6xtDhDRwOy9X1Wq0eteWwGN5XivU9f1+r1nEQdx+ySsmulUUkfQ+s3pek4sDM+TIypJ96rlxEQla4zwsF2eAZNub3apGOHko2HJlPa5oEHv2VinYlEu8bOEgf2SSwtg4StDRweU9lbgStc4xkqxT5VZhAU7CZwp72J2Dh/WO+IUrXnaQosl0pzX9irISvkVwXJM3DcYTw8hozKgmeFIHRACJc7CNlljiTyVMzlV6Jl0qZOuCUSsJ808GO5UTHCOU9hERKcSZK1wJPPHcKenG1VfepabgO6cSPJP4S7xKdrWlowFWc+HCFO0y0GVKK2n3ElP21MPJVmET9ama8k4TJ7gT0xj61O0Y4UDHHCmDpYQrk0Siam6FI1zJM8qswkKZjXOJMcqbJLPGRhWrWkDRqUKrt4qgiFScXYxCmpPca1Ml2GlQ1ao6HSdU9DrIZV6pfvZ47r9B1hqdxbGG7ajiI+JVa3qGR4pXUek7TDbaq/UGSWVAwfX4lxVvUIdHbsuFJ9mRpnqupafwdRKPrv+82aVYB0bgtK3qSBnssOi8kytO3qQzKt70cbLjNSk8AiMZV+m/2cj7FlUXzBHmtCm52FpxytGCe5s2jxhX6TmuaGu7ZHxWPZuI5V+k8z9a0QMkn2o3LCqPWBzxDpj8F4f6YNHfZdRuu2s2te4OBg5JaF7PaPIIJwFxPps0Y3Gis1Fnic17CQMwBt/BUa+Knjv0Pb+yk/F0+XTyPH7Ks4Paahy8wce5dBpb2F2SuWtqx3tb7sLd0yudwyuDifa6RfqsKnudVbPbvG1dDYvj7FytnVn7V0dlUwMjhdXDK0ed1OLtZ0toZcD7l0GltZUaaB/XXM2byXAHhbum1xScHHhrpK3wj3KjLocq0+rhl9GeP9fWjrDqS69UzZ6x5I+CxqNdoG0c913XpjsdmpWt80eCqwGeww1ee0qpaXbh3kfBcTN7k2j2fUI9+Rz9dzXo1ZAgQrlB4Jk+azqFZpYMK3SqAuwIT4ntucPLj2Nei/wAK0LepMZWPbVRESr9CpkZW2BzsiNptSGjyVy3rDAgLKp1ACJV2lUaQPD3WiBjyQNW3qAjHmtKg8Y+CxqNQZIEYWjb1PBzwFpiY5RtmlSuA0+reMHhP1igdU0p9u1gdUDBtJMYBlUzVJeIbK1KVWnTIkQ1w2k/FWV3Jl3T9R+j6hyl8Pn+Z5oA6lWqUSQHNJBBVmg4j2n49ysdVaVU0y8bX2nbVJkxws6lU2OIHHb4LB8EqOzqdKsc3Rs0agkAEq+2o3GSse2rEkRlXmViaohXwmcnNHc2qNZrACPJXLU7ag3HwOwRPKyqDt5WhQee3KvW5Q7UoyXkc51damz1VtzTaW06p2YGMCVd0e9a8UxTqGAewWlr2nDU9PLxh1u7f9uFxml3brat6o8teRlLjbxzpnqdQ/wBJ08dX+R1nVFkDQpajRpyS6XuB7AKvoN76t3ygVJGOVpWVZmo2jrOqRBYdvvK5igKun6gbSoDtcS7PxVt9jr1Gnep08c3Dj/8Au56dp918pbJO5Wv1iua0G/D3Zauk3tqZDfet2GW3azs6Wfj4YzfxLkVCBnhEQry8EIQggEIQnHBIeEqQpAGgnz7qR3KYAfLulfl2EAKmEndhP2jzRtb5oAaJnKWB5JWgDITXe2UAOSQDymEZCfIJ5QA12CIwlYSQZQ8E8BDQQMoAchCEACR3BSoQA1k5lOSHhIC6chADkIQgBj+R8Vs9IfO7QvpO1++asZ/I+K2ekPndoX0na/fNWHqP3XJ+GRKPnTrKR1frhjjVLv716y6dN2HLX6yI/pfroj+6d1965ZrC0sx2XmML92P0Pn0tpgwEQCphwogpWeIeUK4a0ySnyge074lFPBTmsl5E8qULIGYdJUpBcBCYGEmFMwRyFItCezyp2GWyEx7N8EGE9jS1oB481ZHgRxbZIOFI1wwExgDhg8JADv54RaF7WXGuxwEThRUyXBTBvh5Ui9rHAwyCpGNJITWtGCfsUjWuMlvZSiVFg5g3Z7KRjTlMYHSS4KankprJaoc1pIAUhE/UjDRwnAHt3QQSUhj4p/JhIwEQpA2IPmgmKd2OphT02hMYO8KZjfehFhKzLVI1sNhFOnDQ6Z+pStbu8MQrbCSdDqYDQJVujthQCkY5/grNNu0ARKLEjsyRrCQ4hSHaLcu96dTgM95xCq6k/wBTQNMOhxJEKOXsdjo2klqtbCC8mc3rty5mm3NUHMAfwXi+p1DcXT6tQZJP9pXqHX2oMsbF9GlUjfz78LympWFYk9+T9q5+sk+9RR6X2uzrxY6dO6Q2ntAIA7qRvYqKmYn4qQOhsws73ex4imluSBwDiU7lzSodpOZ5UgdkY4wpgLRM/gFPb2UZeHNUjIPfhXxdLcgDE5JVhjoGDhQbZdynjEiVJW1TsmaSSTKeM5UDXbe6kbxypRVTJ2nCc32woRMTKlYIO4lWRaorknyTsdBhSh5PBVcOG6VID4uU3ciU0kWGHzT2uBMqFh96kYRCZEFhp8CVnmo2vAEFSMjEGUye5X2vusmPIUsHzULnNESVM0gtBCcbgkp8qVp2gqvbzuMngqw4bjgwpRSoslDiQFM1xA5VZodtkZyp6YcRBCkHsTUiS7PCt0w4ExwqbGODlYNVwaAOQrVuRF0yep6wgicRlPpwXMnEKFr3ZBMyIUzAYDgeEMuc+ySZj+kiwFxopcDAa5rhj4/ivG6FQ03tLQDMr3zqCkLzQbim9u52yW/EL59ZUa2rLZ8JE/YuRro9mRV5n0bXJajT4dR5tUalCoZ8XKvU6xgBY7Ku95duV+i8EASVnxt91M4OaCo3rapDBJWjQfuaIKw7WodvK1bSpLQtkZdpysio17YkkGVo0THPmsq1cDGVpUTmD5rVCSZknjd2bFvloCqddWTb3pS+2k7nUgMjyU1B0BuVoV6LbrRK1B43b6dWBHJEn+SfLDvg7PQeyuoWPqEcd/Fsz5Qon9LAOaQ2j3wtbTXuD+RgrN1O3NjqV1Q9lzbh+PduhS2FaH5MSV5f4JtHqtRhUW0jsLOoTG4DldFZ1IEDGFyWnuJgl3fyXR2bp4d2XRw5NjzGtxbnWWNbifJbdm87CuZsKmQJXQ6fkATyV1MUzg5YOLszfSnYG+6et6mYY4kwJ7D8CvF6by4AzwIX0RqlrUvtDr0CwOySJ7cr5zuAaFxVo8FryCPLK5fUIdklL1Pfr/MaDFqHy0altUIa0YV6lU3Pn3LFoVCAM8LQtamZnkrPCTs5eeC7djXtnkHKv0KmVk0KgH638FeovgxPvWzHM5WaBtU6kgQeFdoVMBZVF3gmVoW43AHctcJswyi3ujUpVICv2tSGuWTTwI3K/bmGkStUJWqMmSLNRtTIWixwfT28wsemdxGVfo12bY3GTjhaYujI0r7ZeY/qi0Zq2nGpJ/R5AGfP8V5xTrbqr6b8FsAT5L1G2bIqUCZFQRBXn/U2mssL+QzaHgGPh/5rFnjUrPTYsj12i8R/HHn6eQlBxa0bQr9F8vBnlY1tWOzDojsr1GoSWu3cpITa5Ofnj3K0jfoVIgA5V62qu3iPNY1AyQdy0KFV4gytUJmCb7d2blvULyaFQ+Gr5e5ef9R2g03XiWiWvIzxyu1tqoMZ8YmCqfWeltvNP+VUaYfWYwEnjhNmdx7l5HoOh5FljLSTez3Xy8ynod42o6m4CCwSCFN1bZltKnq1PcXAtaQPeZXNaLfCnDfWEYjjldpBv9KqUKp3HaS0e8BTB98LNmlkseaWKfEzN0DUXNft8l3drVNWi185IXlenNr2tz6iudj29uZXfaFfhzPVOqS4N4hacE97Zr0LemzuOR7PZG6154hPyeVH49oeIgp7S4jK6HO51Ka2HJJEwlSRmZQFCoQkaZ7JxhUIQkAEn6wSpO8qQFPJ+KQuEJTkymROEAPYfCAmu9spW+GEj+ZjlQAneEoB3fFI0T4k7AcDPCAFODCEjiCdyQujsgByEgylQAIQhAAhCEACEIQAx/I+K2ekPndoX0na/fNWM/kfFbPSHzu0L6TtfvmrD1H7rk/DIlHzt1lP9MNcJHOqXf3rlmUziIC1usAD1drs9tSuj/pT+KzA1oaCAvLYfhXyPn84+9Y6nyVK3hQgkHCmbwtK+EWPI9ntJ7fbTGe0nt9tQhpErXAklBGZkprKfculSty0ynSsVOx1PABUsSfqULDwFM08p0qQXvRLRZIMBNa0biUtOoW+EBKASZGMpHsyGqJqbAB3Ug4hIxpAT4CsCh7BLE+iSZymxDYCnpMbEx2QQDeSpKbADOVHw/ClZ7UKU6IasfE4UzWgZUbWy2e6mYDGUwvaxzOVI4ExCawCVO1s/BA62Q6m0xCmZTcnUqfhmFNTQA5jXgDCnY0zMJGiRCmYwhNZPcSNpkgQrFOlPKZTDvNWqTHOHKhyoeKTH0mtYw7gPDkLB1KqK9dzh7O4jK3bmoy2t6jqjvEG4C4zVLxtC1fXedrTMfFOnUXM977J6SOCM9XJHm3pCv21r5lu159kEie+FyL3lpMRnBVnWLh15fC4qCHEYE/BVS1pqRHOSuNln3ys811bUPV6mWRsdTI791KSA2AogBuhPIHCVM5LVqh4dgJxwCogSBAS7icE8p4SEa7SRrpCmZwomNEYbP1p+5zf1SFY5IQlDiHBPkOdlQBxOU9hkyU6lsLJWS7R2UtM+ag3gYUjCYUp2I12oshw2pxdgQq4dnJwnh44TJlV2iemROSpNwB5VdrpdjyTgSXZVijZU+S2wk4UtMqtTcfNSUnukyVPchkWpnspNxABCha6QpT2UqaTGZNy2Spqbx6se5Vt5bDYkKZmcRA8lcnYjLNMiZnKl3FQUwFMMtlTRCVk1M4H2qdpiMlV2YAUuSQpuhWtyywB2S4qRrRuOSVDTnup2cq2LoKRLtAc0eZVkMAZhV2ZMnsVZaSW5UvglRWRMss21rWrSIkuY4D4wvnrqK0dpmrXFsG7RTccfABfQlkBu4JXjvpSsW2WtPufFFeo9rgRgYC5/UMdxUj6F0bJLVdJ7ZbuJyTKniBHdaVCrtbkk/BYlKqXESAIxhaVtWIb2XJxT9TLmxqjdt3Q3Hdalq8RJKxLZ3hzwFqW9Ru0ALbCVnFz40nZt2tUSACtKg+XcrGtXAQYytS3cJHxWuD8zDkV8G3RI2tytmwrAtdQP94YHxEfzWBSPhBHYrasHw81B7ZaAPLAWqDvngnp03p9bjmvJ2fO3pR0z819QuOxrfWFxMd5e78AuXsqg3AnsvVPT5prqdxaXwB/SQ12Mfrn+1eTWxDXLzWqXbmaR9U12JKbS89zqdPr7YAd3XT2NQGMzIXFWFWXAY+1dRYV8NmOJVuB+R5LWQpnX6e4FzTPK6LT6kDHI4XK6bUl4zhdHp78j3ldfG6R53UK2dRp817arQ5Lm4H1FfOnVlobDqG8tnDbtquP8SvofSqjRUG32y2McBeI+lqxfZdV1KwBLbhu6TiDJkLL1L3oRa8j2PRp+L0xYnzF0ctTqDAJV63qNGJKymuGMj6lboPkrkwbTK80FRuUHy0FrjMrQp1M8rGtqu1oiOfNaVF4OSt2OSOZmxbGzQqeAScLStqgjBWHSqgtgLTtagEYH1FboNUcvLFxexrMqK/buBHPZZFGoHD61pUHgDC0R4Mk3ZpUHyrbPFtAOeSsyjWIMbR9q0aLiHNd7lohKzHOKlwaltWirTcY8PKzetdPF5Z069BoLmAye+R/qVmg7xHPtfwV1lGncU329Wdj2kyDweFbkgpRs6PR9Q8WXwJcSPKWVHMb6qBuaSCtCjVALWyqurWVTTdXuLeoDJe7bPxP8k6k5pcCAuZF77mzUY+2Tg+Ub1u9sgSchaNtV3GFhUaoAB7rTtbhsnzWqByc8UbFIgPa4OMd5WrQfTq21S3rgEPBDfesSi9rpaDErUtXtNNlPgjhaI01TKtPllp88c0Hweb3lCrpOsVLV52sDhA/VEgH+a7DQr4Nexr3y04IWd6RdMcLelqdJjtznzU90QB/BZ2hahTIb6x2TGVmxzan2+R6/qUUktRj86a/ubnWNsaN63ULduymcS3hTdPakyWuL+RBPeVoXFMavoj7Nnjc3LAOSfeuO0yqbK4qW9UQ5jiM/FXNuEmidZeXDDUw52s9etajKtJjgZxyrJiMLn9D1FtWgxsjyW8AQuthl3R3OzDL42JZFuOAlIcFBMNkeaJnKuW+441xIQzhKQDygADhMAqEISgCEIU8ACZwnpiOQAuITk1LJUAKTAlM5zKUknlCgBI95QeEqQ8IAeOEqbIAko3hADkJu8I3hFgOQm7wgOBMBADkIQgBj+R8Vs9IfO7QvpO1++asZ/I+K2ekPndoX0na/fNWHqP3XJ+GRKPnvq+P6Ya79J3X3rllLU6uH/G7XvpK6+9KzB7K8ti+A8DkEHKnbwoQJglTMGMK9PaiuPI9ntJ7fbSMAnPKkbglShpC01KzgymNy4kJ8FWJ0KlQ4DIwpPJNgwMKRoOE6dkrYkYBKkYzKRgE5UrCBiVXMlruHnhKzgpE4Agpu4V7bEwGOE5vMJGchPDDvkhMt0FCx4gYViB2Ca5pgRwnsadnCAoc1sNUrQdowmU2BWqbQEyJUbGxxhT0wZ4TmtHaFO1oHMIbIodSbgZUjI3FFNgORwrFOiCQiye0dRAIHCttpiQo2UQIPvCtUmDcUWWRSsdTpjOOyt0aWC4dgmMbDu2OUX978lobABJB4Uc7GnR6aWqzRjFeZj6vdese6l7oXn/X2qG20v5NTbJyJXV3dyGsrXTycN4leN9Za87Ubh7Ruim8gDd71GeaxYnHzPpGv7ek9N8FfEzA9Z6073cgwEjnQQVFDhUwIbypHCSCuL3bnzStiRpkbpTt05lRjIwlAO6YT2I40SjhNB8RylBCVr8yGt+xWR2K2rJA8hvCdMwkDyW5hNc4AjKa7K6JXHHKXeRwo5BiCnDhP3bUQ0TAyApWnwlV2YcCVI0wE8WK+CZjpBlOBgqAPKmY8Rkp0Z6J2mSCnAHfwVFTe2eVYa5pHKdTpUK4WOZOeU9jjHCaxzc5S0nS6EAok7XEiFO0nGVAwgHKlY4TypStg/QnHtKenJ7KuPaCnY+MEq6LoEixTOeVKwmCq1Mj1gM4lW6ZkH4KxMZJD6bpwVP5Ks3+atM9lAOC5JmcqdntBV2chWB/WKxcFVE1NTU+FCz2j8FPSVgv0LdIlpLmjgSvOvTXaf8AA6d8wxL3H3eyV6Jb4yuR9L9s6v0u54AAaSQf+i5ZNdHuxbH0D2Oali1GF+mx4ZSry6VepVhtWMyqQdo7K7bvG3MrzcFTqx8uN1R0drXJaBJyVrWhhwzhc/aVGwMlbNs8tA81vxSrY5GfHe5v2rytS3fx8Vh2VUkAFa1s4kggd10IO9jkZMe1nQW7vA3C07NxdDmYhZFs8na0rStySWtAgTJK0Y2ZF7klPzOO9PVo+roFG5JgUiP4rwBri2p9i+mfS5aC76PuyfEG0gRPbxDhfMVMOHq2zucDk+a4vUYpZu5eZ9gyS8XHDJ6o17Kr5cgrqNMuC6Gx2XHWVQtdPmV02lVjvZ8FlxTpnn9fh3O206qQ4AeS6LT6xOFyWnVv0kkldPp7zuafJdjFK0eT1UO2zrNNuGU8HmGwvOPTzQDL2xup/rQ/+C76wcSQexC5/wBNVi260EViAXUWvIcW5HHCbVx78NHe9lZd8c0H6bfU8Kt6m53Hmr1tVAAWZbEhzZ5Dcq5RO0848l52LfJ082OkjXoPnMLToVli29cNEbVoUKnC2Y5HNzRo2KNUERC0rZ+BAWNQeVp21TAErdjZys2O9zVtnnaZ81p0a0NCx6b4j3K9ReCwnK2QdI5mWJp0qkuC06VQw3Kx6JBcDPZX6LssglXxfoYmqNWg6ftVw3DmDwkcyfes2i+AVcbSFSDvIWmL2M7c4y78b3Rg9e6U576etU52hk5PJwuQt60Fuec/xXql3as1DSKlI5NMY3Z7heSVN1tcGg4RsMSubmh2Ts9hnUdTpoaqHmt/rwb9u8EA+5aNjVp7shc/QqnHjK1LJwBOSnxydnCzrejoadZnLRlXbes7wgeax7d5wtKg+InutsGYMkXdl7VLb88aTc2DhBLDt+Iz/JeX6bU+SXTrRwBNAwfqwvVrMB1TeTENI55xwvN+uNNGka7Sr0TDK5DvCI7k/wA1n1S7JKSPWdJl+l6F45cxOx6a1JjNr35YMFYXVlq7S9ZbXaQWXI3R8c/yTOm78SKj2k5nb2XRdR2NPWtMZWaGipTO7d3gNOArJu8akuS/prTc9Pk8+CPpzUQ0U5BgkLvqFwK1MPAPkvHtCv8ALKZZApugwef9oXpWh3Qe2BUJBMgEzAhbNPl4NegyeBkeml5m2X9iEb/clgPMgykiMLpx3R0aa2Ybz5JQ6TwkSs4TAOQmkjhAIHKigAug8JN58kpBJS8DKkBsnzQgoQlQAhCFFACEIRQAhCEoAhCFIAhCFNgB4St4SHhK3hQ2A5CEKAGP5HxWz0h87tC+k7X75qxn8j4rZ6Q+d2hfSdr981Yeo/dcn4ZEo+fOrWl3V+ux31O6+9csrgQVs9Xkf0x1yB/dS6+9csY8leXxL3F9DwM0x7GyIUu3aQEympXe0Pgni9xEh7WguTu6RntKYARwrESwYNpEqZzRGFEOVKT4ZhMQHZStwAom+LHClggAKU6Anpw7MKTwzEJlFsCJ5Tsh0Qobsmx7clPSMb3lSsYZlBDVjmDIPkrLYJyog2AFM1uRlPFvgBxiAApafs7YUcHcArDG+5MA6m0cqy1oAmFExhAVimDEQpseqJKTQeynDBxCZTZgBWGNygih1JgDYVqmyQMcqOm33K1SbIaY4UEj2URHP2qxQZL920xPKWnTLobEyr1tQh3qXYHMobosjjbdEbWhu9xGI5XO61duqVSxjgYW1rWo0LOmKNN2508DyXE6he07SjVua9SNxIAn4/gmx+770+D3vsx0vwYPVZ9qRy3Wevm0out21oJaQQPP/YryipUNSpufkuJJWj1Nq1XVL+rUZO0O+PEfgsvDW7jnbhcnU5nmy/I4XW+oy1mek9kPdUb6wHgDzTn1W7QWmY8lA7J+qUrhDOypUVZwkqLFN5InzUjHbhKhpewE+m4AEJlyDVilxnBT2VXDBATABEygchMpMrlFosNq7hBCR2YSNbAmUqsE7BzXARJUwM5CquAKlOGzKmxGt6LDQCAZHknA91HTLSwEjIQ1xAhNGTFaHtMyphgBV2uicKYGQCrLoTsRPSYSeQp2tjMqBjozKkaZHKmLtkSgkiZg96fRHjUIJb3TqLvFzymUmIoqy2RAkpzMD4qIu+tSNdAAhPdbkyikywKgaQCCpQ4EhyrjLgpmj9XyVsXtZX2ss0+YVqnUAG0gqrSyZUrDLuE6YyVcllhnI81ap8KpR4+tW6fCmwfoTU+VOzL5UFPlTUva+tWp7C9qLLWEGTCmpNOEwZMKak2TzwnT3I7EWKLNp2nk8Qsb0iURcdJ3VNrZc2m7B/5pW20w7fHsCVW6mtvlGiXdGJ3U3fxEfzSZo3Bo9h7HzrWTh6p/yPk+lIc7P6x5+K0KNTaIPdUrsGjeVaZEeM4+tSUqnhnyXk2mpNnezQptM3LR7iOVt27zAdIhczZ1Ixu5W7aVOGzK0Ypb7nG1OO0dHp9Vu+C4cLatnjb4Tnhc5p7peCSPLhblqRtBHmunjl6HCzRaVHQ2hcS2e4WtauyFjWT42/BbFnDnDPZbMZzpxez+YdXM+WdLahQ9XumlAHvGf5L5SuwKN08zhh2keWP9a+u72mK2l16RHtU3f2FfKHU1obXV7q1eACHgjH+K0/zXM6pD4Zo+pdNk83SsUmUbeo9r9jjkLptJrjeJnC5Vjt1Xd5rc02rDxnlcpSSKNbjcl7p3unOJe2DzldRpzyTg8rjNKq7iw7oXW6W4EtIdOV1tPPZHjtZB20dXZPhg8wIhT9dWv5w6RvqVOl6yp6g7fjLfwVGwdJLjk+S3rqibjR7mlM7qcfxC6MkpY3Ru9lZ9uscJeh8mCo5r3OcIAlp9x8lPSqkukKLUG/J7mtbvYATWMgJtJ+ZnjC8rTi2mep1GO2a9u5hy58Fadu8Hh4WFTf4RxzC0LUDnfhXQkjkZ4G/QeSee0LStSdwysSg5oOCZjzWjbVfEPEtmKVnKzpJG3TcXCQVdoPimQsm3q45lX6L/AAc8rdB2cfK23SNWjUytCi+NsnhZFEmeVepFw/W4WmLaMU02bNF0DJ96ttrExsMws2g4OO09wrlOGcHlaoybMORO6Nm2qFtP1bfZePEfLPdeb9b2BsdUq1QzbTdUlrvMEE/yK761qgEGccn3rL6+0t19pBuaTdxYGuPuhrvxVOpx9yv0PTdEnHPhnpm/mcDbVTuBJ8J4WzZ1Q4wCuabUmAXeyQtewd4/b7rNjZRmxO9+To7esGkScLSo1gdu10rBokbhL5WtalstytWPIzm5Y0zctneNoc6ASsj0mWJvtAbf0KW6pbvIAHMCJP8AH+1adBwJZkQrlZjdQ0m7tCJL6b2jHc4/2+CuypZMbOl0HULT6rsl8MtmeS9MXs1y2o/a2fqC9K0S5pGn8m3giqNoB968ooW1TRdfraZcbgGjEn3Su30C72DZUcXFh3BZtLPu9xnT16loprIuVL+Bj6nSfo+vXNs/9E0uBYD8Cf5rtOm9Qax1EOq8gCPesnrvTXXVrQ1ag0u/Rl1Q+8bR/L+Kz+ndTZUrtmPC4fVhWY5PHPtN/UI9s46qHnVf/Z7DRdvpio0gghO+tZ+h3jK1IM3Ax2WgYkwIXcwzuB1oVlgsyfutfxBDcDKEK8QQ8yl2kwkdwnjsgBA4FDhuGE0d/inA4+CADaUbSlkeaJHmgBIKbOYT1Hy6UAP2lIccp6a/hACd4Qge19SFFACEIRQAhCEUAFK0wISIUNAO3BG4JqFAA/JHxWz0eZ6u0If5TtfvmrFd+r8Vs9HfPDQvpO1++asPUfuuT8MiUeBdXNB6v1w/5UuvvXLFAklbPVxP9L9d+krr70rKgeS8vj+CP0PD59hzB4QU6STJQ1stgJzaZ5UmdDgSHCFPJULWEnKl2u81auB0rFpkudBVhvkoKIG7hWAAmRTTYo5UgOQEyk3cPep/UEcypJ7WPpmSpGiSSm02EKQNLfrQHax1NTNceFGwCFMwCJhSuQUWPJloUzATBTabA5okKwynEQFZVDdrQNaZCsMBUe0yIKs02EoIqx9NinYwjgJKbCrNOnKCXaFptKsspykp0ieFZp0o5QEU2wp0neSuUaI2tOYRQpEhXaNvOxnAKTvNCihKNu5xbtnnsnale09Pti5xmoZ9ymuK9PTaZc45AkLi7/Vat/WJqYYJTY4eInfB6roPRnrZLJlWyIr6+Nw/11U7W8ea8y696opPeLG3cJacn/b4rZ616sZp9MW1CZxx3wvJby9qXlw65qOJ3GcqjWaqCXZE7fXOpw08P0fD9PyIG16ku3Ay7y7pQ4uaQeEQHeKEjOCuRF27PCySfG4u4E/wUsAtgqA4dhTB0TPuV0TO1sSsMCAiPfyo/WQpaUOElSKhE5jiT8EQEoABwFHciLt7krXnblG8kSEwmBnhICOAmUxZEwyASnzIgpjeE8cJ1KxUkx7cCE8EQSoGuJJEqVuBBTCuNitcZKmkwAoGclTHgKyLsr7WSBxmFLTJBhReRTmOgqbojsZZaSQZRR9pIzLZTqPtJ0L2OPJYbyppgAqCY4UrZdGUydsXtb5Jw44KsMMmVWDTjKs01bElxdE1F5kjEKdnO7sqzcHHdWWezCtQri6LFNw4CsseRjCq0gNoMZVhvZSJFepboiclTsw5Q0OPrVhgEp0DJg8yOFapSACOSqoAkYV6m0bBAynT3ILFJkgg8OEFLqMGyqEidzC0p1MEASi8BNmSP73+abJ8LPWeyCvqVfJ/yPkbX2Gjq1YTy4n+JVSlWO0cK91OI1msO0n+1ZVNwAgLymT42j1+qx/rJfU17OpkZ7roLFw9Zz2XMWjwAD71t2Vx4gRyiLpnF1GPY6mwcA4CVvWb4Ab2mVzOm1d0kjK3LeoQ5sHldLDPY8/nilsdTaEQ0z2WxZEFwM9lhWLwWZytmyeA6Quhhds5ObZxXzN00/WWtRgJ9h39i+WfSJQdb9VXxJnDSP8AqMX1RbS6k4Dggj+C+ZvTFbC26qufVkeINn/qMWfqS7oKj6N0KfidKjFeTOJDi0/Baun1GlwkxCyXjY4h3uVuyqBjwPcuBJKzXlg+1ndaS8F7IJhdlpL9oBB791wOi1yXMk+S7bTKmBHmV0dOeQ10Kk2djpjpAK6yzDX2tRh4cAPhkLjdMeIHwXXac+aDvdH1ZXXgm4sz9EyqGvjR8odV0ja6/qLHSTb1i0HzIA/FZtvUkSTzldJ6ULVtl1hqNFpnfW/t/wDJcrQeOwXm8yUZtM97qI1ZqW7w4QeFft6gBWVaPElXqT4IhVwRxs8DdoEEAglaFsRuGSsehUimMq/bVTIytWOaRxs+M3LYjYTPdaNB42/BYttVO057rUt3jaujhmmjl58airNejUggK+x/ZZNF/iCvsf4ZWmMrZzpo1rYjDpKutM496y7apiJ8leo1JefitUHsYJbvc1KQaAGknKv+r+XWtfT6m0B9MuDvIwcfxWZTqEuAnErRtqgEVeROwhWtd0HH1NPTcy0+qjNeu54zeW77S+r2zxBa+BlW7KuWvwVs+kTSvzdfMuw0RWe7gfCFzdnWEg+9cnu7Z9p6rqOnWPJaWz3/AHnSWlUvIkratnCW5K5u1qtABC2LauTEFacbPP5YqrOgoOhzSXGGrXsqoBc1vsuPf/b3LBtngwXOWtbODYcFtx1VPzMXesMlk9Dzv0q2FXTddpapSbi4BEnAGCP5JvTmpbhuIEwBz5rpvSlpz9R6aF1Tw+g9oJHJBI/kSvOOndQcymKZ9seE/EFc6vAy0e41kf0zTR1C81R68xg1HQq9lPjLXwee0/yXnemvqabqFa3fT9iq4T7gYXa6BfGm9r6xmnUMET7lzvX2nv0m9palQBFOs0gxjxF3P8VrmltMXQyep0ktPL4oHa9Jakyo4uDvZ5XaNqesEtjiV5L0rqPq4DSZqSvTtJrmvSaSIIaJC6OmyW0izpspOMtLLaty+BgSkGSnpo5XSN413MJ0xCa7lO8kANHdL/NHmhACbQjaEqEAAwZCSMylQgBwMpHZwkkhCADvKEIQAIQhAAhCEACEIUMAQhCUBHfq/FbPR3zw0L6TtfvmrGd+r8Vs9HfPDQvpO1++asPUfuuT8MiUfP8A1fjq/XvpO6+9cstnsrV6xBd1hrsD+6d3965ZbWkDIXl8XwR+h4d/ETM4T2+0ExhEJ7SNykmS3JR3S000ZmE+m0+Se9hGStjcnkSE1oAepgJTxexKWwU2kDEqy2dolMY0BSwTEKbRS07EbO5TMBKjDXbhjhWGBvEqSO1iinmVM2nhI32VMwGR8EEpOxzOQI4Vim2SmtYBBVimwIHFazIVmmwTymNYNwVhlI+SCaZJTZ5qyxmAmNZgK3Ra39ZA8YWhaLHfqq9a0dxdvBJhJb02yCGT9S0aNqXSWjbjhRKTSHUGt0h1tbtIBaAfrVom3tKPram2R3Kr171mnW3ieGme4XIatq9TUqha2p4ScAYS48cssr8j0fSejZtdWRxpE2r6rUvajqYqHaHY2lcX1Z1DT0i0qFj2io8YnBVnXNYo6baPJrsY4NcckTMLxfqLXrjWbvxVy6mzjI8ym1uqjggscOT1vUdbg6VpvB0/xEGtapX1G5NWpWc84G0/AKi1wa2BT/ih7ju9Y6AeAoy4k4XBtefJ87y5JTyOUvMlDz5IDz5KMPPHdLucrE9iqXGxI4ggwUoOFCzcD4hhSjAlWwexQtuRwIB5Ty94PhdAUTgSQRwn7gBkpyBd9T+/UgfUgSowZ4Up9kjvhGwUyQOlqGHHKaAdiQBw7IEJw8tSy85BUe4dypGESFDQcDmSHZUjHnuoy4EmCgOceArIvYErJmOOZUwcBCrtcYynztHxTh2IstdLsnsnz71VDyCJUzXTjurFwVSirLNNw2xuCnpEAgqnTIlWKbx2KkXtRaLpxCkbOIVdjiSrDCmjyK1aJDMjlWqfLf4quTMKzTBVyYqjRNT9tWaarU8vVmmniMkWGcBTt7KFgwFO0HGFYiGW6HCtUeVVoA8d1boNLX+IQnRS07LbGD3YU7OFDT9qTwrNINJGVcgmmWKfs5RqD4s3Ad2FSsDSA0GSVHfM20HNcOGOJT7Uz0/smn/6kvo/5HyR1jjXbge9YbOSt3rZmzqCt5HhYLCAcryebebPa6hPvZoW7/AFsWNQbgsGi47QtSyqZGVVDk5mdPtOq0up4ucSujs3B233FclpTiXfErp7Iu5hb8XB57Uw2OpsXEQIW7aEEiFztjU9ke5dBYAueCB2XSxHntRFwdo6W0Z4c/3q+dvTvbin1M2qGgb6X8mr6LtDuYduSJwvAfygWD880C1uX0SR/wBZUdQ+Cz6P7Nf9Nf1PKqntmfIf2ItyQ8ps+P8ASYIACcHNYZ98rhcrY6NWmmdZo1YBzfiF3Wk1JA+JXm+iVXl7ZGJC7/RqmBnuVq0su08r1GFM7XSny0Y7LsNLO/w+cLidJc6F2OkudvaAMkhdzDJtUcXRS7NdifzPnz03UPk/Wj6kYeGOP2uXndKsd5bHLjC9W9P9AM6j+UdiykJ+t68kYdj/AH8rz+pj25Wj6VqvjZqUKuySVatquJlZVOq53wVy1eS3GVnOZmhZt0KziMvkLVtKns5WDReQ2Dz5LUsqkEHsrcTORnxm/aPwVpUKnh58li21TMTlaVu4lsBdHGcbPCjaoPwD71oNf4Fi0KxGPLC06dQODR7srdiORl2Zr2bw4j4LQpmHHHdZFq/aBsWlSqEgnuStSaMUlfBq0DP2K7RrBg9WRgiQs22cYCuUnNNUFxgQroMztST90pdf6eNQ6bbcFgdUoj1m7bkcryaxq7WvM5Y4Be5V6fy7Ta1m5ktqNLG+9eHV7Y2WoVLd7SwHgOETk/iudqoeFO15nusM1r9BDUecdn+Wxs2lcuIJH6q3LSrO3ELmLao8VdhxAn6ltWdV24eKUY2cfUY6bOkpvO5sLXtXn1f1rn7asJAJW1avMLbCVHIyQ3NitaM1TT6mm1KYf65zXQ4buCF4DcAaRr17Y7tppvdAGMbh2X0HYVRSqMquMAAiV4l6XtNOl9Xi7pNcGXDBLhxOD/IKjVw/aPbdCyLV9NlgfMTqen78Po0g9xI+K3utbUat0uawEutyHDHYALgenLtxp0m75mML0nSqrbu2q2daoBTrCA12JPKsxPxMdGXRyem1ajN7M8+6W1IhjajjLswZ4XqvTWoVH0wHVcGF5Bd2ztG1+pYFrqbA0FoPfAXd9N6kG7BvHstT6TM1szVqY/oes8R8cfkenB+4cKRV7SsypSZUc7CmDgeCu7jn3qzpZI1JNcMR3tBK1DhkFIriBTykQhAAhCHZAAQAeSIMnCQ+zCeCEAAwMpp5SnIwkAjBQAIQhAAhCEACEIQAIQhQwBCEIQDX8hbXR3zv0H6TtPvmrFfyFtdHfO/QfpO0++asHUvuuT8MiUeB9Wtjq/XZ/wAJ3X3rllHha3V7v+N2ufSd1965ZJ9mV5TB8EfoeMaSkx7fZCcz2pTATtEKSkfMK1ivdErAZUzAZUYdHZT0yDmFCQqg2KAQ4lTMEhNa7edsRiVLTpiOU1EJkjGExwpg0gge5MpqYNk7vcihWrYrYJyFI1pLp7JKY81PTA3AKxcFkdh7GwJhStEjAynNYIUtOmpIadA1piFaos4lIykCrNOnGIQJ2sUN8QMK0xmOFHTpknhXaVIxJEKLLop0Oo0ZIKu0raYgBMoUnuI2NkLRbR9SA6o4AKO70LMcHkl2R3YW9sHVGtmE3VNWtdPouYHDeRg8FVNS1ulQbst2uDx+sO65m6vHXBD68OA5JTww977pHr+jez05y8fOqS8iS81A38vqucBMAkyuW6g6ts9ItqjPWDcxs4PdUOsOtKemM+T2hMz2C8k1XXL7Vrio+rVO1xJhU6rWw068PGdvqXVsPT4eDgW5a1rqO51Ks9zqzvVudOXEiFkB4w4EqNw3NhxJCNsNEHuuE8kpybk7PA58s80+/I7ZO525kJGZM+SZO1nmnNO0cIRS1Y5sST5pyjg+aeXY4TEdtLYVSEw0KKZEp+6WZwrLRTLG2yQCWgpruEgfgAJ0YiVfFqhe1rYWmRIPkE8Pl5CbTaP75A27iQ5L5j9rosggMhAMqJjyRwnB8dk/d6CKFPcc7EJ7SS7HCiLtxiE/dszEoV+ZEoXwPaTuIJCla4AZVdsl8zzlTKRe3tJA4EwE8kGIUDXQZhPa+TwnUmgpeZMTkBStcJUQAcQSU/2XY7K1bojssmZyQpqRCrMfJmFNRdJiOFK3EcC4DtaCpWPJgquXeDjupaRxCYr7JItt3ECPNWqZcqbS6YBhWWOdPtJ4citNFuj7RVmnwqlJ0O45VulkLRFkrgtU+ys047qtT7K1TGJVi2Epss0RDpVxuXSqlIR9auUxOU6As0m/2q5RpA5JCrU2+9XLdpxJVqdisnp04c0tM58lU1l7qdtcOJ4pnutGi3xgA8d1hdW1/k+m6jVccUab498CVEpVFs9j7FYXPVSyPyPlPq649fq1SoD3IWQGmQ3EkKzrDy+6qE58bv7SqoqHD44C8q5dzZ6nJvKT+ZNSG0TK07NxEGVmMyIV23Ja8M8u6iPJiypU7On0mp4x8V1Ni4uiD3XHaW7a8A+a6vT3eyJWvE7PP6uG1nV2HLZXS6b7Tf8Amhc1p8Etyuj050VA2Oy6mN1Vnns8W3SOlsDDah+K8H9PjSdQ09x5NFwP/WXu9i6GuEe0vEPT/TDb3T8/qlv2mVVr0/Al8z3fsy1LpskvU8bqGahPmh38kx7vHEJxMmPMLgYlR1HHdNm3o9UBw57Bd5olTcAJ7rzrTKm2oBByQu70CpugnzWjE6lucLqOO7kjv9Kfjnsux0l8VGE+a4jSXS2Z9y7DSHF1Vg8zH8F3MM1R5RXDUwa9Tyn8oSgPlDa0ZApCfrqLxP8AXn3BfQH5QNtu0z5T3miP4vXz9PiPuA/sXI10X4p9R1cblH5pfyJKNSCQrdpVAwZ5WfTEkunup6L8zPCxGDJCzcpv4d2hadnU4WJTrA0wVpWdTAIRDY5uogb1vUh/1LVtKnfyCwLWrufnGFr2jwW89gtuOTOHnga9EkGZ/WWpRJhpnssikcgT71qUZDAfJdDFJnG1GOzUtXEEArUoPELGtnl0GInC0bdxLtvktMYt7mDt7VRr0X4ACuUjws2ifEBK0aJALRMrTj2M7rdSNayIpuaXHA5XlvpN05mna3b1abRsfT9oCMyvTbfa6oGO9k8rlPS3ZUrnR2arSZ4qLw0+8cqrWQuHcuT1Ps3lWXFPSv6nnVlVe/dVn9baPgt2zqEFuclcpZXQJa1uG7ZPxldBZVhLZPdc/FOtmPq8fvM6S3qHeJK37ZziJB8lzFCoA9uVv2VZrm/BdDE2ziZce5v2tRzpbVMBpnHkuN9OWjuu9Jtb62p7i2oA4gdgx/4BdZaHeTuPKk6isBqmg1rSoJcGucCe3hcP5q3PDvhR1vZbUeHrHhlxI8L6W1FtNlAZ3NaJ+wj+S9T0C9FQ03AkeFp574Xh+kVqmnajcWbxu9TU2z2/WK9Q6f1Eu9SwSJ2g/YFh0mR99G/q2DwMrr8ix6VbH5JcWur02ktJLXn3Zj+xVumbwVIfj2WxBwun6t08a70letMeso5YT8D+K856Uu3U6r7RwJdShsjvBhaJ3jzbG/VRWt0MNSuePzPeNCvBXpUqZdzHPwW80NAwvP8ApvU3UjSxIld3QDnMa+ZByuzpJuWzDR5Xmw0+Y8kzuE1OPCauhZeCEIQAIQhAAhCEAKDCQ5KEIAEIQgAQhCABCEIAEIQgAQhCAGv5C2ujvnfoP0naffNWK/kLa6O+d+g/Sdp981c/qX3XJ+GRKPBOsAP6X677tTuvvXLKPsLW6w+dutnz1O6+9csg8QvJ4HUY/Q8ZPkkpCR9SkiCo6XZTtaCRhXED2tBElS08JA0RwpabEWMnQU/b+pWWGAom04KsMZ5pkVdo+m0KwCWwAUxoAGAp2Uw6MKRkl5itA3KdlPMpGUxPCnYzsnRcobDqfuVmi0lMZTA4CsMaRwgVwdE1NpVqlSBEkKFgLYcVeoU3OyPZSOS4YiiOo0eSPsV2lT3QH+FI1tvQb619Qgt496p3+rDZtoEblKU5Ooo62i6RqNZJJKovzZqPuaNkJD2kjyPCxL/XLqpULGVCBxgrOrVnE76jy4u5CqXdzStaTq1WsGsYNzpPAWmOGGFd8z33TugafSRurZYc+nTDrm5qiBnxOhefdY9euoUDQsniXgyQ7iFldYekCpWbUstPuIlxEgdl5zc3VSs4k1jUf3XJ1nVpbwwrZmfrPV/0aPgYXv8AItXupXGpVHXFes5xJnJVRhBUIc4wZT2OC4/cprbk8HnnOcu6TtkriZ2oDg0Q7lMkzKCQTLsqUyqTtkjj4cJwJj6lG4yAApW+yE6YD6eWyUHhR7iMAwnsJIMprAcPZSuMUpHmkycBOLDsjsmjuQ15iNMGFLuKiZgndlODiUzk4i7EoLQkhgMiZTRwhSpMK7uCRrobKc1+5MAluU6iB5KyL8yY46W5IBBCe/hIRlIHCYKfuJcaHM4Du6kbUnlRTnCdgBEZdwrx9xJuHZSNxlQAgjCk3RCl2L4ZKHx3UjHh3Khweyc3AwnTZPalsTsdBKnpOgyO6q0yZVhoAOFMZUVyikWWPJ8J4VmmR2VRnEqxS9laFuVOLaLjDJVmmqDHO8yr1LgJ47MrljbLVP21do5CpUuQrtPHCtTF8NpFpggBWafsqtSzz5K1T9hWp2IlRap9ldpNMAqrQALRIVu3Di6JwrFJE7FymBAPvV6gJACqUWTgq/RbAkKIyoW16E7G7WufMENXG+ka4FDp3VahdzTqf90rsqrXUqBL8gheV+mHUvkfSNyw1AH1ZGeSC1yMk0sbkz6L7I4fC02TUPzPnW+IfVqO7bioABtjzTid1QycFOeAAIC8wnTaNjnvfqPpq3bu/SAlVgBwFPQaQ4FPF2U5N0b2mVJeJPddXpzgdi4/TSBVA7LrNOcIZjutGJ9rONrIpROv09wBbHuXTad/XD4Ll9NhzxIXUad7Y+C6cPeSPM5vis6Sz4PuXif5QLiL6wH1r26yb+jJOcLwf8oCsTqdmyeKTnfXKjXv9Q/ke69l49vTJfNnj5Mv/wBvNSDsVF2B7pQ4zyuAtjrVZesKhFUZ4K7rp+pJE+ZXBW5DXNPBJyu26ceP4lWxe5yOoY/1dnoujkFo+1dlpBirTI/vguI0Qnbz2XbaWSHNI53BdfA6R41xfjQfozi/T01z9A3RiaX/AN6+ch7R94Er6W9PTZ6Te/u2pSE+7xr5qcRvMeQ/sWDqLcc9fI+oarnG/wDtX8hriaZhvdS02tA9pR4cJOUjOSuap7GRwclZfoVMhs4Wta1A0BYNFxBBlalrUkgEpzBnh3I3bGo17iS6CFsWz2gc9lz1s5oqYHZbNm8FmVdjbbo4meO5v0HDBladB5LW55WFQqEHnErWt3jwrpY5NHHzxSNm1cdoV+3edwnvlZto8QFfpOEgQtsJOjk5TWomS0ytCm7xALLt3ScdlojBBC0Q25MklW5qWzw4bjiO6j6gsmaj07e2b2AkU3vHeCGlRsJ9SRK17YMqVKtJwhlS3eMd5aVa6nBo6fQc3g9Qxryez/M+bqjDZ3lS3Byyo4H4La0+qTtJVfruyqad1Xd0Ws2Nc8vHwkqCwuHBzBvC4EU1Npnq+oYOzLL5HX29QQ1x5W9p72gEyVydnWL9smVvWFUzE910MU6R5vNGmzqrOr44BwugtHtfTdTc3cKlMsz71y9k/wAUretXEupFjtoa4E/BbIy7kZNJl/RdVDL80fN3Wlq/R+tryi0FofUmIjsPxK6vpm48THFxG1w7+5M9PumOtuoaeo0qZHr2TuPuFP8A8Sw+kr7e8AVAQIn4rmKXZlpH0LreCM4LIvqe3dO3Qu7SpaXAltYyZ4wvKNXov6f6ru6IENe5z2fAncP7V6H03dYaJyAYjsua9Meni3utP1tlKDWaab3+cBq3Zk+zu80c7o0lnwy0r8t0bPT+oO2tA4acZXqWjXYrWjHHy814b0xfl7G7Xgw4z8F6n0tdmo2mxziRBwVt0eXgz6OT0uqWKfE7/edeHSMoQ4Q0EYCQFdpep03FoVCEJiAQhCABCEIAEIQgAQhCABCEIAEIQgAQhCABCEIAa/kLa6O+d+g/Sdp981Yr+Qtro7536D9J2n3zVz+pfdcn4ZEo8G6wB/pZreP7p3X3rllbSWRC2OsAT1frh/ypdfeuWWzGCvJYfgXyPIThuI1jgRhWqI8RkfBMiQAOVLTaZAjhXWQ4UOAO84UrKZOYKGNBKsUwVC2FoawHuFPTBjhI1rScKdjRGUylRPbtY5vZTtbJlMpNbJhWWsEhMnYRhasVlJ5Ph4VqnTIAB5TaQgAKxTaS7xBS5VwWWorkfTYrVGmXHw5+CjAawS5T/KadIDZHCZKU9kb9J03U611CLS9S2ym1niqCI81HWv6VNpaCQe0KhVuK1bcTwfNViXO8JjHvWjFp0leQ9povZrFip5d5E9e+dUHicYHGFBUrODJHh+KhuLujQ8T3ja3zXI9U9c2Gn0j6h4c4+8qNRq8elSo9XDS4tLC8lRijoNR6h07S6TqlxWYHgSfEJn4Lx/qnrq61avVpUK1VtN5gyABH2LH6g6ludUuKlRpO1ziRk4496xQ6QJInuvManqGTUSq9jyPVevPJeDTOkS1KjnOltQT73Jss7CH9yof1k8jKzJb2eQyy34JE5pgFNaZcSpNgTLYzPbccx84nlMmPtT2sAO5McP7UEPcmY6RlKD4lG0wE8EQmTK5Nx4JJHEp4InlQt9qeyfwnTsVOT8h4OYBynkua2SZUQ9sFSPcOJTxdDrdbiMdJM4lKBGAZTRnhOAIOUzVkdtDxwlZhxlICDwguAcZKhMaKomBG3lAJHCjDm7fNS72/BOpUMJ6wjmUrXSZJTHkE4QCOO6aMrIbonkeaVhgSogQlBdEFMn2k7tEoqTwpHbnAQDhV2HaFMyr70ymJTTJ2YblOkeag9bnlPpmTKar3GossqdpU9MjsQqbfaVijyEyIcUy0z2grFMGOO6rsIk/BWqREBXxfkVzikiVoMjCu0eAqgMx8VbpkYVqZVFF2gRuV2ms+l7YKv0lZHcWW5boiSPcrzABGQqNtyVeptkglXR4KvDRboq9atyqluzMrRtGCYhFCyx0WmNgSOy0bcSKbiO/Cq0qU7RHJC0qNMNYXOMbcopD48TnPtoparWJLrYDJjhfOvpt1kXN4zS2VQ5gqv3AGR25XvOr3zaTLi+ft/RgwCV8m9Xau3UtZurgMwKm7mewWfqWTw4KC8z6rDT/+n9Pjh82rMFx3EGCOQRHCfSBgY7IPidIHKkY0jlcKJzm7okpDOR3VhrIMhQ01apfyVkeSG6RcsifWN25XU6bJDMHBXK6cQKwldRpj5cGtzhaI8nK1i7kdtpRA2knsut01o3NM9lyemNBpMPwXW6aJc0DyXTwvZHltQu2VHSW7/wBE4eYK+e/T2/8A9PWlI8igQR3BmV9A0vDRk4wvnX06VvXdWMAM7Wf/AGtSdQdaeX1PoPs9Culdz82eXhw3HITgRPIUW0g5HPCc1pkGFwovuSN9UW2ESzP6y7Ppt8wB5rhqZIOPNdn0vUgtk94Vvw7nN18bxs9J0P8Aq13OjCWgd5C4PQXyxd7opBeI7wurp33JM8Tk93NFerOb9OdNp6NqEGT66j/Y9fMeNvK+mvTm8U+j6gdz66l/Y5fMLTAO7zhZOpS/W9x9N1e3hv8A7QkeaWUwZwl8fELnLgyKWxZpnb4iFoWtwGkGIwsvcQ3KsUH8JijJCjdoVi959wWxZ1PAudtH+LnkYW1a1PCnjs7ORqMe9m/bvMgxiVr0Hnw/BYVtU8Lfitmg8wPetuKTOFnW5sWjzJPbC0KDiXEe9ZNmTAladF3jG08crfilZy8mM2KBgjC0aZkhZVB5JAC0mOILfNbEzDkxmtawSGnAjJV2yqgOFRhEhwBE9pWfbu8MnuFbtWtbUgZB7K2DEi3hyY5Q5Ts8w9NNh6nV7fUg3w1wWl3aR7/s+1cFZ1/0jYII+K9j9MGlfLNBt7imP6uo4n69oH9hXh9lVjaOwlcTWLsyv5n03L26jHHP/qX8Ts7G4G5uQujsXkkug9lxOmV/E2T8F1tjXBZAPkrsM9kjy2oi3J2jqtPfldBa1MCHRIwZ7rl9NrDaZK6GxO5kT7IkLo4nSOPlik3flucz6ctJdqHT7L6nR3Ot6DgTEn9T8D9i8O6WrPo3W55P6RxdBX031hZu1PpG+oMPj+TOjH+KSvlO1uKltqDKLwQaLgw/EYK5+sg45E/U+madLWdMxyfPb/E9v6Zu4ogTmV0PVenDX+mXMaxtR9oPWBsS7hzsD6h9q4PpO8NSluHABXqXT1enUt3smTUommceYIWnDPxIUzy+in+h9Ri3w3T+nqeK9KXraLhTePEHBsd5jher9N6h4qWzcBjkLyPWaH5g6tvtOd7LLkuYeMEmF3fTN8CKTgT9qbTTqfYy7rWCeLUd8fXY9qtKoq0g6QTA7qY54WLoly19M5yYW2IOQeV6PBO40dVSWWKmuK/iNQldykV6dlYIQhSAIQhAAhCEACEIQAIRBCEACJCE08oJSsdI80SExKOUDdm1jkSPNI7hNQQo2K7kLa6Nz1foX0naffNWI7stvoz536H9J2v3rVzupfdcn4ZDqB4X1bnq3XD56ndfeuWWKbuVrdVNnq/Wwf8ACl1965UREccLyeL4DyLViMYZB8lNTad0pGtBClptjjKtFcXQ+nTMzIVim0qNrSSp6bHeSBO1itAaYiYVim2RwkbTOcZKs0aLiOFKTeyLMeOU32obTZtPHKuU6RcRAQygBBKsNLWjjKvx4ZyfadrR9Bz6h3VIdTptaBMJXVGF0NBloTNxTN7NxkwVqhpVF+8z1mh9ndPi2yLuZLUeSMnhNmRuEhQVLqm0Z2rKvNZFKWtqAfWplmhhVHrtP0xY16I13XL2yXOEDssm81oWoeXcj3rmtW6nbQpvd8paC33rzrXesruu+pRp3Eg+RXH1fUtqTDWa7TdPha3Z1fVHXNWkDRoEneDPEBedX+q3d+8uqOEe8LNrXd0Xn11QuDuJT95LJ9y8/PUyzO5HznqnVs3UXbdL0HtLuSQUoj2jKipPMZTnOwq+5HElVbDxU3EYwpiMDIyoQ5rWgTkoYXBxLuIV0ZWiqr5LLWxncEpDo9oKDc7zTvWEpxHFMka9wwSnTvIaEwCRKdT5nyQmmV0SFu0ZSt4TajpahjsQU1FdOyUcIz5pJKWQpugqQ8EbpTidxwmNzlOGJPkp70Sr8xaZkpxqCeCmUkHlWJ2iGmx7Kg3RBSuILjCib7ac50H4oGRI7wNCdJIGUw+KIKX6+FNk0P2OP6wT2MIySFHu96cHY5QpNFigmiROGcqPcnbiGkJlJsaiRoE5gofHYKIPIMqSd0J4yXmDSaocwRHvVqk2YMqsXAEfBPZUJKdSKmkmWRh0ypqTshQMZubuJKlpZMK1E9hcYZM+5WabgAFSpzBMq1QyASeE6bsWWO+S7TEgfFWqap0z5K3RzCvTKHCnsXKJkx5LQo+ISFn0GeOCVp0GAMiVbB+orxli3aQf4rQojw8cKnbt7rSoU/CVYpegjhSLlqN0QFft6bt5Va0ZELUtaZ3xHKnuYtSZbpUpYCDkZTtTri3pNpNPicOFftqTKTfWVAAIJyuc1K9YH1byu8NYxpIJ7KccXk3R6z2Y6YtRm8fKvdj/ADOJ9JHUVPR9DrAf1j3BgiOSJXzE6tUqir6wjfUIMrs/SP1Zc65rlzasuJt21NzY4kEhcaGtM5gtXF6hn8bLtwj0uuzvLk7fIfPiGIwFIctAHkoKbi8y4e5TjhZUc17EzG+9WKeOVWpk4KtxiArIldtlmyG2sJIXT6RDYccyYXK24d61sLqdHadjRPLgr4OzFq1UbO60xpcwAHuF12mNLXNk9oXKaUMMHnldhpTC+o0eWV08XCPKZ/elubVbFs4js0n+C+X/AEw3Trjq2o1pjaG/9xi+n9RqtpWVUntTd/YV8h9cXhuuprqu+puDS2J/5jVT1SfZhS9T6ZoMa0/TcePye5zpJ2NM+YTtxEZUe3POFJtyBK4kOAjcmyVgcCM8mV13S4JIMj2lyTRwfJdZ0sY255d/JWJtumY+oRrEelaDIGV3+inbUYImSFwGg5pyvQNG/rKbveuxpFseFypy1EEvU5b09Ef0Sq//AD6P9j18ykEtJ8zK+lfTw+elazfKtR/sevmwZDmxEY/gsfUl+to+naxO8a+QxgMpdjhmQnMGJQXGCucnsYkI0E5JwpqR8SiZwpGcqU9xnFSVmlaOLn4PAWzav8PKwLWpsqechbFq8FqsOZqIcnQWrj4c8lbdu6WNz2XOWtTxNE91uWz/AAtE9lpxyo8/mx7s3LWTGVpW4O457rJtH5x5LSt3eI/FdCEq4OZkVGxbAhwyFp03S4Ssi3f4gZWnRcNzcrXGTZgy7M1abjELQtdkQZ3eazablftHSZV6bXBnnF7OIzq2zN905XoCJZtIJ/5wXzI9rqVzUY3/AJN8H34C+rzTFxZ16BbO4CAvl3qq3On9SXluwQ0VP9S5vUY2k2fRumNZuk42/JlyxqncyoMA8ArrtOeS2dw7LhbKr4mNc7hddpVcHl3ks2GaRy9Zga5Ou05zuJ5K6bT6paJJ9obVydhUAII7ldHYPa/YHGMhdXHJOjzWoxrezqaYFawuGEbmmk5h/wCqV8kdUWp07qK9aXYF1Uj4byvrPTqnq91MmWu3CPOQvnT00aSzTup3VGthtR1Rxx/8QqrXt9qke69msyy6F43+y9/4E/Rl6XWshy9X6cugGNqNd3AC8M6PuxSuG0mOBbkx9i9d6cr52g4EOVWkai9zjdYwvHmc1ycv6bLE2PU1vqtIAC6phx9xwf5p/S92R6mnImCZXX+lHSqWt9J1dRbS3VLa1O0jOdzQvK+kdUD6NLeRuDnNOeFdkSxZe47nUktXo4aiO9r+XJ7907e5aCSZDV2lB25gPuleW9PXjWOY3fMASvSdIqtr2jXg9oXa0eRt0zldJyRlhlgnyty1O7PmhNJ24RvkgQumjfLhDkIQmIBCEIAEIQgAOOUrc5SHKAYEIAVxztSIOTKQmEAOA96QsJzKbJSh5HZA0U0xqcG5TUpcgd35Di2e4TXN2oDiEOduQQlSEd2W30Z879D+k7X71qxHdlt9GfO/Q/pO1+9aud1L7rk/DIsR4j1X879b+k7r71yzqbTnfwStLq4R1frUf4Su/vXKixhcW5x5LyWL4Y/Q8j2uW6H+BsDzUrIPsqShY+tIkgq/S0vacQtEITfkatNoNTqeFsVKdKo4eFvHKv21rUeySOys0aAoTIGVapFrB7I+xaseklLeR6fRey+3fmZVp0doaHDxRJVoNDQ0NxKQuDnAwo61cBucLVHFDGeo0fRtPh/5cL+ZOQYkOCjlg8TnDHvWfX1JtKB4jKyL3WQ2TDvtUTzwR6HF0/8AalsjoH3tJgJNQYWXeazbgucagkcLl7zXmNEkP4PdcvqfUrCHhm/7Vys/UO10iyeXBo43Hk6/UOomsBc25EgrjdY6o5LbkbiSuV1HXazxDXOyeZK5+6r1ari5zjHxXD1Gud0jy3Uuvypwjsa9/qte8Lw+sXArOJM7jyVBTfDMlPa4uIXOlkc3dni9RqcuWXdN7EpeXOAcZUrXDZCrOcA9uFM32VCMMp9zHtwcKUAOGVEHAmIUo9lPFFKD1bSQc496Wo47QE0kxylPZOnRDH0zuGU6nl4B4TaakAAMgK5MTzJHeHASsgCfNNbkGcobwEPZbCySTJXgFqTaBkJHE4EpyePBCSFkpYAbMJqefYQyXGxWuO2U9ziGEqEGE5zpbChNJ7i9hMzCUNBlNpEluUrSc5V30JqthWATKR7RKRhM8oeTKCOweTsAhKHNIkqKo6WwhnsFMTRJIPCcOFEOE8ExyghuiYEwE4uxlRMJ804mApRZ5DtwUjS7HkoA4TwpG7p5TPksxw7icgOyVJSaFG3hAc8OgcJ48ljxxvgvNqQNoKdSdkwoGOB5Ckpcq8raLtM+FWKXAVVnCs0U0eSvtZbpkg4WjRaAGnzCz6UZWjT4b8FamVuNMt0hL5PZadIeBZ9qATkLUoDEBOitlm0aVqUWn2R3VKzZlbFuwbeBJVilSK9q3LlpbkAOOVs2dFrxuLIa3BPmq2m25fDDwpdUvxZU3WtJp8iVMLnPt9Tb07QT12ZQh8PmRatqNSpFK3qCGiCB3Xk/pT6wo6LYVdNbdEVqlF2ABg7m/iV0/VHVFr09ZG5qte57w8xHkCvmLqzqOv1Lq1W/eSGGQAXEmCff8E2v1EdNDsx/EfSMkcHTsHg4+fMzDWLyS9xdULt5cffP4poHj39ym037h4h4v5J4IByF5xe9uzj93fuSd5UzGlwEKvMvVyjgCPJWRKXyDAJPuVgvc1sgqBnLvgpneyr4rYRpFuyqOc6THK6vRZLGR3cuRsOfrC6/QwSxue6nG3Zh1vwHd6Y0ww/BdrpAAqN8oErktKZLWz7l2mkUgASQCupi8jzDip5VAZ1TXZb6NeV5gU6Dz9fAXx5rNZtzqlaZO5wM/wDRH4L6p9Jt78h6T1HnxUox8Qvkx7/WV9/nA/gsXWZ3NQXkfUdRieHBjxPyRFJwpW5yVEOE9pMcrlx5M0NlsTMcThdR0oSXCTw9cowmeV1HST/0gH+MrY8mXX74nZ6noOG7R3Xoei0xye0QvPtAjZJHC9F0YQGA/rELs6XdUjxGJd2sgjz3091vV6A+k04NSiT/ANtfPBJBPvA/sXvPp/rH5CaUmJo//wDReBgkgz5D+xYOoSvN+R9I1lxnFfIc0mEJG8JVgXBiQDGAnAkHITU4A8yrFsy2vIlpVCDIwRwtnTqhLSKhlYwxBDQVpWlTc2NsHCa0zLnx7HRW1Rgc0jzW7avYWtPmFzVq8AtBHBW9a1W7MD+CsxunucHVQrg3rZwaA4crTov8O4clY9B0gCPJadsT5910cbvg4uWGxs0OQVqUeWrHokiMla9t7LTK245LzObkSNakW7fqV61cd0dlmU3w2FoWn9YrLZnXobVmRvInJGF86+leydYdaXLQ2GOG/wDiV9B27orNJXjXp3sS3Xat1u/5IH+LlTrod2NSPc+zeXxunyx/6Web21aHNJOV1Gi3G4kErkKVRu4GOQP7Aug0av4jHmFyYOmadbjtbnoGm1g6AOy6bT3sO0+WVx2lVQBIGV1emVGvA8PZdLBLuPI6vHyddZOlrag5GV5F+UTYBtWyvW0iDUkPPmS4k/2r1jTazRSYCJyuN9P1mLjpe3uoE0622e/C0aqHdiPR+yckvGx+qTPBOm3indUy12C4D7f/ACXr/TF2RTLg7kBeJ6bVNGpTcCR4xwvVek7zfSp45AXLwZO6Srg1de077PE/I9btKVC96fuNPLN/rqZkH6j/AGhfOFmTpes1rDbs9XVcWj6wvojQq+0UmgRIj+C8H9Ill+auurljYEO3Y95P4LoamanFTRPRJ/pHTZad/sOv3novT12HvY8uy+JXq3S9yx9v6oukDheG9MX28Ux7gvV+kbsM2g5MLVo81NM4eF/ofUF3LZ7P8ztnMEBSNY2AU0eIz2Pb6k84OF6SLtJndyweOTg/IQ8oQhMVghCEACEIQAJDwlSHhBK5HAS2UwnKe32Uw8qENEROACanjhSEnQhATU88JiCYtghCEEg7stvoz536H9J2v3rViO7Lb6M+d+h/Sdr961c7qX3XJ+GQ6P/Z";
// src/components/assistant/AssistantIcons.jsx
function Wt({ className: e = "" }) {
	return /* @__PURE__ */ o("img", {
		src: Ut,
		alt: "",
		className: `${e} ss-emblem-img`.trim(),
		"aria-hidden": "true"
	});
}
function Gt({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ o("line", {
			x1: "18",
			y1: "6",
			x2: "6",
			y2: "18"
		}), /* @__PURE__ */ o("line", {
			x1: "6",
			y1: "6",
			x2: "18",
			y2: "18"
		})]
	});
}
function Kt({ className: e = "" }) {
	return /* @__PURE__ */ o("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: /* @__PURE__ */ o("line", {
			x1: "5",
			y1: "12",
			x2: "19",
			y2: "12"
		})
	});
}
function qt({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ o("rect", {
				x: "9",
				y: "2",
				width: "6",
				height: "12",
				rx: "3"
			}),
			/* @__PURE__ */ o("path", { d: "M5 10a7 7 0 0 0 14 0" }),
			/* @__PURE__ */ o("line", {
				x1: "12",
				y1: "17",
				x2: "12",
				y2: "21"
			}),
			/* @__PURE__ */ o("line", {
				x1: "8",
				y1: "21",
				x2: "16",
				y2: "21"
			})
		]
	});
}
function Jt({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ o("line", {
			x1: "22",
			y1: "2",
			x2: "11",
			y2: "13"
		}), /* @__PURE__ */ o("polygon", { points: "22 2 15 22 11 13 2 9 22 2" })]
	});
}
function Yt({ className: e = "" }) {
	return /* @__PURE__ */ o("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "currentColor",
		"aria-hidden": "true",
		children: /* @__PURE__ */ o("polygon", { points: "6 4 20 12 6 20 6 4" })
	});
}
function Xt({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "currentColor",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ o("rect", {
			x: "6",
			y: "4",
			width: "4",
			height: "16",
			rx: "1"
		}), /* @__PURE__ */ o("rect", {
			x: "14",
			y: "4",
			width: "4",
			height: "16",
			rx: "1"
		})]
	});
}
function Zt({ className: e = "" }) {
	return /* @__PURE__ */ o("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "currentColor",
		"aria-hidden": "true",
		children: /* @__PURE__ */ o("rect", {
			x: "5",
			y: "5",
			width: "14",
			height: "14",
			rx: "2"
		})
	});
}
function Qt({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ o("polyline", { points: "1 4 1 10 7 10" }), /* @__PURE__ */ o("path", { d: "M3.51 15a9 9 0 1 0 2.13-9.36L1 10" })]
	});
}
function $t({ className: e = "" }) {
	return /* @__PURE__ */ s("svg", {
		className: e,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.9",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ o("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }), /* @__PURE__ */ o("path", { d: "M15.54 8.46a5 5 0 0 1 0 7.07" })]
	});
}
// src/components/assistant/AssistantLauncher.jsx
function en({ isOpen: e, onToggle: t }) {
	return /* @__PURE__ */ o("button", {
		type: "button",
		className: `ss-launcher ${e ? "ss-launcher--open" : "ss-launcher--image"}`,
		onClick: t,
		"aria-label": e ? "Close BENEFO assistant" : "Open BENEFO assistant",
		"aria-expanded": e,
		"aria-controls": "scheme-sahayak-chat-window",
		children: e ? /* @__PURE__ */ o(Gt, { className: "ss-launcher__icon" }) : /* @__PURE__ */ o("img", {
			src: Ut,
			alt: "",
			className: "ss-launcher__avatar",
			"aria-hidden": "true"
		})
	});
}
// src/components/assistant/ChatHeader.jsx
function tn({ onClose: e, activeLanguage: t = "auto", showLanguageSelector: n = !1, onLanguageChange: r }) {
	return /* @__PURE__ */ s("header", {
		className: "ss-header",
		children: [/* @__PURE__ */ s("div", {
			className: "ss-header__brand",
			children: [/* @__PURE__ */ o("div", {
				className: "ss-header__avatar",
				"aria-hidden": "true",
				children: /* @__PURE__ */ o(Wt, { className: "ss-header__avatar-icon" })
			}), /* @__PURE__ */ s("div", {
				className: "ss-header__info",
				children: [/* @__PURE__ */ s("div", {
					className: "ss-header__title-row",
					children: [/* @__PURE__ */ o("h2", {
						className: "ss-header__title",
						children: "BENEFO"
					}), /* @__PURE__ */ s("span", {
						className: "ss-status-badge",
						"aria-label": "Status: Demo mode with simulated responses",
						children: [/* @__PURE__ */ o("span", {
							className: "ss-status-badge__dot",
							"aria-hidden": "true"
						}), "Demo Mode"]
					})]
				}), /* @__PURE__ */ o("p", {
					className: "ss-header__subtitle",
					children: "Your Government Scheme Assistant"
				})]
			})]
		}), /* @__PURE__ */ s("div", {
			className: "ss-header__actions",
			children: [
				n && /* @__PURE__ */ s("select", {
					className: "ss-header__lang-select",
					value: t,
					onChange: (e) => r?.(e.target.value),
					"aria-label": "Response language",
					title: "Response language",
					children: [
						/* @__PURE__ */ o("option", {
							value: "auto",
							children: "Auto"
						}),
						/* @__PURE__ */ o("option", {
							value: "en",
							children: "EN"
						}),
						/* @__PURE__ */ o("option", {
							value: "hi",
							children: "हिन्दी"
						}),
						/* @__PURE__ */ o("option", {
							value: "hinglish",
							children: "Hinglish"
						})
					]
				}),
				/* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-header__icon-btn",
					onClick: e,
					"aria-label": "Minimize BENEFO assistant",
					title: "Minimize",
					children: /* @__PURE__ */ o(Kt, { className: "ss-header__action-icon" })
				}),
				/* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-header__icon-btn",
					onClick: e,
					"aria-label": "Close BENEFO assistant",
					title: "Close",
					children: /* @__PURE__ */ o(Gt, { className: "ss-header__action-icon" })
				})
			]
		})]
	});
}
// src/components/assistant/AudioPlaybackControls.jsx
function nn({ message: e, audioEntry: t, isActiveMessage: n = !1, playbackState: r = $.IDLE, playbackError: i = null, onPlay: a, onPause: c, onResume: l, onStop: u, onReplay: d }) {
	let f = t?.state === Bt.GENERATING, p = t?.state === Bt.UNAVAILABLE, m = t?.state === Bt.ERROR, h = t?.state === Bt.READY, g = n ? r : $.IDLE, _ = g === $.PLAYING, v = g === $.PAUSED, y = g === $.LOADING, b = g === $.STOPPED, x = !!i, S = "Listen";
	return f || y ? S = "Generating audio..." : x ? S = i : m ? S = t?.error?.message || "Audio error" : p ? S = t?.notice || "Audio unavailable (TTS unconfigured)" : _ ? S = "Playing" : v ? S = "Paused" : b ? S = "Playback stopped" : h && (S = "Audio ready"), /* @__PURE__ */ s("div", {
		className: "ss-audio-controls",
		role: "group",
		"aria-label": "Assistant audio playback",
		children: [/* @__PURE__ */ s("div", {
			className: "ss-audio-controls__buttons",
			children: [
				!_ && !v && /* @__PURE__ */ s("button", {
					type: "button",
					className: "ss-audio-btn",
					disabled: f || y,
					onClick: () => a?.(e),
					"aria-label": m ? "Retry audio synthesis" : "Play response audio",
					children: [o(m ? Qt : Yt, { className: "ss-audio-btn__icon" }), /* @__PURE__ */ o("span", { children: m ? "Retry Audio" : "Play" })]
				}),
				_ && /* @__PURE__ */ s("button", {
					type: "button",
					className: "ss-audio-btn ss-audio-btn--active",
					onClick: c,
					"aria-label": "Pause audio playback",
					children: [/* @__PURE__ */ o(Xt, { className: "ss-audio-btn__icon" }), /* @__PURE__ */ o("span", { children: "Pause" })]
				}),
				v && /* @__PURE__ */ s("button", {
					type: "button",
					className: "ss-audio-btn ss-audio-btn--active",
					onClick: l,
					"aria-label": "Resume audio playback",
					children: [/* @__PURE__ */ o(Yt, { className: "ss-audio-btn__icon" }), /* @__PURE__ */ o("span", { children: "Resume" })]
				}),
				(_ || v) && /* @__PURE__ */ s("button", {
					type: "button",
					className: "ss-audio-btn ss-audio-btn--stop",
					onClick: u,
					"aria-label": "Stop audio playback",
					children: [/* @__PURE__ */ o(Zt, { className: "ss-audio-btn__icon" }), /* @__PURE__ */ o("span", { children: "Stop" })]
				}),
				(h || _ || v || b) && /* @__PURE__ */ s("button", {
					type: "button",
					className: "ss-audio-btn",
					onClick: () => d?.(e),
					"aria-label": "Replay response audio",
					children: [/* @__PURE__ */ o(Qt, { className: "ss-audio-btn__icon" }), /* @__PURE__ */ o("span", { children: "Replay" })]
				})
			]
		}), /* @__PURE__ */ s("span", {
			className: "ss-audio-controls__status",
			role: "status",
			"aria-live": "polite",
			children: [/* @__PURE__ */ o($t, { className: "ss-audio-controls__status-icon" }), /* @__PURE__ */ o("span", { children: S })]
		})]
	});
}
// src/components/assistant/SchemeResponseCards.jsx
function rn({ dataSource: e, isVerified: t }) {
	let n = e === q.MOCK || !t;
	return /* @__PURE__ */ o("span", {
		className: `ss-data-badge ${n ? "ss-data-badge--mock" : "ss-data-badge--verified"}`,
		children: n ? "Demo Mock Data (Unverified)" : "Verified Backend Data"
	});
}
function an({ structuredData: e, onActionPrompt: t, disabled: n = !1 }) {
	if (!e || !e.type) return null;
	let { type: r, dataSource: i, isVerified: a } = e;
	if (r === "scheme_list" && Array.isArray(e.items)) return /* @__PURE__ */ s("div", {
		className: "ss-structured",
		children: [/* @__PURE__ */ o(rn, {
			dataSource: i,
			isVerified: a
		}), /* @__PURE__ */ o("div", {
			className: "ss-scheme-list",
			children: e.items.map((e) => /* @__PURE__ */ s("article", {
				className: "ss-scheme-card",
				children: [
					/* @__PURE__ */ s("div", {
						className: "ss-scheme-card__head",
						children: [/* @__PURE__ */ o("h4", {
							className: "ss-scheme-card__title",
							children: e.name
						}), (e.governmentLevel || e.state) && /* @__PURE__ */ o("span", {
							className: "ss-scheme-card__meta",
							children: [e.governmentLevel, e.state].filter(Boolean).join(" · ")
						})]
					}),
					e.description && /* @__PURE__ */ o("p", {
						className: "ss-scheme-card__desc",
						children: e.description
					}),
					e.benefits && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Benefits:" }),
							" ",
							e.benefits
						]
					}),
					e.eligibilitySummary && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Eligibility:" }),
							" ",
							e.eligibilitySummary
						]
					}),
					e.source && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__source",
						children: ["Source: ", e.source]
					}),
					/* @__PURE__ */ s("div", {
						className: "ss-scheme-card__actions",
						children: [
							/* @__PURE__ */ o("button", {
								type: "button",
								className: "ss-card-btn",
								disabled: n,
								onClick: () => t?.(`View details for ${e.id}`),
								children: "View details"
							}),
							/* @__PURE__ */ o("button", {
								type: "button",
								className: "ss-card-btn ss-card-btn--primary",
								disabled: n,
								onClick: () => t?.(`Check eligibility for ${e.id}`),
								children: "Check eligibility"
							}),
							/* @__PURE__ */ o("button", {
								type: "button",
								className: "ss-card-btn",
								disabled: n,
								onClick: () => t?.(`Required documents for ${e.id}`),
								children: "Documents"
							})
						]
					})
				]
			}, e.id))
		})]
	});
	if (r === "scheme_details" && e.scheme) {
		let { scheme: r } = e;
		return /* @__PURE__ */ s("div", {
			className: "ss-structured",
			children: [/* @__PURE__ */ o(rn, {
				dataSource: i,
				isVerified: a
			}), /* @__PURE__ */ s("article", {
				className: "ss-scheme-card",
				children: [
					/* @__PURE__ */ o("h4", {
						className: "ss-scheme-card__title",
						children: r.name
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Level / State:" }),
							" ",
							[r.governmentLevel, r.state].filter(Boolean).join(" · ") || "Not specified"
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Department:" }),
							" ",
							r.department ?? "Not specified"
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Benefits:" }),
							" ",
							r.benefits ?? "Not specified"
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Eligibility:" }),
							" ",
							r.eligibilityConditions ?? "Not specified"
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Application:" }),
							" ",
							r.applicationProcess ?? "Not specified"
						]
					}),
					r.officialWebsite && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Official Website:" }),
							" ",
							r.officialWebsite
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__source",
						children: [
							"Source: ",
							r.source ?? "Not specified",
							r.lastVerified ? ` · Verified: ${r.lastVerified}` : ""
						]
					}),
					/* @__PURE__ */ s("div", {
						className: "ss-scheme-card__actions",
						children: [/* @__PURE__ */ o("button", {
							type: "button",
							className: "ss-card-btn ss-card-btn--primary",
							disabled: n,
							onClick: () => t?.(`Check eligibility for ${r.id}`),
							children: "Check eligibility"
						}), /* @__PURE__ */ o("button", {
							type: "button",
							className: "ss-card-btn",
							disabled: n,
							onClick: () => t?.(`Required documents for ${r.id}`),
							children: "Required documents"
						})]
					})
				]
			})]
		});
	}
	if (r === "eligibility_result" && e.assessment) {
		let { assessment: t, schemeName: n } = e;
		return /* @__PURE__ */ s("div", {
			className: "ss-structured",
			children: [/* @__PURE__ */ o(rn, {
				dataSource: i,
				isVerified: !!t.isOfficial
			}), /* @__PURE__ */ s("article", {
				className: "ss-scheme-card",
				children: [
					/* @__PURE__ */ s("div", {
						className: "ss-scheme-card__head",
						children: [/* @__PURE__ */ o("h4", {
							className: "ss-scheme-card__title",
							children: n || t.schemeId
						}), /* @__PURE__ */ o("span", {
							className: "ss-elig-status",
							children: t.status
						})]
					}),
					t.matchedCriteria.length > 0 && /* @__PURE__ */ s("div", {
						className: "ss-scheme-card__list-block",
						children: [/* @__PURE__ */ o("strong", { children: "Matched criteria:" }), /* @__PURE__ */ o("ul", { children: t.matchedCriteria.map((e) => /* @__PURE__ */ o("li", { children: e }, e)) })]
					}),
					t.unmatchedCriteria.length > 0 && /* @__PURE__ */ s("div", {
						className: "ss-scheme-card__list-block",
						children: [/* @__PURE__ */ o("strong", { children: "Unmet criteria:" }), /* @__PURE__ */ o("ul", { children: t.unmatchedCriteria.map((e) => /* @__PURE__ */ o("li", { children: e }, e)) })]
					}),
					t.missingInformation.length > 0 && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__field",
						children: [
							/* @__PURE__ */ o("strong", { children: "Missing information:" }),
							" ",
							t.missingInformation.join(", ")
						]
					}),
					/* @__PURE__ */ s("p", {
						className: "ss-scheme-card__source",
						children: [
							"Source: ",
							t.source ?? "Unverified",
							t.lastVerified ? ` · Verified: ${t.lastVerified}` : ""
						]
					})
				]
			})]
		});
	}
	if (r === "document_checklist" && e.checklist) {
		let { checklist: t, schemeName: n } = e;
		return /* @__PURE__ */ s("div", {
			className: "ss-structured",
			children: [/* @__PURE__ */ o(rn, {
				dataSource: i,
				isVerified: a
			}), /* @__PURE__ */ s("article", {
				className: "ss-scheme-card",
				children: [
					/* @__PURE__ */ s("h4", {
						className: "ss-scheme-card__title",
						children: ["Documents · ", n || t.schemeId]
					}),
					t.hasDocumentData ? /* @__PURE__ */ o("ul", {
						className: "ss-doc-list",
						children: t.documents.map((e) => /* @__PURE__ */ s("li", {
							className: "ss-doc-item",
							children: [
								/* @__PURE__ */ s("div", {
									className: "ss-doc-item__head",
									children: [/* @__PURE__ */ o("strong", { children: e.name }), /* @__PURE__ */ o("span", {
										className: `ss-doc-tag ${e.mandatory ? "ss-doc-tag--mandatory" : "ss-doc-tag--optional"}`,
										children: e.mandatory ? "Mandatory" : "Optional"
									})]
								}),
								e.description && /* @__PURE__ */ o("p", {
									className: "ss-doc-item__desc",
									children: e.description
								}),
								e.acceptedFormats.length > 0 && /* @__PURE__ */ s("p", {
									className: "ss-doc-item__formats",
									children: ["Formats: ", e.acceptedFormats.join(", ")]
								})
							]
						}, e.id))
					}) : /* @__PURE__ */ o("p", {
						className: "ss-scheme-card__desc",
						children: "Document checklist information is currently unavailable for this scheme."
					}),
					t.lastVerified && /* @__PURE__ */ s("p", {
						className: "ss-scheme-card__source",
						children: ["Verified: ", t.lastVerified]
					})
				]
			})]
		});
	}
	return null;
}
// src/components/assistant/ChatMessage.jsx
function on({ message: e, role: t, sender: n = "assistant", content: r, text: i, timestamp: a, status: c = "sent", isDemo: l = !1, isChatLoading: u = !1, onActionPrompt: d, onRetry: f, showAudioControls: p = !1, audioEntry: m, isActiveAudio: h = !1, playbackState: g, playbackError: _, onPlayAudio: v, onPauseAudio: y, onResumeAudio: b, onStopAudio: x, onReplayAudio: S, children: C }) {
	let w = (t ?? n) === "assistant", T = r ?? i ?? "", E = c === "failed", D = c === "sending", O = w && !C && (p || !!m);
	return /* @__PURE__ */ s("div", {
		className: `ss-message ${w ? "ss-message--assistant" : "ss-message--user"} ${E ? "ss-message--failed" : ""}`,
		children: [w && /* @__PURE__ */ o("div", {
			className: "ss-message__avatar",
			"aria-hidden": "true",
			children: /* @__PURE__ */ o(Wt, { className: "ss-message__avatar-icon" })
		}), /* @__PURE__ */ s("div", {
			className: "ss-message__content",
			children: [/* @__PURE__ */ s("div", {
				className: `ss-bubble ${w ? "ss-bubble--assistant" : "ss-bubble--user"} ${E ? "ss-bubble--failed" : ""}`,
				children: [
					C || /* @__PURE__ */ o("p", {
						className: "ss-bubble__text",
						children: T
					}),
					w && !C && e?.structuredData && /* @__PURE__ */ o(an, {
						structuredData: e.structuredData,
						disabled: u,
						onActionPrompt: d
					}),
					O && /* @__PURE__ */ o(nn, {
						message: e,
						audioEntry: m,
						isActiveMessage: h,
						playbackState: g,
						playbackError: _,
						onPlay: v,
						onPause: y,
						onResume: b,
						onStop: x,
						onReplay: S
					})
				]
			}), /* @__PURE__ */ s("div", {
				className: "ss-message__meta",
				children: [
					D && /* @__PURE__ */ o("span", {
						className: "ss-message__status",
						children: "Sending..."
					}),
					!D && !E && a && /* @__PURE__ */ s("span", {
						className: "ss-message__time",
						children: [a, w && l ? " · Demo" : ""]
					}),
					E && /* @__PURE__ */ s("span", {
						className: "ss-message__error-row",
						children: [/* @__PURE__ */ o("span", {
							className: "ss-message__error-text",
							children: "Failed to send"
						}), typeof f == "function" && /* @__PURE__ */ o("button", {
							type: "button",
							className: "ss-message__retry-btn",
							onClick: f,
							children: "Retry"
						})]
					})
				]
			})]
		})]
	});
}
// src/components/assistant/WelcomeMessage.jsx
function sn() {
	return /* @__PURE__ */ o(on, {
		sender: "assistant",
		children: /* @__PURE__ */ s("div", {
			className: "ss-welcome",
			children: [
				/* @__PURE__ */ o("p", {
					className: "ss-welcome__line ss-welcome__greeting",
					children: "Namaste! Welcome to BENEFO. 🙏"
				}),
				/* @__PURE__ */ o("p", {
					className: "ss-welcome__line",
					children: "Main aapki government schemes dhoondhne aur unki eligibility samajhne mein madad kar sakta hoon."
				}),
				/* @__PURE__ */ o("p", {
					className: "ss-welcome__line",
					children: "Aap mujhse Hindi ya English mein baat kar sakte hain."
				})
			]
		})
	});
}
// src/components/assistant/SuggestedPrompts.jsx
var cn = [
	"Find government schemes",
	"Check my eligibility",
	"Scholarship schemes",
	"Required documents"
];
function ln({ prompts: e = cn, disabled: t = !1, onSelectPrompt: n }) {
	return /* @__PURE__ */ s("section", {
		className: "ss-prompts",
		"aria-label": "Suggested prompts",
		children: [/* @__PURE__ */ o("p", {
			className: "ss-prompts__label",
			children: "Suggested topics"
		}), /* @__PURE__ */ o("div", {
			className: "ss-prompts__list",
			children: e.map((e) => /* @__PURE__ */ o("button", {
				type: "button",
				className: "ss-prompt-chip",
				disabled: t,
				onClick: () => n?.(e),
				children: e
			}, e))
		})]
	});
}
// src/components/assistant/TypingIndicator.jsx
function un() {
	return /* @__PURE__ */ s("div", {
		className: "ss-message ss-message--assistant ss-typing",
		role: "status",
		"aria-live": "polite",
		"aria-label": "BENEFO is typing",
		children: [/* @__PURE__ */ o("div", {
			className: "ss-message__avatar",
			"aria-hidden": "true",
			children: /* @__PURE__ */ o(Wt, { className: "ss-message__avatar-icon" })
		}), /* @__PURE__ */ o("div", {
			className: "ss-message__content",
			children: /* @__PURE__ */ s("div", {
				className: "ss-bubble ss-bubble--assistant ss-typing__bubble",
				children: [/* @__PURE__ */ s("div", {
					className: "ss-typing__dots",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ o("span", { className: "ss-typing__dot" }),
						/* @__PURE__ */ o("span", { className: "ss-typing__dot" }),
						/* @__PURE__ */ o("span", { className: "ss-typing__dot" })
					]
				}), /* @__PURE__ */ o("span", {
					className: "ss-typing__label",
					children: "BENEFO is typing..."
				})]
			})
		})]
	});
}
// src/components/assistant/MessageList.jsx
function dn({ messages: e, isLoading: n = !1, error: r = null, voiceResponseEnabled: a = !1, audioPlayback: c = null, onSelectPrompt: l, onRetryMessage: u, onDismissError: d }) {
	let f = i(null), p = e.length > 0;
	return t(() => {
		f.current?.scrollIntoView({ behavior: "smooth" });
	}, [
		e.length,
		n,
		r
	]), /* @__PURE__ */ s("div", {
		className: "ss-message-list",
		role: "log",
		"aria-live": "polite",
		"aria-label": "Conversation messages",
		children: [
			/* @__PURE__ */ o(sn, {}),
			!p && /* @__PURE__ */ s("div", {
				className: "ss-empty-state",
				children: [/* @__PURE__ */ o(ln, {
					disabled: n,
					onSelectPrompt: l
				}), /* @__PURE__ */ o("p", {
					className: "ss-empty-state__hint",
					children: "Tap a topic above or type a message below to start chatting."
				})]
			}),
			p && /* @__PURE__ */ o("div", {
				className: "ss-messages-thread",
				children: e.map((e) => /* @__PURE__ */ o(on, {
					message: e,
					role: e.role,
					sender: e.sender,
					content: e.content,
					text: e.text,
					timestamp: e.displayTime ?? e.timestamp,
					status: e.status,
					isDemo: e.isDemo,
					isChatLoading: n,
					onActionPrompt: l,
					showAudioControls: a,
					audioEntry: c?.audioByMessageId?.[e.id],
					isActiveAudio: c?.activeMessageId === e.id,
					playbackState: c?.playbackState,
					playbackError: c?.playbackErrorByMessageId?.[e.id],
					onPlayAudio: c?.playMessage,
					onPauseAudio: c?.pausePlayback,
					onResumeAudio: c?.resumePlayback,
					onStopAudio: c?.stopPlayback,
					onReplayAudio: c?.replayMessage,
					onRetry: e.status === "failed" ? () => u?.(e.id) : void 0
				}, e.id))
			}),
			n && /* @__PURE__ */ o(un, {}),
			r && /* @__PURE__ */ s("div", {
				className: "ss-error-banner",
				role: "alert",
				children: [/* @__PURE__ */ o("p", {
					className: "ss-error-banner__text",
					children: r.message
				}), /* @__PURE__ */ s("div", {
					className: "ss-error-banner__actions",
					children: [r.failedMessageId && typeof u == "function" && /* @__PURE__ */ o("button", {
						type: "button",
						className: "ss-error-banner__btn ss-error-banner__btn--primary",
						onClick: () => u(r.failedMessageId),
						disabled: n,
						children: "Retry"
					}), typeof d == "function" && /* @__PURE__ */ o("button", {
						type: "button",
						className: "ss-error-banner__btn",
						onClick: d,
						children: "Dismiss"
					})]
				})]
			}),
			/* @__PURE__ */ o("div", {
				ref: f,
				"aria-hidden": "true"
			})
		]
	});
}
// src/components/assistant/MessageInput.jsx
function fn({ inputRef: e, value: r, isLoading: a = !1, isRecording: c = !1, isDictating: l = !1, dictationText: u = "", isVoiceGuideOpen: d = !1, uiNotice: f, onChange: p, onSubmit: m, onMicClick: h, onConfirmDictation: g, onCancelDictation: _ }) {
	let v = i(null), y = !(r.trim().length > 0) || a;
	return n(e, () => ({ focus: () => v.current?.focus() })), t(() => {
		let e = v.current;
		e && (e.style.height = "auto", e.style.height = `${Math.min(e.scrollHeight, 96)}px`);
	}, [r]), /* @__PURE__ */ s("div", {
		className: "ss-composer-wrap",
		children: [f && /* @__PURE__ */ o("p", {
			className: "ss-composer__notice",
			role: "status",
			"aria-live": "polite",
			children: f
		}), l ? /* @__PURE__ */ s("div", {
			className: "ss-dictation",
			role: "region",
			"aria-label": "Voice dictation active",
			children: [/* @__PURE__ */ o("div", {
				className: "ss-dictation__text",
				"aria-live": "polite",
				children: u || "Listening..."
			}), /* @__PURE__ */ s("div", {
				className: "ss-dictation__controls",
				children: [
					/* @__PURE__ */ s("div", {
						className: "ss-dictation__waves",
						"aria-hidden": "true",
						children: [
							/* @__PURE__ */ o("span", {}),
							/* @__PURE__ */ o("span", {}),
							/* @__PURE__ */ o("span", {}),
							/* @__PURE__ */ o("span", {}),
							/* @__PURE__ */ o("span", {})
						]
					}),
					/* @__PURE__ */ o("button", {
						type: "button",
						className: "ss-dictation__btn ss-dictation__btn--cancel",
						onClick: _,
						"aria-label": "Cancel voice dictation",
						title: "Cancel",
						children: "✕"
					}),
					/* @__PURE__ */ o("button", {
						type: "button",
						className: "ss-dictation__btn ss-dictation__btn--confirm",
						onClick: g,
						"aria-label": "Done dictating",
						title: "Done",
						children: "✓"
					})
				]
			})]
		}) : /* @__PURE__ */ s("form", {
			className: "ss-composer",
			onSubmit: (e) => {
				e.preventDefault(), a || m?.();
			},
			noValidate: !0,
			children: [
				/* @__PURE__ */ o("label", {
					htmlFor: "ss-message-input",
					className: "ss-sr-only",
					children: "Type your message or use voice input"
				}),
				/* @__PURE__ */ o("textarea", {
					ref: v,
					id: "ss-message-input",
					rows: 1,
					className: "ss-composer__input ss-composer__textarea",
					value: r,
					onChange: (e) => p?.(e.target.value),
					onKeyDown: (e) => {
						e.key === "Enter" && !e.shiftKey && !e.nativeEvent?.isComposing && (e.preventDefault(), a || m?.());
					},
					placeholder: "Type your message or use voice input...",
					autoComplete: "off",
					"aria-busy": a
				}),
				/* @__PURE__ */ s("div", {
					className: "ss-composer__actions",
					children: [/* @__PURE__ */ o("button", {
						type: "button",
						className: `ss-composer__mic-btn ${d ? "ss-composer__mic-btn--active" : ""} ${c ? "ss-composer__mic-btn--recording" : ""}`,
						onClick: h,
						"aria-label": c ? "Microphone recording active — open voice controls" : "Open voice input options (Native Mic or Wispr Flow)",
						"aria-expanded": d,
						"aria-controls": "ss-wispr-flow-guide",
						title: "Voice input",
						children: /* @__PURE__ */ o(qt, { className: "ss-composer__icon" })
					}), /* @__PURE__ */ o("button", {
						type: "submit",
						className: "ss-composer__send-btn",
						"aria-label": a ? "Sending message" : "Send message",
						title: a ? "Waiting for assistant response..." : "Send message",
						disabled: y,
						children: /* @__PURE__ */ o(Jt, { className: "ss-composer__icon" })
					})]
				})
			]
		})]
	});
}
// src/voice/WisprFlowGuide.jsx
function pn({ isOpen: e, embedded: t = !1, language: n = "en", onClose: i, onFocusInput: a }) {
	let c = r(() => pt(), []);
	if (!e) return null;
	let l = c === "mac" ? ft.shortcuts.mac : c === "mobile" ? ft.shortcuts.mobile : ft.shortcuts.windows;
	return /* @__PURE__ */ s("section", {
		id: t ? void 0 : "ss-wispr-flow-guide",
		className: `ss-voice-guide ${t ? "ss-voice-guide--embedded" : ""}`,
		"aria-label": "Wispr Flow voice dictation guide",
		children: [
			/* @__PURE__ */ s("div", {
				className: "ss-voice-guide__header",
				children: [/* @__PURE__ */ s("div", {
					className: "ss-voice-guide__title-wrap",
					children: [/* @__PURE__ */ o("span", {
						className: "ss-voice-guide__icon-badge",
						"aria-hidden": "true",
						children: /* @__PURE__ */ o(qt, { className: "ss-voice-guide__icon" })
					}), /* @__PURE__ */ s("div", { children: [/* @__PURE__ */ o("h3", {
						className: "ss-voice-guide__title",
						children: "Voice Dictation via Wispr Flow"
					}), /* @__PURE__ */ o("p", {
						className: "ss-voice-guide__status",
						children: "External app dictation · Browser does not record audio directly"
					})] })]
				}), !t && /* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-voice-guide__close",
					onClick: i,
					"aria-label": "Close Wispr Flow guide",
					title: "Close guide",
					children: /* @__PURE__ */ o(Gt, { className: "ss-voice-guide__close-icon" })
				})]
			}),
			c === "linux" && /* @__PURE__ */ o("p", {
				className: "ss-voice-guide__alert",
				role: "note",
				children: "Wispr Flow desktop is currently available on Windows, macOS, iOS, and Android. You can continue typing normally in the message box below."
			}),
			/* @__PURE__ */ s("ol", {
				className: "ss-voice-guide__steps",
				children: [
					/* @__PURE__ */ s("li", { children: [
						"Focus the message input box below using",
						" ",
						/* @__PURE__ */ o("strong", { children: "Focus message box" }),
						"."
					] }),
					/* @__PURE__ */ s("li", { children: [
						"Activate Wispr Flow (",
						l.label,
						"):",
						" ",
						/* @__PURE__ */ o("kbd", {
							className: "ss-voice-guide__kbd",
							children: l.pushToTalk
						}),
						" ",
						"or",
						" ",
						/* @__PURE__ */ o("kbd", {
							className: "ss-voice-guide__kbd",
							children: l.handsFree
						}),
						"."
					] }),
					/* @__PURE__ */ s("li", { children: [
						"Speak in ",
						/* @__PURE__ */ o("strong", { children: "Hindi, English, or Hinglish" }),
						" (set in Wispr Flow Settings → Languages)."
					] }),
					/* @__PURE__ */ o("li", { children: "Review or edit the inserted text, then press Send." })
				]
			}),
			/* @__PURE__ */ s("p", {
				className: "ss-voice-guide__meta",
				children: [
					"Current chat language preference: ",
					/* @__PURE__ */ o("strong", { children: n.toUpperCase() }),
					".",
					" ",
					ft.supportedLanguagesNote
				]
			}),
			/* @__PURE__ */ s("details", {
				className: "ss-voice-guide__details",
				children: [/* @__PURE__ */ o("summary", {
					className: "ss-voice-guide__summary",
					children: "Troubleshooting & keyboard fallback"
				}), /* @__PURE__ */ o("ul", {
					className: "ss-voice-guide__tips",
					children: ft.troubleshooting.map((e) => /* @__PURE__ */ o("li", { children: e }, e))
				})]
			}),
			/* @__PURE__ */ s("div", {
				className: "ss-voice-guide__footer",
				children: [/* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-voice-guide__focus-btn",
					onClick: a,
					children: "Focus message box"
				}), /* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-voice-guide__dismiss-btn",
					onClick: i,
					children: "Type with keyboard"
				})]
			})
		]
	});
}
// src/voice/NativeRecorderPanel.jsx
function mn({ recorder: e }) {
	let { isSupported: t, unsupportedReason: n, recorderState: r, isRecording: i, isRequestingPermission: a, isProcessing: c, isTranscriptReady: l, durationMs: u, maxDurationMs: d, asrLanguage: f, setAsrLanguage: p, supportedAsrLanguages: m, recordedAudio: h, recorderError: g, asrResult: _, asrProvider: v, isAsrConfigured: y, startRecording: b, stopRecording: x, cancelRecording: S, discardRecording: C, retryTranscription: w } = e, T = _t(u), E = _t(d), D = h ? `${Math.max(1, Math.round(h.sizeBytes / 1024))} KB` : "", O = i || a || c;
	return /* @__PURE__ */ s("div", {
		className: "ss-native-recorder",
		"data-recorder-state": r,
		children: [
			/* @__PURE__ */ s("div", {
				className: "ss-native-recorder__top",
				children: [/* @__PURE__ */ s("span", {
					className: "ss-native-recorder__provider",
					children: ["ASR: ", /* @__PURE__ */ o("strong", { children: v.toUpperCase() })]
				}), /* @__PURE__ */ o("span", {
					className: `ss-asr-pill ${y ? "ss-asr-pill--ready" : "ss-asr-pill--unconfigured"}`,
					children: y ? "ASR Endpoint Configured" : "Backend ASR: Unconfigured"
				})]
			}),
			/* @__PURE__ */ s("div", {
				className: "ss-native-recorder__lang-row",
				children: [
					/* @__PURE__ */ o("label", {
						htmlFor: "ss-asr-language-select",
						className: "ss-native-recorder__lang-label",
						children: "Speech language:"
					}),
					/* @__PURE__ */ o("select", {
						id: "ss-asr-language-select",
						className: "ss-native-recorder__lang-select",
						value: f,
						disabled: O,
						onChange: (e) => p(e.target.value),
						children: m.map((e) => /* @__PURE__ */ o("option", {
							value: e.code,
							children: e.label
						}, e.code))
					}),
					/* @__PURE__ */ s("span", {
						className: "ss-native-recorder__limit",
						children: ["Max ", E]
					})
				]
			}),
			/* @__PURE__ */ o("p", {
				className: "ss-native-recorder__privacy",
				children: "Audio is kept in memory only and sent to the configured transcription service when you stop."
			}),
			!t && /* @__PURE__ */ o("p", {
				className: "ss-voice-guide__alert",
				role: "note",
				children: n
			}),
			g && /* @__PURE__ */ o("p", {
				className: "ss-native-recorder__error",
				role: "alert",
				children: g
			}),
			t && /* @__PURE__ */ s("div", {
				className: "ss-native-recorder__controls",
				children: [
					(r === X.IDLE || r === X.ERROR && !h) && /* @__PURE__ */ s("button", {
						type: "button",
						className: "ss-voice-guide__focus-btn ss-native-recorder__record-btn",
						onClick: b,
						children: [/* @__PURE__ */ o(qt, { className: "ss-native-recorder__btn-icon" }), "Start Recording"]
					}),
					a && /* @__PURE__ */ o("p", {
						className: "ss-native-recorder__status",
						role: "status",
						children: "Requesting microphone permission..."
					}),
					i && /* @__PURE__ */ s("div", {
						className: "ss-native-recorder__live",
						role: "status",
						children: [/* @__PURE__ */ s("span", {
							className: "ss-native-recorder__live-badge",
							children: [
								/* @__PURE__ */ o("span", {
									className: "ss-native-recorder__rec-dot",
									"aria-hidden": "true"
								}),
								"Recording · ",
								T,
								" / ",
								E
							]
						}), /* @__PURE__ */ s("div", {
							className: "ss-native-recorder__live-actions",
							children: [/* @__PURE__ */ o("button", {
								type: "button",
								className: "ss-native-recorder__stop-btn",
								onClick: x,
								children: "Stop"
							}), /* @__PURE__ */ o("button", {
								type: "button",
								className: "ss-voice-guide__dismiss-btn",
								onClick: S,
								children: "Cancel"
							})]
						})]
					}),
					c && /* @__PURE__ */ s("p", {
						className: "ss-native-recorder__status",
						role: "status",
						children: [
							"Processing audio via ",
							v,
							" adapter..."
						]
					}),
					h && !i && !c && /* @__PURE__ */ s("div", {
						className: "ss-native-recorder__preview",
						children: [
							/* @__PURE__ */ s("div", {
								className: "ss-native-recorder__meta",
								children: [/* @__PURE__ */ s("span", { children: ["Recorded audio · ", T] }), /* @__PURE__ */ o("span", { children: D })]
							}),
							/* @__PURE__ */ o("audio", {
								className: "ss-native-recorder__audio",
								controls: !0,
								src: h.url
							}),
							_?.status === Y.UNCONFIGURED && /* @__PURE__ */ o("p", {
								className: "ss-native-recorder__asr-note",
								role: "status",
								children: _.notice
							}),
							l && _?.transcript && /* @__PURE__ */ o("p", {
								className: "ss-native-recorder__success",
								role: "status",
								children: "Transcript inserted into the message box. Review or edit before sending."
							}),
							/* @__PURE__ */ s("div", {
								className: "ss-voice-guide__footer",
								children: [
									/* @__PURE__ */ o("button", {
										type: "button",
										className: "ss-voice-guide__focus-btn",
										onClick: b,
										children: "Re-record"
									}),
									_?.status === Y.ERROR && _?.error?.retryable !== !1 && /* @__PURE__ */ o("button", {
										type: "button",
										className: "ss-voice-guide__dismiss-btn",
										onClick: w,
										children: "Retry Transcription"
									}),
									/* @__PURE__ */ o("button", {
										type: "button",
										className: "ss-voice-guide__dismiss-btn",
										onClick: C,
										children: "Discard"
									})
								]
							})
						]
					})
				]
			})
		]
	});
}
// src/voice/VoiceSettings.jsx
function hn({ voiceSettings: e, isTtsConfigured: t = !1, isAsrConfigured: n = !1 }) {
	let { voiceResponseEnabled: r, autoPlay: i, asrLanguage: a, ttsLanguage: c, supportedAsrLanguages: l, supportedTtsLanguages: u, setVoiceResponseEnabled: d, setAutoPlay: f, setAsrLanguage: p, setTtsLanguage: m } = e;
	return /* @__PURE__ */ s("div", {
		className: "ss-voice-settings",
		children: [
			/* @__PURE__ */ s("div", {
				className: "ss-voice-settings__badges",
				children: [/* @__PURE__ */ o("span", {
					className: `ss-asr-pill ${n ? "ss-asr-pill--ready" : "ss-asr-pill--unconfigured"}`,
					children: n ? "ASR: Configured" : "ASR: Unconfigured"
				}), /* @__PURE__ */ o("span", {
					className: `ss-asr-pill ${t ? "ss-asr-pill--ready" : "ss-asr-pill--unconfigured"}`,
					children: t ? "TTS: Configured" : "TTS: Unconfigured"
				})]
			}),
			/* @__PURE__ */ s("label", {
				className: "ss-voice-settings__toggle",
				children: [/* @__PURE__ */ o("input", {
					type: "checkbox",
					checked: r,
					onChange: (e) => d(e.target.checked)
				}), /* @__PURE__ */ o("span", { children: "Enable spoken responses (BHASHINI TTS)" })]
			}),
			/* @__PURE__ */ s("label", {
				className: "ss-voice-settings__toggle",
				children: [/* @__PURE__ */ o("input", {
					type: "checkbox",
					checked: i,
					disabled: !r,
					onChange: (e) => f(e.target.checked)
				}), /* @__PURE__ */ o("span", { children: "Auto-play new assistant replies" })]
			}),
			/* @__PURE__ */ s("div", {
				className: "ss-voice-settings__row",
				children: [/* @__PURE__ */ o("label", {
					htmlFor: "ss-settings-asr-lang",
					className: "ss-native-recorder__lang-label",
					children: "Speech input (ASR):"
				}), /* @__PURE__ */ o("select", {
					id: "ss-settings-asr-lang",
					className: "ss-native-recorder__lang-select",
					value: a,
					onChange: (e) => p(e.target.value),
					children: l.map((e) => /* @__PURE__ */ o("option", {
						value: e.code,
						children: e.label
					}, e.code))
				})]
			}),
			/* @__PURE__ */ s("div", {
				className: "ss-voice-settings__row",
				children: [/* @__PURE__ */ o("label", {
					htmlFor: "ss-settings-tts-lang",
					className: "ss-native-recorder__lang-label",
					children: "Speech output (TTS):"
				}), /* @__PURE__ */ o("select", {
					id: "ss-settings-tts-lang",
					className: "ss-native-recorder__lang-select",
					value: c,
					onChange: (e) => m(e.target.value),
					children: u.map((e) => /* @__PURE__ */ o("option", {
						value: e.code,
						children: e.label
					}, e.code))
				})]
			}),
			/* @__PURE__ */ o("p", {
				className: "ss-native-recorder__privacy",
				children: "Hinglish conversation replies use the selected Hindi (hi) or English (en) speech model."
			})
		]
	});
}
// src/voice/VoiceInputPanel.jsx
function gn({ isOpen: e, language: t = "en", recorder: n, voiceSettings: r, isTtsConfigured: i = !1, onClose: c, onFocusInput: l }) {
	let [u, d] = a("native");
	return e ? /* @__PURE__ */ s("section", {
		id: "ss-wispr-flow-guide",
		className: "ss-voice-panel",
		"aria-label": "Voice input and speech settings",
		children: [
			/* @__PURE__ */ s("div", {
				className: "ss-voice-panel__header",
				children: [/* @__PURE__ */ s("div", {
					className: "ss-voice-panel__tabs",
					role: "tablist",
					"aria-label": "Voice mode",
					children: [
						/* @__PURE__ */ s("button", {
							type: "button",
							role: "tab",
							"aria-selected": u === "native",
							className: `ss-voice-panel__tab ${u === "native" ? "ss-voice-panel__tab--active" : ""}`,
							onClick: () => d("native"),
							children: [/* @__PURE__ */ o(qt, { className: "ss-voice-panel__tab-icon" }), "Native Mic"]
						}),
						/* @__PURE__ */ o("button", {
							type: "button",
							role: "tab",
							"aria-selected": u === "wispr",
							className: `ss-voice-panel__tab ${u === "wispr" ? "ss-voice-panel__tab--active" : ""}`,
							onClick: () => d("wispr"),
							children: "Wispr Flow"
						}),
						r && /* @__PURE__ */ o("button", {
							type: "button",
							role: "tab",
							"aria-selected": u === "settings",
							className: `ss-voice-panel__tab ${u === "settings" ? "ss-voice-panel__tab--active" : ""}`,
							onClick: () => d("settings"),
							children: "Settings"
						})
					]
				}), /* @__PURE__ */ o("button", {
					type: "button",
					className: "ss-voice-guide__close",
					onClick: c,
					"aria-label": "Close voice input panel",
					title: "Close voice options",
					children: /* @__PURE__ */ o(Gt, { className: "ss-voice-guide__close-icon" })
				})]
			}),
			u === "native" && /* @__PURE__ */ o(mn, {
				recorder: n,
				language: t
			}),
			u === "wispr" && /* @__PURE__ */ o(pn, {
				isOpen: !0,
				embedded: !0,
				language: t,
				onClose: c,
				onFocusInput: l
			}),
			u === "settings" && r && /* @__PURE__ */ o(hn, {
				voiceSettings: r,
				isAsrConfigured: n?.isAsrConfigured,
				isTtsConfigured: i
			})
		]
	}) : null;
}
// src/components/assistant/ChatWindow.jsx
function _n({ isOpen: e, inputValue: n, messages: r, isLoading: a = !1, error: c = null, uiNotice: l, activeLanguage: u = "en", showLanguageSelector: d = !1, onLanguageChange: f, isRecording: p = !1, isDictating: m = !1, dictationText: h = "", isVoiceGuideOpen: g = !1, recorder: _, voiceSettings: v, audioPlayback: y, onClose: b, onInputChange: x, onSelectPrompt: S, onSendMessage: C, onRetryMessage: w, onDismissError: T, onMicClick: E, onConfirmDictation: D, onCancelDictation: O, onCloseVoiceGuide: k }) {
	let A = i(null);
	return t(() => {
		if (!e) return;
		A.current?.focus();
		let t = (e) => {
			e.key === "Escape" && (g ? (k?.(), A.current?.focus()) : b?.());
		};
		return window.addEventListener("keydown", t), () => window.removeEventListener("keydown", t);
	}, [
		e,
		g,
		b,
		k
	]), e ? /* @__PURE__ */ s("section", {
		id: "scheme-sahayak-chat-window",
		className: "ss-window",
		role: "dialog",
		"aria-label": "BENEFO Assistant",
		children: [
			/* @__PURE__ */ o(tn, {
				onClose: b,
				activeLanguage: u,
				showLanguageSelector: d,
				onLanguageChange: f
			}),
			/* @__PURE__ */ o(dn, {
				messages: r,
				isLoading: a,
				error: c,
				voiceResponseEnabled: !!v?.voiceResponseEnabled,
				audioPlayback: y,
				onSelectPrompt: (e) => {
					S?.(e), A.current?.focus();
				},
				onRetryMessage: w,
				onDismissError: T
			}),
			/* @__PURE__ */ o(gn, {
				isOpen: g,
				language: u,
				recorder: _,
				voiceSettings: v,
				isTtsConfigured: !!y?.isTtsConfigured,
				onClose: k,
				onFocusInput: () => {
					k?.(), A.current?.focus();
				}
			}),
			/* @__PURE__ */ o(fn, {
				inputRef: A,
				value: n,
				isLoading: a,
				isRecording: p,
				isDictating: m,
				dictationText: h,
				isVoiceGuideOpen: g,
				uiNotice: g ? "" : l,
				onChange: x,
				onSubmit: C,
				onMicClick: E,
				onConfirmDictation: D,
				onCancelDictation: O
			})
		]
	}) : null;
}
// src/components/assistant/SchemeSahayakWidget.jsx
function vn({ apiBaseUrl: e, aiProvider: t, aiEndpoint: n, enableBackendAi: r = !1, aiTimeoutMs: i, historyLimit: a, dataProvider: c, useMockData: l, transcriptionEndpoint: u, enableBackendAsr: d = !1, ttsEndpoint: f, enableBackendTts: p = !1, ttsTimeoutMs: m, userId: h, sessionId: g, initialLanguage: _, preferredLanguage: v, initialAsrLanguage: y, initialTtsLanguage: b, supportedAsrLanguages: x, supportedTtsLanguages: S, voiceResponseConfig: C, maxRecordingDurationMs: w, asrTimeoutMs: T, getAccessToken: E, authContext: D = null, services: O = null, defaultOpen: k = !1, autoSendVoiceTranscript: A = !1, inlineDictation: j = !1, showLanguageSelector: M = !1, zIndex: N, onOpen: P, onClose: F, onOpenChange: ee, onMessageSent: I, onProfileUpdate: L }) {
	let { isOpen: te, inputValue: ne, messages: R, isLoading: z, error: B, uiNotice: re, activeLanguage: V, isListening: H, isDictating: ie, dictationText: U, isVoiceGuideOpen: W, recorder: ae, voiceSettings: oe, audioPlayback: se, setActiveLanguage: ce, closeChat: le, toggleChat: ue, closeVoiceGuide: de, handleInputChange: fe, handlePromptSelect: pe, handleSendMessage: me, handleRetryMessage: he, clearError: G, handleMicClick: ge, confirmDictation: _e, cancelDictation: K } = Ht({
		defaultOpen: k,
		autoSendVoiceTranscript: A,
		inlineDictation: j,
		onOpen: P,
		onClose: F,
		onOpenChange: ee,
		onMessageSent: I,
		onProfileUpdate: L,
		config: {
			apiBaseUrl: e,
			aiProvider: t,
			aiEndpoint: n,
			enableBackendAi: r,
			aiTimeoutMs: i,
			historyLimit: a,
			dataProvider: c,
			useMockData: l,
			transcriptionEndpoint: u,
			enableBackendAsr: d,
			ttsEndpoint: f,
			enableBackendTts: p,
			ttsTimeoutMs: m,
			userId: h,
			sessionId: g,
			initialLanguage: _ ?? v ?? "en",
			initialAsrLanguage: y,
			initialTtsLanguage: b,
			supportedAsrLanguages: x,
			supportedTtsLanguages: S,
			voiceResponseConfig: C,
			maxRecordingDurationMs: w,
			asrTimeoutMs: T,
			getAccessToken: E,
			authContext: D
		},
		services: O
	});
	return /* @__PURE__ */ s("div", {
		className: "ss-widget",
		"data-language": V,
		style: typeof N == "number" ? { "--ss-z-index": N } : void 0,
		children: [/* @__PURE__ */ o(_n, {
			isOpen: te,
			inputValue: ne,
			messages: R,
			isLoading: z,
			error: B,
			uiNotice: re,
			activeLanguage: V,
			showLanguageSelector: M,
			onLanguageChange: ce,
			isRecording: H,
			isDictating: ie,
			dictationText: U,
			isVoiceGuideOpen: W,
			recorder: ae,
			voiceSettings: oe,
			audioPlayback: se,
			onClose: le,
			onInputChange: fe,
			onSelectPrompt: pe,
			onSendMessage: me,
			onRetryMessage: he,
			onDismissError: G,
			onMicClick: ge,
			onConfirmDictation: _e,
			onCancelDictation: K,
			onCloseVoiceGuide: de
		}), /* @__PURE__ */ o(en, {
			isOpen: te,
			onToggle: ue
		})]
	});
}
// src/services/voiceService.js
function yn() {
	return {
		hasMediaDevices: typeof navigator < "u" && !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia == "function"),
		hasSpeechSynthesis: typeof window < "u" && "speechSynthesis" in window
	};
}
function bn() {
	return {
		isPreview: !0,
		isExternalDictationOnly: !0,
		async requestDictation() {
			return {
				supported: !0,
				mode: "external_wispr_guide",
				transcript: null,
				notice: "Focus the message box and use your Wispr Flow shortcut (Ctrl+Win on Windows, Fn on Mac) to dictate."
			};
		},
		async speakText() {
			return {
				supported: !1,
				notice: "Spoken responses (BHASHINI TTS) connect in Phase 6."
			};
		}
	};
}
function xn(e = null) {
	return e && typeof e.requestDictation == "function" ? e : bn();
}
export { T as AI_DEMO_NOTICE, _ as AI_PROVIDERS, Y as ASR_STATUS, Bt as AUDIO_RESOURCE_STATES, en as AssistantLauncher, nn as AudioPlaybackControls, C as CONVERSATION_STATES, d as CONVERSATION_STATUS, tn as ChatHeader, on as ChatMessage, _n as ChatWindow, K as DATA_PROVIDERS, q as DATA_SOURCE_FLAGS, v as DEFAULT_AI_ENDPOINT_PATH, y as DEFAULT_AI_TIMEOUT_MS, ve as DEFAULT_API_TIMEOUT_MS, ut as DEFAULT_ASR_TIMEOUT_MS, Ct as DEFAULT_BHASHINI_ASR_PATH, Se as DEFAULT_CITIZEN_PROFILE_PATH, b as DEFAULT_CONVERSATION_HISTORY_LIMIT, ze as DEFAULT_DOCUMENTS_BASE_PATH, Ne as DEFAULT_ELIGIBILITY_PATH, lt as DEFAULT_MAX_RECORDING_DURATION_MS, Ae as DEFAULT_SCHEME_DETAILS_PATH, Ee as DEFAULT_SCHEME_SEARCH_PATH, dt as DEFAULT_SUPPORTED_ASR_LANGUAGES, St as DEFAULT_TRANSCRIPTION_PATH, At as DEFAULT_TTS_PATH, jt as DEFAULT_TTS_TIMEOUT_MS, Pe as ELIGIBILITY_STATUSES, w as FOLLOW_UP_FIELD_ORDER, c as INPUT_SOURCES, S as INTENTS, l as MESSAGE_ROLES, u as MESSAGE_STATUSES, Ye as MOCK_CHAT_CONFIG, Te as MOCK_SCHEME_CATALOG, fn as MessageInput, dn as MessageList, mn as NativeRecorderPanel, $ as PLAYBACK_STATES, X as RECORDER_STATES, wt as SUPPORTED_BHASHINI_ASR_LANGUAGES, Mt as SUPPORTED_BHASHINI_TTS_LANGUAGES, x as SUPPORTED_CONVERSATION_LANGUAGES, an as SchemeResponseCards, vn as SchemeSahayakWidget, vn as default, ln as SuggestedPrompts, Z as TTS_STATUS, un as TypingIndicator, ct as VOICE_INPUT_MODES, gn as VoiceInputPanel, hn as VoiceSettings, ft as WISPR_FLOW_CONFIG, sn as WelcomeMessage, pn as WisprFlowGuide, Et as buildBhashiniAsrRequest, Fe as buildEligibilityProfilePayload, ht as checkMediaRecorderSupport, yn as checkVoiceCapabilities, fe as computeMissingFields, te as containsForbiddenSensitiveInput, _e as createAiProvider, xe as createApiClient, xt as createAsrAdapter, zt as createAudioPlaybackService, Dt as createBhashiniAsrAdapter, Lt as createBhashiniTtsAdapter, we as createCitizenProfileService, pe as createContextManager, Je as createConversationEngine, h as createConversationRequest, ot as createConversationService, Ve as createDocumentInfoService, Re as createEligibilityService, U as createEmptyCitizenProfile, ge as createGeminiAdapter, p as createMessage, rt as createMockChatService, at as createPreviewConversationService, bn as createPreviewVoiceService, Me as createSchemeDetailsService, ke as createSchemeSearchService, xn as createVoiceService, pt as detectClientPlatform, z as detectIntent, P as detectMessageLanguage, le as extractProfileUpdates, f as formatMessageTime, _t as formatRecordingDuration, L as hasCorrectionIntent, ee as isConsentAccepted, I as isConsentDeclined, F as isSkipReply, vt as mapRecorderError, ue as mergeCitizenProfile, G as normalizeAiResponse, be as normalizeApiError, bt as normalizeAsrResponse, Ce as normalizeCitizenProfileResponse, g as normalizeConversationResponse, Be as normalizeDocumentsResponse, Ie as normalizeEligibilityResponse, N as normalizeLanguageCode, je as normalizeSchemeDetails, De as normalizeSchemeSummary, Q as normalizeTtsResponse, m as normalizeUserInput, Tt as resolveBhashiniLanguageCode, ye as resolveDataProviderConfig, Nt as resolveTtsLanguageCode, he as sanitizeAiProfileUpdates, M as sanitizeUntrustedInput, gt as selectSupportedAudioMimeType, nt as sendMessageToAssistant, Vt as useAudioPlayback, st as useChat, Ht as useChatWidget, Ot as useNativeRecorder, kt as useVoiceInput, Rt as useVoiceSettings };
