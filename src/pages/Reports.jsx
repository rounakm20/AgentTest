import { useState } from 'react'
import { FileText, Download, Plus, CheckCircle2 } from 'lucide-react'
import { getReports, createReport, getReportExportUrl, getAllRunsExportUrl } from '../services/api.js'
import { useFetch } from '../hooks/useFetch.js'
import { useFlash } from '../hooks/useFlash.js'
import { formatDateTime } from '../utils/format.js'
import PageHeader from '../components/ui/PageHeader.jsx'
import Button from '../components/ui/Button.jsx'
import Async from '../components/ui/Async.jsx'
import Notice from '../components/ui/Notice.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import DataTable from '../components/ui/DataTable.jsx'
import Badge from '../components/ui/Badge.jsx'
import { Field, Input } from '../components/ui/FormControls.jsx'

export default function Reports() {
  const state = useFetch(getReports)
  const [flash, dismissFlash] = useFlash()
  const [showModal, setShowModal] = useState(false)
  const [title, setTitle] = useState('')
  const [creating, setCreating] = useState(false)

  const handleCreateReport = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setCreating(true)
    try {
      await createReport({ title: title.trim() })
      setShowModal(false)
      setTitle('')
      state.refetch()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to generate report')
    } finally {
      setCreating(false)
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Report Title',
      render: (r) => (
        <div>
          <p className="font-medium text-neutral-900">{r.title}</p>
          <p className="mt-0.5 text-xs text-neutral-500">{r.summary}</p>
        </div>
      ),
    },
    {
      key: 'runsCount',
      header: 'Evaluated Runs',
      className: 'tabular-nums text-neutral-600',
      render: (r) => `${r.runsCount} runs`,
    },
    {
      key: 'passRate',
      header: 'Pass Rate',
      render: (r) => (
        <Badge tone={r.passRate >= 80 ? 'green' : r.passRate >= 50 ? 'yellow' : 'red'}>
          {r.passRate}% pass
        </Badge>
      ),
    },
    {
      key: 'avgScore',
      header: 'Avg Score',
      className: 'tabular-nums font-mono',
      render: (r) => `${r.avgScore}/100`,
    },
    {
      key: 'createdAt',
      header: 'Generated',
      className: 'whitespace-nowrap text-neutral-600',
      render: (r) => formatDateTime(r.createdAt),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          <a
            href={getReportExportUrl(r._id, 'csv')}
            download
            className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Download className="size-3.5" aria-hidden />
            CSV
          </a>
          <a
            href={getReportExportUrl(r._id, 'html')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <FileText className="size-3.5" aria-hidden />
            HTML / Print
          </a>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Reports"
        description="Generate, inspect, and export comprehensive test suite reports for stakeholders."
        actions={
          <div className="flex items-center gap-3">
            <a
              href={getAllRunsExportUrl()}
              download
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <Download className="size-4" aria-hidden />
              Export all runs (CSV)
            </a>
            <Button onClick={() => setShowModal(true)}>
              <Plus className="size-4" aria-hidden />
              Generate report
            </Button>
          </div>
        }
      />

      {flash && <Notice onDismiss={dismissFlash}>{flash}</Notice>}

      <Async state={state}>
        {(reports) =>
          reports.length === 0 ? (
            <EmptyState
              title="No reports generated yet"
              description="Compile test runs into an aggregated testing and safety evaluation report."
              action={
                <Button onClick={() => setShowModal(true)}>
                  <Plus className="size-4" aria-hidden />
                  Generate report
                </Button>
              }
            />
          ) : (
            <DataTable columns={columns} rows={reports} />
          )
        }
      </Async>

      {/* Generate Report Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-neutral-900">Generate Evaluation Report</h3>
            <p className="mt-1 text-sm text-neutral-600">
              Summarizes all recent execution runs, pass/fail rates, and policy compliance records.
            </p>
            <form onSubmit={handleCreateReport} className="mt-5 space-y-4">
              <Field label="Report title" htmlFor="reportTitle" required>
                <Input
                  id="reportTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`AI Agent Test Report — ${new Date().toLocaleDateString()}`}
                  required
                />
              </Field>
              <div className="flex items-center justify-end gap-3 pt-2">
                <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={creating || !title.trim()}>
                  {creating ? 'Compiling...' : 'Generate report'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

