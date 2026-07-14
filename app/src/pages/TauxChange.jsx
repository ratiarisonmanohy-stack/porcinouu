import { useState, useEffect } from 'react'
import { Card, PageHeader, Btn, Spinner } from '../components/ui'

const CACHE_KEY = 'taux_change_cache'
const API = 'https://open.er-api.com/v6/latest'

async function fetchRate(base) {
  const res = await fetch(`${API}/${base}`)
  if (!res.ok) throw new Error('Erreur réseau')
  const data = await res.json()
  if (data.result !== 'success') throw new Error('Réponse invalide')
  return data
}

function fmtRate(n, decimals) {
  return Number(n).toLocaleString('fr-MG', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export default function TauxChange() {
  const [rates, setRates] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [usd, eur] = await Promise.all([fetchRate('USD'), fetchRate('EUR')])
      const result = {
        usdToMga: usd.rates.MGA,
        eurToMga: eur.rates.MGA,
        updatedAt: usd.time_last_update_utc,
      }
      setRates(result)
      localStorage.setItem(CACHE_KEY, JSON.stringify(result))
    } catch {
      const cached = localStorage.getItem(CACHE_KEY)
      if (cached) {
        setRates(JSON.parse(cached))
        setError('Hors ligne — dernières valeurs connues affichées.')
      } else {
        setError('Impossible de récupérer le taux de change. Vérifiez votre connexion.')
      }
    }
    setLoading(false)
  }

  if (loading) return <Spinner />

  return (
    <div className="px-4 pb-4">
      <PageHeader title="Taux de change" action={<Btn variant="secondary" onClick={load}>🔄 Actualiser</Btn>} />

      {error && (
        <div className="bg-orange-50 border border-orange-200 text-orange-700 text-sm rounded-lg px-4 py-3 mb-4">
          ⚠️ {error}
        </div>
      )}

      {rates && (
        <>
          <p className="text-xs font-semibold text-slate-500 uppercase mt-2 mb-2 px-1">Dollar américain</p>
          <div className="grid grid-cols-1 gap-3 mb-4">
            <Card className="p-4 flex items-center justify-between">
              <span className="text-slate-600">1 USD</span>
              <span className="font-bold text-slate-800">{fmtRate(rates.usdToMga, 2)} Ar</span>
            </Card>
            <Card className="p-4 flex items-center justify-between">
              <span className="text-slate-600">1 Ar</span>
              <span className="font-bold text-slate-800">{fmtRate(1 / rates.usdToMga, 6)} USD</span>
            </Card>
          </div>

          <p className="text-xs font-semibold text-slate-500 uppercase mt-2 mb-2 px-1">Euro</p>
          <div className="grid grid-cols-1 gap-3 mb-4">
            <Card className="p-4 flex items-center justify-between">
              <span className="text-slate-600">1 EUR</span>
              <span className="font-bold text-slate-800">{fmtRate(rates.eurToMga, 2)} Ar</span>
            </Card>
            <Card className="p-4 flex items-center justify-between">
              <span className="text-slate-600">1 Ar</span>
              <span className="font-bold text-slate-800">{fmtRate(1 / rates.eurToMga, 6)} EUR</span>
            </Card>
          </div>

          <p className="text-xs text-slate-400 text-center">
            Mis à jour : {new Date(rates.updatedAt).toLocaleString('fr-FR')}
          </p>
        </>
      )}
    </div>
  )
}
