import { useState, useEffect } from 'react'
import { client } from './sanityClient'

export function useSanity(query, params = {}) {
  const paramsKey = JSON.stringify(params)
  const key = JSON.stringify([query, paramsKey])
  const [result, setResult] = useState(null)
  const [previousKey, setPreviousKey] = useState(key)
  if (previousKey !== key) { setPreviousKey(key); setResult(null) }

  useEffect(() => {
    let cancelled = false
    client.fetch(query, JSON.parse(paramsKey))
      .then(data => { if (!cancelled) setResult({ key, data, error: null }) })
      .catch(error => { if (!cancelled) setResult({ key, data: null, error }) })
    return () => { cancelled = true }
  }, [query, paramsKey, key])

  const settled = result?.key === key ? result : null
  return { data: settled?.data ?? null, loading: !settled, error: settled?.error ?? null }
}
