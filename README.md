# BENEFO

> **Voice-First AI Platform for Citizen Welfare & Scheme Discovery**

BENEFO is an AI-powered, voice-first platform designed to empower Indian citizens to discover government schemes, understand complex eligibility criteria, manage necessary documentation, and receive tailored assistance through natural, spoken conversations.

---

## 1. Problem We Are Solving

India has hundreds of central and state welfare initiatives covering agriculture, education, healthcare, housing, pensions, and small business support. Despite substantial funding and good intent, millions of deserving citizens fail to access these benefits due to several core challenges:

- **Information Asymmetry:** Scheme details are scattered across disparate department portals, PDFs, and official gazettes.
- **Language and Literacy Barriers:** Most government documentation is published in formal bureaucratic language or English/Hindi text, excluding millions who are more comfortable with regional spoken dialects.
- **Complex Eligibility Criteria:** Schemes often have multi-layered conditions (income thresholds, land holding sizes, caste categories, age brackets, geographic location) that citizens find difficult to evaluate themselves.
- **Documentation Hurdles:** Citizens frequently do not know which specific documents (Aadhaar, income certificate, ration card, land records) are required or whether their existing papers are valid and compliant.

**BENEFO bridges this gap** by serving as an empathetic, conversational digital companion that listens, understands citizen context, matches them with suitable schemes, and guides them step-by-step through the process.

---

## 2. Core Features

- **Voice-First Multilingual Interface:** Spoken interaction allowing citizens to converse naturally in their preferred language without needing to read or type complex queries.
- **Intelligent Scheme Discovery:** Semantic search and recommendations that match citizen needs even when they do not know official scheme names.
- **Deterministic & AI Eligibility Checking:** Clear, explainable evaluations of whether a citizen qualifies for a scheme, detailing missing criteria or documentation.
- **Citizen Persona & Profile Management:** Secure storage of household parameters (income, family size, location, occupation) to enable one-click checks across new and existing welfare programs.
- **Document Intelligence:** Automated extraction, validation, and checklist generation for required identity and socio-economic proofs.
- **Automated Scheme Ingestion:** Pipeline that periodically parses, normalizes, and indexes public scheme updates to ensure information remains accurate and timely.

---

## 3. Proposed Technology Stack

| Layer | Proposed Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React (JavaScript / TypeScript) | Component-driven UI with cross-device support, responsive layouts, and Web Audio API integration for voice recording. |
| **Backend** | Python (FastAPI / Flask) | First-class ecosystem for AI/ML integrations, async API performance, document processing, and rapid data pipeline development. |
| **Database** | PostgreSQL + Vector Store (e.g. pgvector / Qdrant) | Structured relational storage for citizen profiles and scheme metadata, coupled with vector embeddings for semantic scheme search. |
| **Speech AI** | Multilingual STT & TTS (e.g. Bhashini, Whisper) | Accurate speech recognition and voice synthesis tailored to Indian languages and accents. |
| **Reasoning AI** | Large Language Models (LLMs) | Natural language understanding, intent extraction, conversational dialogue, and contextual guidance. |
| **Document AI** | OCR & Vision Document Models | Automated data extraction from Aadhaar, ration cards, land certificates, and income proofs. |

---

## 4. High-Level Architecture

```
+-------------------------------------------------------------------+
|                        Indian Citizen                             |
|             (Spoken Voice / Audio & Visual UI)                    |
+---------------------------------+---------------------------------+
                                  |
                                  v
+---------------------------------+---------------------------------+
|                         Frontend (React)                          |
|             Voice Recording, Audio Playback & Simple UI           |
+---------------------------------+---------------------------------+
                                  | HTTP / REST & WebSockets
                                  v
+---------------------------------+---------------------------------+
|                         Backend (Python)                          |
|  - API Routing & Authentication                                   |
|  - Conversational Orchestration                                   |
|  - Eligibility Logic Engine                                       |
|  - Scheme Ingestion Pipeline                                      |
+-----------+---------------------+-------------------+-------------+
            |                     |                   |
            v                     v                   v
+-----------+-----------+ +-------+-------+ +---------+-------------+
|    Database & Storage | | Speech AI     | | LLM & Document AI     |
| - Citizen Profiles    | | - STT (Voice) | | - Intent Resolution   |
| - Scheme Metadata     | | - TTS (Voice) | | - Scheme Discovery    |
| - Vector Embeddings   | +---------------+ | - OCR & Doc Parsing   |
+-----------------------+                   +-----------------------+
```

---

## 5. Development Status

- **Status:** **Initial Repository Setup & Architecture Planning**
- **Current Milestone:**
  - [x] Repository folder structure established
  - [x] Project documentation & architectural blueprints defined
  - [x] Environment configuration template prepared
  - [ ] Backend foundation and API scaffolding
  - [ ] Frontend setup and audio capture interface
  - [ ] Scheme data ingestion and vector indexing
  - [ ] Speech and LLM service integrations

---

## 6. Repository Organization

```
BENEFO/
├── frontend/             # Client application (React)
├── backend/              # Server API & AI processing services (Python)
├── docs/                 # Project documentation and architectural blueprints
│   ├── PROJECT_PLAN.md   # Detailed functional breakdown of modules
│   └── ARCHITECTURE.md   # System communication and end-to-end data flow
├── .env.example          # Sample environment variables (placeholder only)
├── .gitignore            # Git exclusion rules for Python & Node environments
└── README.md             # Project overview and introduction
```
