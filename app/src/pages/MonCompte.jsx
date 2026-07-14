import { useState } from 'react'
import { updatePassword, logout } from '../lib/auth'
import { Card, PageHeader, Btn, Field, Input } from '../components/ui'

export default function MonCompte({ user }) {
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [loading, setLoading] = useState(false)

  async function handlePassword(e) {
    e.preventDefault()
    setErreur('')
    setSucces('')
    if (newPassword.length < 6) {
      setErreur('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (newPassword !== confirm) {
      setErreur('Les mots de passe ne correspondent pas.')
      return
    }
    setLoading(true)
    const { error } = await updatePassword(newPassword)
    if (error) {
      setErreur('Erreur lors de la mise à jour.')
    } else {
      setSucces('Mot de passe modifié avec succès !')
      setNewPassword('')
      setConfirm('')
    }
    setLoading(false)
  }

  async function handleLogout() {
    await logout()
  }

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Mon compte" />

      <Card className="p-4 mb-4">
        <p className="text-sm text-slate-500 mb-1">Connecté en tant que</p>
        <p className="font-semibold text-slate-800">{user?.email}</p>
      </Card>

      <Card className="p-4 mb-4">
        <h3 className="font-semibold text-slate-700 mb-4">Changer le mot de passe</h3>

        {erreur && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
            ⚠️ {erreur}
          </div>
        )}
        {succes && (
          <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3 mb-4">
            ✅ {succes}
          </div>
        )}

        <form onSubmit={handlePassword} className="flex flex-col gap-3">
          <Field label="Nouveau mot de passe" required>
            <Input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Minimum 6 caractères"
            />
          </Field>
          <Field label="Confirmer le mot de passe" required>
            <Input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Répétez le mot de passe"
            />
          </Field>
          <Btn type="submit" disabled={loading}>
            {loading ? 'Enregistrement...' : 'Mettre à jour'}
          </Btn>
        </form>
      </Card>

      <Btn variant="danger" className="w-full" onClick={handleLogout}>
        Se déconnecter
      </Btn>
    </div>
  )
}
