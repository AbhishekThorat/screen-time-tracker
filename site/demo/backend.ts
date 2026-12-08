// The website demo's stand-in for the Rust backend (src-tauri/src/lib.rs).
//
// The demo runs the app's real frontend (src/main.ts, src/popover.ts, src/reports.ts); only
// `invoke` is swapped for this class (see tauri-core.ts). It mirrors the commands the
// frontend calls, with the same rules: a pause closes the open lap, a lap under 3 seconds is
// dropped, unlocking resumes unless you paused it yourself, and so on.
//
// Everything lives in memory in the visitor's tab. Nothing is stored and nothing is sent
// anywhere; reloading the page starts over. The history is made up, from a fixed seed, so
// every visitor sees the same believable year.

export interface Lap {
  start_time: number;
  end_time?: number;
  duration?: number;
}

export interface DayRecord {
  date: string;
  total_duration: number;
  laps: Lap[];
  is_active: boolean;
}

export interface CurrentStatus {
  day_key: string;
  current_lap_duration: number;
  current_lap_start_timestamp: number;
  total_session_duration: number;
  is_active: boolean;
}

interface Session {
  day_key: string;
  current_lap_start_timestamp: number;
  is_paused: boolean;
  user_paused: boolean;
}

export type DemoEvent = "expand" | "quit" | "relaunch" | "change";

const now = () => Math.floor(Date.now() / 1000);
const MIN = 60;

export function keyOf(d: Date): string {
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// Small, seeded PRNG (mulberry32): the same "random" history on every visit.
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const between = (r: () => number, lo: number, hi: number) => lo + (hi - lo) * r();

// One made-up day of laps: a working day with a lunch break on weekdays, the odd evening,
// sometimes a short weekend session, and a few days off.
function plannedLaps(date: Date): Lap[] {
  const key = keyOf(date);
  const r = rng(seedOf(key));
  const dow = date.getDay();
  const weekend = dow === 0 || dow === 6;
  const weekSeed = rng(seedOf(`w${Math.floor(date.getTime() / (7 * 86400e3))}`));
  const holidayWeek = weekSeed() < 0.05;
  const at = (h: number) => Math.floor(new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / 1000 + h * 3600);

  const laps: Lap[] = [];
  const push = (s: number, e: number) => {
    const start = Math.round(s), end = Math.round(e);
    if (end - start >= 3 * MIN) laps.push({ start_time: start, end_time: end, duration: end - start });
  };

  if (holidayWeek || (!weekend && r() < 0.05)) return laps;
  if (weekend) {
    if (r() < 0.3) {
      let t = at(between(r, 10.5, 15));
      for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) {
        const len = between(r, 20, 80) * MIN;
        push(t, t + len);
        t += len + between(r, 10, 60) * MIN;
      }
    }
    return laps;
  }

  let t = at(between(r, 8.4, 9.6));
  const end = at(between(r, 17.6, 19.3));
  let lunched = false;
  while (t < end) {
    const focus = r() < 0.55;
    const len = (focus ? between(r, 28, 105) : between(r, 4, 24)) * MIN;
    push(t, Math.min(t + len, end));
    t += len;
    if (!lunched && t > at(12.6)) {
      t += between(r, 35, 65) * MIN;
      lunched = true;
    } else {
      t += between(r, 2, 14) * MIN;
    }
  }
  if (r() < 0.2) {
    let e = at(between(r, 20.8, 21.8));
    for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) {
      const len = between(r, 15, 55) * MIN;
      push(e, e + len);
      e += len + between(r, 5, 15) * MIN;
    }
  }
  return laps;
}

const completedTotal = (laps: Lap[]) => laps.reduce((a, l) => a + (l.duration ?? 0), 0);

export class DemoBackend {
  private records = new Map<string, DayRecord>();
  private session: Session | null = null;
  private running = true;
  private listeners = new Map<DemoEvent, Set<() => void>>();

  constructor() {
    this.reset();
  }

  // About a year of history up to yesterday, plus today so far with a lap running now.
  reset(): void {
    this.records.clear();
    const today = new Date();
    for (let back = 380; back >= 1; back--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
      const laps = plannedLaps(d);
      if (laps.length) this.records.set(keyOf(d), { date: keyOf(d), total_duration: completedTotal(laps), laps, is_active: false });
    }

    const t = now();
    const midnight = Math.floor(new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() / 1000);
    const laps = plannedLaps(today).filter((l) => (l.end_time ?? 0) <= t - MIN);
    const lastEnd = laps.length ? laps[laps.length - 1].end_time! : midnight;
    const openFrom = Math.max(midnight + 30, Math.min(t - 30, Math.max(lastEnd + 4 * MIN, t - Math.floor(between(Math.random, 9, 26) * MIN))));
    laps.push({ start_time: openFrom });
    const key = keyOf(today);
    this.records.set(key, { date: key, total_duration: completedTotal(laps), laps, is_active: true });
    this.session = { day_key: key, current_lap_start_timestamp: openFrom, is_paused: false, user_paused: false };
    this.running = true;
    this.emit("change");
  }

  get isRunning(): boolean {
    return this.running;
  }

  on(event: DemoEvent, fn: () => void): void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn);
  }

  private emit(event: DemoEvent): void {
    this.listeners.get(event)?.forEach((fn) => fn());
  }

  // ---- the app's commands ---------------------------------------------------

  invoke(cmd: string, args: Record<string, unknown> = {}): unknown {
    if (!this.running) throw "The app isn't running";
    const result = this.run(cmd, args);
    // Only commands that change something are news; the frames poll the getters constantly.
    if (!cmd.startsWith("get_")) this.emit("change");
    return result;
  }

  private run(cmd: string, args: Record<string, unknown>): unknown {
    switch (cmd) {
      case "get_current_status": return this.status();
      case "get_current_day_laps": return this.session ? this.records.get(this.session.day_key)?.laps ?? [] : [];
      case "get_all_day_records": return [...this.records.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
      case "start_day": return this.startDay();
      case "start_day_from_notification": return this.session?.is_paused ? this.addLap() : this.startDay();
      case "end_day": return this.endDay();
      case "add_lap": return this.addLap();
      case "stop_lap": return this.stopLap();
      case "merge_day_into_previous": return this.merge(String(args.date));
      case "show_main_window": this.emit("expand"); return null;
      case "quit_app": this.quit(); return null;
      default: throw `Unknown command: ${cmd}`;
    }
  }

  private status(): CurrentStatus | null {
    const s = this.session;
    if (!s) return null;
    const total = completedTotal(this.records.get(s.day_key)?.laps ?? []);
    return {
      day_key: s.day_key,
      current_lap_duration: s.is_paused ? 0 : now() - s.current_lap_start_timestamp,
      current_lap_start_timestamp: s.current_lap_start_timestamp,
      total_session_duration: total,
      is_active: !s.is_paused,
    };
  }

  private today(): DayRecord | undefined {
    return this.session ? this.records.get(this.session.day_key) : undefined;
  }

  private openLap(): Lap | undefined {
    const laps = this.today()?.laps ?? [];
    const last = laps[laps.length - 1];
    return last && last.duration === undefined ? last : undefined;
  }

  private closeOpenLap(): void {
    const lap = this.openLap();
    if (!lap) return;
    const t = now();
    lap.end_time = t;
    lap.duration = t - lap.start_time;
    this.retotal();
  }

  private retotal(): void {
    const rec = this.today();
    if (rec) rec.total_duration = completedTotal(rec.laps);
  }

  private startDay(): string {
    if (this.session) throw "Already tracking today's session";
    const key = keyOf(new Date());
    const t = now();
    const rec = this.records.get(key) ?? { date: key, total_duration: 0, laps: [], is_active: true };
    rec.laps.push({ start_time: t });
    rec.is_active = true;
    this.records.set(key, rec);
    this.session = { day_key: key, current_lap_start_timestamp: t, is_paused: false, user_paused: false };
    return `Started tracking for ${key}`;
  }

  private endDay(): DayRecord {
    if (!this.session) throw "No active session";
    this.closeOpenLap();
    const rec = this.today()!;
    rec.is_active = false;
    this.session = null;
    return { ...rec, laps: [...rec.laps] };
  }

  private addLap(): string {
    if (!this.session) throw "No active session";
    const lap = this.openLap();
    if (lap && now() - lap.start_time > 1) this.closeOpenLap();
    const t = now();
    this.today()?.laps.push({ start_time: t });
    Object.assign(this.session, { current_lap_start_timestamp: t, is_paused: false, user_paused: false });
    return "New lap added successfully - session resumed";
  }

  private stopLap(): string {
    const s = this.session;
    if (!s) throw "No active session";
    if (s.is_paused) throw "Session is already paused";
    const lap = this.openLap();
    if (lap && now() - lap.start_time < 3) {
      this.today()!.laps.pop();
      Object.assign(s, { is_paused: true, user_paused: true });
      return "Very short lap removed - session paused";
    }
    this.closeOpenLap();
    Object.assign(s, { is_paused: true, user_paused: true });
    return "Lap stopped - session paused";
  }

  private merge(date: string): string {
    const target = [...this.records.keys()].filter((k) => k < date).sort().pop();
    if (!target) throw `No earlier day to merge ${date} into`;
    const source = this.records.get(date);
    if (!source) throw `No record for ${date}`;
    this.records.delete(date);
    const dest = this.records.get(target)!;
    dest.laps = [...dest.laps, ...source.laps].sort((a, b) => a.start_time - b.start_time);
    dest.total_duration = completedTotal(dest.laps);
    dest.is_active = source.is_active;
    if (this.session?.day_key === date) this.session.day_key = target;
    return `Merged ${date} into ${target}`;
  }

  // ---- what the operating system does, simulated ----------------------------

  // Locking the screen closes the open lap, as the real app's lock detection does.
  lockScreen(): void {
    const s = this.session;
    if (!this.running || !s || s.is_paused) return;
    this.closeOpenLap();
    Object.assign(s, { is_paused: true, user_paused: false });
    this.emit("change");
  }

  // Unlocking starts a new lap, unless you had paused tracking yourself.
  unlockScreen(): void {
    const s = this.session;
    if (!this.running || !s || !s.is_paused || s.user_paused) return;
    const t = now();
    this.today()?.laps.push({ start_time: t });
    Object.assign(s, { current_lap_start_timestamp: t, is_paused: false });
    this.emit("change");
  }

  get isLocked(): boolean {
    return !!this.session && this.session.is_paused && !this.session.user_paused;
  }

  // Quit saves and exits; the open lap ends where the app stopped watching.
  private quit(): void {
    this.closeOpenLap();
    if (this.session && !this.session.is_paused) Object.assign(this.session, { is_paused: true, user_paused: false });
    this.running = false;
    this.emit("quit");
  }

  // Opening it again the same day continues that day with a new lap, as at login.
  relaunch(): void {
    this.running = true;
    this.unlockScreen();
    this.emit("relaunch");
    this.emit("change");
  }
}

declare global {
  interface Window {
    __screenTimeDemo?: DemoBackend;
  }
}

// One backend per page: the popover and the full window are separate frames, and share the
// page's backend so they stay in step, just like the real app's two windows.
export function sharedBackend(): DemoBackend {
  try {
    const top = window.parent;
    if (top && top !== window && top.__screenTimeDemo) return top.__screenTimeDemo;
  } catch {
    // A page on another origin embedded this frame; use a backend of our own.
  }
  window.__screenTimeDemo ??= new DemoBackend();
  return window.__screenTimeDemo;
}
