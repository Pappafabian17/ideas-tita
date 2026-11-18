import { useCallback, useEffect, useState } from 'react'
import { apiClient } from '../api/client'

export function useProducts(category) {
  const [attempt, setAttempt] = useState(0)
  const key = category + ':' + attempt
  const [result, setResult] = useState(null)
  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    apiClient.get('/api/products/public?category=' + encodeURIComponent(category), {
      authenticated: false, signal: controller.signal,
    })
      .then((products) => {
        if (!cancelled) setResult({ key, products, error: null })
      })
      .catch((error) => {
        if (!cancelled && error.name !== 'AbortError') setResult({ key, products: [], error })
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [category, key])

  return result?.key === key
    ? { ...result, loading: false, retry }
    : { products: [], loading: true, error: null, retry }
}