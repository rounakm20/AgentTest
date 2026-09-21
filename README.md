# AgentTest: frontend prototype

AI Agent Testing & Evaluation Platform. Frontend only, mock data, no backend.

**Stack:** React 19, Vite, Tailwind CSS v4, React Router.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Workflow to try

1. **Agents → Add agent**: fill in the connection details, click *Test connection*, add tools, save.
2. **Test cases → Create test case**: pick the agent, a category, expected actions and policy rules, save.
3. **Run test**: select a test case, click *Run test* and watch the timeline build up.
4. **View result**: verdict, four evaluation scores, expected vs actual, failure reason, full timeline.

Data lives in memory. Created agents, test cases and runs are lost on a full page reload.

## Mock outcome rule

The mock runner (`src/services/mockRunner.js`) decides pass or fail from the category:
**Policy Violation** and **Adversarial** test cases fail, everything else passes.
The seeded history on the dashboard has a fixed mix of both.

## Structure

```
src/
  pages/            One file per screen (Dashboard, Agents, AgentForm, TestCases,
                    TestCaseForm, TestRun, Results, TestResult)
  components/
    layout/         AppLayout, Sidebar
    ui/             Button, Badge, DataTable, FormControls, TagInput, Timeline, ...
    agents/         AgentCard
    testcases/      ActionChips, TestCaseSummary
    runs/           FlowOutline, MetricList, ExpectedVsActual
  services/
    api.js          The only layer pages call. Async, one function per endpoint.
    mockStore.js    In-memory data (delete when a real DB exists)
    mockRunner.js   Fake execution + evaluation (replace with the real engine)
  data/             Seed data and constants
  hooks/            useFetch, useFlash
  utils/            Formatting helpers
```

## Connecting an Express backend later

Pages never touch mock data directly. They call functions in `src/services/api.js`,
which are async and already shaped like REST calls. Keep the signatures and replace
each body with `fetch`. The suggested endpoint mapping is at the top of that file:

| Function | Endpoint |
| --- | --- |
| `getDashboardSummary` | `GET /api/dashboard` |
| `getAgents` / `createAgent` | `GET` / `POST /api/agents` |
| `testAgentConnection` | `POST /api/agents/test-connection` |
| `getTestCases` / `createTestCase` | `GET` / `POST /api/test-cases` |
| `runTest` | `POST /api/test-cases/:id/runs` |
| `getRuns` / `getRun` | `GET /api/runs`, `GET /api/runs/:id` |

Response shapes to match are visible in `mockRunner.js` (a run object) and the
`decorate*` helpers in `api.js` (joined fields such as `agentName`, `toolCount`,
`status`). Add a Vite dev proxy (`server.proxy['/api']`) to reach Express during development.
