import { Settings, ArrowLeft, Play, AlertCircle } from 'lucide-react'
import { ProfilingOptions } from '../types'
import { useState } from 'react'

interface Props {
  options: ProfilingOptions
  onChange: (options: ProfilingOptions) => void
  availableTables: string[]
  onBack: () => void
  onStart: () => void
  isLoading: boolean
  error?: string
}

export default function ProfilingOptionsForm({
  options,
  onChange,
  availableTables,
  onBack,
  onStart,
  isLoading,
  error,
}: Props) {
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set())

  const handleTableToggle = (table: string) => {
    const newSelected = new Set(selectedTables)
    if (newSelected.has(table)) {
      newSelected.delete(table)
    } else {
      newSelected.add(table)
    }
    setSelectedTables(newSelected)
    onChange({
      ...options,
      tables: newSelected.size > 0 ? Array.from(newSelected) : undefined,
    })
  }

  return (
    <div className="card space-y-6">
      <div className="flex items-center space-x-3 pb-4 border-b border-gray-200 dark:border-gray-700">
        <Settings className="w-6 h-6 text-primary-600" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Profiling Options
        </h2>
      </div>

      <div className="space-y-6">
        {/* Basic Options */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Sample Size
            </label>
            <input
              type="number"
              className="input-field"
              value={options.sample_size}
              onChange={(e) =>
                onChange({ ...options, sample_size: parseInt(e.target.value) })
              }
              min="100"
              max="100000"
              step="1000"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Number of rows to sample per table
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Query Limit
            </label>
            <input
              type="number"
              className="input-field"
              value={options.query_limit}
              onChange={(e) =>
                onChange({ ...options, query_limit: parseInt(e.target.value) })
              }
              min="100"
              max="10000"
              step="100"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Max queries to analyze from log
            </p>
          </div>
        </div>

        {/* Feature Toggles */}
        <div className="space-y-3">
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              checked={options.analyze_queries}
              onChange={(e) =>
                onChange({ ...options, analyze_queries: e.target.checked })
              }
            />
            <div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Analyze Query Logs
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Discover relationships from query history (requires pg_stat_statements)
              </p>
            </div>
          </label>

          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              checked={options.detect_pii}
              onChange={(e) =>
                onChange({ ...options, detect_pii: e.target.checked })
              }
            />
            <div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Detect PII
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Identify personally identifiable information (email, phone, SSN, etc.)
              </p>
            </div>
          </label>

          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
              checked={options.infer_semantic_types}
              onChange={(e) =>
                onChange({
                  ...options,
                  infer_semantic_types: e.target.checked,
                })
              }
            />
            <div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                Infer Semantic Types
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Detect semantic types (URLs, dates, etc.) from data patterns
              </p>
            </div>
          </label>
        </div>


        {/* Table Selection */}
        {availableTables.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Tables to Profile
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg max-h-64 overflow-y-auto p-3">
              <div className="space-y-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                    checked={selectedTables.size === 0}
                    onChange={() => {
                      setSelectedTables(new Set())
                      onChange({ ...options, tables: undefined })
                    }}
                  />
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    All Tables ({availableTables.length})
                  </span>
                </label>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                  {availableTables.map((table) => (
                    <label
                      key={table}
                      className="flex items-center space-x-2 cursor-pointer py-1 hover:bg-gray-50 dark:hover:bg-gray-800 rounded px-2"
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        checked={selectedTables.has(table)}
                        onChange={() => handleTableToggle(table)}
                      />
                      <span className="text-sm text-gray-900 dark:text-white font-mono">
                        {table}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Leave all unchecked to profile all tables
            </p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-center space-x-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
        <button onClick={onBack} className="btn-secondary flex items-center space-x-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          onClick={onStart}
          disabled={isLoading}
          className="btn-primary flex items-center space-x-2"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Starting...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Start Profiling</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
