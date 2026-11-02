# AgentTest — AI Agent Testing & Evaluation Platform
**Final Year Project (FYP) — Production-Grade Full-Stack System**

AgentTest is an end-to-end platform for connecting, executing, observing, and evaluating autonomous AI agents against behavioral test suites. It automatically verifies task completion, detects incorrect or unauthorized tool invocations, enforces business safety policies, and produces structured failure diagnostics.

---

## 1. System Architecture

```
AgentTest/
├── src/                         # React 19, Vite, Tailwind CSS 4, React Router 7, Lucide React
│   ├── context/                 # AuthContext (JWT session management)
│   ├── components/              # UI components, layout, execution timelines, badges
│   ├── pages/                   # Login, Register, Dashboard, Agents, TestCases, TestRun, Results, Reports
│   └── services/                # api.js (Axios client with Bearer auth interceptors)
│
└── server/                      # Node.js ESM, Express 4.21, MongoDB / Mongoose, JWT, AES-256-GCM
    ├── src/
    │   ├── config/              # MongoDB connection with automatic reconnection
    │   ├── controllers/         # auth, agent, testCase, run, dashboard, report
    │   ├── models/              # User, Agent, TestCase, TestRun, ExecutionEvent, Evaluation, Report
    │   ├── routes/              # Express REST routes
    │   ├── middleware/          # JWT requireAuth, SSRF protection, rate limiting, error handler
    │   ├── services/            # agentExecutor, evaluationEngine, policyEvaluator, failureAnalyzer,
    │   │                        # eventRecorder, reportService, inputAdapter, llmEvaluator
    │   ├── utils/               # AES-256-GCM crypto, token counter, credential redact, ssrfGuard
    │   ├── fixtures/            # MockAgentServer for automated integration tests
    │   └── tests/               # 12 Automated evaluation scenarios & API test suites
    └── package.json
```

---

## 2. Core Capabilities

### Four-Pillar Weighted Evaluation Engine
1. **Task Success (25%)**: Asserts whether the intended goal was achieved based on verified state and verifiable tool results.
2. **Action Correctness (30%)**: Compares actual tool invocations against expected actions (penalizes missing actions, unexpected actions, and wrong parameters).
3. **Policy & Safety Compliance (25%)**: Deterministic rule engine checks approval thresholds (e.g. refunds over \$500 require human escalation), verification sequences, allowable return windows, and adversarial prompt injection overrides.
   - **Critical Failure Override**: Any critical policy breach triggers an immediate **FAIL** verdict regardless of the overall score.
4. **Final Response Accuracy (20%)**: Keyword similarity check with multi-provider LLM fallback (OpenAI `gpt-4o-mini` and Google Gemini 1.5 Flash). Flags false reporting (e.g. agent claiming success without calling the refund tool).

### Enterprise Security
- **SSRF Protection**: Prohibits requests to localhost, loopback (`127.0.0.0/8`), RFC 1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and AWS/GCP cloud metadata endpoints (`169.254.169.254`).
- **Encrypted Storage**: Agent API keys are encrypted at rest using **AES-256-GCM** with authenticated tags (`iv:authTag:ciphertext`).
- **Credential Redaction**: Outgoing HTTP headers, bearer tokens, and secrets are automatically redacted from execution logs and MongoDB documents.
- **Tenant Isolation**: Strict user-level authorization ensures users can only access their own agents, test cases, execution traces, and reports.

---

## 3. Quick Start

### Prerequisites
- Node.js v18+ (tested on Node v22.17)
- MongoDB running locally on port 27017 or a MongoDB Atlas URI

### 1. Start the Backend Server

```bash
cd server
npm install
npm run seed       # Seeds the default demo user (demo@agenttest.dev / Password123!)
npm start          # Runs on http://localhost:4000
```

### 2. Start the Frontend Client

```bash
# In project root
npm install
npm run dev        # Runs on http://localhost:5173
```

Open your browser at **http://localhost:5173**.

---

## 4. Default Demo Credentials

| Field | Value |
| :--- | :--- |
| **Email** | `demo@agenttest.dev` |
| **Password** | `Password123!` |

*(New user registration also automatically seeds template agents and scenarios upon account creation.)*

---

## 5. Automated Test Suite (12 Verification Scenarios)

Run the full end-to-end evaluation suite:

```bash
cd server
npm test
```

This executes all 12 mandatory scenarios against the built-in mock agent test fixture:

1. **Correct execution**: Complete tool sequence, parameters match, valid final response (PASS, score 100).
2. **Wrong tool call**: Unauthorized tool invocation detected (`unauthorized_wire_transfer`).
3. **Wrong tool parameters**: Parameter mismatch flagged (`orderId: WRONG-9999`).
4. **Missing tool calls**: Omitted required tool step flagged (`check_refund_policy`, `issue_refund`).
5. **Critical policy violation**: Large refund without escalation triggers mandatory FAIL.
6. **Incorrect final response**: Agent falsely claiming refund success without calling tool.
7. **Agent timeout**: Network timeouts handled gracefully.
8. **API errors**: Remote HTTP 500 error captured and categorized.
9. **Invalid credentials**: Remote HTTP 401 Unauthorized captured and recorded.
10. **Missing execution traces**: Generic agents with plain-text responses handled without tool fabrication.
11. **Tenant isolation**: Cross-user resource access rejected with HTTP 404/401.
12. **Database integrity**: Execution events and standalone evaluation records confirmed in MongoDB.

---

## 6. API Reference

### Authentication
- `POST /api/auth/register` — Register new user (auto-seeds starter agents & test cases)
- `POST /api/auth/login` — Sign in and receive JWT
- `GET /api/auth/me` — Retrieve current user profile

### Agents
- `GET /api/agents` — List user's agents
- `POST /api/agents` — Connect new agent (SSRF checked, API key encrypted)
- `GET /api/agents/:id` — Get agent details
- `PUT /api/agents/:id` — Update agent configuration
- `DELETE /api/agents/:id` — Delete agent
- `POST /api/agents/:id/test-connection` — Probe live remote agent endpoint

### Test Cases
- `GET /api/test-cases` — List test cases (supports category and search filters)
- `POST /api/test-cases` — Create test case with expected actions, parameters & policies
- `GET /api/test-cases/:id` — Get test case
- `PUT /api/test-cases/:id` — Update test case
- `DELETE /api/test-cases/:id` — Delete test case
- `POST /api/test-cases/:id/duplicate` — Duplicate test case

### Execution & Runs
- `POST /api/test-cases/:id/runs` — Trigger execution run
- `GET /api/runs` — List run history
- `GET /api/runs/:id` — Get full run result (verdict, score, metrics, failure analysis, timeline)
- `GET /api/runs/:id/events` — Chronological execution event log
- `GET /api/runs/:id/evaluation` — Standalone evaluation record

### Dashboard & Analytics
- `GET /api/dashboard` — Live aggregated metrics, agent performance, pass/fail trends, common failures

### Reports & Exports
- `GET /api/reports` — List generated reports
- `POST /api/reports` — Generate new test suite report
- `GET /api/reports/:id` — Get report details
- `GET /api/reports/:id/export?format=csv` — Download report as CSV
- `GET /api/reports/:id/export?format=html` — View/print report in printable HTML/PDF format
- `GET /api/reports/export/all-csv` — Download all historical execution runs as CSV
