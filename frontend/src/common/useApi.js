import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from './api'

// Charge une ressource de l'API (GET) et expose { data, meta, status, error, reload, setData }.
// `pollMs` > 0 : rechargement automatique (suivi en direct, liste des commandes…).
export default function useApi(url, { params, pollMs = 0 } = {}) {
  const [body, setBody] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ok | notfound | error
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const paramsKey = JSON.stringify(params ?? {})

  useEffect(() => {
    let alive = true
    api
      .get(url, { params: JSON.parse(paramsKey) })
      .then((res) => {
        if (!alive) return
        setBody(res.data)
        setStatus('ok')
        setError('')
      })
      .catch((e) => {
        if (!alive) return
        setStatus(e.response?.status === 404 ? 'notfound' : 'error')
        setError(errorMessage(e))
      })
    return () => {
      alive = false
    }
  }, [url, paramsKey, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    if (!pollMs) return
    const t = setInterval(reload, pollMs)
    return () => clearInterval(t)
  }, [pollMs, reload])

  // Mise à jour locale de `data` (ex. après une action réussie), sans recharger
  const setData = useCallback((update) => {
    setBody((b) => ({ ...b, data: typeof update === 'function' ? update(b?.data) : update }))
  }, [])

  return { data: body?.data ?? null, meta: body?.meta ?? null, status, error, reload, setData }
}
