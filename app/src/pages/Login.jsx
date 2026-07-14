import { useState } from 'react'
import { login, signUp } from '../lib/auth'
import { Btn, Field, Input } from '../components/ui'

export default function Login() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erreur, setErreur] = useState('')
  const [succes, setSucces] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setErreur('')
    setSucces('')
    setLoading(true)

    if (mode === 'login') {
      const { error } = await login(email, password)
      if (error) setErreur('Email ou mot de passe incorrect.')
    } else {
      if (password.length < 6) {
        setErreur('Le mot de passe doit contenir au moins 6 caractères.')
        setLoading(false)
        return
      }
      const { error } = await signUp(email, password)
      if (error) {
        setErreur(error.message === 'User already registered'
          ? 'Un compte existe déjà avec cet email.'
          : "Erreur lors de la création du compte.")
      } else {
        setSucces('Compte créé ! Vérifiez votre email pour confirmer, puis connectez-vous.')
        setMode('login')
      }
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <img src="/icon-192.png" alt="Porcinouu" className="w-20 h-20 rounded-2xl shadow-lg mb-4" />
          <h1 className="text-2xl font-bold text-slate-800">Porcinouu</h1>
          <p className="text-sm text-slate-500 mt-1">Gestion financière personnelle</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-slate-700 mb-5">
            {mode === 'login' ? 'Connexion' : 'Créer un compte'}
          </h2>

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

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field label="Email" required>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="votre@email.com"
                autoComplete="email"
                required
              />
            </Field>
            <Field label="Mot de passe" required>
              <Input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
            </Field>
            <Btn type="submit" disabled={loading} className="w-full mt-2">
              {loading ? 'Patientez...' : mode === 'login' ? 'Se connecter' : 'Créer le compte'}
            </Btn>
          </form>

          <button
            onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setErreur(''); setSucces('') }}
            className="w-full text-center text-sm text-green-700 font-medium mt-4 hover:underline"
          >
            {mode === 'login' ? "Pas encore de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
          </button>
        </div>
      </div>
    </div>
  )
}
