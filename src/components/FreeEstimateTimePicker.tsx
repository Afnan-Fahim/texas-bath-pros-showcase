import { useEffect, useMemo, useRef, useState } from 'react'
import { useServerFn } from '@tanstack/react-start'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { trackLeadEvent, trackScheduleEvent } from '@/lib/tracking'
import { bookFreeEstimate, getFreeEstimateTimes } from '@/lib/freeestimate-booking.functions'

const TZ = 'America/Chicago'
const BOOKING_TRACKED_KEY = 'tbs_booking_tracked'
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric' })
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })

export function FreeEstimateTimePicker({ identity, onBooked, onEnsureSaved, initialTimes }: { identity: { name: string; email: string; phone: string }; onBooked: (startTime: string) => void; onEnsureSaved: () => Promise<string | null>; initialTimes: string[] }) {
  const loadTimes = useServerFn(getFreeEstimateTimes)
  const book = useServerFn(bookFreeEstimate)
  // Times are preloaded by the route loader (SSR), so the calendar renders
  // immediately; refresh() only re-fetches after a failed booking attempt.
  const [times, setTimes] = useState<string[]>(initialTimes)
  const [day, setDay] = useState('')
  const [picked, setPicked] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const tracked = useRef(false)

  const refresh = () => loadTimes({ data: { fresh: true } }).then(r => { setTimes(r.times); setDay(d => d && r.times.some(t => dayKey(t) === d) ? d : '') }).catch(() => setTimes([]))

  // When the page arrives without times (static first load), fetch the saved copy (fast) and live
  // Calendly times together; live times win whenever they arrive. Until either answers, show the
  // empty calendar instead of the "No open times" message.
  const [loading, setLoading] = useState(initialTimes.length === 0)
  useEffect(() => {
    let liveDone = false
    const apply = (r: { times: string[] }) => { if (r.times.length) { setTimes(r.times); setDay(d => d && r.times.some(t => dayKey(t) === d) ? d : '') } }
    const live = loadTimes({ data: { fresh: true } }).then(r => { liveDone = true; apply(r); if (r.times.length) setLoading(false) }).catch(() => {})
    if (initialTimes.length) return
    const saved = loadTimes({ data: {} }).then(r => { if (!liveDone) apply(r); if (r.times.length) setLoading(false) }).catch(() => {})
    void Promise.allSettled([live, saved]).then(() => setLoading(false))
  }, [])

  const days = useMemo(() => {
    const map = new Map<string, string>()
    for (const t of times ?? []) if (!map.has(dayKey(t))) map.set(dayKey(t), t)
    return [...map.entries()]
  }, [times])

  async function schedule() {
    if (!picked || busy) return
    setBusy(true); setError('')
    try {
      const id = await onEnsureSaved()
      if (!id) return
      await book({ data: { submissionId: id, startTime: picked } })
      if (!tracked.current) {
        tracked.current = true
        let already = false
        try { already = !!sessionStorage.getItem(BOOKING_TRACKED_KEY); sessionStorage.setItem(BOOKING_TRACKED_KEY, '1') } catch { /* ignore */ }
        if (!already) { trackScheduleEvent(identity); trackLeadEvent(`calendly:${identity.email}:${identity.phone}`, identity) }
      }
      onBooked(picked)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please pick another time.')
      setPicked(''); refresh()
    } finally { setBusy(false) }
  }

  if (!times.length && loading) return <div><MonthGrid available={new Set()} selected="" onSelect={() => {}} /><p className="mt-3 text-center text-sm text-muted-foreground">Loading open times…</p></div>
  if (!times.length) return <p className="text-base text-navy">No open times right now. Please call or text (210) 717-0507 and we'll get you scheduled.</p>
  return (
    <div>
      <MonthGrid key={days[0]?.[0].slice(0, 7) ?? ''} available={new Set(days.map(([k]) => k))} selected={day} onSelect={(k) => { setDay(k); setPicked('') }} />
      {day && <p className="mt-5 text-sm font-semibold text-navy">Open times for {dayLabel(days.find(([k]) => k === day)?.[1] ?? times[0])}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {times.filter(t => dayKey(t) === day).map(t => (
          <button key={t} type="button" onClick={() => setPicked(t)} className={cn('min-h-12 rounded-lg border text-base font-medium', picked === t ? 'border-navy bg-navy text-navy-foreground' : 'border-primary/40 bg-card text-primary')}>{timeLabel(t)}</button>
        ))}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <Button type="button" onClick={schedule} disabled={!picked || busy} className="mt-6 h-auto min-h-12 w-full bg-check text-base text-navy-foreground shadow hover:bg-check/90">
        {busy ? 'Scheduling…' : 'Claim MY $500.00 OFF'}
      </Button>
    </div>
  )
}

function MonthGrid({ available, selected, onSelect }: { available: Set<string>; selected: string; onSelect: (key: string) => void }) {
  const first = [...available].sort()[0] ?? new Date().toLocaleDateString('en-CA', { timeZone: TZ })
  const [month, setMonth] = useState(() => first.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const startDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const keys = [...available].sort()
  const minMonth = keys[0]?.slice(0, 7) ?? month
  const maxMonth = keys[keys.length - 1]?.slice(0, 7) ?? month
  const shift = (n: number) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setMonth(d.toISOString().slice(0, 7)) }
  const title = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const cells: (number | null)[] = [...Array(startDow).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  return (
    <div className="mx-auto mt-5 max-w-sm rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={month <= minMonth} onClick={() => shift(-1)} className="h-9 w-9 rounded-full text-lg text-navy hover:bg-muted disabled:opacity-30">‹</button>
        <span className="text-base font-semibold text-navy">{title}</span>
        <button type="button" aria-label="Next month" disabled={month >= maxMonth} onClick={() => shift(1)} className="h-9 w-9 rounded-full text-lg text-navy hover:bg-muted disabled:opacity-30">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d} className="py-1">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />
          const key = `${month}-${String(d).padStart(2, '0')}`
          const open = available.has(key)
          return (
            <button key={key} type="button" disabled={!open} onClick={() => onSelect(key)} className={cn('mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm', selected === key ? 'bg-navy font-semibold text-navy-foreground' : open ? 'bg-primary/10 font-semibold text-primary hover:bg-primary/20' : 'text-muted-foreground/40')}>{d}</button>
          )
        })}
      </div>
    </div>
  )
}
