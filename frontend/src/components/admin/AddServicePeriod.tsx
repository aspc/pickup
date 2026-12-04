'use client'

import { useState } from 'react'

interface AddServicePeriodModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function AddServicePeriodModal({
  isOpen,
  onClose,
  onSuccess,
}: AddServicePeriodModalProps) {
  const currentYear = new Date().getFullYear()

  const [name, setName] = useState('')
  const [year, setYear] = useState(currentYear)

  const [outbound, setOutbound] = useState(false)
  const [inbound, setInbound] = useState(false)

  const [coverageStart, setCoverageStart] = useState('')
  const [coverageEnd, setCoverageEnd] = useState('')

  const [deadline, setDeadline] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setError(null)

    if (year < currentYear) {
      setError(`Year must be ${currentYear} or later.`)
      return
    }

    if (!outbound && !inbound) {
      setError('At least one direction must be selected.')
      return
    }

    if (coverageStart > coverageEnd) {
      setError('Coverage start must be before coverage end.')
      return
    }

    try {
      setSaving(true)

      const response = await fetch('/api/admin/add-service-period', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          year,
          outbound,
          inbound,
          coverage_start: coverageStart,
          coverage_end: coverageEnd,
          deadline,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message ?? 'Failed to create service period')
      }

      setSuccessMessage(
        `"${name}" was successfully created as a new service period.`,
      )

      setTimeout(() => {
        onSuccess?.()
      }, 1000)

      setName('')
      setYear(currentYear)
      setOutbound(false)
      setInbound(false)
      setCoverageStart('')
      setCoverageEnd('')
      setDeadline('')

      //onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error')
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-xl rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Add Service Periods</h2>

          <button
            type="button"
            onClick={onClose}
            className="text-navy-700 hover:text-navy-900"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Name</label>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border px-3 py-2"
              placeholder="Thanksgiving Break"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Year</label>

            <input
              type="number"
              min={currentYear}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="w-full rounded border px-3 py-2"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">Directions</label>

            <div className="flex gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={outbound}
                  onChange={(e) => setOutbound(e.target.checked)}
                />
                Outbound
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={inbound}
                  onChange={(e) => setInbound(e.target.checked)}
                />
                Inbound
              </label>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Coverage Start
              </label>

              <input
                type="date"
                value={coverageStart}
                onChange={(e) => setCoverageStart(e.target.value)}
                className="w-full rounded border px-3 py-2"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Coverage End
              </label>

              <input
                type="date"
                value={coverageEnd}
                onChange={(e) => setCoverageEnd(e.target.value)}
                className="w-full rounded border px-3 py-2"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Deadline</label>

            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded border px-3 py-2"
              required
            />
          </div>

          {error && (
            <div className="bg rounded p-3 text-sm text-danger">{error}</div>
          )}

          {successMessage && (
            <div className="bg rounded-md border p-3 text-navy">
              {successMessage}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded border px-4 py-2"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-navy px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Creating...' : 'Create Service Period'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
