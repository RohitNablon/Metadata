import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Database, Table as TableIcon, ChevronRight, ChevronDown, Sparkles, Edit3, Save, X, Check, AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';

interface ColumnDescription {
    name: string;
    data_type: string;
    description?: {
        summary?: string;
        business_meaning?: string;
        examples?: string[];
    };
    is_pii?: boolean;
}

interface TableData {
    table_name: string;
    description?: {
        summary?: string;
        business_purpose?: string;
    };
    columns: ColumnDescription[];
}

const AIDescriptionsPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [tables, setTables] = useState<TableData[]>([]);
    const [databaseName, setDatabaseName] = useState('');
    const [selectedTable, setSelectedTable] = useState<string | null>(null);
    const [expandedDb, setExpandedDb] = useState(true);

    // Edit states
    const [editingTableDesc, setEditingTableDesc] = useState(false);
    const [editingColumn, setEditingColumn] = useState<string | null>(null);
    const [editBuffer, setEditBuffer] = useState('');

    // Fetch data on mount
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
                const data = await response.json();

                setDatabaseName(data.database_id || 'Database');
                setTables(data.tables || []);

                // Auto-select first table
                if (data.tables?.length > 0) {
                    setSelectedTable(data.tables[0].table_name);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [location.state, navigate]);

    const selectedTableData = tables.find(t => t.table_name === selectedTable);

    const handleSaveTableDesc = () => {
        if (!selectedTable) return;
        setTables(prev => prev.map(t =>
            t.table_name === selectedTable
                ? { ...t, description: { ...t.description, summary: editBuffer } }
                : t
        ));
        setEditingTableDesc(false);
    };

    const handleSaveColumnDesc = (columnName: string) => {
        if (!selectedTable) return;
        setTables(prev => prev.map(t =>
            t.table_name === selectedTable
                ? {
                    ...t,
                    columns: t.columns.map(c =>
                        c.name === columnName
                            ? { ...c, description: { ...c.description, summary: editBuffer } }
                            : c
                    )
                }
                : t
        ));
        setEditingColumn(null);
    };

    const handleApprove = async () => {
        // In a real app, this would save to the backend first
        const jobId = location.state?.jobId;
        navigate('/preview', { state: { jobId } });
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 text-accent-500 animate-spin" />
                    <p className="text-slate-400">Loading AI-generated descriptions...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-120px)] flex flex-col gap-4">
            {/* Header */}
            <header className="flex items-center justify-between">
                <div>
                    <button
                        onClick={() => navigate('/llm-generation', { state: { jobId: location.state?.jobId } })}
                        className="group flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-4 text-sm font-medium"
                    >
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        Back to Configuration
                    </button>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-accent-400 flex items-center gap-2">
                        <Sparkles className="w-6 h-6 text-purple-400" />
                        Review AI Generated Descriptions
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">
                        Review, edit, and approve AI-generated metadata for your database.
                    </p>
                </div>
                <button
                    onClick={handleApprove}
                    className="btn-primary flex items-center gap-2 px-6 py-3"
                >
                    <Check className="w-5 h-5" />
                    Approve & Preview
                    <ChevronRight className="w-4 h-4 ml-1 opacity-70" />
                </button>
            </header>

            {/* Warning Banner */}
            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                    <p className="text-yellow-200 font-medium">AI-Generated Content Disclaimer</p>
                    <p className="text-yellow-200/70 mt-1">
                        These descriptions were generated based on column names, data types, and sample values.
                        If your column names are cryptic or abbreviated, the meanings may not be accurate.
                        Please review each description before approving.
                    </p>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex gap-6 min-h-0">
                {/* Left Sidebar - Table Explorer */}
                <div className="w-72 flex-shrink-0 glass-panel rounded-xl overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-cosmic-700/50 bg-cosmic-900/50">
                        <h3 className="font-semibold text-slate-200 text-sm uppercase tracking-wider">Database Explorer</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                        {/* Database Node */}
                        <div
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-cosmic-800/50 cursor-pointer transition-colors"
                            onClick={() => setExpandedDb(!expandedDb)}
                        >
                            {expandedDb ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                            <Database className="w-4 h-4 text-accent-500" />
                            <span className="font-medium text-slate-200 truncate">{databaseName}</span>
                        </div>

                        {/* Tables */}
                        {expandedDb && (
                            <div className="ml-4 mt-1 space-y-1">
                                {tables.map(table => (
                                    <div
                                        key={table.table_name}
                                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${selectedTable === table.table_name
                                            ? 'bg-accent-500/20 border border-accent-500/40'
                                            : 'hover:bg-cosmic-800/50'
                                            }`}
                                        onClick={() => setSelectedTable(table.table_name)}
                                    >
                                        <TableIcon className={`w-4 h-4 ${selectedTable === table.table_name ? 'text-accent-400' : 'text-slate-500'}`} />
                                        <span className={`text-sm truncate ${selectedTable === table.table_name ? 'text-accent-300' : 'text-slate-400'}`}>
                                            {table.table_name}
                                        </span>
                                        {table.columns?.some(c => c.description?.summary) && (
                                            <Sparkles className="w-3 h-3 text-purple-400 ml-auto" />
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Content - Table Details */}
                <div className="flex-1 glass-panel rounded-xl overflow-hidden flex flex-col min-w-0">
                    {selectedTableData ? (
                        <>
                            {/* Table Header */}
                            <div className="p-6 border-b border-cosmic-700/50 bg-cosmic-900/30">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1 min-w-0">
                                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                            <TableIcon className="w-5 h-5 text-accent-400" />
                                            {selectedTableData.table_name}
                                        </h2>

                                        {/* Table Description */}
                                        <div className="mt-3">
                                            <label className="text-xs text-slate-500 uppercase tracking-wider mb-1 block">Table Description</label>
                                            {editingTableDesc ? (
                                                <div className="flex gap-2 mt-1">
                                                    <textarea
                                                        className="input-field flex-1 min-h-[80px]"
                                                        value={editBuffer}
                                                        onChange={(e) => setEditBuffer(e.target.value)}
                                                        placeholder="Enter table description..."
                                                    />
                                                    <div className="flex flex-col gap-1">
                                                        <button onClick={handleSaveTableDesc} className="p-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors">
                                                            <Save className="w-4 h-4" />
                                                        </button>
                                                        <button onClick={() => setEditingTableDesc(false)} className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex items-start gap-2 group">
                                                    <p className="text-slate-300 text-sm flex-1">
                                                        {selectedTableData.description?.summary ||
                                                            selectedTableData.description?.business_purpose ||
                                                            <span className="text-slate-500 italic">No description yet</span>}
                                                    </p>
                                                    <button
                                                        onClick={() => {
                                                            setEditBuffer(selectedTableData.description?.summary || '');
                                                            setEditingTableDesc(true);
                                                        }}
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-accent-400 hover:bg-cosmic-800/50 opacity-0 group-hover:opacity-100 transition-all"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Column Descriptions Table */}
                            <div className="flex-1 overflow-auto p-6 custom-scrollbar">
                                <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">
                                    Column Descriptions ({selectedTableData.columns?.length || 0})
                                </h3>

                                <div className="border border-cosmic-700/50 rounded-lg overflow-hidden">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="bg-cosmic-900/50 text-left">
                                                <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider w-48">Column Name</th>
                                                <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">AI Description</th>
                                                <th className="px-4 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider w-24 text-center">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-cosmic-700/30">
                                            {selectedTableData.columns?.map((col) => (
                                                <tr key={col.name} className="hover:bg-cosmic-800/30 transition-colors">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-medium text-slate-200">{col.name}</span>
                                                            {col.is_pii && (
                                                                <span className="px-1.5 py-0.5 bg-red-500/20 text-red-300 rounded text-[10px]">PII</span>
                                                            )}
                                                        </div>
                                                        <span className="text-xs text-slate-500 font-mono">{col.data_type}</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {editingColumn === col.name ? (
                                                            <textarea
                                                                className="input-field w-full min-h-[60px] text-sm"
                                                                value={editBuffer}
                                                                onChange={(e) => setEditBuffer(e.target.value)}
                                                                placeholder="Enter column description..."
                                                            />
                                                        ) : (
                                                            <div>
                                                                <p className="text-sm text-slate-300">
                                                                    {col.description?.summary ||
                                                                        <span className="text-slate-500 italic">No description</span>}
                                                                </p>
                                                                {col.description?.business_meaning && (
                                                                    <p className="text-xs text-slate-500 mt-1 italic">{col.description.business_meaning}</p>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        {editingColumn === col.name ? (
                                                            <div className="flex justify-center gap-1">
                                                                <button
                                                                    onClick={() => handleSaveColumnDesc(col.name)}
                                                                    className="p-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                                                                >
                                                                    <Save className="w-4 h-4" />
                                                                </button>
                                                                <button
                                                                    onClick={() => setEditingColumn(null)}
                                                                    className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                                                                >
                                                                    <X className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={() => {
                                                                    setEditBuffer(col.description?.summary || '');
                                                                    setEditingColumn(col.name);
                                                                }}
                                                                className="p-1.5 rounded-lg text-slate-500 hover:text-accent-400 hover:bg-cosmic-800/50 transition-colors"
                                                            >
                                                                <Edit3 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-slate-500">
                            Select a table from the explorer to view its descriptions
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIDescriptionsPage;
