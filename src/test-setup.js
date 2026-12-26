import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  // jsdom has no layout, so it does not know how to scroll.
  Element.prototype.scrollIntoView = vi.fn()
  window.history.replaceState(null, '', '/')
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US')
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
