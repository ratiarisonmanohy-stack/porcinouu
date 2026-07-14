import { useState, useEffect } from 'react'
import { format, addWeeks, addMonths, addYears, isBefore, isToday } from 'date-fns'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Select, Badge, Spinner, Empty, ConfirmDialog, fmt } from '../components/ui'

const FREQUENCES = { hebdo: 'Hebdomadaire', mensuel: 'Mensuel', annuel: 'Annuel' }

function prochaineDate(date, frequence) {
  const d = new Date(date)
  if (frequence === 'hebdo') return format(addWeeks(d, 1), 'yyyy-MM-dd')
  if (frequence === 'annuel') return format(addYears(d, 1), 'yyyy-MM-dd')
  return format(addMonths(d, 1), 'yyyy-MM-dd')
}

export default function ChargesRecurrentes() {
  const [charges, setCharges] = useState(null)
  const [comptes, setComptes] = useState([])
  const [categories, setCategories] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const [libelle, setLibelle] = useState('')
  const [montant, setMontant] = useState('')
  const [categorieId, setCategorieId] = useState('')
  const [compteId, setCompteId] = useState('')
  const [frequence, setFrequence] = useState('mensuel')
  const [prochaineEcheance, setProchaineEcheance] = useState(format(new Date(), 'yyyy-MM-dd'))

  useEffect(() => { load() }, [])

  async function load() {
    const [{ data: c }, { data: cm }, { data: cat }] = await Promise.all([
      supabase.from('charges_recurrentes').select('*').order('prochaine_echeance'),
      supabase.from('comptes').select('*').order('nom'),
      supabase.from('categories').select('*').eq('type', 'depense').order('nom'),
    ])
    setCharges(c || [])
    setComptes(cm || [])
    setCategories(cat || [])
  }

  function openNew() {
    setEditing(null)
    setLibelle('')
    setMontant('')
    setCategorieId('')
    setCompteId(comptes[0]?.id || '')
    setFrequence('mensuel')
    setProchaineEcheance(format(new Date(), 'yyyy-MM-dd'))
    setShowForm(true)
  }

  function openEdit(c) {
    setEditing(c)
    setLibelle(c.libelle)
    setMontant(String(c.montant))
    setCategorieId(c.categorie_id || '')
    setCompteId(c.compte_id || '')
    setFrequence(c.frequence)
    setProchaineEcheance(c.prochaine_echeance)
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = {
      libelle, montant: Number(montant),
      categorie_id: categorieId || null,
      compte_id: compteId || null,
      frequence, prochaine_echeance: prochaineEcheance, actif: true,
    }
    if (editing) await db.update('charges_recurrentes', editing.id, payload)
    else await db.insert('charges_recurrentes', payload)
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('charges_recurrentes', toDelete.id)
    setToDelete(null)
    load()
  }

  async function marquerPaye(c) {
    if (!c.compte_id) {
      alert('Associez un compte à cette charge avant de la marquer payée.')
      return
    }
    await db.insert('transactions', {
      type: 'depense',
      compte_id: c.compte_id,
      categorie_id: c.categorie_id,
      montant: c.montant,
      date: format(new Date(), 'yyyy-MM-dd'),
      libelle: c.libelle,
    })
    await db.update('charges_recurrentes', c.id, { prochaine_echeance: prochaineDate(c.prochaine_echeance, c.frequence) })
    load()
  }

  if (charges === null) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Charges récurrentes" action={<Btn onClick={openNew}>+ Ajouter</Btn>} />

      {charges.length === 0 && <Empty message="Aucune charge récurrente." />}

      <div className="flex flex-col gap-3">
        {charges.map(c => {
          const cat = categories.find(x => x.id === c.categorie_id)
          const echeance = new Date(c.prochaine_echeance)
          const enRetard = isBefore(echeance, new Date()) && !isToday(echeance)
          return (
            <Card key={c.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg">{cat?.icone || '🔁'}</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{c.libelle}</p>
                    <p className="text-xs text-slate-500">{FREQUENCES[c.frequence]} · {fmt(c.montant)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
                  <button onClick={() => setToDelete(c)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3">
                <Badge color={enRetard ? 'red' : 'slate'}>
                  Échéance : {c.prochaine_echeance}{enRetard ? ' (en retard)' : ''}
                </Badge>
                <Btn variant="secondary" className="!px-3 !py-1.5 !text-xs" onClick={() => marquerPaye(c)}>✅ Marquer payé</Btn>
              </div>
            </Card>
          )
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center overflow-y-auto py-6">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">{editing ? 'Modifier' : 'Nouvelle charge'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Field label="Libellé" required>
                <Input value={libelle} onChange={e => setLibelle(e.target.value)} placeholder="Ex: Loyer" required />
              </Field>
              <Field label="Montant (Ar)" required>
                <Input type="number" step="0.01" min="0" value={montant} onChange={e => setMontant(e.target.value)} required />
              </Field>
              <Field label="Catégorie">
                <Select value={categorieId} onChange={e => setCategorieId(e.target.value)}>
                  <option value="">Sans catégorie</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
                </Select>
              </Field>
              <Field label="Compte à débiter" required>
                <Select value={compteId} onChange={e => setCompteId(e.target.value)} required>
                  <option value="">Choisir...</option>
                  {comptes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </Select>
              </Field>
              <Field label="Fréquence" required>
                <Select value={frequence} onChange={e => setFrequence(e.target.value)}>
                  {Object.entries(FREQUENCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
              </Field>
              <Field label="Prochaine échéance" required>
                <Input type="date" value={prochaineEcheance} onChange={e => setProchaineEcheance(e.target.value)} required />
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
        <ConfirmDialog message={`Supprimer la charge "${toDelete.libelle}" ?`} onConfirm={handleDelete} onCancel={() => setToDelete(null)} />
      )}
    </div>
  )
}
