import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DICT } from '../src/i18n/dict.ts'
import { PRODUCTS } from '../src/data/catalog.ts'

const URDU = /[\u0600-\u06ff]/
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []))

describe('dictionary', () => {
  const same = new Set(['lang.en', 'lang.ur'])
  it('has real text in both languages', () => {
    for (const [k, [en, ur]] of Object.entries(DICT)) {
      expect([k, en.trim().length > 0, ur.trim().length > 0]).toEqual([k, true, true])
      if (!same.has(k)) expect([k, URDU.test(ur)]).toEqual([k, true])
    }
  })
  it('fills in the same values in both languages', () => {
    for (const [k, [en, ur]] of Object.entries(DICT)) expect([k, vars(ur)]).toEqual([k, vars(en)])
  })
  it('has no unused or unknown keys', () => {
    const src = files('src').filter((f) => !f.includes('dict.ts')).map((f) => readFileSync(f, 'utf8')).join('\n')
    const stems = [...src.matchAll(/`([a-z.-]+\.)\$\{/g)].map((m) => m[1]!)
    const unused = Object.keys(DICT).filter((k) => !src.includes(`'${k}'`) && !src.includes(`"${k}"`) && !stems.some((s) => k.startsWith(s)))
    expect(unused).toEqual([])
  })
  it('names every product in Urdu', () => {
    for (const p of PRODUCTS) for (const b of [p.name, ...p.variants.map((v) => v.name)]) expect([p.id, URDU.test(b[1])]).toEqual([p.id, true])
  })
})
