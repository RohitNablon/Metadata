export interface DatabaseConnection {
  connection_string?: string
  host?: string
  port?: number
  database?: string
  username?: string
  password?: string
  database_type: 'postgresql' | 'sqlite' | 'mysql'
  schema?: string
}

export interface ProfilingOptions {
  sample_size: number
  analyze_queries: boolean
  query_limit: number
  detect_pii: boolean
  infer_semantic_types: boolean
  tables?: string[]
  exclude_tables?: string[]
}

export interface ColumnProfile {
  null_count: number
  null_percentage: number
  distinct_count: number
  min_value?: any
  max_value?: any
  avg_value?: number
  top_values: Array<{
    value: string
    count: number
    is_default: boolean
  }>
  pattern_regex?: string
}

export interface ColumnMetadata {
  column_id: string
  name: string
  data_type: string
  inferred_type?: string
  is_nullable: boolean
  is_primary_key: boolean
  is_foreign_key: boolean
  profile?: ColumnProfile
  description?: {
    summary?: string
    business_meaning?: string
    examples?: string[]
  }
  is_pii: boolean
  pii_type?: string
}

export interface Relationship {
  from_table: string
  from_column: string
  to_table: string
  to_column: string
  relationship_type: 'foreign_key' | 'discovered'
  confidence: number
  source: 'schema' | 'query_log' | 'inference'
}

export interface TableMetadata {
  table_id: string
  table_name: string
  schema_name?: string
  table_type: string
  row_count: number
  size_bytes?: number
  columns: ColumnMetadata[]
  relationships: Relationship[]
  description?: {
    summary?: string
    business_purpose?: string
  }
}

export interface QueryPattern {
  pattern_type: 'select' | 'join' | 'aggregation' | 'subquery' | 'window'
  tables_involved: string[]
  columns_involved: string[]
  frequency: number
  example_query?: string
}

export interface MetadataResult {
  database_id: string
  database_type?: string
  version: string
  generated_at: string
  tables: TableMetadata[]
  query_patterns: QueryPattern[]
  summary: {
    total_tables: number
    total_columns: number
    total_rows: number
    total_relationships: number
    discovered_relationships: number
    pii_columns: number
  }
}

export interface ProfilingJob {
  job_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress: number
  message: string
  result?: MetadataResult
  error?: string
  started_at: string
  completed_at?: string
}
