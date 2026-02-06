import React from 'react';
import { Link } from 'react-router-dom';
import { Database, Wand2, FileText, ArrowRight, Play, Server, CheckCircle2 } from 'lucide-react';
import { Button, Card, Badge, KPICard } from '../components/ui';

const HomePage: React.FC = () => {
  return (
    <div className="space-y-12 animate-fade-in">
      {/* Hero Section */}
      <div className="text-center space-y-6 py-12">
        <Badge variant="success" className="mb-4">
          <span className="relative flex h-2 w-2 mr-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          System Online
        </Badge>

        <h1 className="text-6xl font-bold tracking-tight">
          <span className="text-[#00d4ff]">
            NABLON
          </span>
          <span className="text-white"> AI</span>
        </h1>

        <p className="text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          The enterprise-grade metadata extraction engine for next-generation Text-to-SQL systems.
          Profile your data, enrich with LLMs, and export semantic graphs.
        </p>

        <div className="flex items-center justify-center gap-4 pt-4">
          <Link to="/profile">
            <Button variant="primary" size="lg" icon={Play}>
              Start Profiling
            </Button>
          </Link>
          <Link to="/llm-generation">
            <Button variant="ghost" size="lg" icon={Wand2}>
              LLM Wizard
            </Button>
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
          color="text-cyan-400"
        />
        <ActionCard
          to="/results"
          icon={FileText}
          title="Analysis Dashboard"
          desc="Visualize join paths, filter usage, and query patterns from your logs."
          color="text-green-400"
        />
        <ActionCard
          to="/llm-generation"
          icon={Wand2}
          title="Semantic Enrichment"
          desc="Use LLMs to generate context-aware descriptions and vector-ready metadata."
          color="text-purple-400"
        />
      </div>

      {/* System Status */}
      <Card title="System Status" className="border-white/10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard
            title="Backend API"
            value="Connected"
            icon={CheckCircle2}
            color="green"
          />
          <KPICard
            title="Database"
            value="Ready"
            icon={Database}
            color="cyan"
          />
          <KPICard
            title="Vector Store"
            value="Standby"
            icon={Server}
            color="yellow"
          />
          <KPICard
            title="LLM Provider"
            value="Not Set"
            icon={Wand2}
            color="red"
          />
        </div>
      </Card>
    </div>
  );
};

const ActionCard = ({ to, icon: Icon, title, desc, color }: any) => (
  <Link to={to} className="block">
    <Card className="group relative overflow-hidden h-full hover:scale-[1.02] transition-transform">
      <div className={`absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity duration-300 ${color}`}>
        <Icon className="w-24 h-24" />
      </div>
      <div className={`w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-xl font-bold mb-2 text-white group-hover:text-cyan-400 transition-colors">{title}</h3>
      <p className="text-slate-400 leading-relaxed mb-4">{desc}</p>
      <div className="flex items-center text-sm font-medium text-slate-500 group-hover:text-cyan-400 transition-colors">
        Launch Tool <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
      </div>
    </Card>
  </Link>
);

export default HomePage;
