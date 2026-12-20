// The menu passes a short-lived intent only. Never store Chrome's selectionText.
const pending = new Map<number, { tabId: number; expires: number }>()
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() =>
    chrome.contextMenus.create({
      id: 'explain',
      title: 'Explain selection with JARVIS',
      contexts: ['selection'],
      documentUrlPatterns: ['http://*/*', 'https://*/*'],
    }),
  )
})
chrome.action.onClicked.addListener((tab) => {
  if (tab.windowId !== undefined) void chrome.sidePanel.open({ windowId: tab.windowId })
})
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'explain' || !tab?.id || !tab.windowId || info.editable) return
  const windowId = tab.windowId
  pending.set(windowId, { tabId: tab.id, expires: Date.now() + 8000 })
  void chrome.sidePanel
    .open({ windowId })
    .then(() => chrome.runtime.sendMessage({ type: 'check', windowId }))
    .catch(() => {})
})
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (sender.url !== chrome.runtime.getURL('panel.html') || msg?.type !== 'claim') return
  const intent = pending.get(msg.windowId)
  pending.delete(msg.windowId)
  send(intent && intent.expires > Date.now() ? intent.tabId : null)
})

// A trusted page may ask to show one panel view. All grants, service calls,
// page reads and writes stay behind separate interactions inside the panel.
type HubView = 'chat' | 'jarvis' | 'brain' | 'projects'
const hubPending = new Map<number, { view: HubView; expires: number }>()
const lastOpen = new Map<number, number>()
const hubs = new Set(
  chrome.runtime
    .getManifest()
    .externally_connectable!.matches!.map((pattern) => new URL(pattern).origin),
)
chrome.runtime.onMessageExternal.addListener((message, sender, respond) => {
  const windowId = sender.tab?.windowId
  if (
    sender.id ||
    sender.frameId !== 0 ||
    !sender.origin ||
    !hubs.has(sender.origin) ||
    !sender.url ||
    !sender.url.startsWith(sender.origin + '/') ||
    !sender.tab?.active ||
    windowId === undefined ||
    windowId < 0 ||
    !message ||
    Object.keys(message).length !== 2 ||
    message.type !== 'jarvis.open' ||
    !['chat', 'jarvis', 'brain', 'projects'].includes(message.view)
  )
    return
  const now = Date.now()
  if (now - (lastOpen.get(windowId) || 0) < 1200) {
    respond({ status: 'wait' })
    return
  }
  lastOpen.set(windowId, now)
  hubPending.set(windowId, { view: message.view, expires: now + 20000 })
  const signal = () => chrome.runtime.sendMessage({ type: 'hub.check', windowId }).catch(() => {})
  void chrome.sidePanel
    .open({ windowId })
    .then(() => {
      void signal()
      respond({ status: 'opened' })
    })
    .catch(() => {
      void signal()
      respond({ status: 'toolbar' })
    })
  return true
})
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.url !== chrome.runtime.getURL('panel.html') || msg?.type !== 'hub.claim') return
  const job = hubPending.get(msg.windowId)
  hubPending.delete(msg.windowId)
  respond(job && job.expires > Date.now() ? job.view : null)
})
