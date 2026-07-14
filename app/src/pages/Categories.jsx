import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { db } from '../lib/db'
import { Card, PageHeader, Btn, Field, Input, Select, Badge, Spinner, Empty, ConfirmDialog } from '../components/ui'

const ICONES = ['💰', '🍽️', '🚗', '🏠', '💊', '🎉', '📚', '🧾', '💼', '💵', '🎁', '📱', '⚡', '💧', '🐷']
const COULEURS = ['green', 'blue', 'red', 'orange', 'purple', 'slate']

export default function Categories() {
  const [categories, setCategories] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [saving, setSaving] = useState(false)

  const [nom, setNom] = useState('')
  const [type, setType] = useState('depense')
  const [icone, setIcone] = useState('💰')
  const [couleur, setCouleur] = useState('green')

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('categories').select('*').order('type').order('nom')
    setCategories(data || [])
  }

  function openNew() {
    setEditing(null)
    setNom('')
    setType('depense')
    setIcone('💰')
    setCouleur('green')
    setShowForm(true)
  }

  function openEdit(c) {
    setEditing(c)
    setNom(c.nom)
    setType(c.type)
    setIcone(c.icone)
    setCouleur(c.couleur)
    setShowForm(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { nom, type, icone, couleur }
    if (editing) await db.update('categories', editing.id, payload)
    else await db.insert('categories', payload)
    setSaving(false)
    setShowForm(false)
    load()
  }

  async function handleDelete() {
    await db.delete('categories', toDelete.id)
    setToDelete(null)
    load()
  }

  if (categories === null) return <Spinner />

  const revenus = categories.filter(c => c.type === 'revenu')
  const depenses = categories.filter(c => c.type === 'depense')

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Catégories" action={<Btn onClick={openNew}>+ Ajouter</Btn>} />

      {categories.length === 0 && <Empty message="Aucune catégorie, ajoutez-en une." />}

      {depenses.length > 0 && (
        <>
          <p className="text-xs font-semibold text-slate-500 uppercase mt-2 mb-2 px-1">Dépenses</p>
          <div className="flex flex-col gap-2 mb-4">
            {depenses.map(c => (
              <Card key={c.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{c.icone}</span>
                  <span className="font-medium text-slate-800">{c.nom}</span>
                  <Badge color={c.couleur}>dépense</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
                  <button onClick={() => setToDelete(c)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {revenus.length > 0 && (
        <>
          <p className="text-xs font-semibold text-slate-500 uppercase mt-2 mb-2 px-1">Revenus</p>
          <div className="flex flex-col gap-2 mb-4">
            {revenus.map(c => (
              <Card key={c.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{c.icone}</span>
                  <span className="font-medium text-slate-800">{c.nom}</span>
                  <Badge color={c.couleur}>revenu</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => openEdit(c)} className="text-slate-400 hover:text-slate-600 text-sm">✏️</button>
                  <button onClick={() => setToDelete(c)} className="text-slate-400 hover:text-red-500 text-sm">🗑️</button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-semibold text-lg text-slate-800 mb-4">{editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h3>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Field label="Nom" required>
                <Input value={nom} onChange={e => setNom(e.target.value)} placeholder="Ex: Alimentation" required />
              </Field>
              <Field label="Type" required>
                <Select value={type} onChange={e => setType(e.target.value)}>
                  <option value="depense">Dépense</option>
                  <option value="revenu">Revenu</option>
                </Select>
              </Field>
              <Field label="Icône">
                <div className="flex flex-wrap gap-2">
                  {ICONES.map(i => (
                    <button key={i} type="button" onClick={() => setIcone(i)}
                      className={`text-xl w-10 h-10 rounded-lg border flex items-center justify-center ${icone === i ? 'border-green-600 bg-green-50' : 'border-slate-200'}`}>
                      {i}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Couleur">
                <div className="flex flex-wrap gap-2">
                  {COULEURS.map(c => (
                    <button key={c} type="button" onClick={() => setCouleur(c)}>
                      <Badge color={c}>{couleur === c ? '✓ ' : ''}{c}</Badge>
                    </button>
                  ))}
                </div>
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
          message={`Supprimer la catégorie "${toDelete.nom}" ?`}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
