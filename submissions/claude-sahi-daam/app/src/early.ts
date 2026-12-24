/** What the shopper did with the ready-made opening before the app took over. */
type Early = { what: string; index: number; done: boolean }
declare global {
  interface Window {
    sahiDaamEarly?: Early
  }
}
let price = ''

export function readEarly(root: HTMLElement) {
  price = root.querySelector<HTMLInputElement>('.strip input')?.value ?? ''
  // The opening has already been seen moving into place, so it must not do so twice.
  if (root.childElementCount && !document.documentElement.classList.contains('boot')) document.documentElement.dataset.drawn = ''
}
/** Called by the page itself, because React brings a ready-made page to life in stages. Puts back a typed price and carries out an early tap. */
export function replayEarly() {
  document.documentElement.classList.remove('boot')
  const box = document.querySelector<HTMLInputElement>('.strip input')
  if (price && box) {
    // React already holds the typed text as known, so it is cleared and put back for the change to be noticed.
    for (const text of ['', price]) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, text)
      box.dispatchEvent(new Event('input', { bubbles: true }))
    }
    price = ''
  }
  const e = window.sahiDaamEarly
  if (!e || e.done) return
  e.done = true
  // One step later, so the typed price has been taken in first.
  if (e.index >= 0) setTimeout(() => document.querySelectorAll<HTMLElement>(e.what)[e.index]?.click())
}
