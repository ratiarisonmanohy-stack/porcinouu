import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Select, Spinner, Empty, ConfirmDialog, fmt } from '../components/ui'

const TYPES = { especes: '💵 Espèces', banque: '🏦 Banque', mobile_money: '📱 Mobile Money', autre: '📦 Autre' }

export default function Comptes() {
  const [comptes, setComptes] = useState(null)
  const [soldes, setSoldes] = useState({})
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const [nom, setNom] = useState('')
  const [type, setType] = useState('especes')
  const [soldeInitial, setSoldeInitial] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const { data: c } = await supabase.from('comptes').select('*').order('created_at')
    const { data: t } = await supabase.from('transactions').select('compte_id, compte_destination_id, type, montant')
    setComptes(c || [])

    const map = {}
    for (const compte of c || []) map[compte.id] = Number(compte.solde_initial) || 0
    for (const tx of t || []) {
      const m = Number(tx.montant) || 0
      if (tx.type === 'revenu' && tx.compte_id in map) map[tx.compte_id] += m
      if (tx.type === 'depense' && tx.compte_id in map) map[tx.compte_id] -= m
      if (tx.type === 'virement') {
        if (tx.compte_id in map) map[tx.compte_id] -= m
        if (tx.compte_destination_id in map) map[tx.compte_destination_id] += m
      }
    }
    setSoldes(map)
  }

  function openNew() {
    setEditing(null)
    setNom('')
    setType('especes')
    setSoldeInitial('')
    setShowForm(true)
  }

  function openEdit(c) {
    setEditing(c)
    setNom(c.nom)
    setType(c.type)
    setSoldeInitial(String(c.solde_initial ?? ''))
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { nom, type, solde_initial: Number(soldeInitial) || 0 }
    if (editing) await db.update('comptes', editing.id, payload)
    else await db.insert('comptes', payload)
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('comptes', toDelete.id)
    setToDelete(null)
    load()
  }

  if (comptes === null) return <Spinner />

  const totalGeneral = Object.values(soldes).reduce((s, v) => s + v, 0)

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Comptes" action={<Btn onClick={openNew}>+ Ajouter</Btn>} />

      <Card className="p-4 mb-4 bg-green-700 text-white border-none">
        <p className="text-xs text-green-100">Solde total</p>
        <p className="text-2xl font-bold">{fmt(totalGeneral)}</p>
      </Card>

      {comptes.length === 0 && <Empty message="Aucun compte, ajoutez-en un." />}

      <div className="flex flex-col gap-3">
        {comptes.map(c => (
          <Card key={c.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800">{c.nom}</p>
              <p className="text-xs text-slate-500">{TYPES[c.type]}</p>
            </div>
            <div className="flex items-center gap-3">
              <p className={`font-bold ${soldes[c.id] < 0 ? 'text-red-600' : 'text-slate-800'}`}>{fmt(soldes[c.id])}</p>
              <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
              <button onClick={() => setToDelete(c)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
            </div>
          </Card>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">{editing ? 'Modifier le compte' : 'Nouveau compte'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Field label="Nom" required>
                <Input value={nom} onChange={e => setNom(e.target.value)} placeholder="Ex: Compte principal" required />
              </Field>
              <Field label="Type" required>
                <Select value={type} onChange={e => setType(e.target.value)}>
                  {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Solde initial (Ar)">
                <Input type="number" step="0.01" value={soldeInitial} onChange={e => setSoldeInitial(e.target.value)} placeholder="0" />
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
        <ConfirmDialog
          message={`Supprimer le compte "${toDelete.nom}" ? Les transactions liées seront aussi supprimées.`}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
