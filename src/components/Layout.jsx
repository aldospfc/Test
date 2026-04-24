import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, BarChart2, Clock, FileText, Users, PlusCircle, LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useProfiles } from '../contexts/ProfileContext'
import { useState } from 'react'

const NAV = [
  { to: '/register', icon: PlusCircle, label: 'Registrar' },
  { to: '/history', icon: Clock, label: 'Histórico' },
  { to: '/patterns', icon: BarChart2, label: 'Padrões' },
  { to: '/report', icon: FileText, label: 'Relatório' },
  { to: '/compare', icon: Users, label: 'Comparar' },
  { to: '/profiles', icon: BookOpen, label: 'Perfis' },
]

export default function Layout({ children }) {
  const { pathname } = useLocation()
  const { signOut } = useAuth()
  const { profiles, activeProfile, setActiveProfile } = useProfiles()
  const navigate = useNavigate()
  const [selectorOpen, setSelectorOpen] = useState(false)

  function handleSignOut() {
    signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3 sticky top-0 z-20 shadow-sm">
        <span className="text-2xl">📓</span>
        <span className="font-bold text-slate-800 text-lg hidden sm:block">Caderninho</span>

        {/* Profile selector */}
        <div className="relative ml-2">
          <button
            onClick={() => setSelectorOpen(o => !o)}
            className="flex items-center gap-2 bg-violet-50 border border-violet-200 rounded-full px-3 py-1.5 text-sm font-medium text-violet-800 hover:bg-violet-100 transition"
          >
            <span className="text-base">{activeProfile?.avatar || '👶'}</span>
            <span className="max-w-32 truncate">{activeProfile?.name || 'Nenhum perfil'}</span>
            <ChevronDown size={14} />
          </button>

          {selectorOpen && (
            <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg py-1 min-w-48 z-30">
              {profiles.map(p => (
                <button
                  key={p.id}
                  onClick={() => { setActiveProfile(p); setSelectorOpen(false) }}
                  className={`w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-violet-50 text-left ${p.id === activeProfile?.id ? 'text-violet-700 font-semibold' : 'text-slate-700'}`}
                >
                  <span>{p.avatar || '👶'}</span> {p.name}
                </button>
              ))}
              <div className="border-t border-slate-100 mt-1">
                <Link
                  to="/profiles"
                  onClick={() => setSelectorOpen(false)}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-500 hover:bg-slate-50"
                >
                  + Gerenciar perfis
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="ml-auto">
          <button onClick={handleSignOut} className="text-slate-400 hover:text-slate-700 p-2 rounded-lg hover:bg-slate-100 transition" title="Sair">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-24 sm:pb-4">
        {children}
      </main>

      {/* Bottom nav (mobile) / Side nav (desktop) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around py-2 z-20 sm:hidden">
        {NAV.map(({ to, icon: Icon, label }) => {
          const active = pathname === to
          return (
            <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg ${active ? 'text-violet-600' : 'text-slate-400'}`}>
              <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Sidebar for desktop */}
      <aside className="hidden sm:flex flex-col fixed left-0 top-[57px] bottom-0 w-56 bg-white border-r border-slate-200 py-4 px-3 gap-1">
        {NAV.map(({ to, icon: Icon, label }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${active ? 'bg-violet-100 text-violet-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </aside>
    </div>
  )
}
