import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { expect, test, vi } from 'vitest'
import App from './App.jsx'

const WES = {
  username: 'wesbos',
  name: 'Wes Bos',
  bio: 'I create courses',
  avatar_url: 'https://example.com/wes.png',
  html_url: 'https://github.com/wesbos',
  document_text: 'Wes Bos. Hamilton. Projeto: JavaScript30. Descrição: 30 days. Linguagem: HTML.. Projeto: hot-tips. Descrição: x',
  score: 0.2,
}
const DAN = { ...WES, username: 'gaearon', name: 'dan', bio: '', score: 0.15, document_text: '' }
const FAR = { ...WES, username: 'far', name: 'Far Away', score: 0.05 }

const answer = (body, status = 200, headers = {}) => () =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers }))

// Each entry answers one part of the internet. Whatever is not listed answers with an empty 200.
function internet(routes) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url, options) => {
    const route = Object.keys(routes).find((part) => String(url).includes(part))
    return route ? routes[route](url, options) : Promise.resolve(new Response('{}'))
  })
}

async function search(text, mode) {
  if (mode) await userEvent.click(screen.getByRole('radio', { name: mode }))
  await userEvent.type(screen.getByRole('textbox'), text)
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
}

test('lists the profiles from the closest to the farthest, without the ones that are too far', async () => {
  internet({ 'neural-search': answer([WES, DAN, FAR]) })
  render(<App />)
  await search('someone who teaches React')

  const list = await screen.findByRole('list', { name: '2 profiles, from the closest to the farthest' })
  const [first, second] = within(list).getAllByRole('listitem')
  expect(first).toHaveTextContent('Wes Bos @wesbosI create coursesProjects: JavaScript30, hot-tipsclosest')
  expect(within(first).getByRole('img', { name: 'Closeness: 100% of the first result' })).toBeVisible()
  expect(within(first).getByRole('link')).toHaveAttribute('href', 'https://github.com/wesbos')
  expect(within(second).getByRole('img', { name: 'Closeness: 75% of the first result' })).toBeVisible()
})

test('asking brings the form to the top, because on a phone the answer starts below the fold', async () => {
  internet({ 'neural-search': answer([WES]) })
  render(<App />)
  expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'PHP framework maintainer' }))
  await screen.findByText('1 profile came close')
  expect(Element.prototype.scrollIntoView.mock.contexts).toEqual([screen.getByRole('search')])
})

test('asks for more when the sentence is too short, without calling the server', async () => {
  const fetch = internet({})
  render(<App />)
  await search('ab')
  expect(screen.getByRole('status')).toHaveTextContent('Write at least three letters.')
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('says so when nothing came close', async () => {
  internet({ 'neural-search': answer([FAR]) })
  render(<App />)
  await search('underwater basket weaving')
  expect(await screen.findByText(/No profile in the sample came close/)).toBeVisible()
})

test('an example searches right away, and the address can be shared', async () => {
  const fetch = internet({ 'neural-search': answer([WES]) })
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: 'PHP framework maintainer' }))

  expect(await screen.findByText('1 profile came close')).toBeVisible()
  expect(window.location.search).toBe('?q=PHP+framework+maintainer')
  expect(fetch.mock.calls.at(-1)[0]).toContain('?q=PHP%20framework%20maintainer')
})

test('a shared address opens with the result', async () => {
  window.history.replaceState(null, '', '/?q=teaches+React')
  internet({ 'neural-search': answer([WES]) })
  render(<App />)
  expect(await screen.findByText('1 profile came close')).toBeVisible()
  expect(screen.getByRole('textbox')).toHaveValue('teaches React')
})

test('knocks on the server as soon as the page opens', () => {
  const fetch = internet({})
  render(<App />)
  expect(fetch).toHaveBeenCalledWith('https://eoGuuga-devfinder-api.hf.space', { mode: 'no-cors' })
})

test('while the server wakes up, it explains the wait and keeps trying', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  let attempts = 0
  internet({
    'neural-search': () => {
      attempts += 1
      return attempts < 3 ? Promise.reject(new TypeError('Failed to fetch')) : answer([WES])()
    },
  })
  window.history.replaceState(null, '', '/?q=teaches+React')
  render(<App />)

  expect(await screen.findByText('Searching…')).toBeVisible()
  await act(() => vi.advanceTimersByTimeAsync(4_100))
  expect(screen.getByText(/The server was asleep and is waking up/)).toBeVisible()
  await act(() => vi.advanceTimersByTimeAsync(6_000))
  expect(await screen.findByText('1 profile came close')).toBeVisible()
})

test('gives up after two minutes and a half, and lets the person try again', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  let awake = false
  internet({ 'neural-search': () => (awake ? answer([WES])() : answer({}, 503)()) })
  window.history.replaceState(null, '', '/?q=teaches+React')
  render(<App />)
  await act(() => vi.advanceTimersByTimeAsync(160_000))
  expect(screen.getByRole('status')).toHaveTextContent("The server didn't answer properly")

  awake = true
  await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(
    screen.getByRole('button', { name: 'Try again' }),
  )
  expect(await screen.findByText('1 profile came close')).toBeVisible()
})

test('a slow old answer never replaces the new one', async () => {
  let answerOld
  internet({
    'q=first%20search': () => new Promise((resolve) => (answerOld = resolve)),
    'q=PHP': answer([DAN]),
  })
  render(<App />)
  await search('first search')
  await userEvent.click(screen.getByRole('button', { name: 'PHP framework maintainer' }))
  await screen.findByRole('link', { name: 'dan' })

  await act(async () => answerOld(new Response(JSON.stringify([WES]))))
  expect(screen.queryByText('Wes Bos')).not.toBeInTheDocument()
})

test('opens one user with the latest projects, straight from GitHub', async () => {
  internet({
    '/repos': answer([{ name: 'linux', description: 'Kernel', language: 'C', html_url: 'https://github.com/torvalds/linux' }]),
    'users/torvalds': answer({ login: 'torvalds', name: 'Linus Torvalds', location: 'Portland, OR', html_url: 'https://github.com/torvalds', avatar_url: 'x' }),
  })
  render(<App />)
  await search('torvalds', 'By username')

  expect(await screen.findByRole('heading', { name: 'Linus Torvalds @torvalds' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'linux' })).toHaveAttribute('href', 'https://github.com/torvalds/linux')
  expect(window.location.search).toBe('?user=torvalds')
})

const HALF_PAST_TEN = String(new Date(2026, 11, 26, 10, 30).getTime() / 1000)

test.each([
  [404, {}, 'This user does not exist on GitHub.'],
  [403, { 'x-ratelimit-reset': HALF_PAST_TEN }, 'GitHub is limiting requests from your network. Try again at 10:30 AM.'],
  [429, {}, 'GitHub is limiting requests from your network. Try again in a while.'],
])('explains when GitHub answers %i', async (status, headers, message) => {
  internet({ 'api.github.com': answer({}, status, headers) })
  render(<App />)
  await search('someone', 'By username')
  expect(await screen.findByText(message)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
})

test('speaks the language of the browser, and changes when asked', async () => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('pt-BR')
  internet({})
  render(<App />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ache um dev descrevendo o que ele faz')
  expect(document.documentElement).toHaveAttribute('lang', 'pt-BR')

  await userEvent.click(screen.getByRole('button', { name: 'English' }))
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Find a developer by describing what they do')
  expect(document.documentElement).toHaveAttribute('lang', 'en')
})

test('has no accessibility problems that a machine can find', async () => {
  internet({ 'neural-search': answer([WES, DAN]) })
  const { container } = render(<App />)
  await search('someone who teaches React')
  await screen.findByRole('list', { name: /2 profiles/ })
  // jsdom has no layout, so contrast was measured in a real browser.
  const { violations } = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  expect(violations.map((violation) => violation.id)).toEqual([])
})
