import { clean, readDocument, type Mode, type Source, type Note, type Task } from './core'

export const DASH = 'http://127.0.0.1:5000/'
export const BRAIN = 'http://127.0.0.1:8081/'
const ORIGINS = { origins: ['http://127.0.0.1/*'] }
export type Connection = {
  tabId: number
  documentId: string
  name: string
  models: string[]
  cloud: string
}
type Request =
  | { kind: 'check' }
  | { kind: 'task'; owner: string; task: Task }
  | { kind: 'offline' | 'council'; owner: string; question: string; model: string }
type Response = {
  error?: string
  name?: string
  models?: string[]
  cloud?: string
  answer?: string
  saved?: boolean
}
export async function permission() {
  if (!(await chrome.permissions.request(ORIGINS)))
    throw Error('Local access declined. You can continue in Reader mode.')
}
export async function revoke() {
  await chrome.permissions.remove(ORIGINS)
}

// Serialized by Chrome. This function must be self-contained. Only the exact
// dashboard document is eligible. Rely on JARVIS's own api() and session gate.
export async function dashboardCall(req: Request): Promise<Response> {
  if (location.origin !== 'http://127.0.0.1:5000' || location.pathname !== '/' || window.top !== window)
    return { error: 'Use the standard JARVIS dashboard at 127.0.0.1:5000.' }
  const api = (window as any).api
  if (typeof api !== 'function')
    return { error: 'The JARVIS dashboard helper is unavailable. Check your dashboard version.' }
  async function call(path: string, body?: object) {
    const data = await api(path, {
      redirect: 'error',
      signal: AbortSignal.timeout(body ? 155000 : 12000),
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : { method: 'GET' }),
    })
    if (data?.ok !== true) throw Error('Request rejected')
    return data
  }
  let session
  try {
    session = (await call('/api/auth/session')).session
  } catch {
    return { error: 'Sign in on the local JARVIS dashboard, then reconnect.' }
  }
  if (!session || typeof session.name !== 'string' || !session.name)
    return { error: 'Missing operator. Sign in again.' }
  const name = session.name
  if (req.kind === 'check') {
    const [offline, council] = await Promise.all([
      call('/api/offline').catch(() => null),
      call('/api/council').catch(() => null),
    ])
    const inv = offline?.inventory
    const models: string[] =
      inv?.local_only_confirmed === true && Array.isArray(inv.models)
        ? inv.models
            .map((m: any) => m?.name)
            .filter(
              (n: any) =>
                typeof n === 'string' &&
                /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,100}$/.test(n) &&
                !/cloud/i.test(n),
            )
            .slice(0, 100)
        : []
    const cloud =
      typeof council?.model === 'string' &&
      council?.modes?.single === 1 &&
      council.roles?.includes('research')
        ? council.model.slice(0, 200)
        : ''
    return { name, models, cloud }
  }
  if (name !== req.owner) return { error: 'The operator changed. Reconnect before sending.' }
  try {
    if (req.kind === 'task') {
      await call('/api/personal/tasks', req.task)
      return { saved: true }
    }
    const { model, question } = req
    const local = req.kind === 'offline'
    if (
      !['offline', 'council'].includes(req.kind) ||
      !model ||
      !question?.trim() ||
      question.length > (local ? 1000 : 2000)
    )
      return { error: 'Invalid request. Review the model and question.' }
    const data = local
      ? await call('/api/offline', { mode: 'chat', model, question })
      : await call('/api/council', { mode: 'single', role: 'research', model, question, consent: true })
    const result = data?.result,
      text = local ? result?.answer : result?.draft
    if (
      !result ||
      result.model !== model ||
      result.status !== (local ? 'complete' : 'single') ||
      typeof text !== 'string' ||
      !text.trim()
    )
      return { error: 'No complete answer was returned. Check the JARVIS dashboard.' }
    return {
      answer:
        text.slice(0, 6000) +
        ((local ? result.clipped : result.draft_truncated) || text.length > 6000
          ? '\n\n[Response shortened]'
          : ''),
    }
  } catch {
    return {
      error:
        req.kind === 'task'
          ? 'Task status unknown. Check JARVIS Tasks before trying again.'
          : 'Request unsuccessful. Check your operator session, privacy settings and model availability. No automatic retry.',
    }
  }
}

export async function connect() {
  await permission()
  const matches = (await chrome.tabs.query({ currentWindow: true, url: 'http://127.0.0.1/*' })).filter(
    (tab) => tab.id !== undefined && tab.url?.split(/[?#]/)[0] === DASH,
  )
  if (matches.length !== 1)
    throw Error(
      matches.length
        ? 'Keep one JARVIS dashboard open in this window.'
        : 'Open the dashboard in this window and sign in first.',
    )
  const tabId = matches[0].id!
  const [hit] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func: dashboardCall,
    args: [{ kind: 'check' }],
  })
  const v = hit?.result
  if (!v?.name || !hit.documentId)
    throw Error(v?.error || 'Dashboard unavailable. Sign in and try again.')
  return {
    tabId,
    documentId: hit.documentId,
    name: v.name,
    models: v.models || [],
    cloud: v.cloud || '',
  } as Connection
}
async function request(link: Connection, req: Request) {
  let hit
  try {
    ;[hit] = await chrome.scripting.executeScript({
      world: 'MAIN',
      target: { tabId: link.tabId, documentIds: [link.documentId] },
      func: dashboardCall,
      args: [req],
    })
  } catch {
    throw Error(
      req.kind === 'task'
        ? 'Task status unknown. Check Tasks and reconnect.'
        : 'Dashboard closed, reloaded or inaccessible. Reconnect in settings.',
    )
  }
  if (!hit?.result || hit.result.error)
    throw Error(hit?.result?.error || 'No response. Verify the dashboard before retrying.')
  return hit.result
}
export async function ask(
  link: Connection,
  mode: Exclude<Mode, 'reader'>,
  model: string,
  question: string,
) {
  if (!(mode === 'offline' ? link.models.includes(model) : !!model && link.cloud === model))
    throw Error('Select an available JARVIS model.')
  const { answer } = await request(link, { kind: mode, owner: link.name, model, question })
  if (!answer) throw Error('No answer received.')
  return answer
}
export async function addTask(link: Connection, task: Task) {
  if (!(await request(link, { kind: 'task', owner: link.name, task })).saved)
    throw Error('Check JARVIS to confirm the task.')
}

export async function capture(kind: 'Page' | 'Selection', expectedId?: number): Promise<Source> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const tabId = tab?.id
  if (!tabId || (expectedId !== undefined && expectedId !== tabId))
    throw Error('The active tab changed. Try again.')
  if (!tab.url?.match(/^https?:\/\//))
    throw Error('Open a regular website and click the JARVIS toolbar icon there to grant access.')
  if (tab.url.startsWith(DASH) || tab.url.startsWith(BRAIN))
    throw Error('Choose a page outside the private dashboards.')
  const [hit] = await chrome.scripting
    .executeScript({ target: { tabId }, func: readDocument, args: [kind] })
    .catch(() => {
      throw Error('Chrome blocked access. Click the toolbar icon on an ordinary web page and retry.')
    })
  const { text = '', label = '', cut = false } = hit?.result || {}
  const plain = clean(text)
  if (!plain)
    throw Error(
      kind === 'Selection'
        ? 'Highlight ordinary text outside a form, then try again.'
        : 'No readable article found. Try selecting a paragraph.',
    )
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (active?.id !== tabId || active.url !== tab.url) throw Error('Page changed. Review it again.')
  return { kind, tabId, text: plain, label, cut }
}

// Two fixed operations plus an authentication check. Never expose a generic proxy.
async function brainCall(token: string, path: string, body?: Note) {
  if (!/^[!-~]{32,512}$/.test(token))
    throw Error('Enter your Second Brain API token (32–512 characters).')
  const response = await fetch(BRAIN + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10000),
    body: body
      ? JSON.stringify({ ...body, kind: 'note', tags: ['jarvis-connect'], source: 'JARVIS Connect' })
      : undefined,
  }).catch(() => {
    throw Error(
      body
        ? 'Save status unknown. Check Second Brain before retrying.'
        : 'Cannot reach Second Brain at 127.0.0.1:8081. Check the server and permission.',
    )
  })
  if (!response.ok)
    throw Error(
      response.status === 401
        ? 'Second Brain rejected this token.'
        : 'Second Brain request failed (' + response.status + ').',
    )
  return response.json()
}
export async function authBrain(token: string) {
  await permission()
  const data = await brainCall(token, 'api/v1/summary')
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw Error('Unexpected Second Brain response.')
}
export async function searchNotes(token: string, q: string): Promise<Note[]> {
  const data = await brainCall(token, 'api/v1/notes?limit=8&q=' + encodeURIComponent(q.slice(0, 500)))
  if (!Array.isArray(data)) throw Error('Unexpected note list.')
  return data
    .slice(0, 8)
    .filter((n) => typeof n?.body === 'string' && typeof n.title === 'string')
    .map((n) => ({
      title: n.title.slice(0, 240),
      body: n.body.slice(0, 100000),
      project: String(n.project || '').slice(0, 100),
    }))
}
export async function saveNote(token: string, note: Note) {
  const n = await brainCall(token, 'api/v1/notes', note)
  if (!n?.id || n.title !== note.title) throw Error('Check Second Brain to confirm the save.')
}
