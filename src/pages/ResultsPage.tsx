import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, LabelList } from 'recharts';
import { AlertCircle, FileText, Share2, ArrowLeft, Database, Shield, Columns, Table as TableIcon, Sparkles, Download, ChevronDown, ChevronRight } from 'lucide-react';

const COLORS = ['#38bdf8', '#818cf8', '#34d399', '#f472b6', '#fbbf24', '#f87171', '#a78bfa', '#2dd4bf'];

const ResultsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTable, setExpandedTable] = useState<string | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      const jobId = location.state?.jobId;

      if (!jobId) {
        setError("No profiling job found. Please run the profiler first.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`https://nablon-metadata-engine.azurewebsites.net/api/profile/result/${jobId}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.detail || "Failed to fetch analysis results.");
        }
        const result = await response.json();
        setData(result);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [location.state]);

  if (loading) return (
    <div className="flex h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-accent-500/30 border-t-accent-500 rounded-full animate-spin" />
        <p className="text-slate-400 animate-pulse">Loading analysis data...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="p-8 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 flex items-center gap-3">
        <AlertCircle className="w-6 h-6" />
        <span>Error: {error}</span>
      </div>
      <button onClick={() => navigate('/profile')} className="btn-secondary flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" />
        Back to Profiler
      </button>
    </div>
  );

  if (!data) return <div className="text-slate-400 italic">No analysis results found. Run the profiler first.</div>;

  // Process data for charts
  const tables = data.tables || [];
  const summary = data.summary || {};

  // Column type distribution
  const columnTypeMap: Record<string, number> = {};
  tables.forEach((t: any) => {
    t.columns?.forEach((c: any) => {
      const type = c.data_type?.split('(')[0] || 'unknown';
      columnTypeMap[type] = (columnTypeMap[type] || 0) + 1;
    });
  });
  const columnTypeData = Object.entries(columnTypeMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));

  // PII columns breakdown
  const piiColumns = tables.flatMap((t: any) =>
    (t.columns || []).filter((c: any) => c.is_pii).map((c: any) => ({
      table: t.table_name,
      column: c.name,
      type: c.pii_type || 'Unknown'
    }))
  );
  const piiTypeCount: Record<string, number> = {};
  piiColumns.forEach((p: any) => {
    piiTypeCount[p.type] = (piiTypeCount[p.type] || 0) + 1;
  });
  const piiData = Object.entries(piiTypeCount).map(([name, value]) => ({ name, value }));

  // Relationships
  const relationships = tables.flatMap((t: any) => t.relationships || []);

  // Tables by row count (top 10)
  const tableRowData = tables
    .map((t: any) => ({ name: t.table_name, rows: t.row_count || 0 }))
    .sort((a: any, b: any) => b.rows - a.rows)
    .slice(0, 10);

  return (
    <div className="space-y-8 animate-slide-up">
      <header className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Analysis Results</h1>
          <p className="text-slate-400">Comprehensive metadata analysis of your database schema.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate('/llm-generation', { state: { jobId: location.state?.jobId } })} className="btn-primary flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Start LLM Enrichment
            <ChevronRight className="w-4 h-4 ml-1 opacity-70" />
          </button>
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export JSON
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <TableIcon className="w-10 h-10 text-accent-400" />
          </div>
          <p className="text-accent-400 text-xs font-medium mb-1">Tables</p>
          <p className="text-2xl font-bold text-white">{summary.total_tables || tables.length}</p>
        </div>
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Columns className="w-10 h-10 text-blue-400" />
          </div>
          <p className="text-blue-400 text-xs font-medium mb-1">Columns</p>
          <p className="text-2xl font-bold text-white">{summary.total_columns || 0}</p>
        </div>
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Database className="w-10 h-10 text-green-400" />
          </div>
          <p className="text-green-400 text-xs font-medium mb-1">Total Rows</p>
          <p className="text-2xl font-bold text-white">{(summary.total_rows || 0).toLocaleString()}</p>
        </div>
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Share2 className="w-10 h-10 text-purple-400" />
          </div>
          <p className="text-purple-400 text-xs font-medium mb-1">Relationships</p>
          <p className="text-2xl font-bold text-white">{summary.total_relationships || relationships.length}</p>
        </div>
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Shield className="w-10 h-10 text-red-400" />
          </div>
          <p className="text-red-400 text-xs font-medium mb-1">PII Columns</p>
          <p className="text-2xl font-bold text-white">{summary.pii_columns || piiColumns.length}</p>
        </div>
        <div className="glass-card p-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <FileText className="w-10 h-10 text-yellow-400" />
          </div>
          <p className="text-yellow-400 text-xs font-medium mb-1">Discovered Joins</p>
          <p className="text-2xl font-bold text-white">{summary.discovered_relationships || 0}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column Types Pie */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Columns className="w-5 h-5 text-accent-400" />
            Column Types
          </h3>
          <div className="h-64">
            {columnTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={columnTypeData}
                  margin={{ top: 5, right: 50, left: 0, bottom: 5 }}
                >
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={1} hide />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 4, 4]} barSize={32} minPointSize={2}>
                    {columnTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                    <LabelList
                      dataKey="name"
                      position="insideLeft"
                      style={{ fill: '#fff', fontSize: '13px', fontWeight: 500, textShadow: '0px 1px 2px rgba(0,0,0,0.5)' }}
                    />
                    <LabelList
                      dataKey="value"
                      position="right"
                      style={{ fill: '#94a3b8', fontSize: '12px' }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">No data</div>
            )}
          </div>
        </div>

        {/* PII Types */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-400" />
            PII Breakdown
          </h3>
          <div className="h-64">
            {piiData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={piiData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
                  >
                    {piiData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">No PII detected</div>
            )}
          </div>
        </div>

        {/* Table Size Bar */}
        <div className="glass-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <TableIcon className="w-5 h-5 text-green-400" />
            Largest Tables
          </h3>
          <div className="h-64">
            {tableRowData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={tableRowData} margin={{ left: 10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={true} vertical={false} />
                  <XAxis type="number" stroke="#94a3b8" tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <YAxis type="category" dataKey="name" stroke="#94a3b8" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }} />
                  <Bar dataKey="rows" fill="#34d399" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">No data</div>
            )}
          </div>
        </div>
      </div>



      {/* Tables Detail */}
      <div className="glass-card p-6 rounded-xl">
        <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Database className="w-5 h-5 text-accent-400" />
          Table Details
        </h3>
        <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar">
          {tables.map((table: any) => (
            <div key={table.table_name} className="border border-cosmic-700/50 rounded-lg overflow-hidden">
              {/* Table Header */}
              <div
                className="flex items-center justify-between p-4 bg-cosmic-900/40 hover:bg-cosmic-900/60 cursor-pointer transition-colors"
                onClick={() => setExpandedTable(expandedTable === table.table_name ? null : table.table_name)}
              >
                <div className="flex items-center gap-3">
                  {expandedTable === table.table_name ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  <TableIcon className="w-4 h-4 text-accent-500" />
                  <span className="font-medium text-slate-200">{table.table_name}</span>
                  {table.columns?.some((c: any) => c.description?.summary) && (
                    <Sparkles className="w-3 h-3 text-purple-400" />
                  )}
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>{table.columns?.length || 0} columns</span>
                  <span>{(table.row_count || 0).toLocaleString()} rows</span>
                  {table.columns?.some((c: any) => c.is_pii) && (
                    <span className="text-red-400 flex items-center gap-1"><Shield className="w-3 h-3" /> PII</span>
                  )}
                </div>
              </div>

              {/* Columns */}
              {expandedTable === table.table_name && (
                <div className="p-4 bg-cosmic-950/30 border-t border-cosmic-700/30">
                  <div className="space-y-3">
                    {table.columns?.map((col: any) => (
                      <div key={col.name} className="p-3 rounded-lg bg-cosmic-900/30 border border-cosmic-700/30 hover:border-cosmic-600/50 transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-200">{col.name}</span>
                            <span className="text-slate-500 font-mono text-xs">{col.data_type}</span>
                            {col.is_primary_key && <span className="px-1.5 py-0.5 bg-yellow-500/20 text-yellow-300 rounded text-xs">PK</span>}
                            {col.is_foreign_key && <span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded text-xs">FK</span>}
                            {col.is_pii && <span className="px-1.5 py-0.5 bg-red-500/20 text-red-300 rounded text-xs">{col.pii_type || 'PII'}</span>}
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className={col.is_nullable ? 'text-yellow-500' : 'text-green-500'}>
                              {col.is_nullable ? 'Nullable' : 'Not Null'}
                            </span>
                          </div>
                        </div>
                        {col.description?.summary && (
                          <p className="text-sm text-purple-300 mt-2 flex items-start gap-2">
                            <Sparkles className="w-3 h-3 mt-0.5 flex-shrink-0" />
                            {col.description.summary}
                          </p>
                        )}
                        {col.description?.business_meaning && (
                          <p className="text-xs text-slate-400 mt-1 italic">{col.description.business_meaning}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;

