import { useState, useEffect, useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '../lib/supabase'
import { DEFAULT_CATEGORIES } from '../lib/defaultCategories'
import { Card, PageHeader, Stat, Spinner, Empty, fmt } from '../components/ui'

const COLOR_MAP = {
  green: '#15803d', blue: '#1d4ed8', red: '#dc2626',
  orange: '#ea580c', purple: '#7e22ce', slate: '#475569',
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [comptes, setComptes] = useState([])
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])

  useEffect(() => { init() }, [])

  async function init() {
    await seedCategoriesSiVide()
    await load()
    setLoading(false)
  }

  async function seedCategoriesSiVide() {
    // upsert idempotent : sans effet si déjà seedé, évite les doublons en cas de double appel (StrictMode, onglets multiples)
    await supabase.from('categories').upsert(DEFAULT_CATEGORIES, { onConflict: 'user_id,nom,type', ignoreDuplicates: true })
  }

  async function load() {
    const [{ data: c }, { data: t }, { data: cat }] = await Promise.all([
      supabase.from('comptes').select('*'),
      supabase.from('transactions').select('*'),
      supabase.from('categories').select('*'),
    ])
    setComptes(c || [])
    setTransactions(t || [])
    setCategories(cat || [])
  }

  const soldeTotal = useMemo(() => {
    let total = comptes.reduce((s, c) => s + (Number(c.solde_initial) || 0), 0)
    for (const t of transactions) {
      const m = Number(t.montant) || 0
      if (t.type === 'revenu') total += m
      if (t.type === 'depense') total -= m
    }
    return total
  }, [comptes, transactions])

  const moisCourant = new Date().toISOString().slice(0, 7)
  const txMois = useMemo(() => transactions.filter(t => t.date?.slice(0, 7) === moisCourant), [transactions, moisCourant])

  const revenusMois = txMois.filter(t => t.type === 'revenu').reduce((s, t) => s + Number(t.montant), 0)
  const depensesMois = txMois.filter(t => t.type === 'depense').reduce((s, t) => s + Number(t.montant), 0)

  const repartition = useMemo(() => {
    const map = {}
    for (const t of txMois) {
      if (t.type !== 'depense') continue
      const cat = categories.find(c => c.id === t.categorie_id)
      const key = cat?.nom || 'Sans catégorie'
      map[key] = (map[key] || 0) + Number(t.montant)
      map[`${key}__color`] = cat?.couleur || 'slate'
    }
    return Object.keys(map).filter(k => !k.endsWith('__color')).map(nom => ({
      nom, valeur: map[nom], couleur: COLOR_MAP[map[`${nom}__color`]] || '#475569',
    }))
  }, [txMois, categories])

  if (loading) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Tableau de bord" />

      <Card className="p-4 mb-4 bg-green-700 text-white border-none">
        <p className="text-xs text-green-100">Solde total (tous comptes)</p>
        <p className="text-3xl font-bold">{fmt(soldeTotal)}</p>
      </Card>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4">
          <Stat label="Revenus (mois)" value={fmt(revenusMois)} />
        </Card>
        <Card className="p-4">
          <Stat label="Dépenses (mois)" value={fmt(depensesMois)} />
        </Card>
      </div>

      <Card className="p-4 mb-4">
        <h3 className="font-semibold text-slate-700 mb-3">Répartition des dépenses (ce mois)</h3>
        {repartition.length === 0 ? (
          <Empty message="Aucune dépense ce mois-ci" />
        ) : (
          <>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={repartition} dataKey="valeur" nameKey="nom" innerRadius={50} outerRadius={80} paddingAngle={2}>
                    {repartition.map((entry, i) => <Cell key={i} fill={entry.couleur} />)}
                  </Pie>
                  <Tooltip formatter={v => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-col gap-1 mt-2">
              {repartition.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.couleur }} />
                    <span className="text-slate-600">{r.nom}</span>
                  </div>
                  <span className="font-medium text-slate-800">{fmt(r.valeur)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
