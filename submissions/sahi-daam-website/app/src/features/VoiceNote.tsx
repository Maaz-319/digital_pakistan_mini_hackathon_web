// The voice message under the quotation. It plays the recording in src/audio when there is one, and this device's voice until then.
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n/index.ts'
import { Icon } from '../ui/parts.tsx'
import { speak, stop, useVoice } from '../voice/speech.ts'

/**
 * To change the message, replace src/audio/quaid.mp3 and build again. It travels inside the app's own code on purpose:
 * download managers seize anything that looks like a sound file and leave the page with nothing.
 */
const FILE: (() => Promise<string>) | undefined = Object.values(import.meta.glob<string>('../audio/quaid.{mp3,m4a,ogg,wav}', { query: '?inline', import: 'default' })).at(0)
const EN = 'Black-marketing is another curse. Muhammad Ali Jinnah, address to the first Constituent Assembly, 11 August 1947.'
const UR = 'چور بازاری ایک اور لعنت ہے۔ محمد علی جناح، پہلی دستور ساز اسمبلی سے خطاب، 11 اگست 1947۔ یہ ترجمہ ہے۔'
// How loud the recording really is, in 44 equal steps, measured from src/audio/quaid.mp3.
const MEASURED = [14,20,20,36,90,88,91,76,23,54,78,62,73,61,20,51,97,67,76,100,72,63,19,83,98,82,81,78,75,84,84,65,75,85,56,21,60,41,75,69,26,24,21,20]
const BARS = FILE ? MEASURED : Array.from({ length: 44 }, (_, i) => 22 + Math.round(Math.abs(Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.43 + 1) * 0.4) * 78))
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function VoiceNote({ onPlaying }: { onPlaying: (on: boolean) => void }) {
  const { t, lang } = useT()
  const voice = useVoice()
  const audio = useRef<HTMLAudioElement>(null)
  const [filePlaying, setFilePlaying] = useState(false)
  const [mine, setMine] = useState(false)
  const [at, setAt] = useState(0)
  const [length, setLength] = useState(FILE ? 23.75 : 0)
  const [failed, setFailed] = useState(false)
  /** Where the shopper last slid to, also while the sound is still being fetched. */
  const wanted = useRef<number | null>(null)
  const run = useRef({ from: 0, since: 0, seconds: 1 })
  const playing = FILE ? filePlaying : mine && voice.speaking

  useEffect(() => onPlaying(playing), [playing, onPlaying])
  useEffect(() => () => onPlaying(false), [onPlaying])

  // The device does not say how far it has read, so its place is worked out from the time passed.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const a = audio.current
      if (FILE) return a && a.duration && setAt(a.currentTime / a.duration)
      const { from, since, seconds } = run.current
      setAt(Math.min(0.99, from + (performance.now() - since) / 1000 / seconds))
    }, 80)
    return () => clearInterval(id)
  }, [playing])
  // Reading finished by itself: back to the start.
  useEffect(() => {
    if (FILE || !mine || voice.speaking) return
    setMine(false)
    setAt(0)
  }, [mine, voice.speaking])

  const read = (from: number) => {
    // Without an Urdu voice the English original is read. Urdu is never read by an English voice.
    for (const [text, l] of lang === 'ur' ? ([[UR, 'ur'], [EN, 'en']] as const) : ([[EN, 'en']] as const)) {
      const words = text.split(' ')
      const first = Math.min(words.length - 1, Math.floor(from * words.length))
      run.current = { from: first / words.length, since: performance.now(), seconds: text.length / 13 }
      if (speak(words.slice(first).join(' '), l)) {
        setMine(true)
        return setFailed(false)
      }
    }
    setFailed(true)
  }
  /** Fetched on the first press, then kept. */
  const load = useRef<Promise<void> | null>(null)
  const ready = () =>
    (load.current ??= (async () => {
      const sound = await (await fetch(await FILE!())).blob()
      const a = audio.current
      // The shopper may have moved on to another page meanwhile.
      if (!a) throw new Error('left')
      const loaded = new Promise((ok, no) => {
        a.addEventListener('loadedmetadata', ok, { once: true })
        a.addEventListener('error', no, { once: true })
      })
      a.src = URL.createObjectURL(sound)
      await loaded
    })().catch((e) => {
      load.current = null
      throw e
    }))
  useEffect(
    () => () => {
      const src = audio.current?.src
      if (src) URL.revokeObjectURL(src)
    },
    [],
  )
  /** Fetched as the mouse or the keyboard reaches the button, so pressing it starts at once. */
  const early = () => void (FILE && ready().catch(() => {}))
  const toggle = () => {
    const a = audio.current
    if (FILE && a) {
      if (!a.paused) return a.pause()
      return void ready()
        .then(() => {
          if (wanted.current !== null) a.currentTime = wanted.current * a.duration
          wanted.current = null
          return a.play()
        })
        .then(() => setFailed(false))
        .catch(() => setFailed(true))
    }
    if (playing) {
      // Paused, not finished, so the place is kept.
      setMine(false)
      return stop()
    }
    read(at)
  }
  const slide = (to: number) => {
    setAt(to)
    const a = audio.current
    if (FILE) {
      if (a?.duration) a.currentTime = to * a.duration
      else wanted.current = to
    } else if (playing) read(to)
  }
  const seconds = at * (FILE ? length : run.current.seconds)

  return (
    <div className="vnote-wrap">
      <div className={`vnote ${playing ? 'on' : ''}`} role="group" aria-label={t('voice.note')}>
        <button className="vnote-play" onClick={toggle} onPointerEnter={early} onFocus={early} aria-label={t(playing ? 'voice.note.pause' : 'voice.note.play')} aria-describedby="narration-note">
          <Icon name={playing ? 'pause' : 'play'} size={24} />
        </button>
        <div className="vnote-wave" dir="ltr">
          <span className="vnote-bars" aria-hidden="true">
            {BARS.map((h, i) => (
              <i key={i} className={i / BARS.length < at ? 'past' : ''} style={{ height: `${h}%`, animationDelay: `${-(i % 7) * 130}ms` }} />
            ))}
          </span>
          <input type="range" min="0" max="100" step="1" value={Math.round(at * 100)} onChange={(e) => slide(Number(e.target.value) / 100)} aria-label={t('voice.note.place')} aria-valuetext={clock(seconds)} />
        </div>
        <span className="vnote-time num" dir="ltr" aria-hidden="true">
          {clock(FILE && !at ? length : at ? seconds : 0)}
        </span>
        {FILE && <audio ref={audio} onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} onPlay={() => (stop(), setFilePlaying(true))} onPause={() => setFilePlaying(false)} onEnded={() => setAt(0)} />}
      </div>
      <p id="narration-note" className="small vnote-said" role={failed ? 'status' : undefined}>
        {failed ? t(FILE ? 'voice.note.failed' : 'voice.missing', { lang: t(lang === 'ur' ? 'voice.urdu' : 'voice.english') }) : t(FILE ? 'voice.note.team' : 'open.narration.note')}
      </p>
    </div>
  )
}
