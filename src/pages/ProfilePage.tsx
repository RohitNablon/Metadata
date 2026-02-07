import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Database, Loader2, AlertCircle, CheckCircle, ChevronDown, ChevronUp, RefreshCw, List, Shield, Search, Layers, Upload } from 'lucide-react';
import { apiClient } from '../lib/api';

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();

  // Connection State
  const [config, setConfig] = useState({
    type: 'postgresql',
    host: 'localhost',
    port: '5432',
    database: '',
    username: '',
    password: '',
    schema: 'public',
    // Snowflake-specific
    account: '',
    warehouse: '',
    authType: 'password',
    privateKeyPath: '',
    privateKeyPassphrase: '',
    role: '',
    passcode: ''  // MFA TOTP passcode
  });
  const [useCustomUrl, setUseCustomUrl] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  // Profiling Options
  const [options, setOptions] = useState({
    sample_size: 10000,
    analyze_queries: true,
    query_limit: 1000,
    detect_pii: true,
    infer_semantic_types: true
  });

  // UI State
  const [status, setStatus] = useState<'idle' | 'testing' | 'running' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);

  // Table Selection State
  const [availableTables, setAvailableTables] = useState<string[]>([]);
  const [selectedTables, setSelectedTables] = useState<string[]>([]);
  const [showTableSelector, setShowTableSelector] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const result = await apiClient.uploadDatabaseFile(file);
      handleInputChange('database', result.path);
    } catch (err) {
      console.error('Upload failed:', err);
      // Optional: set error message to UI
    } finally {
      setIsUploading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleOptionChange = (field: string, value: any) => {
    setOptions(prev => ({ ...prev, [field]: value }));
  };

  // Polling effect
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;

    if (status === 'running' && jobId) {
      intervalId = setInterval(async () => {
        try {
          const response = await fetch(`https://nablon-metadata-engine.azurewebsites.net/api/profile/status/${jobId}`);
          if (!response.ok) return;

          const data = await response.json();
          setProgress(data.progress);
          setMessage(data.message);

          if (data.status === 'completed') {
            setStatus('success');
            setMessage('Profiling completed successfully!');
            setTimeout(() => navigate('/results', { state: { jobId: data.job_id } }), 1500);
          } else if (data.status === 'failed') {
            setStatus('error');
            setMessage(data.error || 'Profiling failed');
          }
        } catch (e) {
          console.error("Polling error", e);
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [status, jobId, navigate]);


  const getConnectionPayload = () => {
    if (useCustomUrl) {
      return {
        connection_string: customUrl,
        db_schema: config.schema
      };
    }

    // Base payload
    const payload: any = {
      database_type: config.type,
      database: config.database,
      username: config.username,
      db_schema: config.schema
    };

    if (config.type === 'snowflake') {
      // Snowflake-specific fields
      payload.account = config.account;
      payload.warehouse = config.warehouse;
      payload.auth_type = config.authType;
      payload.role = config.role || null;

      if (config.authType === 'password') {
        payload.password = config.password;
        if (config.passcode) {
          payload.passcode = config.passcode;  // MFA TOTP passcode
        }
      } else if (config.authType === 'private_key') {
        payload.private_key_path = config.privateKeyPath;
        payload.private_key_passphrase = config.privateKeyPassphrase || null;
      }
      // externalbrowser auth type doesn't need additional fields
    } else {
      // PostgreSQL/MySQL fields
      payload.host = config.host;
      payload.port = parseInt(config.port) || 5432;
      payload.password = config.password;
    }

    return payload;
  };


  const handleTestConnection = async () => {
    setStatus('testing');
    setMessage('Testing connection and fetching tables...');
    setAvailableTables([]);
    setShowTableSelector(false);

    try {
      const response = await fetch('https://nablon-metadata-engine.azurewebsites.net/api/connection/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getConnectionPayload())
      });

      const data = await response.json();

      if (data.success) {
        setAvailableTables(data.tables || []);
        setSelectedTables(data.tables || []);
        setShowTableSelector(true);
        setMessage(data.message || 'Connection successful!');
        setTimeout(() => setStatus('idle'), 1500);
      } else {
        setStatus('error');
        setMessage(data.message || 'Connection failed');
      }
    } catch (e: any) {
      setStatus('error');
      setMessage(e.message || 'Failed to connect');
    }
  };

  const handleProfile = async () => {
    setStatus('running');
    setProgress(0);
    setMessage('Initializing...');

    try {
      const response = await fetch('https://nablon-metadata-engine.azurewebsites.net/api/profile/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          connection: getConnectionPayload(),
          options: {
            ...options,
            tables: selectedTables.length === availableTables.length ? null : selectedTables
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to start profiling");
      }

      const data = await response.json();
      setJobId(data.job_id);

    } catch (e: any) {
      setStatus('error');
      setMessage(e.message);
    }
  };

  const toggleTable = (table: string) => {
    if (selectedTables.includes(table)) {
      setSelectedTables(prev => prev.filter(t => t !== table));
    } else {
      setSelectedTables(prev => [...prev, table]);
    }
  };

  const toggleAllTables = () => {
    if (selectedTables.length === availableTables.length) {
      setSelectedTables([]);
    } else {
      setSelectedTables([...availableTables]);
    }
  };

  const filteredTables = availableTables.filter(t =>
    t.toLowerCase().includes(tableSearch.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-slide-up">
      <header>
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 mb-2">
          Database Profiler
        </h1>
        <p className="text-slate-400">
          Connect your data source and configure profiling options. Test your connection to select specific tables.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Connection */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-xl space-y-6">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Database className="w-5 h-5 text-accent-400" />
              Connection Details
            </h2>

            {/* Connection Type Tabs */}
            <div className="flex space-x-4 border-b border-cosmic-700/50 pb-4">
              <button
                onClick={() => setUseCustomUrl(false)}
                className={`text-sm font-medium pb-4 -mb-4 transition-colors ${!useCustomUrl ? 'text-accent-400 border-b-2 border-accent-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Standard Connection
              </button>
              <button
                onClick={() => setUseCustomUrl(true)}
                className={`text-sm font-medium pb-4 -mb-4 transition-colors ${useCustomUrl ? 'text-accent-400 border-b-2 border-accent-400' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Connection URL
              </button>
            </div>

            {useCustomUrl ? (
              <div className="space-y-4">
                <label className="text-sm font-medium text-slate-300 block">Connection String</label>
                <textarea
                  className="input-field font-mono text-sm min-h-[100px]"
                  placeholder="postgresql://user:password@localhost:5432/dbname"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Database Type Selector - Always visible */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-300">Database Type</label>
                  <select
                    className="input-field appearance-none"
                    value={config.type}
                    onChange={(e) => {
                      handleInputChange('type', e.target.value);
                      // Auto-disable query log for SQLite
                      if (e.target.value === 'sqlite') {
                        handleOptionChange('analyze_queries', false);
                      }
                      // Set default port based on database type
                      if (e.target.value === 'mysql') {
                        handleInputChange('port', '3306');
                      } else if (e.target.value === 'postgresql') {
                        handleInputChange('port', '5432');
                      }
                    }}
                  >
                    <option value="postgresql">PostgreSQL</option>
                    <option value="sqlite">SQLite</option>
                    <option value="snowflake">Snowflake</option>
                    <option value="mysql">MySQL</option>
                  </select>
                </div>

                {/* SQLite-specific fields */}
                {config.type === 'sqlite' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">Database File</label>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-4">
                        <label className="flex-1 cursor-pointer">
                          <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-cosmic-700 rounded-lg hover:bg-cosmic-800/50 transition-colors">
                            {isUploading ? (
                              <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                            ) : (
                              <>
                                <Upload className="w-8 h-8 text-slate-400 mb-2" />
                                <span className="text-sm text-slate-400">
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
                          placeholder="Database path or filename"
                          value={config.database}
                          onChange={(e) => handleInputChange('database', e.target.value)}
                        />
                        <Database className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                      <p className="text-xs text-slate-500">
                        Upload a .db, .sqlite, or .sqlite3 file, or enter the path manually.
                      </p>
                    </div>
                  </div>
                )}

                {/* Snowflake-specific fields */}
                {config.type === 'snowflake' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Account</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="account-id.region"
                          value={config.account}
                          onChange={(e) => handleInputChange('account', e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Auth Type</label>
                        <select
                          className="input-field appearance-none"
                          value={config.authType}
                          onChange={(e) => handleInputChange('authType', e.target.value)}
                        >
                          <option value="password">Password</option>
                          <option value="private_key">Private Key</option>
                          <option value="externalbrowser">MFA / SSO</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Username</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="username"
                          value={config.username}
                          onChange={(e) => handleInputChange('username', e.target.value)}
                        />
                      </div>

                      {config.authType === 'password' && (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300">Password</label>
                            <input
                              type="password"
                              className="input-field"
                              placeholder="••••••••"
                              value={config.password}
                              onChange={(e) => handleInputChange('password', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300">MFA Passcode (if enabled)</label>
                            <input
                              type="text"
                              className="input-field"
                              placeholder="123456"
                              value={config.passcode || ''}
                              onChange={(e) => handleInputChange('passcode', e.target.value)}
                            />
                            <p className="text-xs text-slate-500">
                              Enter TOTP code from authenticator app
                            </p>
                          </div>
                        </>
                      )}

                      {config.authType === 'private_key' && (
                        <>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300">Private Key Path</label>
                            <input
                              type="text"
                              className="input-field font-mono text-sm"
                              placeholder="C:\path\to\rsa_key.p8"
                              value={config.privateKeyPath}
                              onChange={(e) => handleInputChange('privateKeyPath', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300">Passphrase (optional)</label>
                            <input
                              type="password"
                              className="input-field"
                              placeholder="••••••••"
                              value={config.privateKeyPassphrase}
                              onChange={(e) => handleInputChange('privateKeyPassphrase', e.target.value)}
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Warehouse</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="COMPUTE_WH"
                          value={config.warehouse}
                          onChange={(e) => handleInputChange('warehouse', e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Database</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="MY_DATABASE"
                          value={config.database}
                          onChange={(e) => handleInputChange('database', e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Schema</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="PUBLIC"
                          value={config.schema}
                          onChange={(e) => handleInputChange('schema', e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-300">Role (optional)</label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="ACCOUNTADMIN"
                          value={config.role}
                          onChange={(e) => handleInputChange('role', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* PostgreSQL/MySQL fields */}
                {(config.type === 'postgresql' || config.type === 'mysql') && (
                  /* PostgreSQL/MySQL fields */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Host</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="localhost"
                        value={config.host}
                        onChange={(e) => handleInputChange('host', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Port</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="5432"
                        value={config.port}
                        onChange={(e) => handleInputChange('port', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Database Name</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="my_warehouse"
                        value={config.database}
                        onChange={(e) => handleInputChange('database', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Username</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="readonly_user"
                        value={config.username}
                        onChange={(e) => handleInputChange('username', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300">Password</label>
                      <input
                        type="password"
                        className="input-field"
                        placeholder="••••••••"
                        value={config.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="flex items-center text-xs text-accent-400 hover:text-accent-300 transition-colors"
                      >
                        {showAdvanced ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
                        Advanced Options
                      </button>

                      {showAdvanced && (
                        <div className="p-4 rounded-lg bg-cosmic-950/30 border border-cosmic-700/50 mt-2 animate-fade-in">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-300">Schema</label>
                            <input
                              type="text"
                              className="input-field"
                              placeholder="public"
                              value={config.schema}
                              onChange={(e) => handleInputChange('schema', e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-4 pt-4 border-t border-cosmic-700/50">
              <button
                onClick={handleTestConnection}
                disabled={status === 'testing' || status === 'running'}
                className="btn-secondary flex items-center justify-center gap-2 py-3 px-6"
              >
                {status === 'testing' ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                Test Connection
              </button>
            </div>
          </div>

          {/* Table Selection Area */}
          {showTableSelector && (
            <div className="glass-panel p-6 rounded-xl animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <List className="w-5 h-5 text-accent-400" />
                  Select Tables ({selectedTables.length}/{availableTables.length})
                </h3>
                <button
                  onClick={toggleAllTables}
                  className="text-xs text-accent-400 hover:text-accent-300 transition-colors"
                >
                  {selectedTables.length === availableTables.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search tables..."
                  className="input-field pl-10"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto custom-scrollbar p-1">
                {filteredTables.map(table => (
                  <label key={table} className="flex items-center space-x-2 cursor-pointer group p-2 rounded hover:bg-cosmic-800/50 transition-colors">
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${selectedTables.includes(table) ? 'bg-accent-500 border-accent-500' : 'border-slate-600 group-hover:border-slate-400'}`}>
                      {selectedTables.includes(table) && <CheckCircle className="w-3 h-3 text-white" />}
                    </div>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={selectedTables.includes(table)}
                      onChange={() => toggleTable(table)}
                    />
                    <span className={`text-sm truncate ${selectedTables.includes(table) ? 'text-slate-200' : 'text-slate-400 group-hover:text-slate-300'}`}>{table}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Options */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-xl space-y-6">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Layers className="w-5 h-5 text-accent-400" />
              Profiling Options
            </h2>

            {/* Sample Size */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">Sample Size (rows per table)</label>
              <input
                type="number"
                className="input-field"
                value={options.sample_size}
                onChange={(e) => handleOptionChange('sample_size', parseInt(e.target.value) || 10000)}
              />
            </div>

            {/* Toggle Options */}
            <div className="space-y-4">
              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-red-400" />
                  <div>
                    <span className="text-sm font-medium text-slate-300">PII Detection</span>
                    <p className="text-xs text-slate-500">Identify personal data columns</p>
                  </div>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${options.detect_pii ? 'bg-accent-500' : 'bg-cosmic-700'}`} onClick={() => handleOptionChange('detect_pii', !options.detect_pii)}>
                  <div className={`w-4 h-4 rounded-full bg-white mt-1 transition-transform ${options.detect_pii ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Search className="w-5 h-5 text-green-400" />
                  <div>
                    <span className="text-sm font-medium text-slate-300">Query Log Analysis</span>
                    <p className="text-xs text-slate-500">Discover joins from logs</p>
                  </div>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${options.analyze_queries ? 'bg-accent-500' : 'bg-cosmic-700'}`} onClick={() => handleOptionChange('analyze_queries', !options.analyze_queries)}>
                  <div className={`w-4 h-4 rounded-full bg-white mt-1 transition-transform ${options.analyze_queries ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Layers className="w-5 h-5 text-purple-400" />
                  <div>
                    <span className="text-sm font-medium text-slate-300">Semantic Types</span>
                    <p className="text-xs text-slate-500">Infer email, phone, etc</p>
                  </div>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors ${options.infer_semantic_types ? 'bg-accent-500' : 'bg-cosmic-700'}`} onClick={() => handleOptionChange('infer_semantic_types', !options.infer_semantic_types)}>
                  <div className={`w-4 h-4 rounded-full bg-white mt-1 transition-transform ${options.infer_semantic_types ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
              </label>
            </div>

            {options.analyze_queries && (
              <div className="space-y-2 animate-fade-in">
                <label className="text-sm font-medium text-slate-300">Query Limit</label>
                <input
                  type="number"
                  className="input-field"
                  value={options.query_limit}
                  onChange={(e) => handleOptionChange('query_limit', parseInt(e.target.value) || 1000)}
                />
              </div>
            )}
          </div>

          {/* Run Profile Button */}
          <button
            onClick={handleProfile}
            disabled={status === 'running' || status === 'testing' || (useCustomUrl ? !customUrl : !config.database)}
            className="btn-primary w-full flex items-center justify-center gap-2 py-4 text-lg text-white shadow-xl shadow-accent-600/20"
          >
            {status === 'running' ? <Loader2 className="w-6 h-6 animate-spin" /> : <Play className="w-6 h-6 fill-current" />}
            {status === 'running' ? 'Scanning...' : 'Start Profiling'}
          </button>

          {/* Progress Bar */}
          {status === 'running' && (
            <div className="space-y-2 glass-panel p-4 rounded-xl animate-fade-in">
              <div className="flex justify-between text-xs text-slate-400">
                <span>{message}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full bg-cosmic-950 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Status Messages */}
          {(status === 'success' || (status === 'idle' && message && showTableSelector)) && (
            <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20 text-green-200 flex items-center gap-3 animate-fade-in">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm">{message}</span>
            </div>
          )}

          {status === 'error' && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-200 flex items-center gap-3 animate-fade-in">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm">{message}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
