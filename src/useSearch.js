import { useCallback, useEffect, useRef, useState } from 'react'
import { openUser, searchBySentence } from './api.js'

const EMPTY = { status: 'idle' }

// The search lives in the address, so a result can be shared and the back button works.
function readAddress() {
  const params = new URLSearchParams(window.location.search)
  if (params.has('user')) return { mode: 'user', query: params.get('user') }
  return { mode: 'sentence', query: params.get('q') ?? '' }
}

function writeAddress(mode, query) {
  const params = new URLSearchParams({ [mode === 'user' ? 'user' : 'q']: query })
  if (window.location.search !== `?${params}`) window.history.pushState(null, '', `?${params}`)
}

export function useSearch() {
  const [mode, setMode] = useState(() => readAddress().mode)
  const [query, setQuery] = useState(() => readAddress().query)
  const [result, setResult] = useState(EMPTY)
  const running = useRef(null)

  const run = useCallback(async (nextMode, text) => {
    // A new search cancels the one before it, so a slow old answer never replaces a new one.
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller

    const clean = text.trim()
    setMode(nextMode)
    setQuery(text)
    if (nextMode === 'sentence' && clean.length < 3) {
      setResult({ status: 'error', kind: 'tooShort' })
      return
    }

    writeAddress(nextMode, clean)
    setResult({ status: 'loading', mode: nextMode })
    try {
      const search = nextMode === 'user' ? openUser : searchBySentence
      const found = await search(clean, controller.signal)
      if (!controller.signal.aborted) setResult({ status: 'done', mode: nextMode, found })
    } catch (error) {
      if (controller.signal.aborted) return
      setResult({ status: 'error', kind: error.kind ?? 'unavailable', retryAt: error.retryAt })
    }
  }, [])

  const reset = useCallback((nextMode) => {
    running.current?.abort()
    setMode(nextMode)
    setQuery('')
    setResult(EMPTY)
  }, [])

  useEffect(() => {
    function follow() {
      const address = readAddress()
      if (address.query) run(address.mode, address.query)
      else reset(address.mode)
    }
    follow()
    window.addEventListener('popstate', follow)
    return () => {
      window.removeEventListener('popstate', follow)
      running.current?.abort()
    }
  }, [run, reset])

  return { mode, query, setQuery, result, run, reset }
}
