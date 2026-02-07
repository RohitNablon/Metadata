import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Database, Sparkles, CheckSquare, ChevronRight, ChevronDown, ArrowLeft } from 'lucide-react';

interface Column {
  column_name: string;
  data_type: string;
  is_pii?: boolean;
}

interface Table {
  table_name: string;
  columns: Column[];
}

const LLMGenerationPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'done'>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(new Set());
  const [model, setModel] = useState('gpt-4o-mini');
  const [customModel, setCustomModel] = useState('');
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());

  // Fetch job results on mount
  useEffect(() => {
    const fetchJobData = async () => {
      const jobId = location.state?.jobId;
      if (!jobId) {
        setLogs(prev => [...prev, "Error: No Job ID found. Please run Profiler first."]);
        return;
      }

      setStatus('loading');
      try {
        const response = await fetch(`https://nablon-metadata-engine.azurewebsites.net/api/profile/result/${jobId}`);
        if (!response.ok) throw new Error("Failed to fetch job data");
        const data = await response.json();

        // Transform metadata into tables structure
        const tableList: Table[] = data.tables.map((t: any) => ({
          table_name: t.table_name,
          columns: t.columns.map((c: any) => ({
            column_name: c.name,
            data_type: c.data_type,
            is_pii: c.is_pii
          }))
        }));

        setTables(tableList);
        setExpandedTables(new Set(tableList.map(t => t.table_name))); // Expand all by default

        // Auto-select interesting columns (Optional smart default)
        const initialSelection = new Set<string>();
        tableList.forEach(t => {
          t.columns.forEach(c => {
            // Pre-select if PII or just select first 3 for demo? 
            // Let's keep it empty or select all for user choice.
            // Let's select ALL by default as that's easiest for user.
            initialSelection.add(`${t.table_name}.${c.column_name}`);
          });
        });
        setSelectedColumns(initialSelection);

        setStatus('idle');
      } catch (e: any) {
        setLogs(prev => [...prev, `Error loading data: ${e.message}`]);
      }
    };

    fetchJobData();
  }, [location.state]);

  const toggleColumn = (tableName: string, colName: string) => {
    const key = `${tableName}.${colName}`;
    const newSet = new Set(selectedColumns);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setSelectedColumns(newSet);
  };

  const toggleTable = (tableName: string) => {
    const table = tables.find(t => t.table_name === tableName);
    if (!table) return;

    const tableColKeys = table.columns.map(c => `${tableName}.${c.column_name}`);
    const allSelected = tableColKeys.every(k => selectedColumns.has(k));

    const newSet = new Set(selectedColumns);
    if (allSelected) {
      tableColKeys.forEach(k => newSet.delete(k));
    } else {
      tableColKeys.forEach(k => newSet.add(k));
    }
    setSelectedColumns(newSet);
  };

  const toggleExpand = (tableName: string) => {
    const newSet = new Set(expandedTables);
    if (newSet.has(tableName)) newSet.delete(tableName);
    else newSet.add(tableName);
    setExpandedTables(newSet);
  };

  const handleGenerate = async () => {
    const jobId = location.state?.jobId;
    if (!jobId) {
      setLogs(prev => [...prev, "Error: No Job ID found. Please run Profiler first."]);
      return;
    }
    if (selectedColumns.size === 0) {
      setLogs(prev => [...prev, "Error: No columns selected."]);
      return;
    }

    setStatus('processing');
    setLogs(prev => [...prev, "Starting LLM Generation Job..."]);

    try {
      const selectedList = Array.from(selectedColumns).map(k => {
        const [t, c] = k.split('.');
        return { table_name: t, column_name: c };
      });

      // Normally we'd send the API key via headers or context, 
      // but for this demo assuming env var or backend handles it, 
      // OR we might need to send it if backend expects it in request body (not best practice but possible).
      // Checking main.py: It uses `get_llm_service` which checks env vars.
      // If user enters key here, we might need a way to pass it.
      // For now, assuming backend is configured or we rely on pre-check.
      // *Correction*: main.py doesn't accept API key in body. It assumes OPENAI_API_KEY is set in env.
      // I will log a warning if it's simulation.

      // Actually, let's proceed calling the endpoint.
      const response = await fetch('https://nablon-metadata-engine.azurewebsites.net/api/llm/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: jobId,
          options: {
            llm_model: model,
            selected_columns: selectedList
          }
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Generation failed");
      }

      const result = await response.json();
      setLogs(prev => [...prev, `Success! Generated ${result.descriptions_generated} descriptions.`]);
      setStatus('done');

      // Navigate to AI Descriptions review page
      setTimeout(() => navigate('/ai-descriptions', { state: { jobId } }), 2000);

    } catch (e: any) {
      setStatus('idle');
      setLogs(prev => [...prev, `Error: ${e.message}`]);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up">
      <header className="flex items-center justify-between">
        <div>
          <button
            onClick={() => navigate('/results', { state: { jobId: location.state?.jobId } })}
            className="group flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-4 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Results
          </button>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 mb-2">
            Semantic Enrichment
          </h1>
          <p className="text-slate-400">
            Select columns to enrich with AI-generated business context and descriptions.
          </p>
        </div>
        <button
          onClick={() => navigate('/ai-descriptions', { state: { jobId: location.state?.jobId } })}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cosmic-800/50 hover:bg-cosmic-700/50 text-slate-300 hover:text-white transition-colors border border-cosmic-700/50"
        >
          Next: Review Descriptions
          <ChevronRight className="w-4 h-4" />
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Configuration Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-panel p-6 rounded-xl space-y-6">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-accent-400" />
              Configuration
            </h3>

            <div className="space-y-4">
              {/* Provider Label */}
              <div>
                <label className="text-sm font-medium text-slate-300 block mb-2">Provider</label>
                <div className="input-field bg-cosmic-800/50 cursor-not-allowed">
                  <span className="text-slate-400">OpenAI</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-300 block mb-2">LLM Model</label>
                <select
                  className="input-field appearance-none"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                >
                  <option value="gpt-4o-mini">GPT-4o Mini (Fast & Cheap)</option>
                  <option value="gpt-4o">GPT-4o (Best Quality)</option>
                  <option value="gpt-4.1">GPT-4.1</option>
                  <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
                  <option value="gpt-5-mini">GPT-5 Mini</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                  <option value="custom">Other (Custom Model)</option>
                </select>
              </div>

              {/* Custom Model Input */}
              {model === 'custom' && (
                <div>
                  <label className="text-sm font-medium text-slate-300 block mb-2">Custom Model Name</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g., gpt-4-turbo-preview"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                  />
                  <p className="text-xs text-slate-500 mt-1">Enter any OpenAI model name</p>
                </div>
              )}

              {/* Generation Options */}
              <div className="pt-4 border-t border-cosmic-700/50">
                <label className="text-sm font-medium text-slate-300 block mb-3">Generation Options</label>

                <div className="space-y-3">
                  <label className="flex items-center justify-between p-3 rounded-lg bg-cosmic-900/30 border border-cosmic-700/50 cursor-pointer hover:border-accent-500/30 transition-colors">
                    <div>
                      <span className="text-sm text-slate-200">Column Descriptions</span>
                      <p className="text-xs text-slate-500 mt-0.5">AI-generated business context for columns</p>
                    </div>
                    <input type="checkbox" defaultChecked disabled className="w-4 h-4 accent-accent-500" />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-lg bg-cosmic-900/30 border border-cosmic-700/50 cursor-pointer hover:border-accent-500/30 transition-colors">
                    <div>
                      <span className="text-sm text-slate-200">Table Descriptions</span>
                      <p className="text-xs text-slate-500 mt-0.5">Business purpose for each table</p>
                    </div>
                    <input type="checkbox" defaultChecked className="w-4 h-4 accent-accent-500" />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-lg bg-purple-900/20 border border-purple-500/30 cursor-pointer hover:border-purple-400/50 transition-colors">
                    <div>
                      <span className="text-sm text-purple-200">SQL-to-Text</span>
                      <p className="text-xs text-purple-400/70 mt-0.5">Convert SQL queries to natural language descriptions using LLM</p>
                    </div>
                    <input type="checkbox" className="w-4 h-4 accent-purple-500" />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-lg bg-cyan-900/20 border border-cyan-500/30 cursor-pointer hover:border-cyan-400/50 transition-colors">
                    <div>
                      <span className="text-sm text-cyan-200">Query History</span>
                      <p className="text-xs text-cyan-400/70 mt-0.5">Extract real queries from pg_stat_statements / query logs</p>
                    </div>
                    <input type="checkbox" className="w-4 h-4 accent-cyan-500" />
                  </label>
                </div>
              </div>

              {/* API Key (disabled - uses env) */}
              <div className="opacity-50 pointer-events-none">
                <label className="text-sm font-medium text-slate-300 block mb-2">OpenAI API Key (Env Configured)</label>
                <input type="password" value="******************" disabled className="input-field" />
              </div>
            </div>

            <div className="pt-4 border-t border-cosmic-700/50">
              <div className="flex justify-between text-sm mb-4">
                <span className="text-slate-400">Selected Columns:</span>
                <span className="text-white font-bold">{selectedColumns.size}</span>
              </div>
              <button
                onClick={handleGenerate}
                disabled={status === 'processing' || selectedColumns.size === 0}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-lg"
              >
                {status === 'processing' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                Generate Descriptions
              </button>
            </div>
          </div>

          {/* Logs Console */}
          <div className="glass-panel p-4 rounded-xl min-h-[200px] flex flex-col">
            <span className="font-mono text-xs text-slate-500 mb-2 uppercase tracking-wider">Activity Log</span>
            <div className="flex-1 font-mono text-xs space-y-1 overflow-y-auto max-h-[200px] text-slate-300">
              {logs.map((log, i) => (
                <div key={i}>{'>'} {log}</div>
              ))}
              {status === 'processing' && <div className="animate-pulse text-accent-400">{'>'} Processing...</div>}
            </div>
          </div>
        </div>

        {/* Table/Column Selector */}
        <div className="lg:col-span-2">
          <div className="glass-panel rounded-xl overflow-hidden flex flex-col h-[700px]">
            <div className="p-4 border-b border-cosmic-700/50 bg-cosmic-900/50 flex justify-between items-center">
              <h3 className="font-semibold text-slate-200">Database Schema</h3>
              <div className="text-xs text-slate-500">
                {tables.length} tables found
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {status === 'loading' ? (
                <div className="flex items-center justify-center h-full text-slate-500 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" /> Fetching schema...
                </div>
              ) : tables.map(table => (
                <div key={table.table_name} className="border border-cosmic-700/50 rounded-lg bg-cosmic-950/20 overflow-hidden">
                  {/* Table Header */}
                  <div className="flex items-center justify-between p-3 bg-cosmic-900/40 hover:bg-cosmic-900/60 transition-colors">
                    <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => toggleExpand(table.table_name)}>
                      {expandedTables.has(table.table_name) ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-accent-500" />
                        <span className="font-medium text-slate-200">{table.table_name}</span>
                      </div>
                    </div>
                    <button onClick={() => toggleTable(table.table_name)} className="text-xs text-accent-400 hover:text-accent-300">
                      {table.columns.every(c => selectedColumns.has(`${table.table_name}.${c.column_name}`)) ? 'Deselect Table' : 'Select Table'}
                    </button>
                  </div>

                  {/* Columns List */}
                  {expandedTables.has(table.table_name) && (
                    <div className="p-2 grid grid-cols-1 md:grid-cols-2 gap-2 border-t border-cosmic-700/30">
                      {table.columns.map(col => (
                        <label key={col.column_name} className="flex items-center p-2 rounded hover:bg-cosmic-800/50 cursor-pointer group transition-colors">
                          <div className={`w-4 h-4 rounded border mr-3 flex items-center justify-center transition-colors ${selectedColumns.has(`${table.table_name}.${col.column_name}`) ? 'bg-accent-600 border-accent-600' : 'border-slate-600 group-hover:border-slate-400'}`}>
                            {selectedColumns.has(`${table.table_name}.${col.column_name}`) && <CheckSquare className="w-3 h-3 text-white" />}
                          </div>
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={selectedColumns.has(`${table.table_name}.${col.column_name}`)}
                            onChange={() => toggleColumn(table.table_name, col.column_name)}
                          />
                          <div className="flex flex-col">
                            <span className={`text-sm ${selectedColumns.has(`${table.table_name}.${col.column_name}`) ? 'text-slate-200' : 'text-slate-400'}`}>
                              {col.column_name}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {col.data_type} {col.is_pii && <span className="text-red-400 font-bold ml-1">PII</span>}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LLMGenerationPage;
