// Minimal CLIP byte-pair tokenizer. Used only when building the label embeddings.
import { readFileSync } from 'node:fs'

const bytes = (() => {
  const keep: number[] = []
  for (let i = 33; i <= 126; i++) keep.push(i)
  for (let i = 161; i <= 172; i++) keep.push(i)
  for (let i = 174; i <= 255; i++) keep.push(i)
  const map = new Map<number, string>()
  let n = 0
  for (let b = 0; b < 256; b++) map.set(b, String.fromCharCode(keep.includes(b) ? b : 256 + n++))
  return map
})()

export function loadTokenizer(file: string): (text: string) => number[] {
  const j = JSON.parse(readFileSync(file, 'utf8'))
  const vocab: Record<string, number> = j.model.vocab
  const ranks = new Map<string, number>(
    j.model.merges.map((m: string | string[], i: number) => [Array.isArray(m) ? m.join(' ') : m, i]),
  )
  const bpe = (word: string): string[] => {
    let parts = [...word]
    parts[parts.length - 1] += '</w>'
    while (parts.length > 1) {
      let best = -1
      let rank = Infinity
      for (let i = 0; i < parts.length - 1; i++) {
        const r = ranks.get(`${parts[i]} ${parts[i + 1]}`) ?? Infinity
        if (r < rank) [best, rank] = [i, r]
      }
      if (best < 0) break
      parts = [...parts.slice(0, best), parts[best]! + parts[best + 1]!, ...parts.slice(best + 2)]
    }
    return parts
  }
  const start = vocab['<|startoftext|>']!
  const end = vocab['<|endoftext|>']!
  return (text) => {
    const words = text.toLowerCase().trim().match(/[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+/gu) ?? []
    const ids = words.flatMap((w) => bpe([...new TextEncoder().encode(w)].map((b) => bytes.get(b)!).join('')).map((t) => vocab[t]!))
    return [start, ...ids.slice(0, 75), end]
  }
}
