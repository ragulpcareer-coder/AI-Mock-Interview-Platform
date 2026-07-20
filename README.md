# SignalHire — AI Mock Interview Platform

[![Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20Express%20%7C%20MongoDB-0284c7.svg)](#stack)
[![AI Providers](https://img.shields.io/badge/AI%20Providers-Gemini%202.5%20Flash%20%7C%20OpenAI%20GPT--4o%20%7C%20Offline%20Fallback-10b981.svg)](#ai--offline-fallback-engine)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](#license)

> **SignalHire** is a full-stack, enterprise-grade AI Mock Interview & Evaluation Platform designed to eliminate generic AI interview shortcomings through **deep candidate contextualization**, **transparent 4-pillar rubric evaluation**, **adaptive probe questioning**, and **zero-downtime offline fallback reliability**.

---

## 🚀 Key Differences & Problem Solving

Traditional AI interview tools fail candidate preparation in three major ways:
1. **Generic Questions**: Indiscriminate prompt templates ignoring user experience or actual Job Descriptions.
2. **Opaque Scoring**: Black-box feedback (e.g. *"Good response, score 7/10"*) without actionable justification.
3. **Fragile Architecture**: Complete application crashes when AI providers rate-limit or database connections drop.

**SignalHire solves all three:**

- 🎯 **Deep Candidate Contextualization**: Injects resume highlights, candidate domain tags, job descriptions, company styles, and interviewer personalities directly into LLM prompt chains.
- 📊 **Transparent 4-Pillar Rubric Scoring**: Scores responses across **Accuracy**, **Structure**, **Communication**, and **Impact**, accompanied by explicit interviewer verdicts (*Strong Hire*, *Hire*, *Leaning Hire*, *No Hire*) and evidence-backed rationale.
- ⚡ **Zero-Downtime Offline Fallback Engine**: If Gemini/OpenAI API keys are missing or rate-limited, SignalHire seamlessly switches to a deterministic, offline evaluation engine without interrupting the interview.
- 💾 **Dual Persistence Architecture**: Operates on MongoDB with automatic fallback to an in-memory database store when remote connections are unavailable.

---

## ✨ Features Breakdown

### 🎯 1. Highly Customizable Setup
- **13 Specialized Domains**: Frontend Engineering, Backend Engineering, Full Stack, Data Structures & Algorithms (DSA), System Design, Operating Systems, Computer Networks, Artificial Intelligence / Machine Learning, Databases, Cybersecurity, Debugging, Performance Optimization, Behavioral / Leadership.
- **5 Difficulty Tiers**: Junior, Mid-Level, Senior, Lead, Principal Architect.
- **5 Target Company Styles**: FAANG / Big Tech, Fast-Paced Startup, Enterprise Scale, Financial Tech, HR / Behavioral Focus.
- **5 Interviewer Persona Styles**: Strict & Demanding, Supportive Mentor, Direct & Pragmatic, Socratic & Probing, Friendly HR.
- **Resume & JD Personalization**: Resume upload & text parser (`.pdf` & `.txt`) extracts key technical signals to auto-generate customized interview questions.

### 🎙️ 2. Timed Live Pressure & Voice Flow
- **Real-Time Pressure Simulator**: Per-question timed allocations derived from total interview duration with visual low-time alerts.
- **Speech-to-Text / Voice Support**: Native Web Speech API integration for natural spoken responses alongside keyboard input.
- **Interviewer Rationale Accordion**: Displays `selectionReason` and `personalizationSignals` for every question so candidates understand *why* a question was picked.
- **Technical Scratchpad Modal**: Built-in notepad/code canvas for drafting pseudocode, whiteboard algorithms, or system architecture diagrams during technical rounds.
- **Adaptive Follow-Up Probes**: Interviewer engine asks dynamic 1-level-deep probe questions based on candidate answers before progressing.
- **Inter-Question Review Gate**: Optional review step between questions to let candidates absorb evaluation insights before advancing.

### 📊 3. Transparent Evaluation & Skill Analytics
- **4-Pillar Score Rubric**:
  - `Accuracy`: Technical correctness and depth.
  - `Structure`: Logical organization (STAR method, trade-off analysis).
  - `Communication`: Clarity, conciseness, and tone.
  - `Impact`: Practical results, metrics, and real-world applicability.
- **Detailed Question Feedback**: Surfaces `strengths`, `weaknesses`, `improvements`, `matchedSignals`, `missingSignals`, `evidenceUsed`, and `idealAnswerSnippet`.
- **Targeted Weakness Drills**: Generates personalized skill remediation plans and single-click weakness drills directly from session results.
- **Global Skill Radar & Performance Trends**: Recharts-powered analytics tracking score history, category averages, readiness score, and interview streak.

### 🎨 4. Modern UI & Theme System
- Built with high-end glassmorphism, fluid micro-interactions, and 3 built-in visual themes:
  - **Daylight**: Crisp paper-toned warm aesthetic.
  - **Midnight**: Sleek dark slate theme.
  - **Aurora**: Translucent glassmorphism with dynamic ambient glows.

---

## 🛠️ Stack & Architecture

### **Frontend**
- **Framework**: React 18 + Vite 6 (ES Modules)
- **Styling**: Tailwind CSS + Vanilla Design System with CSS Custom Properties
- **Icons & Animations**: Lucide React + Framer Motion
- **Charts**: Recharts (Radar, Line, Bar charts)

### **Backend**
- **Runtime**: Node.js + Express 4
- **Security**: JWT Authentication + Refresh Token Rotation, Helmet CSP (Google OAuth popup compliant), Rate Limiting (`express-rate-limit`), CORS Protection.
- **AI Integrations**: `@google/genai` (Gemini 2.5 Flash), `openai` (GPT-4o), and built-in offline evaluation service.
- **Resume Parser**: PDF text extraction engine & highlight signal matcher.
- **Database**: MongoDB via Mongoose with automatic in-memory fallback.

---

## 📁 Repository Structure

```text
AI Mock Interview Platform/
├── client/                     # Frontend React + Vite application
│   ├── public/                 # Static assets & theme background images
│   ├── src/
│   │   ├── components/         # Reusable UI components (Modals, StatCards, Navbar)
│   │   ├── context/            # AuthContext & ThemeContext state managers
│   │   ├── data/               # Local question banks & fallback rules
│   │   ├── layouts/            # MainShell & App layout wrappers
│   │   ├── pages/              # 15 Page routes (Dashboard, Setup, Interview, Results, etc.)
│   │   ├── services/           # Axios API clients & WebSocket managers
│   │   └── styles/             # Global design system CSS tokens & theme rules
│   └── vite.config.js
├── server/                     # Backend Node.js Express server
│   ├── src/
│   │   ├── config/             # DB & Environment setup
│   │   ├── controllers/        # Auth, Interview, Resume & Health controllers
│   │   ├── middleware/         # JWT Auth, Rate Limit, CSP & Error Handlers
│   │   ├── models/             # Mongoose schemas (User, Interview, Session)
│   │   ├── routes/             # RESTful API routes (/api/auth, /api/interviews, etc.)
│   │   ├── services/           # AI service, Resume parser, Local fallback engine
│   │   └── __tests__/          # Integration & unit test suites
│   └── package.json
├── .env.example                # Environment variables template
├── package.json                # Root monorepo workspace configuration
└── README.md                   # Project documentation
```

---

## 🔌 API Endpoint Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/health` | Diagnostic status (AI Provider & DB status) | ❌ |
| `POST` | `/api/auth/register` | User signup with JWT issuance | ❌ |
| `POST` | `/api/auth/login` | User authentication | ❌ |
| `POST` | `/api/auth/google` | Google OAuth authentication | ❌ |
| `POST` | `/api/auth/refresh` | Refresh JWT access token | ❌ |
| `POST` | `/api/auth/forgot-password`| Password reset request link | ❌ |
| `POST` | `/api/resume/parse` | Extract text/highlights from `.pdf` or `.txt` | 🔑 |
| `POST` | `/api/interviews/generate` | Generate adaptive multi-question interview session | 🔑 |
| `POST` | `/api/interviews/evaluate` | Evaluate candidate answer against rubric | 🔑 |
| `GET` | `/api/interviews/history` | Fetch candidate interview history & analytics | 🔑 |
| `GET` | `/api/interviews/:id` | Retrieve detailed interview results report | 🔑 |

---

## ⚡ Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **MongoDB** (Optional - system automatically uses in-memory store if omitted)

### 2. Installation & Setup

Clone the repository and install root workspace dependencies:

```bash
git clone https://github.com/ragulpcareer-coder/AI-Mock-Interview-Platform.git
cd AI-Mock-Interview-Platform/"AI Mock Interview Platform"
npm install
```

### 3. Environment Configuration

Copy `.env.example` to `.env` in the root folder:

```bash
cp .env.example .env
```

Edit `.env` with your API keys:

```env
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:5000/api

# Database (Optional - falls back to memory store)
MONGO_URI=mongodb://localhost:27017/signalhire

# AI Provider Selection: "gemini", "openai", or "local"
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Authentication Secrets
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_here
```

### 4. Running Locally

Start both the backend server and frontend client concurrently:

#### Option A: Run Both Concurrently (Recommended)
```bash
# Terminal 1 - Backend Server
npm run dev:server

# Terminal 2 - Frontend Client
npm run dev:client
```

Open your browser at `http://localhost:5173`.

#### Option B: Build for Production
```bash
npm run build
npm run start
```

---

## 🧪 Testing & Code Quality

Run tests and linter commands across workspaces:

```bash
# Run unit and integration tests
npm run test

# Run ESLint across client and server
npm run lint
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p center>Crafted for high-impact interview preparation 🚀</p>
