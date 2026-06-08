'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

// ── Types ─────────────────────────────────────────────────────────────────────
type Tab = 'PENDING' | 'TESTING' | 'VERIFIED' | 'REJECTED'

interface Provider {
  id:               string
  name:             string
  email:            string
  serviceCategory:  string
  experienceDetails: string
  createdAt:        string
  testAssignment:   { id: string; deadline: string; status: string } | null
}

interface StudentResult { id: string; name: string; email: string }

interface TabCounts { PENDING: number; TESTING: number; VERIFIED: number; REJECTED: number }

// ── Inline debounce hook ──────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ── Toast helper ──────────────────────────────────────────────────────────────
function useToast() {
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const show = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])
  return { toast, show }
}

const CATEGORIES = ['All', 'Hair', 'Makeup', 'Braiding', 'Barbering', 'Nails', 'Skincare', 'Massage', 'Other']
const TABS: Tab[] = ['PENDING', 'TESTING', 'VERIFIED', 'REJECTED']
const TAB_LABELS: Record<Tab, string> = { PENDING: 'Pending', TESTING: 'In Testing', VERIFIED: 'Verified', REJECTED: 'Rejected' }
const ITEMS_PER_PAGE = 20

// ── 7 days from now in datetime-local format ──────────────────────────────────
function defaultDeadline(): string {
  const d = new Date(Date.now() + 7 * 86_400_000)
  d.setSeconds(0, 0)
  return d.toISOString().slice(0, 16)
}

function minNow(): string {
  const d = new Date()
  d.setSeconds(0, 0)
  return d.toISOString().slice(0, 16)
}

// ── Table skeleton ────────────────────────────────────────────────────────────
function TableSkeleton() {
  return (
    <tbody>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-sac-green/6">
          {Array.from({ length: 5 }).map((_, j) => (
            <td key={j} className="px-4 py-3">
              <div className="h-3.5 bg-sac-green/8 rounded animate-pulse" style={{ width: `${50 + j * 10}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminProvidersPage() {
  const { toast, show: showToast } = useToast()

  // Table state
  const [activeTab, setActiveTab]         = useState<Tab>('PENDING')
  const [providers, setProviders]         = useState<Provider[]>([])
  const [counts, setCounts]               = useState<TabCounts>({ PENDING: 0, TESTING: 0, VERIFIED: 0, REJECTED: 0 })
  const [total, setTotal]                 = useState(0)
  const [totalPages, setTotalPages]       = useState(1)
  const [currentPage, setCurrentPage]     = useState(1)
  const [loading, setLoading]             = useState(true)
  const [tableError, setTableError]       = useState<string | null>(null)
  const [searchQuery, setSearchQuery]     = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const debouncedSearch = useDebounce(searchQuery, 500)

  // Modal state
  const [modalOpen, setModalOpen]           = useState(false)
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null)
  const [selectedStudents, setSelectedStudents] = useState<StudentResult[]>([])
  const [deadline, setDeadline]             = useState(defaultDeadline())
  const [studentSearch, setStudentSearch]   = useState('')
  const [studentResults, setStudentResults] = useState<StudentResult[]>([])
  const [studentLoading, setStudentLoading] = useState(false)
  const [submitting, setSubmitting]         = useState(false)
  const [modalError, setModalError]         = useState<string | null>(null)
  const debouncedStudentSearch              = useDebounce(studentSearch, 500)
  const searchRef = useRef<HTMLInputElement>(null)

  // ── Fetch providers ─────────────────────────────────────────────────────────
  const fetchProviders = useCallback(async () => {
    setLoading(true)
    setTableError(null)
    try {
      const params = new URLSearchParams({
        status:   activeTab,
        search:   debouncedSearch,
        category: categoryFilter === 'All' ? '' : categoryFilter,
        page:     currentPage.toString(),
        limit:    ITEMS_PER_PAGE.toString(),
      })
      const res  = await fetch(`/api/admin/providers?${params}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to load')
      setProviders(data.providers)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setCounts(data.counts)
    } catch (e) {
      setTableError(e instanceof Error ? e.message : 'Failed to load providers')
    } finally {
      setLoading(false)
    }
  }, [activeTab, debouncedSearch, categoryFilter, currentPage])

  useEffect(() => { fetchProviders() }, [fetchProviders])

  // Reset page on tab/filter change
  useEffect(() => { setCurrentPage(1) }, [activeTab, debouncedSearch, categoryFilter])

  // ── Student search in modal ─────────────────────────────────────────────────
  useEffect(() => {
    if (!modalOpen) return
    if (!debouncedStudentSearch.trim()) { setStudentResults([]); return }
    setStudentLoading(true)
    fetch(`/api/admin/students?search=${encodeURIComponent(debouncedStudentSearch)}`)
      .then(r => r.json())
      .then(d => setStudentResults(d.students ?? []))
      .catch(() => setStudentResults([]))
      .finally(() => setStudentLoading(false))
  }, [debouncedStudentSearch, modalOpen])

  // Focus search input when modal opens
  useEffect(() => {
    if (modalOpen) setTimeout(() => searchRef.current?.focus(), 80)
  }, [modalOpen])

  // ── Modal helpers ───────────────────────────────────────────────────────────
  function openModal(provider: Provider) {
    setSelectedProvider(provider)
    setSelectedStudents([])
    setStudentSearch('')
    setStudentResults([])
    setDeadline(defaultDeadline())
    setModalError(null)
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setSelectedProvider(null)
  }

  function toggleStudent(student: StudentResult) {
    setSelectedStudents(prev => {
      if (prev.find(s => s.id === student.id)) {
        return prev.filter(s => s.id !== student.id)
      }
      if (prev.length >= 5) return prev  // at capacity
      return [...prev, student]
    })
  }

  // ── Submit assign-test ──────────────────────────────────────────────────────
  async function handleAssignTest() {
    if (!selectedProvider) return
    if (selectedStudents.length !== 5) {
      setModalError('Select exactly 5 test clients.')
      return
    }
    setSubmitting(true)
    setModalError(null)
    try {
      const res = await fetch('/api/admin/providers/assign-test', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId:      selectedProvider.id,
          testClientIds:   selectedStudents.map(s => s.id),
          testingDeadline: new Date(deadline).toISOString(),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setModalError(data.error ?? 'Assignment failed. Please try again.'); return }
      showToast('Test assigned successfully')
      closeModal()
      fetchProviders()
    } catch {
      setModalError('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full
                        text-sm font-semibold shadow-lg whitespace-nowrap
                        ${toast.type === 'success' ? 'bg-sac-green text-white' : 'bg-status-error text-white'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Provider Management</h1>
        <p className="text-sm text-text-secondary mt-1">Review applications and assign test clients</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-sac-green/12 mb-5">
        <nav className="-mb-px flex gap-1">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setCurrentPage(1) }}
              className={`py-2.5 px-4 border-b-2 font-medium text-sm transition-colors whitespace-nowrap
                ${activeTab === tab
                  ? 'border-sac-green text-sac-green'
                  : 'border-transparent text-text-secondary hover:text-text-primary hover:border-sac-green/30'}`}
            >
              {TAB_LABELS[tab]}
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full
                ${activeTab === tab ? 'bg-sac-green/12 text-sac-green' : 'bg-sac-green/6 text-text-secondary'}`}>
                {counts[tab]}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap mb-5">
        <input
          type="text"
          placeholder="Search by name…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="input flex-1 min-w-[180px] max-w-xs"
        />
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="input w-auto min-w-[140px]"
        >
          {CATEGORIES.map(c => (
            <option key={c} value={c === 'All' ? '' : c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden mb-4">
        {tableError ? (
          <div className="p-8 text-center">
            <p className="text-status-error text-sm mb-3">{tableError}</p>
            <button onClick={fetchProviders} className="btn-secondary btn-sm">Retry</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-sac-green/4 border-b border-sac-green/10">
                  <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide">Applicant</th>
                  <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide">Category</th>
                  <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide hidden md:table-cell">Experience</th>
                  <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide">Date Applied</th>
                  {activeTab === 'PENDING' && (
                    <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide">Action</th>
                  )}
                  {activeTab === 'TESTING' && (
                    <th className="text-left px-4 py-3 font-semibold text-text-secondary text-xs uppercase tracking-wide">Deadline</th>
                  )}
                </tr>
              </thead>

              {loading ? <TableSkeleton /> : (
                <tbody className="divide-y divide-sac-green/6">
                  {providers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-16 text-center">
                        <div className="w-12 h-12 rounded-full bg-sac-green/8 flex items-center justify-center mx-auto mb-3">
                          <svg className="w-6 h-6 text-sac-green/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0" />
                          </svg>
                        </div>
                        <p className="text-text-secondary text-sm font-medium">No providers found</p>
                        {(searchQuery || categoryFilter) && (
                          <button
                            onClick={() => { setSearchQuery(''); setCategoryFilter('') }}
                            className="text-xs text-sac-green hover:underline mt-1"
                          >
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : providers.map(p => (
                    <tr key={p.id} className="hover:bg-sac-green/3 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text-primary">{p.name}</p>
                        <p className="text-xs text-text-secondary">{p.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge badge-green capitalize">{p.serviceCategory}</span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell max-w-[200px]">
                        <p className="text-text-secondary truncate text-xs" title={p.experienceDetails}>
                          {p.experienceDetails
                            ? p.experienceDetails.length > 80
                              ? p.experienceDetails.slice(0, 80) + '…'
                              : p.experienceDetails
                            : '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-text-secondary text-xs whitespace-nowrap">
                        {new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      {activeTab === 'PENDING' && (
                        <td className="px-4 py-3">
                          <button
                            onClick={() => openModal(p)}
                            className="btn-primary btn-sm text-xs"
                          >
                            Assign Test
                          </button>
                        </td>
                      )}
                      {activeTab === 'TESTING' && (
                        <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                          {p.testAssignment
                            ? new Date(p.testAssignment.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                            : '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-sac-green/8">
            <p className="text-xs text-text-secondary">
              Page {currentPage} of {totalPages} · {total} total
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn-secondary btn-sm text-xs disabled:opacity-40"
              >
                ← Previous
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="btn-secondary btn-sm text-xs disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Assign Test Modal */}
      {modalOpen && selectedProvider && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(4,57,39,0.35)', backdropFilter: 'blur(4px)' }}
          onClick={e => { if (e.target === e.currentTarget) closeModal() }}
        >
          <div className="glass-panel w-full max-w-lg rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-sac-green/10 shrink-0">
              <div>
                <h2 className="font-bold text-text-primary text-base">Assign Test</h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  For: <span className="font-semibold text-text-primary">{selectedProvider.name}</span>
                  {' · '}{selectedProvider.serviceCategory}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full hover:bg-sac-green/8 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <div className="px-5 py-4 overflow-y-auto flex-1 space-y-4">

              {/* Selected students tags */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
                    Test clients
                  </p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                    ${selectedStudents.length === 5 ? 'bg-status-success/10 text-status-success' : 'bg-sac-green/8 text-sac-green'}`}>
                    {selectedStudents.length}/5 selected
                  </span>
                </div>

                {selectedStudents.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {selectedStudents.map(s => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 bg-sac-green/8 text-sac-green
                                   text-xs font-medium px-2.5 py-1 rounded-full"
                      >
                        {s.name}
                        <button
                          onClick={() => toggleStudent(s)}
                          className="hover:text-status-error transition-colors"
                          aria-label={`Remove ${s.name}`}
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Student search input */}
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="Search students by name or email…"
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    className="input pl-9 text-sm"
                  />
                </div>

                {/* Student search results */}
                {(studentLoading || studentResults.length > 0) && (
                  <div className="mt-2 border border-sac-green/12 rounded-xl overflow-hidden">
                    {studentLoading ? (
                      <div className="p-4 space-y-2">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="h-10 bg-sac-green/6 rounded animate-pulse" />
                        ))}
                      </div>
                    ) : studentResults.length === 0 ? (
                      <p className="p-3 text-xs text-text-secondary text-center">No students found</p>
                    ) : (
                      <div className="divide-y divide-sac-green/6 max-h-44 overflow-y-auto">
                        {studentResults.map(s => {
                          const isSelected = selectedStudents.some(sel => sel.id === s.id)
                          const atCapacity = selectedStudents.length >= 5 && !isSelected
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors
                                ${isSelected ? 'bg-sac-green/6' : 'hover:bg-sac-green/3'}
                                ${atCapacity ? 'opacity-40 cursor-not-allowed' : ''}`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={atCapacity}
                                onChange={() => toggleStudent(s)}
                                className="w-4 h-4 accent-sac-green shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-text-primary truncate">{s.name}</p>
                                <p className="text-xs text-text-secondary truncate">{s.email}</p>
                              </div>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Deadline picker */}
              <div>
                <label className="label text-xs mb-1.5 block">
                  Testing deadline
                  <span className="text-text-secondary font-normal ml-1">(default: 7 days)</span>
                </label>
                <input
                  type="datetime-local"
                  value={deadline}
                  min={minNow()}
                  onChange={e => setDeadline(e.target.value)}
                  className="input"
                />
              </div>

              {modalError && (
                <div className="rounded-xl bg-status-error/8 border border-status-error/20 px-4 py-3">
                  <p className="text-sm text-status-error">{modalError}</p>
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="px-5 py-4 border-t border-sac-green/10 flex gap-3 shrink-0">
              <button onClick={closeModal} className="btn-secondary flex-1 text-sm">
                Cancel
              </button>
              <button
                onClick={handleAssignTest}
                disabled={submitting || selectedStudents.length !== 5}
                className="btn-primary flex-1 text-sm flex items-center justify-center gap-2
                           disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    Assigning…
                  </>
                ) : 'Assign Test'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
