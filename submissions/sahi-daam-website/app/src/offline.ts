// Registers the service worker, and fetches the larger rehearsal files only when asked.
export const canPrepare = () => 'serviceWorker' in navigator && isSecureContext && !import.meta.env.DEV

export function registerWorker() {
  if (!canPrepare()) return
  const save = () => void navigator.serviceWorker.register('/sw.js').catch(() => {})
  if (document.readyState === 'complete') save()
  else addEventListener('load', save)
}
export async function prepareOffline(on: (done: number, total: number) => void): Promise<boolean> {
  const reg = await navigator.serviceWorker.ready
  const target = reg.active
  if (!target) return false
  return new Promise((ok) => {
    const { port1, port2 } = new MessageChannel()
    let idle = setTimeout(() => ok(false), 120_000)
    port1.onmessage = (e: MessageEvent<{ done: number; total: number; error?: boolean }>) => {
      clearTimeout(idle)
      if (e.data.error) return ok(false)
      on(e.data.done, e.data.total)
      if (e.data.done >= e.data.total) return ok(true)
      idle = setTimeout(() => ok(false), 120_000)
    }
    target.postMessage('prepare', [port2])
  })
}
