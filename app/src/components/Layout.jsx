import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'Tableau', icon: '📊' },
  { to: '/transactions', label: 'Transactions', icon: '💸' },
  { to: '/budgets', label: 'Budgets', icon: '🎯' },
  { to: '/charges', label: 'Charges', icon: '🔁' },
  { to: '/objectifs', label: 'Objectifs', icon: '🏆' },
]

const menuLinks = [
  { to: '/comptes', label: 'Comptes', icon: '🏦' },
  { to: '/categories', label: 'Catégories', icon: '🏷️' },
  { to: '/taux', label: 'Taux de change', icon: '💱' },
  { to: '/compte', label: 'Mon compte', icon: '👤' },
]

export default function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="relative flex flex-col min-h-screen max-w-lg mx-auto bg-white shadow-xl">
      <header className="bg-green-700 text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-20">
        <img src="/icon-192.png" alt="" className="w-7 h-7 rounded-md" />
        <h1 className="text-lg font-bold tracking-tight flex-1">Porcinouu</h1>
        <button onClick={() => setMenuOpen(o => !o)} className="p-1.5 -mr-1.5 rounded-lg hover:bg-green-800" aria-label="Menu">
          <span className="text-xl leading-none">☰</span>
        </button>
      </header>

      {menuOpen && (
        <>
          <div className="fixed inset-x-0 top-14 bottom-0 bg-black/30 z-10" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-4 top-14 bg-white rounded-xl shadow-xl border border-slate-100 py-2 w-48 z-20">
            {menuLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 text-sm font-medium ` +
                  (isActive ? 'text-green-700 bg-green-50' : 'text-slate-600 hover:bg-slate-50')
                }
              >
                <span className="text-lg leading-none">{link.icon}</span>
                {link.label}
              </NavLink>
            ))}
          </div>
        </>
      )}

      <main className="flex-1 overflow-y-auto pb-20">
        {children}
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white border-t border-slate-200 flex safe-bottom z-10">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center py-2 text-[10px] font-medium transition-colors ` +
              (isActive ? 'text-green-700' : 'text-slate-400')
            }
          >
            <span className="text-xl leading-none mb-0.5">{tab.icon}</span>
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
