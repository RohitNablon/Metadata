import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Database, Table as TableIcon, ChevronRight, ChevronDown, FileJson, Code, Copy, Download, ArrowLeft, AlignLeft, FileText } from 'lucide-react';

interface ColumnMetadata {
    name: string;
    original_type: string;
    data_type?: string;
    inferred_type?: string;
    description?: {
        summary?: string;
        business_meaning?: string;
        examples?: string[];
    };
    sample_values?: any[];
    stats?: {
        distinct_count?: number;
        null_percentage?: number;
    };
    is_pii?: boolean;
    pii_type?: string;
    is_primary_key?: boolean;
}

interface TableMetadata {
    table_name: string;
    row_count?: number;
    description?: {
        summary?: string;
        business_purpose?: string;
    };
    columns: ColumnMetadata[];
    relationships?: any[];
}

// Smart example truncation (inspired by M-Schema)
const truncateExamples = (values: any[], dataType: string, maxCount: number = 3): string[] => {
    if (!values || values.length === 0) return [];

    const typeUpper = (dataType || '').toUpperCase();
    const isDateType = ['DATE', 'TIME', 'DATETIME', 'TIMESTAMP', 'TIMESTAMPTZ'].some(t => typeUpper.includes(t));

    // For date/time columns, show only 1 example
    if (isDateType) {
        return values.slice(0, 1).map(v => String(v));
    }

    // Filter out null/empty values
    const filtered = values.filter(v => v != null && v !== '');

    // For long strings (>50 chars), skip examples entirely
    const maxLen = Math.max(...filtered.map(v => String(v).length));
    if (maxLen > 50) return [];

    // For medium strings (>20 chars), show only 1
    if (maxLen > 20) {
        return filtered.slice(0, 1).map(v => String(v).substring(0, 20));
    }

    // Normal case: up to maxCount examples
    return filtered.slice(0, maxCount).map(v => String(v));
};

const MetadataPreviewPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<any>(null);
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [expandedDb, setExpandedDb] = useState(true);
    const [viewMode, setViewMode] = useState<'json' | 'mschema'>('json');  // Default to JSON, removed 'visual'

    useEffect(() => {
        const fetchData = async () => {
            const jobId = location.state?.jobId;
            if (!jobId) {
                navigate('/results');
                return;
            }

            try {
                const response = await fetch(`https://nablon-metadata-engine.azurewebsites.net/api/profile/result/${jobId}`);
                if (!response.ok) throw new Error('Failed to fetch data');
                const result = await response.json();
                setData(result);
                if (result.tables?.length > 0) {
                    setSelectedTable(result.tables[0].table_name);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [location.state, navigate]);

    const selectedTableData = data?.tables?.find((t: any) => t.table_name === selectedTable);

    const getSemanticMetadata = (table: TableMetadata) => {
        // Filter query patterns for this specific table
        const queryPatterns = data?.query_patterns || data?.query_history || [];
        const tableQueries = queryPatterns
            .filter((p: any) => p.tables_used?.includes(table.table_name))
            .slice(0, 3)  // Top 3 queries
            .map((p: any) => ({
                sql: p.sql || p.query,
                description: p.nl_description
            }));

        return {
            table_name: table.table_name,
            business_description: table.description?.summary || table.description?.business_purpose,
            row_count: table.row_count,
            columns: table.columns.map(col => ({
                name: col.name,
                technical_type: col.original_type || col.data_type,
                semantic_type: col.inferred_type || col.original_type || col.data_type,
                description: col.description?.summary || col.description?.business_meaning,
                examples: truncateExamples(col.description?.examples || col.sample_values || [], col.original_type || col.data_type || ''),
                pii_status: col.is_pii ? (col.pii_type || 'Detected') : 'None'
            })),
            relationships: table.relationships?.map((rel: any) => ({
                from_column: rel.from_column,
                to_table: rel.to_table,
                to_column: rel.to_column
            })) || [],
            example_queries: tableQueries
        };
    };

    // Generate AutoMeta LLM-Efficient Format (optimized for Text-to-SQL)
    // Format: Per-table structure with inline relationships and query examples
    // Filters by selectedTable if provided, otherwise shows all
    const toAutoMetaFormat = (filterByTable: string | null = null): string => {
        if (!data) return '';

        let output: string[] = [];
        output.push(`【Database】 ${data.database_id || 'database'}`);
        output.push('');

        // Build query lookup by table (to show relevant queries per table)
        const queryPatterns = data.query_patterns || data.query_history || [];

        // Sort by frequency (descending) to prioritize most common queries
        const sortedPatterns = [...queryPatterns].sort((a, b) => (b.frequency || 0) - (a.frequency || 0));

        const queriesByTable: Record<string, any[]> = {};
        for (const pattern of sortedPatterns) {
            const tablesUsed = pattern.tables_used || [];
            // Extract tables from SQL if not provided
            const sql = pattern.sql || pattern.query || '';
            const sqlUpper = sql.toUpperCase();

            // Find tables this query uses
            for (const table of data.tables || []) {
                const tableName = table.table_name.toUpperCase();
                if (tablesUsed.includes(table.table_name) ||
                    sqlUpper.includes(`FROM ${tableName}`) ||
                    sqlUpper.includes(`FROM "${tableName}"`) ||
                    sqlUpper.includes(`JOIN ${tableName}`) ||
                    sqlUpper.includes(`"${tableName}"`)) {
                    if (!queriesByTable[table.table_name]) {
                        queriesByTable[table.table_name] = [];
                    }
                    if (queriesByTable[table.table_name].length < 3) { // Max 3 queries per table
                        queriesByTable[table.table_name].push(pattern);
                    }
                }
            }
        }

        // Filter tables if filterByTable is specified
        const tablesToShow = filterByTable
            ? (data.tables || []).filter((t: TableMetadata) => t.table_name === filterByTable)
            : (data.tables || []);

        for (const table of tablesToShow) {
            // Table header with description
            let tableHeader = `# ${table.table_name}`;
            if (table.description?.summary) {
                tableHeader += ` - ${table.description.summary}`;
            }
            output.push(tableHeader);

            // Columns section
            output.push('  Columns:');
            for (const col of table.columns || []) {
                const colType = (col.original_type || col.data_type || 'unknown').toUpperCase().split('(')[0];
                let line = `    ${col.name}: ${colType}`;

                // Add description if available
                if (col.description?.summary) {
                    line += ` -- ${col.description.summary}`;
                }

                // Add markers
                const markers: string[] = [];
                if (col.is_primary_key) markers.push('PK');
                if (col.is_foreign_key) markers.push('FK');
                if (col.is_pii) markers.push(`PII:${col.pii_type || 'sensitive'}`);
                if (markers.length > 0) {
                    line += ` [${markers.join(', ')}]`;
                }

                // Add examples with smart truncation
                const examples = truncateExamples(
                    col.description?.examples || col.sample_values || [],
                    col.original_type || col.data_type || '',
                    2 // Reduced to 2 for compactness
                );
                if (examples.length > 0) {
                    line += ` (e.g. ${examples.join(', ')})`;
                }

                output.push(line);
            }

            // Relationships section (per-table)
            const tableRelationships = (table.relationships || []).filter(
                (rel: any) => rel.from_table && rel.to_table
            );
            if (tableRelationships.length > 0) {
                output.push('  Joins:');
                for (const rel of tableRelationships) {
                    output.push(`    ${rel.from_column} → ${rel.to_table}.${rel.to_column}`);
                }
            }

            // Query examples section (per-table)
            const tableQueries = queriesByTable[table.table_name] || [];
            if (tableQueries.length > 0) {
                output.push('  Example Queries:');
                for (const q of tableQueries) {
                    const sql = (q.sql || q.query || '').replace(/\s+/g, ' ').substring(0, 100);
                    if (q.nl_description) {
                        output.push(`    -- ${q.nl_description}`);
                    }
                    output.push(`    ${sql}${sql.length >= 100 ? '...' : ''}`);
                }
            }

            output.push(''); // Empty line between tables
        }

        return output.join('\n');
    };

    const handleCopyJson = () => {
        if (selectedTableData) {
            const metadata = getSemanticMetadata(selectedTableData);
            navigator.clipboard.writeText(JSON.stringify(metadata, null, 2));
            alert('JSON copied to clipboard!');
        }
    };

    const handleCopySchema = () => {
        const schema = toAutoMetaFormat(selectedTable);  // Filter by selected table
        navigator.clipboard.writeText(schema);
        alert('LLM Format copied to clipboard!');
    };

    const handleDownloadSchema = () => {
        const schema = toAutoMetaFormat(null);  // Export ALL tables (no filter)
        const blob = new Blob([schema], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${data?.database_id || 'database'}_llm_format.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-full text-slate-400">
                Loading preview...
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-120px)] flex flex-col gap-4">
            {/* Header */}
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/ai-descriptions', { state: location.state })}
                        className="p-2 rounded-full hover:bg-cosmic-800/50 text-slate-400 hover:text-white transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400 flex items-center gap-2">
                            <FileJson className="w-6 h-6 text-blue-400" />
                            Semantic Metadata Preview
                        </h1>
                        <p className="text-slate-400 text-sm mt-1">
                            Preview the final unified metadata structure before export.
                        </p>
                    </div>
                </div>

                <div className="flex bg-cosmic-900/50 p-1 rounded-lg border border-cosmic-700/50">
                    <button
                        onClick={() => setViewMode('json')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'json'
                            ? 'bg-blue-500/20 text-blue-300 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            <Code className="w-4 h-4" />
                            JSON
                        </div>
                    </button>
                    <button
                        onClick={() => setViewMode('mschema')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${viewMode === 'mschema'
                            ? 'bg-green-500/20 text-green-300 shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            LLM Format
                        </div>
                    </button>
                </div>
            </header>

            <div className="flex-1 flex gap-6 min-h-0">
                {/* Sidebar Explorer */}
                <div className="w-72 flex-shrink-0 glass-panel rounded-xl overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-cosmic-700/50 bg-cosmic-900/50">
                        <h3 className="font-semibold text-slate-200 text-sm uppercase tracking-wider">Database Explorer</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                        <div
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-cosmic-800/50 cursor-pointer transition-colors"
                            onClick={() => setExpandedDb(!expandedDb)}
                        >
                            {expandedDb ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                            <Database className="w-4 h-4 text-blue-500" />
                            <span className="font-medium text-slate-200 truncate">{data?.database_id || 'Database'}</span>
                        </div>

                        {expandedDb && (
                            <div className="ml-4 mt-1 space-y-1">
                                {data?.tables?.map((table: any) => (
                                    <div
                                        key={table.table_name}
                                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${selectedTable === table.table_name
                                            ? 'bg-blue-500/20 border border-blue-500/40'
                                            : 'hover:bg-cosmic-800/50'
                                            }`}
                                        onClick={() => setSelectedTable(table.table_name)}
                                    >
                                        <TableIcon className={`w-4 h-4 ${selectedTable === table.table_name ? 'text-blue-400' : 'text-slate-500'}`} />
                                        <span className={`text-sm truncate ${selectedTable === table.table_name ? 'text-blue-300' : 'text-slate-400'}`}>
                                            {table.table_name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 glass-panel rounded-xl overflow-hidden flex flex-col min-w-0 bg-cosmic-950/30">
                    {selectedTableData ? (
                        <>
                            {viewMode === 'json' ? (
                                <div className="flex-1 flex flex-col min-h-0">
                                    <div className="flex items-center justify-between px-6 py-3 border-b border-cosmic-700/50 bg-cosmic-900/30">
                                        <span className="text-xs font-mono text-slate-500">semantic_metadata_v1.json</span>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleCopyJson}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-cosmic-800 text-xs text-slate-400 hover:text-white transition-colors"
                                            >
                                                <Copy className="w-3.5 h-3.5" />
                                                Copy
                                            </button>
                                            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-blue-500/20 text-xs text-blue-400 hover:text-blue-300 transition-colors">
                                                <Download className="w-3.5 h-3.5" />
                                                Export
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex-1 overflow-auto p-4 bg-cosmic-950 custom-scrollbar">
                                        <pre className="font-mono text-sm text-blue-100/90 leading-relaxed">
                                            {JSON.stringify(getSemanticMetadata(selectedTableData), null, 2)}
                                        </pre>
                                    </div>
                                </div>
                            ) : (
                                /* AutoMeta Schema View */
                                <div className="flex-1 flex flex-col min-h-0">
                                    <div className="flex items-center justify-between px-6 py-3 border-b border-cosmic-700/50 bg-green-900/20">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs font-mono text-green-400">{data?.database_id || 'database'}_autometa_schema.txt</span>
                                            <span className="px-2 py-0.5 bg-green-500/20 text-green-300 rounded text-[10px] uppercase tracking-wider">Text-to-SQL Ready</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={handleCopySchema}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-cosmic-800 text-xs text-slate-400 hover:text-white transition-colors"
                                            >
                                                <Copy className="w-3.5 h-3.5" />
                                                Copy
                                            </button>
                                            <button
                                                onClick={handleDownloadSchema}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-green-500/20 text-xs text-green-400 hover:text-green-300 transition-colors"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                Download
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex-1 overflow-auto p-4 bg-cosmic-950 custom-scrollbar">
                                        <pre className="font-mono text-sm text-green-100/90 leading-relaxed whitespace-pre-wrap">
                                            {toAutoMetaFormat(selectedTable)}  {/* Filter by selected table */}
                                        </pre>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-slate-500">
                            <div className="text-center">
                                <AlignLeft className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                <p>Select a table to preview its semantic metadata</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};

export default MetadataPreviewPage;
