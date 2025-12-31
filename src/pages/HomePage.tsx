import React from 'react';
import { Link } from 'react-router-dom';
import { Database, Wand2, FileText, ArrowRight, Play, Server } from 'lucide-react';

const HomePage: React.FC = () => {
  return (
    <div className="space-y-12 animate-fade-in">
      {/* Hero Section */}
      <div className="text-center space-y-6 py-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-500/10 border border-accent-500/20 text-accent-400 text-sm font-medium mb-4">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-500"></span>
          </span>
          System Online
        </div>
        <h1 className="text-6xl font-bold tracking-tight">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-200 to-slate-500">
            AutoMeta
          </span>
          <span className="text-accent-500">.</span>
        </h1>
        <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          The enterprise-grade metadata extraction engine for next-generation Text-to-SQL systems.
          Profile your data, enrich with LLMs, and export semantic graphs.
        </p>
        <div className="flex items-center justify-center gap-4 pt-4">
          <Link to="/profile" className="btn-primary flex items-center gap-2 text-lg px-8 py-3">
            <Play className="w-5 h-5 fill-current" />
            Start Profiling
          </Link>
          <Link to="/generate" className="btn-secondary flex items-center gap-2 text-lg px-8 py-3">
            <Wand2 className="w-5 h-5" />
            LLM Wizard
          </Link>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ActionCard
          to="/profile"
          icon={Database}
          title="Database Profiler"
          desc="Scan tables, detect foreign keys, and generate statistical distributions."
          color="text-blue-400"
        />
        <ActionCard
          to="/results"
          icon={FileText}
          title="Analysis Dashboard"
          desc="Visualize join paths, filter usage, and query patterns from your logs."
          color="text-emerald-400"
        />
        <ActionCard
          to="/generate"
          icon={Wand2}
          title="Semantic Enrichment"
          desc="Use LLMs to generate context-aware descriptions and vector-ready metadata."
          color="text-purple-400"
        />
      </div>

      {/* Status Section */}
      <div className="glass-panel p-8 rounded-xl border border-cosmic-700/50">
        <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
          <Server className="w-5 h-5 text-slate-400" />
          System Status
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <StatusItem label="Backend API" value="Connected" status="active" />
          <StatusItem label="Database" value="Ready" status="active" />
          <StatusItem label="Vector Store" value="Standby" status="neutral" />
          <StatusItem label="LLM Provider" value="Not Configured" status="warning" />
        </div>
      </div>
    </div>
  );
};

const ActionCard = ({ to, icon: Icon, title, desc, color }: any) => (
  <Link to={to} className="glass-card p-8 group relative overflow-hidden">
    <div className={`absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity duration-300 ${color}`}>
      <Icon className="w-24 h-24" />
    </div>
    <div className={`w-12 h-12 rounded-lg bg-cosmic-950/50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${color}`}>
      <Icon className="w-6 h-6" />
    </div>
    <h3 className="text-xl font-bold mb-2 group-hover:text-accent-400 transition-colors">{title}</h3>
    <p className="text-slate-400 leading-relaxed mb-4">{desc}</p>
    <div className="flex items-center text-sm font-medium text-slate-500 group-hover:text-slate-300 transition-colors">
      Launch Tool <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
    </div>
  </Link>
);

const StatusItem = ({ label, value, status }: any) => {
  const colors = {
    active: 'text-emerald-400',
    neutral: 'text-slate-400',
    warning: 'text-amber-400',
  };
  return (
    <div>
      <p className="text-slate-500 text-sm mb-1 font-mono">{label}</p>
      <p className={`text-lg font-bold ${(colors as any)[status]}`}>{value}</p>
    </div>
  );
};

export default HomePage;
