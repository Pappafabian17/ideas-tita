import { useCallback, useEffect, useState } from 'react'
import { categoriesApi } from './api'

export function useCategoryList(publicOnly = false) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const key = String(publicOnly) + ':' + attempt
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    categoriesApi.list(publicOnly, controller.signal)
      .then((categories) => { if (active) setResult({ key, categories, error: null }) })
      .catch((error) => { if (active && error.name !== 'AbortError') setResult({ key, categories: [], error }) })
    return () => { active = false; controller.abort() }
  }, [publicOnly, key])
  return result?.key === key ? { ...result, loading: false, retry } : { categories: [], error: null, loading: true, retry }
}