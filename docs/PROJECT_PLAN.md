# BENEFO Project Plan: Core Modules

This document outlines the six core modules that form the backbone of the BENEFO platform. Each module is designed to solve a specific part of the citizen welfare discovery and enablement journey.

---

## Table of Contents
1. [Voice Assistant](#1-voice-assistant)
2. [Scheme Discovery](#2-scheme-discovery)
3. [Automated Scheme Ingestion](#3-automated-scheme-ingestion)
4. [Citizen Profile](#4-citizen-profile)
5. [Document Intelligence](#5-document-intelligence)
6. [Eligibility Checker](#6-eligibility-checker)
7. [Module Interaction Flow](#7-module-interaction-flow)

---

## 1. Voice Assistant

### Purpose
Acts as the primary communication bridge for citizens who may have low literacy or feel intimidated by complex text forms and portals.

### Key Capabilities
- **Speech-to-Text (STT):** Converts spoken citizen audio (in Hindi, regional languages, or Indian English) into clean text.
- **Intent & Entity Recognition:** Extracts key details from speech (e.g., *"I am a small farmer in Rajasthan with 2 acres of land"* -> extracts occupation: farmer, location: Rajasthan, land size: 2 acres).
- **Text-to-Speech (TTS):** Synthesizes natural, empathetic audio responses back to the citizen in their spoken dialect.
- **Conversational Context Management:** Keeps track of multi-turn dialogues so the citizen can ask follow-up questions naturally.

### Inputs & Outputs
- **Input:** Microphone audio streams or recordings from the citizen.
- **Output:** Transcribed text for processing, synthesized audio for playback, and conversational messages.

---

## 2. Scheme Discovery

### Purpose
Enables citizens to find applicable welfare schemes through natural language intent rather than knowing exact government departmental acronyms.

### Key Capabilities
- **Semantic Search:** Uses vector embeddings to match queries like *"help with daughter's college education"* to schemes like *Sukanya Samriddhi Yojana* or state scholarship programs.
- **Filter-Based Search:** Filters schemes by state, central jurisdiction, demographic group, and sector (agriculture, health, education).
- **Personalized Recommendations:** Ranks schemes according to relevance based on the citizen's profile.

### Inputs & Outputs
- **Input:** User query string, citizen profile attributes, category filters.
- **Output:** Ranked list of matching schemes with clear, plain-language summaries.

---

## 3. Automated Scheme Ingestion

### Purpose
Maintains an up-to-date, centralized knowledge base of central and state government schemes without requiring manual entry for every rule change.

### Key Capabilities
- **Data Harvesting & Parsing:** Ingests official scheme guidelines, notifications, and portal updates from public sources.
- **Structure Normalization:** Extracts unstructured PDF text into structured JSON formats (benefits, age limits, income caps, required documents, application procedures).
- **Embedding Generation:** Creates vector representations of scheme summaries for semantic retrieval.
- **Version Tracking:** Tracks revisions in scheme terms, budgetary changes, and active application windows.

### Inputs & Outputs
- **Input:** Government portals, policy documents, PDFs, official notifications.
- **Output:** Structured scheme records stored in relational tables and vector indexes.

---

## 4. Citizen Profile

### Purpose
Safely stores and manages basic demographic and socio-economic information about a citizen and their household to avoid repetitive data entry.

### Key Capabilities
- **Profile Modeling:** Manages key criteria such as age, gender, state, district, occupation, annual income, land ownership, social category, and disability status.
- **Progressive Profiling:** Gathers details organically through conversation rather than forcing the user to fill out a long form upfront.
- **Household Support:** Allows managing details of dependents (children, elderly parents) to check eligibility for family-centric schemes.
- **Privacy & Security:** Encrypts personally identifiable data and grants citizens complete visibility and control over their saved data.

### Inputs & Outputs
- **Input:** Direct user input or information extracted from conversations and documents.
- **Output:** Standardized citizen profile schema consumed by the Eligibility Checker.

---

## 5. Document Intelligence

### Purpose
Simplifies the document verification bottleneck by helping citizens identify, scan, and validate required papers before applying.

### Key Capabilities
- **Document Checklist Generation:** Generates a custom, easy-to-understand list of required documents for each scheme (e.g., Aadhaar card, income certificate, ration card, bank passbook).
- **OCR & Field Extraction:** Reads images or PDFs of documents to extract key details (name, date of birth, certificate number, validity dates).
- **Consistency Verification:** Cross-checks whether the extracted document fields match the citizen's profile (e.g., checking if the name on the income certificate matches Aadhaar).
- **Readiness Score:** Provides an audit score indicating whether the citizen's document bundle is ready for submission.

### Inputs & Outputs
- **Input:** Document uploads (photos, scans, PDFs).
- **Output:** Extracted key-value attributes, validation alerts, and checklist status.

---

## 6. Eligibility Checker

### Purpose
Delivers trustworthy, transparent, and explainable evaluations of whether a citizen qualifies for a selected scheme.

### Key Capabilities
- **Deterministic Rule Evaluation:** Runs strict rule checking against clear criteria (e.g., `Age >= 18 and Age <= 40`, `Annual Income <= 250,000`).
- **Explanation Generation:** Explains the decision in simple terms:
  - *If eligible:* Summarizes next steps and expected benefits.
  - *If ineligible:* Explains clearly which criterion was not met and suggests alternative schemes.
- **Gap Analysis:** Identifies missing data points and prompts the Voice Assistant to ask the citizen targeted follow-up questions.

### Inputs & Outputs
- **Input:** Citizen profile, verified document data, and target scheme rules.
- **Output:** Eligibility verdict (`Eligible`, `Ineligible`, `Missing Information`), detailed criteria breakdown, and plain-language explanation.

---

## 7. Module Interaction Flow

```
[ Citizen (Voice) ]
        |
        v
[ 1. Voice Assistant ] <---> [ 4. Citizen Profile ]
        |                              |
        v                              v
[ 2. Scheme Discovery ] <---> [ 6. Eligibility Checker ] <--- [ 3. Automated Ingestion ]
        ^                              ^
        |                              |
        +---- [ 5. Document Intelligence ]
```
