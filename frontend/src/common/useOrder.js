import { useState } from 'react'
import useApi from './useApi'

const FINISHED = ['delivered', 'cancelled']

// Charge une commande du client connecté (GET /orders/{ref}).
// `pollMs` : si > 0, la commande est rechargée régulièrement (suivi en direct)
// jusqu'à ce qu'elle soit livrée ou annulée.
export default function useOrder(id, { pollMs = 0 } = {}) {
  const [finished, setFinished] = useState(false)
  const res = useApi(`/orders/${id}`, { pollMs: finished ? 0 : pollMs })

  const nowFinished = FINISHED.includes(res.data?.status)
  if (nowFinished !== finished) setFinished(nowFinished)

  return { order: res.data, setOrder: res.setData, status: res.status, refresh: res.reload }
}
