import { useEffect, useRef, useState } from 'react'
import { wakeServer } from './api.js'
import { examples, texts } from './texts.js'
import { useSearch } from './useSearch.js'

const WAKING_AFTER = 4_000

export default function App() {
  const [language, setLanguage] = useState(() =>
    navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en',
  )
  const { mode, query, setQuery, result, run, reset } = useSearch()
  const t = texts[language]

  const form = useRef(null)
  const justAsked = useRef(false)

  useEffect(wakeServer, [])

  // On a phone the answer starts below the fold, so asking brings the form to the top.
  useEffect(() => {
    if (!justAsked.current || result.status === 'idle') return
    justAsked.current = false
    form.current.scrollIntoView()
  }, [result])

  useEffect(() => {
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en'
    document.title = `DevFinder: ${t.title.toLowerCase()}`
  }, [language, t])

  function ask(nextMode, text) {
    justAsked.current = true
    run(nextMode, text)
  }

  function submit(event) {
    event.preventDefault()
    ask(mode, query)
  }

  return (
    <div className="page">
      <header className="top">
        <a className="brand" href="./">
          DevFinder
        </a>
        <button className="quiet" type="button" onClick={() => setLanguage(language === 'pt' ? 'en' : 'pt')}>
          {t.otherLanguage}
        </button>
      </header>

      <main>
        <h1>{t.title}</h1>
        <p className="intro">{t.intro}</p>

        <form ref={form} onSubmit={submit} role="search">
          <fieldset className="modes">
            <legend className="hidden">{t.how}</legend>
            {[
              ['sentence', t.bySentence],
              ['user', t.byUser],
            ].map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => reset(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <label className="question" htmlFor="query">
            {mode === 'user' ? t.userLabel : t.sentenceLabel}
          </label>
          <div className="field">
            <input
              id="query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={mode === 'user' ? 39 : 300}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              enterKeyHint="search"
              required
              aria-describedby={mode === 'sentence' ? 'hint' : undefined}
            />
            <button className="main" type="submit">
              {t.search}
            </button>
          </div>
          {mode === 'sentence' && (
            <p className="hint" id="hint">
              {t.sentenceHint}
            </p>
          )}
        </form>

        {mode === 'sentence' && (
          <div className="examples">
            <span id="try">{t.try}</span>
            <ul aria-labelledby="try">
              {examples.map((example) => (
                <li key={example}>
                  <button type="button" lang="en" onClick={() => ask('sentence', example)}>
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Answer result={result} t={t} tryAgain={() => ask(mode, query)} />
      </main>

      <footer>
        <p>{t.sample}</p>
        <p>
          {t.madeBy} <a href="https://eoguuga.github.io/portfolio/">Gustavo Henrick</a>. {t.code}{' '}
          <a href="https://github.com/eoGuuga/devfinder">{t.codeOfApi}</a>,{' '}
          <a href="https://github.com/eoGuuga/devfinder-frontend">{t.codeOfScreen}</a>.
        </p>
      </footer>
    </div>
  )
}

function Answer({ result, t, tryAgain }) {
  const { status, mode, found, kind, retryAt } = result
  const slow = useSlow(status === 'loading')
  const isUser = status === 'done' && mode === 'user'
  const isList = status === 'done' && mode === 'sentence'

  let message = ''
  if (status === 'loading') message = slow ? t.waking : t.searching
  if (status === 'error') message = kind === 'limit' ? t.limit(retryAt) : t.errors[kind]
  if (isUser) message = t.foundUser(found.name)
  if (isList) message = found.length > 0 ? t.found(found.length) : t.nothing

  return (
    <section className={`answer ${status}`}>
      {/* Always on the page, so a screen reader hears each change without hearing the whole list. */}
      <p id="status" role="status" className={isUser ? 'hidden' : 'status'}>
        {message}
      </p>

      {status === 'loading' && (
        <div className="skeleton" aria-hidden="true">
          {Array.from({ length: mode === 'user' ? 1 : 3 }, (_, row) => (
            <div key={row} />
          ))}
        </div>
      )}

      {['offline', 'unavailable'].includes(kind) && (
        <button className="quiet" type="button" onClick={tryAgain}>
          {t.tryAgain}
        </button>
      )}

      {isUser && <User user={found} t={t} />}

      {isList && found.length > 0 && (
        <ol className="results" aria-labelledby="status">
          {found.map((profile, position) => (
            <Profile key={profile.username} profile={profile} first={position === 0} t={t} />
          ))}
        </ol>
      )}
    </section>
  )
}

function useSlow(running) {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setSlow(true), WAKING_AFTER)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [running])

  return slow
}

function Profile({ profile, first, t }) {
  const part = Math.round(profile.closeness * 100)
  return (
    <li className="profile">
      <img src={profile.avatar} alt="" width="56" height="56" loading="lazy" />
      <div>
        <h2>
          <a href={profile.url}>{profile.name}</a> <span className="username">@{profile.username}</span>
        </h2>
        {profile.bio && <p className="bio">{profile.bio}</p>}
        {profile.projects.length > 0 && (
          <p className="projects">
            {t.projects} {profile.projects.join(', ')}
          </p>
        )}
      </div>
      <div className="closeness" role="img" aria-label={t.closeness(part)} style={{ '--part': part }}>
        {first && <span>{t.closest}</span>}
      </div>
    </li>
  )
}

function User({ user, t }) {
  return (
    <article className="user">
      <div className="profile">
        <img src={user.avatar} alt="" width="72" height="72" />
        <div>
          <h2>
            {user.name} <span className="username">@{user.username}</span>
          </h2>
          {user.bio && <p className="bio">{user.bio}</p>}
          {user.place && <p className="projects">{user.place}</p>}
          <p>
            <a href={user.url}>{t.openOnGitHub}</a>
          </p>
        </div>
      </div>
      <h3>{t.latestProjects}</h3>
      {user.projects.length === 0 && <p className="bio">{t.noProjects}</p>}
      <ul className="repositories">
        {user.projects.map((project) => (
          <li key={project.name}>
            <a href={project.url}>{project.name}</a>
            {project.language && <span className="language">{project.language}</span>}
            {project.description && <p className="bio">{project.description}</p>}
          </li>
        ))}
      </ul>
    </article>
  )
}
