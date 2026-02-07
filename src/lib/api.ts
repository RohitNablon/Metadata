import axios from 'axios'
import { DatabaseConnection, ProfilingOptions, ProfilingJob, MetadataResult } from '../types'

const API_BASE_URL = 'https://nablon-metadata-engine.azurewebsites.net/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const apiClient = {
  // Test database connection
  async testConnection(connection: DatabaseConnection): Promise<{ success: boolean; message: string; tables?: string[] }> {
    const response = await api.post('/connection/test', connection)
    return response.data
  },

  // Get available tables
  async getTables(connection: DatabaseConnection): Promise<string[]> {
    const response = await api.post('/connection/tables', connection)
    return response.data.tables
  },

  // Start profiling job
  async startProfiling(
    connection: DatabaseConnection,
    options: ProfilingOptions
  ): Promise<ProfilingJob> {
    const response = await api.post('/profile/start', { connection, options })
    return response.data
  },

  // Get job status
  async getJobStatus(jobId: string): Promise<ProfilingJob> {
    const response = await api.get(`/profile/status/${jobId}`)
    return response.data
  },

  // Get job result
  async getJobResult(jobId: string): Promise<MetadataResult> {
    const response = await api.get(`/profile/result/${jobId}`)
    return response.data
  },

  // Cancel job
  async cancelJob(jobId: string): Promise<void> {
    await api.post(`/profile/cancel/${jobId}`)
  },

  // Export metadata
  async exportMetadata(jobId: string, format: 'json' | 'yaml'): Promise<Blob> {
    const response = await api.get(`/profile/export/${jobId}`, {
      params: { format },
      responseType: 'blob',
    })
    return response.data
  },

  // Upload database file
  async uploadDatabaseFile(file: File): Promise<{ filename: string; path: string }> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },

  // Get recent jobs
  async getRecentJobs(): Promise<ProfilingJob[]> {
    const response = await api.get('/profile/recent')
    return response.data.jobs
  },
}
