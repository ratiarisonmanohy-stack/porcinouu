import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { onAuthChange } from './lib/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budgets from './pages/Budgets'
import ChargesRecurrentes from './pages/ChargesRecurrentes'
import Objectifs from './pages/Objectifs'
import Comptes from './pages/Comptes'
import Categories from './pages/Categories'
import TauxChange from './pages/TauxChange'
import MonCompte from './pages/MonCompte'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = chargement en cours

  useEffect(() => {
    const { data: { subscription } } = onAuthChange(setUser)
    return () => subscription.unsubscribe()
  }, [])

  // Chargement initial
  if (user === undefined) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
      </div>
    )
  }

  // Non connecté → page de login
  if (!user) return <Login />

  // Connecté → app complète
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/charges" element={<ChargesRecurrentes />} />
          <Route path="/objectifs" element={<Objectifs />} />
          <Route path="/comptes" element={<Comptes />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/taux" element={<TauxChange />} />
          <Route path="/compte" element={<MonCompte user={user} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
