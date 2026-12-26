const DEVFINDER = import.meta.env.VITE_API_URL ?? 'https://eoGuuga-devfinder-api.hf.space'
const GITHUB = 'https://api.github.com'

// Below this the profile has nothing to do with the sentence.
const MINIMUM_SCORE = 0.1

const PATIENCE = 150_000
const BETWEEN_ATTEMPTS = 5_000

export class SearchError extends Error {
  constructor(kind, retryAt) {
    super(kind)
    this.kind = kind
    this.retryAt = retryAt
  }
}

async function get(url, signal) {
  let response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new SearchError('offline')
  }
  if (response.status === 404) throw new SearchError('notFound')
  if (response.status === 422) throw new SearchError('tooShort')
  if (url.startsWith(GITHUB) && [403, 429].includes(response.status)) {
    // GitHub says when the limit opens again, in seconds.
    const reset = Number(response.headers.get('x-ratelimit-reset'))
    throw new SearchError('limit', reset ? new Date(reset * 1000) : undefined)
  }
  if (!response.ok) throw new SearchError('unavailable')
  return response.json()
}

// The free server sleeps after two days without visits. Knocking on the door as soon as the page
// opens lets it wake up while the person is still reading.
export function wakeServer() {
  fetch(DEVFINDER, { mode: 'no-cors' }).catch(() => {})
}

// While it wakes up, it refuses connections. So the search insists instead of showing an error.
async function insist(attempt, signal) {
  const start = Date.now()
  for (;;) {
    try {
      return await attempt()
    } catch (error) {
      const mayBeAsleep = ['offline', 'unavailable'].includes(error.kind) && navigator.onLine
      if (!mayBeAsleep || Date.now() - start > PATIENCE) throw error
    }
    await pause(BETWEEN_ATTEMPTS, signal)
  }
}

function pause(time, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, time)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

export async function searchBySentence(sentence, signal) {
  const address = `${DEVFINDER}/api/v1/neural-search?q=${encodeURIComponent(sentence)}`
  const found = await insist(() => get(address, signal), signal)
  const close = found.filter((profile) => profile.score >= MINIMUM_SCORE)
  return close.map((profile) => ({
    username: profile.username,
    name: profile.name || profile.username,
    bio: profile.bio,
    avatar: profile.avatar_url,
    url: profile.html_url,
    score: profile.score,
    // How close it is next to the best result of this search, from 0 to 1.
    closeness: profile.score / close[0].score,
    projects: projectNames(profile.document_text),
  }))
}

// Straight from GitHub: each visitor uses their own request limit, and there is no key to expire.
export async function openUser(username, signal) {
  const path = `${GITHUB}/users/${encodeURIComponent(username)}`
  const [user, projects] = await Promise.all([
    get(path, signal),
    get(`${path}/repos?sort=updated&per_page=5`, signal),
  ])
  return {
    username: user.login,
    name: user.name || user.login,
    bio: user.bio,
    place: user.location,
    avatar: user.avatar_url,
    url: user.html_url,
    projects: projects.map((project) => ({
      name: project.name,
      description: project.description,
      language: project.language,
      url: project.html_url,
    })),
  }
}

// The index keeps one text per profile, with "Project: name." for each project it read.
export function projectNames(text = '') {
  return [...text.matchAll(/Proje(?:ct|to): (.+?)\. /g)].map((match) => match[1])
}
