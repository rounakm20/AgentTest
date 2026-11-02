import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import ProtectedRoute from './components/layout/ProtectedRoute.jsx'
import AppLayout from './components/layout/AppLayout.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Agents from './pages/Agents.jsx'
import AgentForm from './pages/AgentForm.jsx'
import TestCases from './pages/TestCases.jsx'
import TestCaseForm from './pages/TestCaseForm.jsx'
import TestRun from './pages/TestRun.jsx'
import Results from './pages/Results.jsx'
import TestResult from './pages/TestResult.jsx'
import Reports from './pages/Reports.jsx'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public auth routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected application routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="agents" element={<Agents />} />
            <Route path="agents/new" element={<AgentForm />} />
            <Route path="test-cases" element={<TestCases />} />
            <Route path="test-cases/new" element={<TestCaseForm />} />
            <Route path="run" element={<TestRun />} />
            <Route path="results" element={<Results />} />
            <Route path="results/:runId" element={<TestResult />} />
            <Route path="reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
