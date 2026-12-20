import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Cloud,
  Copy,
  FileText,
  FolderOpen,
  Highlighter,
  Link2,
  LockKeyhole,
  MessageCircle,
  Monitor,
  NotebookPen,
  Paperclip,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  SquarePen,
  Trash2,
  X,
  Unplug,
  BookMarked,
  ExternalLink,
} from 'lucide-react'
import { Mark, Orb } from './art'
import { Article, sampleSource } from './demo'
import {
  type Note,
  type Task,
  type Mode,
  type Source,
  reader,
  promptParts,
  clean,
  clip,
  taskPayload,
  SUMMARY,
  EXPLAIN,
  ACTIONS,
} from './core'
import * as net from './bridge'

declare const DEMO: boolean
type Sheet =
  | 'settings'
  | 'source'
  | 'review'
  | 'notes'
  | 'newNote'
  | 'task'
  | 'clear'
  | 'attach'
  | 'revoke'
  | null
type Message = { question: string; answer: string; engine: string; source?: Source }
const labels: Record<Mode, string> = {
  reader: DEMO ? 'Offline demo' : 'Local reader',
  offline: 'JARVIS Local',
  council: 'JARVIS Cloud',
}
const sampleNotes: Note[] = [
  {
    title: 'Walkway inspection',
    body: 'Inspect expansion joints for debris. Measure vertical motion near the center of the span. Compare readings to the most recent inspection.',
    project: 'Structures',
  },
  {
    title: 'Design glossary',
    body: 'Resonance is an increase in motion when repeated forces match the natural frequency of a structure.',
    project: 'Engineering',
  },
]
function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function Dialog({
  title,
  back,
  children,
  busy,
}: {
  title: string
  back: () => void
  children: ReactNode
  busy: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => {
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) back()
      }}
    >
      <div className="dialogHead">
        <strong>{title}</strong>
        <button className="icon" title="Close" disabled={busy} onClick={back}>
          <X />
        </button>
      </div>
      <div className="dialogBody" inert={busy || undefined}>
        {children}
      </div>
    </dialog>
  )
}
function App() {
  const [page, setPage] = useState(0),
    [projects, setProjects] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [toast, setToast] = useState('')
  const [link, setLink] = useState<net.Connection>(),
    [model, setModel] = useState(''),
    [mode, setMode] = useState<Mode>('reader')
  const [token, setToken] = useState(''),
    [formToken, setFormToken] = useState('')
  const [source, setSource] = useState<Source>(),
    [draft, setDraft] = useState(''),
    [messages, setMessages] = useState<Message[]>([])
  const [search, setSearch] = useState(''),
    [found, setFound] = useState<Note[]>([]),
    [searched, setSearched] = useState(false)
  const [notes, setNotes] = useState<Note[]>(sampleNotes),
    [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState(''),
    [body, setBody] = useState(''),
    [project, setProject] = useState('JARVIS')
  const [date, setDate] = useState(tomorrow()),
    [priority, setPriority] = useState<Task['priority']>('normal')
  const input = useRef<HTMLTextAreaElement>(null),
    chat = useRef<HTMLDivElement>(null),
    timer = useRef<number>(0)
  const [passage, setPassage] = useState(0)
  const parts = promptParts(mode, draft, source, passage)
  const engine = mode === 'council' ? link?.cloud : mode === 'offline' ? model : ''
  const brain = DEMO || !!token,
    jarvis = DEMO || !!link
  const working = useRef(false),
    isReview = useRef(false)
  isReview.current = sheet === 'review'
  function show(next: Sheet) {
    setPassage(0)
    setSheet(next)
    setError('')
    setFormToken('')
  }
  function notify(s: string) {
    setToast(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 3600)
  }
  async function run(fn: () => Promise<void>) {
    if (working.current) return
    working.current = true
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed. Please try again.')
    } finally {
      working.current = false
      setBusy(false)
    }
  }
  function forget() {
    setLink(undefined)
    setMode('reader')
    setModel('')
    setToken('')
    setFormToken('')
    setFound([])
    setSearched(false)
    setSearch('')
    setMessages([])
    setSource(undefined)
    setDraft('')
    setBody('')
    setTitle('')
    setProject('JARVIS')
    setProjects(false)
  }
  function reset() {
    setMessages([])
    setSource(undefined)
    setDraft('')
    setError('')
    setProjects(false)
    show(null)
    window.setTimeout(() => input.current?.focus(), 50)
  }
  function attach(kind: 'Page' | 'Selection', prompt?: string, id?: number) {
    void run(async () => {
      const next = DEMO ? sampleSource(page, kind) : await net.capture(kind, id)
      setSource(next)
      setProjects(false)
      if (prompt) setDraft(prompt)
      show(prompt ? 'review' : 'source')
    })
  }
  const actionRef = useRef<(tabId: number) => void>(() => {})
  actionRef.current = (tabId: number) => {
    if (sheet || draft.trim() || source || working.current) {
      notify('Finish this draft, then use Explain selection.')
      return
    }
    attach('Selection', EXPLAIN, tabId)
  }
  const hubAction = useRef<(view: string) => void>(() => {})
  hubAction.current = (view: string) => {
    if (sheet || working.current) {
      notify('Finish the open dialog first.')
      return
    }
    if (view === 'projects' || view === 'chat') {
      setProjects(view === 'projects')
      return
    }
    if (view === 'jarvis' || view === 'brain') {
      show('settings')
      window.requestAnimationFrame(() =>
        document.getElementById('connect-' + view)?.scrollIntoView({ block: 'start' }),
      )
    }
  }
  useEffect(() => {
    if (DEMO) return
    let id: number | undefined,
      disposed = false
    const claim = async () => {
      if (id === undefined || disposed) return
      const tabId = await chrome.runtime.sendMessage({ type: 'claim', windowId: id }).catch(() => null)
      if (typeof tabId === 'number' && !disposed) actionRef.current(tabId)
    }
    const claimHub = async () => {
      if (id === undefined || disposed) return
      const view = await chrome.runtime
        .sendMessage({ type: 'hub.claim', windowId: id })
        .catch(() => null)
      if (typeof view === 'string' && !disposed) hubAction.current(view)
    }
    const onMessage = (m: any) => {
      if (m?.type === 'hub.check' && m.windowId === id) void claimHub()
      if (m?.type === 'check' && m.windowId === id) void claim()
    }
    const clearPage = (tabId?: number) => {
      if (working.current && isReview.current) return
      setSource((s) => (s?.tabId && (!tabId || s.tabId === tabId) ? undefined : s))
    }
    const onSwitch = (info: { windowId: number }) => {
      if (info.windowId === id) clearPage()
    }
    const onUpdate = (tabId: number, change: { status?: string; url?: string }) => {
      if (change.status === 'loading' || change.url) clearPage(tabId)
    }
    chrome.runtime.onMessage.addListener(onMessage)
    chrome.tabs.onActivated.addListener(onSwitch)
    chrome.tabs.onUpdated.addListener(onUpdate)
    void chrome.windows.getCurrent().then((w) => {
      id = w.id
      return Promise.all([claim(), claimHub()])
    })
    return () => {
      disposed = true
      chrome.runtime.onMessage.removeListener(onMessage)
      chrome.tabs.onActivated.removeListener(onSwitch)
      chrome.tabs.onUpdated.removeListener(onUpdate)
    }
  }, [])
  const prevSource = useRef<Source | undefined>(undefined)
  useEffect(() => {
    if (!source && prevSource.current?.tabId && ['review', 'source'].includes(sheet || '')) {
      show(null)
      notify('Source removed because the page changed.')
    }
    prevSource.current = source
  }, [source, sheet])
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight
  }, [messages, projects])
  function choose(m: Mode) {
    setMode(m)
    setError('')
  }
  function switchPage() {
    setPage(1 - page)
    if (source?.kind !== 'Note') setSource(undefined)
    if (sheet === 'source' || sheet === 'review') show(null)
  }
  function review() {
    if (!draft.trim()) return
    if (DEMO && !source) setSource(sampleSource(page, 'Page'))
    else if (!DEMO && !source && mode === 'reader') {
      show('attach')
      return
    }
    show('review')
  }
  function send() {
    if (parts.invalid || (mode === 'reader' && !source)) return
    void run(async () => {
      const answer =
        mode === 'reader'
          ? reader(draft.trim(), source)
          : await net.ask(link!, mode, engine!, parts.prompt)
      const msg = {
        question: draft.trim(),
        answer,
        engine: labels[mode],
        source: source ? { ...source, text: parts.excerpt } : undefined,
      }
      setMessages((prev) => [...prev.slice(-19), msg])
      setDraft('')
      setSource(undefined)
      show(null)
      setProjects(false)
    })
  }
  function newNote(text = '', name = '') {
    setTitle(clip(name, 240))
    setBody(text)
    setProject('JARVIS')
    show('newNote')
  }
  function newTask(text = '') {
    setTitle(clip(text.replace(/\s+/g, ' '), 200))
    setDate(tomorrow())
    setPriority('normal')
    show('task')
  }
  async function findNotes(query: string) {
    const hits = DEMO
      ? notes.filter((n) =>
          (n.title + ' ' + n.body + ' ' + n.project).toLowerCase().includes(query.toLowerCase()),
        )
      : await net.searchNotes(token, query)
    setFound(hits)
    setSearched(true)
  }
  function noteList() {
    setSearch('')
    setFound(DEMO ? notes : [])
    setSearched(DEMO)
    show('notes')
  }
  const err = error ? (
    <div className="error" role="alert">
      {error}
    </div>
  ) : null
  const info = DEMO
    ? 'Demo data stays in this tab.'
    : mode === 'reader'
      ? 'Text stays in this panel.'
      : 'Only reviewed text is sent.'
  const submit = (text: string, fn: () => void, disabled = false) => (
    <button className="primary" onClick={fn} disabled={disabled || busy}>
      {busy ? 'Working…' : text}
    </button>
  )
  const quick = (icon: ReactNode, text: string, kind: 'Page' | 'Selection', q: string) => (
    <button
      className="quick"
      onMouseDown={(e) => e.preventDefault()}
      disabled={busy}
      onClick={() => attach(kind, q)}
    >
      {icon}
      <span>{text}</span>
      <ArrowUpRight />
    </button>
  )
  const settings = () => show('settings')
  const dialogTitle = {
    settings: 'Connections',
    attach: 'Add context',
    source: 'Review source',
    review: 'Review request',
    clear: 'Start a new chat?',
    notes: 'Search Second Brain',
    newNote: 'Save to Second Brain',
    task: 'Create a JARVIS task',
    revoke: 'Disconnect local services',
  }[sheet || 'settings']
  const shell = (
    <section className="panel" aria-label="JARVIS Connect">
      <header className="bar">
        <div className="brand">
          <Mark />
          <div>
            <b>
              JARVIS <span>Connect</span>
            </b>
            <small>LKNZMZD</small>
          </div>
        </div>
        <div className="buttons">
          <button
            className="icon"
            onClick={() => (messages.length || draft || source ? show('clear') : reset())}
            title="New chat"
            aria-label="New chat"
          >
            <SquarePen />
          </button>
          <button className="icon" onClick={settings} title="Connections" aria-label="Connections">
            <Settings2 />
          </button>
        </div>
      </header>
      <div className="tabs">
        <button aria-pressed={!projects} onClick={() => setProjects(false)}>
          <MessageCircle />
          Chat
        </button>
        <button aria-pressed={projects} onClick={() => setProjects(true)}>
          <FolderOpen />
          Projects
        </button>
      </div>
      {!projects ? (
        <>
          <div className="scroll" ref={chat}>
            {!messages.length ? (
              <div className="welcome">
                <Orb />
                <h2>How can I help?</h2>
                <p>
                  {DEMO
                    ? 'Ask about the article or try a shortcut.'
                    : mode === 'reader'
                      ? 'Explore this page or connect to JARVIS.'
                      : 'Ask a question or add text from this tab.'}
                </p>
                <div className="shortcuts">
                  {quick(<Highlighter />, 'Explain selection', 'Selection', EXPLAIN)}
                  {quick(<FileText />, 'Summarize page', 'Page', SUMMARY)}
                  {quick(<ClipboardCheck />, 'Find next steps', 'Page', ACTIONS)}
                </div>
                {!DEMO && mode === 'reader' && (
                  <button className="inline connect" onClick={settings}>
                    <Link2 />
                    {link ? 'Choose a JARVIS model' : 'Connect to JARVIS'}
                  </button>
                )}
              </div>
            ) : (
              <div className="thread">
                {messages.map((m, i) => (
                  <div key={i} className="exchange">
                    <div className="user">{m.question}</div>
                    {m.source && (
                      <details>
                        <summary>
                          {m.source.kind} · {m.source.label}
                        </summary>
                        <p>{m.source.text}</p>
                      </details>
                    )}
                    <div className="from">
                      <Mark size={24} />
                      {m.engine}
                    </div>
                    <div className="reply">{m.answer}</div>
                    <div className="tools">
                      <button
                        title="Copy answer"
                        aria-label="Copy answer"
                        className="icon"
                        onClick={() =>
                          void run(async () => {
                            await navigator.clipboard.writeText(m.answer)
                            notify('Answer copied')
                          })
                        }
                      >
                        <Copy />
                      </button>
                      <button onClick={() => newNote(m.answer, m.question)}>
                        <NotebookPen />
                        Save note
                      </button>
                      <button
                        onClick={() =>
                          newTask(m.answer.split('\n').find((l) => l.trim().length > 20) || m.question)
                        }
                      >
                        <ClipboardCheck />
                        Task
                      </button>
                    </div>
                    {m.source && (
                      <button
                        className="inline reuse"
                        onClick={() => {
                          setSource({ ...m.source!, tabId: undefined })
                          input.current?.focus()
                        }}
                      >
                        <Plus />
                        Reuse excerpt
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <footer className="compose">
            {!sheet && err}
            {toast && !sheet && (
              <div role="status" className="toast">
                {toast}
              </div>
            )}
            <div className="box">
              {source && (
                <div className="attached">
                  <button onClick={() => show('source')}>
                    <FileText />
                    {source.kind} · {source.label}
                  </button>
                  <button title="Remove context" onClick={() => setSource(undefined)}>
                    <X />
                  </button>
                </div>
              )}
              <textarea
                ref={input}
                value={draft}
                aria-label="Your question"
                placeholder={
                  DEMO
                    ? 'Ask about this article…'
                    : mode === 'reader'
                      ? 'Find something in the text…'
                      : 'Ask JARVIS…'
                }
                onChange={(e) => setDraft(e.target.value)}
                maxLength={2400}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    review()
                  }
                }}
              />
              <div className="boxTools">
                <button
                  className="icon attach"
                  title="Add context"
                  aria-label="Add context"
                  onClick={() => show('attach')}
                >
                  <Paperclip />
                </button>
                <button className="mode" title="Choose a connection" onClick={settings}>
                  <i className={mode === 'council' ? 'gold' : ''} />
                  {labels[mode]}
                  <ChevronDown />
                </button>
                <button
                  className="go"
                  title="Review question"
                  aria-label="Review question"
                  disabled={!draft.trim() || busy}
                  onClick={review}
                >
                  <ArrowUp />
                </button>
              </div>
            </div>
            <div className="privacy">
              <LockKeyhole />
              {info}
            </div>
          </footer>
        </>
      ) : (
        <div className="scroll projects">
          <h2>Projects</h2>
          <p>
            {DEMO
              ? 'Try saving a note or task. Demo records clear when you reload.'
              : 'Connect your local tools to work with notes and tasks.'}
          </p>
          <div className="card">
            <div className="row">
              <BrainCircuit />
              <strong>Second Brain</strong>
              <small>{DEMO ? 'Demo' : token ? 'Linked' : 'Offline'}</small>
            </div>
            <p>Find a note for your question or save an answer.</p>
            {brain ? (
              <div className="duo">
                <button onClick={noteList}>
                  <Search />
                  Find notes
                </button>
                <button onClick={() => newNote()}>
                  <Plus />
                  New note
                </button>
              </div>
            ) : (
              <button className="inline" onClick={settings}>
                Connect Second Brain <ChevronRight />
              </button>
            )}
          </div>
          <div className="card">
            <div className="row">
              <ClipboardCheck />
              <strong>JARVIS Tasks</strong>
              <small>{DEMO ? 'Demo' : link ? 'Linked' : 'Offline'}</small>
            </div>
            <p>Create a reminder with a deadline and priority.</p>
            {jarvis ? (
              <button className="inline" onClick={() => newTask()}>
                <Plus />
                Create task
              </button>
            ) : (
              <button className="inline" onClick={settings}>
                Connect JARVIS <ChevronRight />
              </button>
            )}
            {DEMO &&
              tasks.map((t, i) => (
                <div className="record" key={i}>
                  {t.title}
                  <small>
                    {new Date(t.due * 1000).toLocaleString()} · {t.priority}
                  </small>
                </div>
              ))}
          </div>
          {toast && !sheet && (
            <div role="status" className="toast">
              {toast}
            </div>
          )}
          {!sheet && err}
          <button className="inline" onClick={() => setProjects(false)}>
            <ArrowLeft />
            Back to chat
          </button>
        </div>
      )}
      {sheet && (
        <Dialog key={sheet} title={dialogTitle} busy={busy} back={() => show(null)}>
          {sheet === 'settings' && (
            <>
              {DEMO ? (
                <>
                  <div className="notice">
                    <ShieldCheck />
                    Interactive demo · no network requests
                  </div>
                  <p>
                    Try the highlighted passage or select other article text. This preview uses sentence
                    matching and a small glossary. It has no live AI connection.
                  </p>
                  <p>
                    In Chrome, use this screen to link a signed-in JARVIS dashboard or a private Second
                    Brain workspace. Notes and tasks here are temporary samples.
                  </p>
                  {submit('Back to demo', () => show(null))}
                </>
              ) : (
                <>
                  <div className="row">
                    <Monitor />
                    <strong>Answer mode</strong>
                  </div>
                  <label className="choice">
                    <input
                      type="radio"
                      name="mode"
                      checked={mode === 'reader'}
                      onChange={() => choose('reader')}
                    />{' '}
                    Local reader
                  </label>
                  <p>Keyword search, key sentences and a small glossary. No AI or network.</p>
                  {link && (
                    <>
                      <div className="notice">
                        <Check />
                        Linked as {link.name}
                      </div>
                      {link.models.length > 0 ? (
                        <>
                          <label className="choice">
                            <input
                              type="radio"
                              name="mode"
                              checked={mode === 'offline'}
                              onChange={() => choose('offline')}
                            />{' '}
                            JARVIS Local
                          </label>
                          <select
                            aria-label="Local model"
                            value={model}
                            onChange={(e) => {
                              setModel(e.target.value)
                              choose('offline')
                            }}
                          >
                            {link.models.map((m) => (
                              <option key={m}>{m}</option>
                            ))}
                          </select>
                          <p>Uses your dashboard’s local-only Ollama setup.</p>
                        </>
                      ) : (
                        <p>
                          No local model found. Check Offline AI, local-only settings and operator role.
                        </p>
                      )}
                      {link.cloud && (
                        <>
                          <label className="choice">
                            <input
                              type="radio"
                              name="mode"
                              checked={mode === 'council'}
                              onChange={() => choose('council')}
                            />{' '}
                            JARVIS Cloud
                          </label>
                          <p>
                            NVIDIA · {link.cloud} · Confirm each request before it leaves this device.
                          </p>
                        </>
                      )}
                      {submit('Use ' + labels[mode], () => show(null))}
                    </>
                  )}
                  <div className="divider" />
                  <div className="row">
                    <Mark size={24} />
                    <strong id="connect-jarvis">JARVIS dashboard</strong>
                  </div>
                  <p>
                    Sign in at 127.0.0.1:5000 and leave one dashboard tab open in this window.
                    Connecting checks the operator and model list.
                  </p>
                  <button className="inline" onClick={() => void chrome.tabs.create({ url: net.DASH })}>
                    Open dashboard <ExternalLink />
                  </button>
                  {submit(
                    link ? 'Refresh dashboard' : 'Link dashboard',
                    () =>
                      void run(async () => {
                        const conn = await net.connect()
                        if (link && link.name !== conn.name) forget()
                        setLink(conn)
                        setModel(conn.models[0] || '')
                        setMode(conn.models.length ? 'offline' : 'reader')
                        document.querySelector('.dialogBody')?.scrollTo(0, 0)
                      }),
                  )}
                  <div className="divider" />
                  <div className="row">
                    <BrainCircuit />
                    <strong id="connect-brain">Second Brain</strong>
                  </div>
                  {token ? (
                    <>
                      <div className="notice">
                        <Check />
                        Connected for this panel session
                      </div>
                      <button
                        className="inline"
                        onClick={() => {
                          setToken('')
                          setFound([])
                          setSearch('')
                          setSearched(false)
                          if (source?.kind === 'Note') setSource(undefined)
                        }}
                      >
                        <Unplug />
                        Disconnect notes
                      </button>
                    </>
                  ) : (
                    <>
                      <p>
                        Uses the local API at 127.0.0.1:8081. The token stays in panel memory until you
                        disconnect or close the panel.
                      </p>
                      <label>
                        Second Brain API token
                        <input
                          type="password"
                          autoComplete="off"
                          maxLength={512}
                          value={formToken}
                          onChange={(e) => setFormToken(e.target.value)}
                        />
                      </label>
                      {submit(
                        'Link Second Brain',
                        () =>
                          void run(async () => {
                            await net.authBrain(formToken)
                            setToken(formToken)
                            setFormToken('')
                          }),
                        !formToken,
                      )}
                    </>
                  )}
                  <p>
                    Chrome grants optional access to HTTP on 127.0.0.1 across ports. This extension uses
                    only the two services above. Revoke access to clear the panel and remove the grant.
                  </p>
                  <button
                    className="inline"
                    onClick={() =>
                      void chrome.tabs.create({
                        url:
                          chrome.runtime
                            .getManifest()
                            .externally_connectable!.matches![0].slice(0, -1) + '#connections',
                      })
                    }
                  >
                    Website and setup guide <ExternalLink />
                  </button>
                  <button className="inline" onClick={() => show('revoke')}>
                    <Unplug />
                    Revoke local access
                  </button>
                </>
              )}
            </>
          )}
          {sheet === 'revoke' && (
            <>
              <p>
                This disconnects both services and clears chat, credentials and drafts from this panel.
                Saved project records remain in their respective apps.
              </p>
              {submit(
                'Revoke and clear',
                () =>
                  void run(async () => {
                    await net.revoke()
                    forget()
                    show(null)
                    notify('Disconnected')
                  }),
              )}
            </>
          )}
          {sheet === 'clear' && (
            <>
              <p>
                Clear this conversation, attached text and current draft? Saved notes and tasks stay in
                their projects.
              </p>
              {submit('Clear and start over', reset)}
              <button className="secondary" onClick={() => show(null)}>
                Cancel
              </button>
            </>
          )}
          {sheet === 'attach' && (
            <>
              <p>
                {mode === 'reader'
                  ? 'The reader needs a source to search. Choose what to read.'
                  : 'Add one source to this request. Previous messages are excluded.'}
              </p>
              <button className="quick" onClick={() => attach('Selection')}>
                <Highlighter />
                <span>Selected text</span>
                <ChevronRight />
              </button>
              <button className="quick" onClick={() => attach('Page')}>
                <FileText />
                <span>Current page</span>
                <ChevronRight />
              </button>
              <button className="quick" onClick={brain ? noteList : settings}>
                <BookMarked />
                <span>Second Brain note</span>
                <ChevronRight />
              </button>
              {mode === 'reader' && !DEMO && (
                <button className="inline" onClick={settings}>
                  Ask JARVIS without a source <ChevronRight />
                </button>
              )}
            </>
          )}
          {(sheet === 'source' || sheet === 'review') && (
            <>
              {sheet === 'review' && (
                <>
                  <div className={'notice' + (mode === 'council' ? ' warn' : '')}>
                    {mode === 'council' ? <Cloud /> : <Monitor />}
                    {labels[mode]}
                    {engine ? ' · ' + engine : ''}
                  </div>
                  {mode === 'council' && (
                    <p>
                      <b>This sends the reviewed prompt through JARVIS to NVIDIA.</b> Only submit text
                      you have permission to share.
                    </p>
                  )}
                  <label>
                    Question
                    <textarea
                      rows={2}
                      value={draft}
                      maxLength={2400}
                      onChange={(e) => {
                        setDraft(e.target.value)
                        setPassage(0)
                      }}
                    />
                  </label>
                </>
              )}
              {source ? (
                <>
                  <label>
                    {source.kind} · {source.label}
                    <textarea
                      rows={sheet === 'review' ? 6 : 11}
                      maxLength={16000}
                      value={source.text}
                      onChange={(e) => {
                        setSource({ ...source, text: e.target.value })
                        setPassage(0)
                      }}
                    />
                  </label>
                  <div className="row minor">
                    {source.text.length.toLocaleString()} characters
                    {source.cut ? ' · Capture limited to the first 16,000' : ''}
                    <button
                      className="inline"
                      onClick={() => {
                        setSource(undefined)
                        show(null)
                      }}
                    >
                      <Trash2 />
                      Remove
                    </button>
                  </div>
                  <p>Review and remove sensitive details. Automatic masking can miss information.</p>
                  {sheet === 'source' &&
                    submit(
                      'Attach to question',
                      () => {
                        show(null)
                        setTimeout(() => input.current?.focus(), 50)
                      },
                      !source.text.trim(),
                    )}
                </>
              ) : (
                sheet === 'review' && <p>Question only. No page or chat history attached.</p>
              )}
              {sheet === 'review' && (
                <>
                  {mode !== 'reader' && (
                    <>
                      <div className={'count' + (parts.shortened ? ' warn' : '')}>
                        {parts.shortened
                          ? 'Excerpt limited to characters ' +
                            (parts.start + 1) +
                            '–' +
                            parts.end +
                            ' of ' +
                            source?.text.length +
                            '. Choose the passage to include.'
                          : parts.prompt.length +
                            ' / ' +
                            parts.limit +
                            ' characters including instructions.'}
                      </div>
                      {parts.count > 1 && (
                        <div className="pager passages">
                          <button
                            title="Previous passage"
                            aria-label="Previous passage"
                            disabled={parts.index === 0 || busy}
                            onClick={() => setPassage(parts.index - 1)}
                          >
                            <ArrowLeft />
                          </button>
                          <span>
                            Passage {parts.index + 1} of {parts.count}
                          </span>
                          <button
                            title="Next passage"
                            aria-label="Next passage"
                            disabled={parts.index === parts.count - 1 || busy}
                            onClick={() => setPassage(parts.index + 1)}
                          >
                            <ChevronRight />
                          </button>
                        </div>
                      )}
                      <details key={parts.index} open={parts.shortened}>
                        <summary>Exact prompt for {link?.name}</summary>
                        <p>{parts.prompt}</p>
                      </details>
                      <p>Only this prompt is included. No earlier turns or page address.</p>
                    </>
                  )}
                  {parts.invalid && <div className="error">{parts.invalid}</div>}
                  {submit(
                    mode === 'council'
                      ? 'Approve and send to NVIDIA'
                      : mode === 'offline'
                        ? 'Send to local JARVIS'
                        : DEMO
                          ? 'Run offline demo'
                          : 'Run local reader',
                    send,
                    !!parts.invalid || (mode === 'reader' && !source),
                  )}
                  {busy && (
                    <p role="status">
                      Waiting for the dashboard. Closing the panel cannot cancel an accepted request.
                    </p>
                  )}
                </>
              )}
            </>
          )}
          {sheet === 'notes' && (
            <>
              <label>
                Search notes
                <input
                  type="search"
                  maxLength={500}
                  placeholder="Keywords or leave blank"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void run(() => findNotes(search))
                  }}
                />
              </label>
              {submit('Search Second Brain', () => void run(() => findNotes(search)))}
              {searched && !found.length && <p>No matches in Second Brain.</p>}
              {found.map((n, i) => (
                <button
                  key={i}
                  className="noteResult"
                  disabled={!n.body.trim()}
                  onClick={() => {
                    setProjects(false)
                    setSource({
                      kind: 'Note',
                      label: n.title,
                      text: clip(clean(n.body), 16000),
                      cut: n.body.length > 16000,
                    })
                    show('source')
                  }}
                >
                  <b>{n.title}</b>
                  <span>
                    {n.project || 'Unfiled'} · {clip(n.body, 92) || 'Empty note'}
                  </span>
                </button>
              ))}
            </>
          )}
          {(sheet === 'newNote' || sheet === 'task') && (
            <>
              <div className="notice">
                {sheet === 'task' ? <ClipboardCheck /> : <BrainCircuit />}
                {DEMO
                  ? 'Demo only · stored until reload'
                  : sheet === 'task'
                    ? 'JARVIS Tasks · ' + (link?.name || 'not connected')
                    : 'Second Brain · local workspace'}
              </div>
              <label>
                Title
                <input
                  maxLength={sheet === 'task' ? 200 : 240}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              {sheet === 'newNote' ? (
                <>
                  <label>
                    Project
                    <input
                      value={project}
                      maxLength={100}
                      onChange={(e) => setProject(e.target.value)}
                    />
                  </label>
                  <label>
                    Note
                    <textarea
                      rows={7}
                      maxLength={100000}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                    />
                  </label>
                  {brain
                    ? submit(
                        DEMO ? 'Save demo note' : 'Save note',
                        () =>
                          void run(async () => {
                            const note = {
                              title: title.trim(),
                              project: project.trim(),
                              body: body.trim(),
                            }
                            if (DEMO) setNotes([note, ...notes])
                            else await net.saveNote(token, note)
                            setBody('')
                            setTitle('')
                            show(null)
                            notify('Note saved to Second Brain')
                          }),
                        !title.trim() || !body.trim(),
                      )
                    : submit('Connect Second Brain first', settings)}
                </>
              ) : (
                <>
                  <label>
                    Due · local time
                    <input
                      type="datetime-local"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                  <label>
                    Priority
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as Task['priority'])}
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                  <p>One-time reminder. Only the title, deadline, priority and recurrence are saved.</p>
                  {jarvis
                    ? submit(
                        DEMO ? 'Create demo task' : 'Create task',
                        () =>
                          void run(async () => {
                            const task = taskPayload(title, date, priority)
                            if (DEMO) setTasks([task, ...tasks])
                            else await net.addTask(link!, task)
                            setTitle('')
                            show(null)
                            notify('JARVIS task created')
                          }),
                        !title.trim() || !date,
                      )
                    : submit('Connect JARVIS first', settings)}
                </>
              )}
            </>
          )}
          {err}
        </Dialog>
      )}
    </section>
  )
  return DEMO ? (
    <main className="demo">
      <Article index={page} onChange={switchPage} />
      {shell}
    </main>
  ) : (
    shell
  )
}
createRoot(document.getElementById('root')!).render(<App />)
