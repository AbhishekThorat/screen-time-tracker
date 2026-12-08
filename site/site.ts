// The product page. It owns the demo backend that both demo frames (the popover and the full
// window, which run the app's real frontend) share, and plays the part of macOS: the menu
// bar, locking the screen, quitting and reopening the app.
import { DemoBackend } from "./demo/backend";

const backend = new DemoBackend();
// Set before any frame loads, so both frames find it (see sharedBackend in demo/backend.ts).
window.__screenTimeDemo = backend;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tray = $<HTMLButtonElement>("tray");
const pop = $("pop");
const popFrame = $<HTMLIFrameElement>("popFrame");
const popNote = $("popNote");
const winFrame = $<HTMLIFrameElement>("winFrame");
const win = $("window");
const lockBtn = $<HTMLButtonElement>("lockBtn");
const sysState = $("sysState");

// Frames get their pages only now, after the backend exists.
const load = (f: HTMLIFrameElement) => { f.src = f.dataset.src!; };
const unload = (f: HTMLIFrameElement) => { f.src = "about:blank"; };
load(popFrame);
load(winFrame);

// ---- menu bar ---------------------------------------------------------------

const clock = $("clock");
const tick = () => {
  const d = new Date();
  clock.textContent = `${d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}  ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
};
tick();
setInterval(tick, 1000);

function showPopover(open: boolean): void {
  pop.hidden = !open;
  tray.setAttribute("aria-expanded", String(open));
}

tray.addEventListener("click", () => {
  if (!backend.isRunning) {
    backend.relaunch();
    return;
  }
  showPopover(pop.hidden);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !pop.hidden) showPopover(false);
});

// ---- what the app asks of the page --------------------------------------------

// "Expand full window" in the popover.
backend.on("expand", () => {
  win.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  win.classList.remove("raised");
  void win.offsetWidth; // restart the highlight
  win.classList.add("raised");
});

// "Quit": the app's windows go away and the icon leaves the menu bar.
backend.on("quit", () => {
  unload(popFrame);
  unload(winFrame);
  popFrame.hidden = true;
  tray.classList.add("gone");
  tray.title = "The app has quit. Click to open it again.";
  popNote.textContent = "The app has quit, so nothing is being timed. Click the icon to open it again, as you would from Applications.";
  popNote.hidden = false;
  showPopover(true);
});

backend.on("relaunch", () => {
  tray.classList.remove("gone");
  tray.title = "Screen Time Tracker";
  popNote.hidden = true;
  popFrame.hidden = false;
  load(popFrame);
  load(winFrame);
  showPopover(true);
});

// ---- the simulated Mac --------------------------------------------------------

function describe(): void {
  const status = backend.isRunning ? (backend.invoke("get_current_status") as { is_active: boolean } | null) : null;
  lockBtn.textContent = backend.isLocked ? "Unlock the screen" : "Lock the screen";
  lockBtn.disabled = !backend.isRunning || (!backend.isLocked && !status?.is_active);
  sysState.textContent = !backend.isRunning
    ? "The app isn’t running."
    : backend.isLocked
      ? "Screen locked: the lap has ended and nothing is counted."
      : !status
        ? "The day has ended. Start Day begins tracking again."
        : status.is_active
          ? "Screen unlocked: a lap is running."
          : "Paused by you. Locking and unlocking won’t resume it; Resume will.";
}

lockBtn.addEventListener("click", () => (backend.isLocked ? backend.unlockScreen() : backend.lockScreen()));
backend.on("change", describe);
describe();

$("resetBtn").addEventListener("click", () => {
  backend.reset();
  if (tray.classList.contains("gone")) backend.relaunch();
  else {
    load(popFrame);
    load(winFrame);
  }
});

// ---- the day ribbon -------------------------------------------------------------
// Segments carry their times as data attributes; position them here (the page's CSP allows
// no inline styles). The ribbon runs from 06:00 to 06:00 the next morning.

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m - 6 * 60;
};
const pct = (m: number) => `${(m / (24 * 60)) * 100}%`;

document.querySelectorAll<HTMLElement>("#ribbon .seg").forEach((s) => {
  const a = minutes(s.dataset.s!), b = minutes(s.dataset.e!);
  s.style.left = pct(a);
  s.style.width = pct(b - a);
  s.title = `${s.dataset.s} to ${s.dataset.e!.replace(/^(2[4-9]):/, (_, h) => `${String(Number(h) - 24).padStart(2, "0")}:`)}`;
});
document.querySelectorAll<HTMLElement>("#ribbon .mark-line").forEach((m) => {
  m.style.left = pct(minutes(m.dataset.at!));
});

const hours = $("hours");
for (let h = 6; h <= 30; h += 3) {
  const span = document.createElement("span");
  span.textContent = `${(h % 24).toString().padStart(2, "0")}:00`;
  span.style.left = pct((h - 6) * 60);
  hours.appendChild(span);
}
