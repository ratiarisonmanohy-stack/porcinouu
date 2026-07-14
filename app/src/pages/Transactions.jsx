import { useState, useEffect, useMemo } from 'react'
import { format } from 'date-fns'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Select, Spinner, Empty, ConfirmDialog, fmt } from '../components/ui'

const today = () => format(new Date(), 'yyyy-MM-dd')
const debutAnnee = () => `${new Date().getFullYear()}-01-01`

export default function Transactions() {
  const [transactions, setTransactions] = useState(null)
  const [comptes, setComptes] = useState([])
  const [categories, setCategories] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const [filtreDebut, setFiltreDebut] = useState(debutAnnee())
  const [filtreFin, setFiltreFin] = useState(today())
  const [filtreCompte, setFiltreCompte] = useState('')
  const [filtreCategorie, setFiltreCategorie] = useState('')

  const [type, setType] = useState('depense')
  const [compteId, setCompteId] = useState('')
  const [compteDestId, setCompteDestId] = useState('')
  const [categorieId, setCategorieId] = useState('')
  const [montant, setMontant] = useState('')
  const [date, setDate] = useState(today())
  const [libelle, setLibelle] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: t }, { data: c }, { data: cat }] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('comptes').select('*').order('nom'),
      supabase.from('categories').select('*').order('nom'),
    ])
    setTransactions(t || [])
    setComptes(c || [])
    setCategories(cat || [])
  }

  const filtered = useMemo(() => {
    if (!transactions) return []
    return transactions.filter(t => {
      if (filtreDebut && t.date < filtreDebut) return false
      if (filtreFin && t.date > filtreFin) return false
      if (filtreCompte && t.compte_id !== filtreCompte && t.compte_destination_id !== filtreCompte) return false
      if (filtreCategorie && t.categorie_id !== filtreCategorie) return false
      return true
    })
  }, [transactions, filtreDebut, filtreFin, filtreCompte, filtreCategorie])

  const compteNom = id => comptes.find(c => c.id === id)?.nom || '—'
  const categorie = id => categories.find(c => c.id === id)
  const categoriesFiltrees = categories.filter(c => c.type === type)

  function openNew() {
    setEditing(null)
    setType('depense')
    setCompteId(comptes[0]?.id || '')
    setCompteDestId('')
    setCategorieId('')
    setMontant('')
    setDate(today())
    setLibelle('')
    setShowForm(true)
  }

  function openEdit(t) {
    setEditing(t)
    setType(t.type)
    setCompteId(t.compte_id || '')
    setCompteDestId(t.compte_destination_id || '')
    setCategorieId(t.categorie_id || '')
    setMontant(String(t.montant))
    setDate(t.date)
    setLibelle(t.libelle || '')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      type,
      compte_id: compteId,
      compte_destination_id: type === 'virement' ? compteDestId : null,
      categorie_id: type === 'virement' ? null : (categorieId || null),
      montant: Number(montant),
      date,
      libelle: libelle || null,
    }
    if (editing) await db.update('transactions', editing.id, payload)
    else await db.insert('transactions', payload)
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('transactions', toDelete.id)
    setToDelete(null)
    load()
  }

  if (transactions === null) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Transactions" action={<Btn onClick={openNew} disabled={comptes.length === 0}>+ Ajouter</Btn>} />

      {comptes.length === 0 && <Empty message="Créez d'abord un compte dans le menu." />}

      {comptes.length > 0 && (
        <>
          <Card className="p-3 mb-4 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Du</label>
                <input type="date" value={filtreDebut} onChange={e => setFiltreDebut(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-2 py-2 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Au</label>
                <input type="date" value={filtreFin} onChange={e => setFiltreFin(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-2 py-2 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={filtreCompte} onChange={e => setFiltreCompte(e.target.value)}>
                <option value="">Tous les comptes</option>
                {comptes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </Select>
              <Select value={filtreCategorie} onChange={e => setFiltreCategorie(e.target.value)}>
                <option value="">Toutes catégories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
              </Select>
            </div>
          </Card>

          {filtered.length === 0 && <Empty message="Aucune transaction sur cette période." />}

          <div className="flex flex-col gap-2">
            {filtered.map(t => {
              const cat = categorie(t.categorie_id)
              return (
                <Card key={t.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl">{t.type === 'virement' ? '🔁' : cat?.icone || '💰'}</span>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">
                        {t.libelle || cat?.nom || (t.type === 'virement' ? 'Virement' : '—')}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.date} · {t.type === 'virement' ? `${compteNom(t.compte_id)} → ${compteNom(t.compte_destination_id)}` : compteNom(t.compte_id)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <p className={`font-bold ${t.type === 'revenu' ? 'text-green-600' : t.type === 'depense' ? 'text-red-600' : 'text-slate-600'}`}>
                      {t.type === 'revenu' ? '+' : t.type === 'depense' ? '-' : ''}{fmt(t.montant)}
                    </p>
                    <button onClick={() => openEdit(t)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
                    <button onClick={() => setToDelete(t)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center overflow-y-auto py-6">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">{editing ? 'Modifier' : 'Nouvelle transaction'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2">
                {['depense', 'revenu', 'virement'].map(tp => (
                  <button key={tp} type="button" onClick={() => { setType(tp); setCategorieId('') }}
                    className={`py-2 rounded-lg text-sm font-semibold capitalize ${type === tp ? 'bg-green-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {tp}
                  </button>
                ))}
              </div>

              <Field label={type === 'virement' ? 'Compte source' : 'Compte'} required>
                <Select value={compteId} onChange={e => setCompteId(e.target.value)} required>
                  <option value="">Choisir...</option>
                  {comptes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </Select>
              </Field>

              {type === 'virement' && (
                <Field label="Compte destination" required>
                  <Select value={compteDestId} onChange={e => setCompteDestId(e.target.value)} required>
                    <option value="">Choisir...</option>
                    {comptes.filter(c => c.id !== compteId).map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                  </Select>
                </Field>
              )}

              {type !== 'virement' && (
                <Field label="Catégorie">
                  <Select value={categorieId} onChange={e => setCategorieId(e.target.value)}>
                    <option value="">Sans catégorie</option>
                    {categoriesFiltrees.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
                  </Select>
                </Field>
              )}

              <Field label="Montant (Ar)" required>
                <Input type="number" step="0.01" min="0" value={montant} onChange={e => setMontant(e.target.value)} required />
              </Field>
              <Field label="Date" required>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
              </Field>
              <Field label="Libellé">
                <Input value={libelle} onChange={e => setLibelle(e.target.value)} placeholder="Optionnel" />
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
        <ConfirmDialog message="Supprimer cette transaction ?" onConfirm={handleDelete} onCancel={() => setToDelete(null)} />
      )}
    </div>
  )
}
