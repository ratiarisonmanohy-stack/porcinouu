import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Spinner, Empty, ConfirmDialog, ProgressBar, fmt } from '../components/ui'

export default function Objectifs() {
  const [objectifs, setObjectifs] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [contribuant, setContribuant] = useState(null)
  const [saving, setSaving] = useState(false)

  const [nom, setNom] = useState('')
  const [montantCible, setMontantCible] = useState('')
  const [dateCible, setDateCible] = useState('')
  const [montantContribution, setMontantContribution] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('objectifs_epargne').select('*').order('created_at')
    setObjectifs(data || [])
  }

  function openNew() {
    setEditing(null)
    setNom('')
    setMontantCible('')
    setDateCible('')
    setShowForm(true)
  }

  function openEdit(o) {
    setEditing(o)
    setNom(o.nom)
    setMontantCible(String(o.montant_cible))
    setDateCible(o.date_cible || '')
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { nom, montant_cible: Number(montantCible), date_cible: dateCible || null }
    if (editing) await db.update('objectifs_epargne', editing.id, payload)
    else await db.insert('objectifs_epargne', { ...payload, montant_actuel: 0 })
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('objectifs_epargne', toDelete.id)
    setToDelete(null)
    load()
  }

  async function handleContribution(e) {
    e.preventDefault()
    setSaving(true)
    const nouveauMontant = Number(contribuant.montant_actuel) + Number(montantContribution)
    await db.update('objectifs_epargne', contribuant.id, { montant_actuel: nouveauMontant })
    setSaving(false)
    setContribuant(null)
    setMontantContribution('')
    load()
  }

  if (objectifs === null) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Objectifs d'épargne" action={<Btn onClick={openNew}>+ Ajouter</Btn>} />

      {objectifs.length === 0 && <Empty message="Aucun objectif d'épargne." />}

      <div className="flex flex-col gap-3">
        {objectifs.map(o => {
          const atteint = Number(o.montant_actuel) >= Number(o.montant_cible)
          return (
            <Card key={o.id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{atteint ? '🏆' : '🎯'}</span>
                  <span className="font-semibold text-slate-800">{o.nom}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => openEdit(o)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
                  <button onClick={() => setToDelete(o)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
                </div>
              </div>
              <ProgressBar value={Number(o.montant_actuel)} max={Number(o.montant_cible)} />
              <div className="flex items-center justify-between mt-2 text-sm">
                <span className="text-slate-500">{fmt(o.montant_actuel)} / {fmt(o.montant_cible)}</span>
                {o.date_cible && <span className="text-slate-400 text-xs">avant le {o.date_cible}</span>}
              </div>
              <Btn variant="secondary" className="w-full mt-3" onClick={() => { setContribuant(o); setMontantContribution('') }}>
                + Ajouter une contribution
              </Btn>
            </Card>
          )
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">{editing ? "Modifier l'objectif" : 'Nouvel objectif'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Field label="Nom" required>
                <Input value={nom} onChange={e => setNom(e.target.value)} placeholder="Ex: Fonds d'urgence" required />
              </Field>
              <Field label="Montant cible (Ar)" required>
                <Input type="number" step="0.01" min="0" value={montantCible} onChange={e => setMontantCible(e.target.value)} required />
              </Field>
              <Field label="Date cible">
                <Input type="date" value={dateCible} onChange={e => setDateCible(e.target.value)} />
              </Field>
              <div className="flex gap-3 mt-2">
                <Btn variant="secondary" className="flex-1" onClick={() => setShowForm(false)}>Annuler</Btn>
                <Btn type="submit" className="flex-1" disabled={saving}>{saving ? 'Enregistrement...' : 'Enregistrer'}</Btn>
              </div>
            </form>
          </div>
        </div>
      )}

      {contribuant && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">Contribution — {contribuant.nom}</h3>
            <form onSubmit={handleContribution} className="flex flex-col gap-3">
              <Field label="Montant (Ar)" required>
                <Input type="number" step="0.01" min="0" value={montantContribution} onChange={e => setMontantContribution(e.target.value)} required autoFocus />
              </Field>
              <div className="flex gap-3 mt-2">
                <Btn variant="secondary" className="flex-1" onClick={() => setContribuant(null)}>Annuler</Btn>
                <Btn type="submit" className="flex-1" disabled={saving}>{saving ? 'Enregistrement...' : 'Ajouter'}</Btn>
              </div>
            </form>
          </div>
        </div>
      )}

      {toDelete && (
        <ConfirmDialog message={`Supprimer l'objectif "${toDelete.nom}" ?`} onConfirm={handleDelete} onCancel={() => setToDelete(null)} />
      )}
    </div>
  )
}
