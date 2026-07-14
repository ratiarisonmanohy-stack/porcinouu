import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Select, Spinner, Empty, ConfirmDialog, ProgressBar, fmt } from '../components/ui'

export default function Budgets() {
  const [budgets, setBudgets] = useState(null)
  const [categories, setCategories] = useState([])
  const [transactions, setTransactions] = useState([])
  const [mois, setMois] = useState(new Date().toISOString().slice(0, 7))
  const [showForm, setShowForm] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const [categorieId, setCategorieId] = useState('')
  const [montantLimite, setMontantLimite] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: b }, { data: cat }, { data: t }] = await Promise.all([
      supabase.from('budgets').select('*'),
      supabase.from('categories').select('*').eq('type', 'depense').order('nom'),
      supabase.from('transactions').select('*').eq('type', 'depense'),
    ])
    setBudgets(b || [])
    setCategories(cat || [])
    setTransactions(t || [])
  }

  const budgetsMois = useMemo(() => (budgets || []).filter(b => b.mois === mois), [budgets, mois])

  const depenseParCategorie = useMemo(() => {
    const map = {}
    for (const t of transactions) {
      if (t.date?.slice(0, 7) !== mois) continue
      map[t.categorie_id] = (map[t.categorie_id] || 0) + Number(t.montant)
    }
    return map
  }, [transactions, mois])

  const categoriesDisponibles = categories.filter(c => !budgetsMois.some(b => b.categorie_id === c.id))

  function openNew() {
    setCategorieId(categoriesDisponibles[0]?.id || '')
    setMontantLimite('')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    await db.insert('budgets', { categorie_id: categorieId, mois, montant_limite: Number(montantLimite) })
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('budgets', toDelete.id)
    setToDelete(null)
    load()
  }

  if (budgets === null) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Budgets" action={<Btn onClick={openNew} disabled={categoriesDisponibles.length === 0}>+ Ajouter</Btn>} />

      <Card className="p-3 mb-4">
        <Field label="Mois">
          <Input type="month" value={mois} onChange={e => setMois(e.target.value)} />
        </Field>
      </Card>

      {budgetsMois.length === 0 && <Empty message="Aucun budget défini pour ce mois." />}

      <div className="flex flex-col gap-3">
        {budgetsMois.map(b => {
          const cat = categories.find(c => c.id === b.categorie_id)
          const depense = depenseParCategorie[b.categorie_id] || 0
          const restant = Number(b.montant_limite) - depense
          return (
            <Card key={b.id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{cat?.icone}</span>
                  <span className="font-semibold text-slate-800">{cat?.nom || 'Catégorie supprimée'}</span>
                </div>
                <button onClick={() => setToDelete(b)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
              </div>
              <ProgressBar value={depense} max={Number(b.montant_limite)} />
              <div className="flex items-center justify-between mt-2 text-sm">
                <span className="text-slate-500">{fmt(depense)} / {fmt(b.montant_limite)}</span>
                <span className={restant < 0 ? 'text-red-600 font-semibold' : 'text-green-700 font-semibold'}>
                  {restant < 0 ? `Dépassé de ${fmt(-restant)}` : `Reste ${fmt(restant)}`}
                </span>
              </div>
            </Card>
          )
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">Nouveau budget — {mois}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Field label="Catégorie" required>
                <Select value={categorieId} onChange={e => setCategorieId(e.target.value)} required>
                  {categoriesDisponibles.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
                </Select>
              </Field>
              <Field label="Montant limite (Ar)" required>
                <Input type="number" step="0.01" min="0" value={montantLimite} onChange={e => setMontantLimite(e.target.value)} required />
              </Field>
              <div className="flex gap-3 mt-2">
                <Btn variant="secondary" className="flex-1" onClick={() => setShowForm(false)}>Annuler</Btn>
                <Btn type="submit" className="flex-1" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</Btn>
              </div>
            </form>
          </div>
        </div>
      )}

      {toDelete && (
        <ConfirmDialog message="Supprimer ce budget ?" onConfirm={handleDelete} onCancel={() => setToDelete(null)} />
      )}
    </div>
  )
}
