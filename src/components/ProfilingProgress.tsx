import { useEffect, useState } from 'react'
import { Loader2, CheckCircle, XCircle, Database, X } from 'lucide-react'
import { apiClient } from '../lib/api'
import { ProfilingJob, MetadataResult } from '../types'
import { useQuery } from '@tanstack/react-query'

interface Props {
  jobId: string
  onComplete: (result: MetadataResult) => void
  onCancel: () => void
}

export default function ProfilingProgress({ jobId, onComplete, onCancel }: Props) {
  const [status, setStatus] = useState<'running' | 'completed' | 'failed' | 'cancelled'>('running')

  // Poll job status every 2 seconds
  const { data: job } = useQuery({
    queryKey: ['job-status', jobId],
    queryFn: () => apiClient.getJobStatus(jobId),
    refetchInterval: (data) => {
      // Stop polling if completed or failed
      if (data && ['completed', 'failed', 'cancelled'].includes(data.status)) {
        return false
      }
      return 2000 // Poll every 2 seconds
    },
    enabled: !!jobId,
  })

  useEffect(() => {
    if (job) {
      setStatus(job.status as any)

      // If completed, fetch result and notify parent
      if (job.status === 'completed') {
        apiClient.getJobResult(jobId).then((result) => {
          onComplete(result)
        })
      }
    }
  }, [job, jobId, onComplete])

  const getStatusIcon = () => {
    switch (status) {
      case 'running':
        return <Loader2 className="w-12 h-12 text-primary-600 animate-spin" />
      case 'completed':
        return <CheckCircle className="w-12 h-12 text-green-600" />
      case 'failed':
        return <XCircle className="w-12 h-12 text-red-600" />
      case 'cancelled':
        return <XCircle className="w-12 h-12 text-yellow-600" />
      default:
        return <Loader2 className="w-12 h-12 text-gray-400 animate-spin" />
    }
  }

  const getStatusColor = () => {
    switch (status) {
      case 'running':
        return 'bg-primary-600'
      case 'completed':
        return 'bg-green-600'
      case 'failed':
        return 'bg-red-600'
      case 'cancelled':
        return 'bg-yellow-600'
      default:
        return 'bg-gray-400'
    }
  }

  const progress = job?.progress || 0

  return (
    <div className="card space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <Database className="w-6 h-6 text-primary-600" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Profiling in Progress
          </h2>
        </div>

        {status === 'running' && (
          <button
            onClick={onCancel}
            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 flex items-center space-x-2"
          >
            <X className="w-4 h-4" />
            <span className="text-sm font-medium">Cancel</span>
          </button>
        )}
      </div>

      {/* Status Icon */}
      <div className="flex flex-col items-center space-y-4 py-8">
        {getStatusIcon()}

        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {status === 'running' && 'Analyzing your database...'}
            {status === 'completed' && 'Profiling Complete!'}
            {status === 'failed' && 'Profiling Failed'}
            {status === 'cancelled' && 'Profiling Cancelled'}
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            {job?.message || 'Initializing...'}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-300">Progress</span>
          <span className="font-medium text-gray-900 dark:text-white">
            {progress}%
          </span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full ${getStatusColor()} transition-all duration-500 ease-out`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm p-2 rounded bg-gray-50 dark:bg-gray-900">
          <span className="text-gray-700 dark:text-gray-300">
            1. Connecting to database
          </span>
          {progress >= 10 ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : (
            <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 rounded-full" />
          )}
        </div>

        <div className="flex items-center justify-between text-sm p-2 rounded bg-gray-50 dark:bg-gray-900">
          <span className="text-gray-700 dark:text-gray-300">
            2. Profiling schema
          </span>
          {progress >= 60 ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : progress >= 20 ? (
            <Loader2 className="w-4 h-4 text-primary-600 animate-spin" />
          ) : (
            <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 rounded-full" />
          )}
        </div>

        <div className="flex items-center justify-between text-sm p-2 rounded bg-gray-50 dark:bg-gray-900">
          <span className="text-gray-700 dark:text-gray-300">
            3. Analyzing relationships
          </span>
          {progress >= 90 ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : progress >= 60 ? (
            <Loader2 className="w-4 h-4 text-primary-600 animate-spin" />
          ) : (
            <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 rounded-full" />
          )}
        </div>

        <div className="flex items-center justify-between text-sm p-2 rounded bg-gray-50 dark:bg-gray-900">
          <span className="text-gray-700 dark:text-gray-300">
            4. Finalizing results
          </span>
          {progress >= 100 ? (
            <CheckCircle className="w-4 h-4 text-green-600" />
          ) : progress >= 90 ? (
            <Loader2 className="w-4 h-4 text-primary-600 animate-spin" />
          ) : (
            <div className="w-4 h-4 border-2 border-gray-300 dark:border-gray-600 rounded-full" />
          )}
        </div>
      </div>

      {/* Error Message */}
      {status === 'failed' && job?.error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-start space-x-2">
            <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-red-800 dark:text-red-200">
                Error Details
              </h4>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {job.error}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Completion Info */}
      {status === 'completed' && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-start space-x-2">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-green-800 dark:text-green-200">
                Profiling Completed Successfully
              </h4>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                Redirecting to results...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
