import { Link, useLocation } from 'react-router-dom'
import { Database, Home, FileText } from 'lucide-react'

interface LayoutProps {
  children: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()

  const navItems = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/profile', label: 'Profile Database', icon: Database },
    { path: '/results', label: 'Results', icon: FileText },
  ]

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-cosmic-900/80 backdrop-blur-md shadow-sm border-b border-cosmic-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Database className="w-8 h-8 text-[#00d4ff]" />
              <h1 className="text-xl font-bold text-white">
                <span className="text-[#00d4ff]">NABLON</span> AI
              </h1>
            </div>

            <nav className="flex space-x-4">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${isActive
                      ? 'bg-cosmic-800 text-[#00d4ff] border border-cosmic-700'
                      : 'text-slate-400 hover:text-white hover:bg-cosmic-800/50'
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-cosmic-900 border-t border-cosmic-700 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-slate-500">
            <p>NABLON v0.1.0 - Metadata Extraction Platform</p>
            <p className="mt-1">Powered by Agentic AI</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
