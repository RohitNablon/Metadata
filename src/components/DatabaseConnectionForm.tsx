import { Database, AlertCircle, CheckCircle, Loader2, Upload } from 'lucide-react'
import { DatabaseConnection } from '../types'
import { apiClient } from '../lib/api'
import { useState } from 'react'

interface Props {
  connection: DatabaseConnection
  onChange: (connection: DatabaseConnection) => void
  onTest: () => void
  isLoading: boolean
  error?: string
  success: boolean
}

export default function DatabaseConnectionForm({
  connection,
  onChange,
  onTest,
  isLoading,
  error,
  success,
}: Props) {
  const [isUploading, setIsUploading] = useState(false)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const result = await apiClient.uploadDatabaseFile(file)
      onChange({ ...connection, database: result.path }) // storing filename/path in database field
    } catch (err) {
      console.error('Upload failed:', err)
      // You might want to handle error state closer to the input or globally
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="card space-y-6">
      <div className="flex items-center space-x-3 pb-4 border-b border-gray-200 dark:border-gray-700">
        <Database className="w-6 h-6 text-primary-600" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Database Connection
        </h2>
      </div>

      <div className="space-y-4">
        {/* Database Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Database Type
          </label>
          <select
            className="input-field"
            value={connection.database_type}
            onChange={(e) =>
              onChange({ ...connection, database_type: e.target.value as any })
            }
          >
            <option value="postgresql">PostgreSQL</option>
            <option value="mysql">MySQL</option>
            <option value="sqlite">SQLite</option>
          </select>
        </div>

        {connection.database_type !== 'sqlite' && (
          <>
            {/* Host and Port */}
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Host
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={connection.host || ''}
                  onChange={(e) => onChange({ ...connection, host: e.target.value })}
                  placeholder="localhost"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Port
                </label>
                <input
                  type="number"
                  className="input-field"
                  value={connection.port || ''}
                  onChange={(e) =>
                    onChange({ ...connection, port: parseInt(e.target.value) || undefined })
                  }
                  placeholder="5432"
                />
              </div>
            </div>

            {/* Database Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Database Name
              </label>
              <input
                type="text"
                className="input-field"
                value={connection.database || ''}
                onChange={(e) => onChange({ ...connection, database: e.target.value })}
                placeholder="my_database"
              />
            </div>

            {/* Username and Password */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={connection.username || ''}
                  onChange={(e) => onChange({ ...connection, username: e.target.value })}
                  placeholder="postgres"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  className="input-field"
                  value={connection.password || ''}
                  onChange={(e) => onChange({ ...connection, password: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </div>

            {/* Schema (PostgreSQL only) */}
            {connection.database_type === 'postgresql' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Schema
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={connection.schema || ''}
                  onChange={(e) => onChange({ ...connection, schema: e.target.value })}
                  placeholder="public"
                />
              </div>
            )}
          </>
        )}

        {connection.database_type === 'sqlite' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Database File
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                <label className="flex-1 cursor-pointer">
                  <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    {isUploading ? (
                      <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-gray-400 mb-2" />
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          Click to upload SQLite file
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept=".db,.sqlite,.sqlite3"
                      onChange={handleFileUpload}
                      disabled={isUploading}
                    />
                  </div>
                </label>
              </div>
              <div className="relative">
                <input
                  type="text"
                  className="input-field pl-10"
                  value={connection.database || ''}
                  onChange={(e) => onChange({ ...connection, database: e.target.value })}
                  placeholder="Database path or filename"
                />
                <Database className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Upload a .db, .sqlite, or .sqlite3 file, or enter the path manually.
              </p>
            </div>
          </div>
        )}

        {/* Connection String (Advanced) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Connection String (Optional)
          </label>
          <input
            type="text"
            className="input-field font-mono text-sm"
            value={connection.connection_string || ''}
            onChange={(e) => onChange({ ...connection, connection_string: e.target.value })}
            placeholder="postgresql://user:password@host:port/database"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Leave empty to use individual fields above
          </p>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="flex items-center space-x-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-center space-x-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-300">
            Connection successful! Click "Next" to configure profiling options.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onTest}
          disabled={isLoading}
          className="btn-primary flex items-center space-x-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Testing...</span>
            </>
          ) : (
            <>
              <Database className="w-4 h-4" />
              <span>Test Connection</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
