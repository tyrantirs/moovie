const THRESHOLD = 160;
const TICK_MS = 1000;
const NOOP = () => {};

let installed = false;
let intervalId: number | null = null;
let listeners: Array<{ target: EventTarget; type: string; handler: EventListener; opts?: AddEventListenerOptions | boolean }> = [];
let wasOpen = false;

const shouldGuard = () => {
  if (process.env.NODE_ENV === 'production') return true;
  const flag = process.env.NEXT_PUBLIC_ANTI_INSPECT;
  return flag === 'true' || flag === '1';
};

const swallow = (e: Event) => {
  e.preventDefault();
  e.stopPropagation();
};

const isBlockedKey = (e: KeyboardEvent): boolean => {
  if (e.key === 'F12') return true;
  const meta = e.ctrlKey || e.metaKey;
  if (!meta) return false;
  const k = (e.key || '').toUpperCase();
  if (e.shiftKey && (k === 'I' || k === 'J' || k === 'C')) return true;
  return k === 'U' || k === 'S';
};

const onKeyDown = (e: Event) => {
  if (isBlockedKey(e as KeyboardEvent)) {
    e.preventDefault();
    e.stopPropagation();
  }
};

const lockScreen = () => {
  if (typeof document === 'undefined') return;
  if (document.body.classList.contains('lm-locked')) return;
  document.body.classList.add('lm-locked');

  const overlay = document.createElement('div');
  overlay.className = 'lm-lock-overlay';
  overlay.setAttribute('role', 'alert');
  overlay.innerHTML = `
    <div class="lm-lock-overlay__panel">
      <p class="lm-lock-overlay__eyebrow">Closed Set</p>
      <h2 class="lm-lock-overlay__title">Inspection paused</h2>
      <p class="lm-lock-overlay__copy">
        Developer tools were detected. Close them and reload to continue.
      </p>
    </div>
  `;
  document.body.appendChild(overlay);
};

const unlockScreen = () => {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('lm-locked');
  document.querySelectorAll('.lm-lock-overlay').forEach((n) => n.remove());
};

const isTouchDevice = () => {
  if (typeof window === 'undefined') return false;
  if ('ontouchstart' in window) return true;
  if (navigator.maxTouchPoints > 0) return true;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  return false;
};

const detectDevTools = () => {
  if (isTouchDevice()) return;
  const widthDelta = window.outerWidth - window.innerWidth;
  const heightDelta = window.outerHeight - window.innerHeight;
  const open = widthDelta > THRESHOLD || heightDelta > THRESHOLD;
  if (open && !wasOpen) {
    wasOpen = true;
    lockScreen();
  } else if (!open && wasOpen) {
    wasOpen = false;
    unlockScreen();
  }
};

const muteConsole = () => {
  if (typeof console === 'undefined') return;
  const methods: Array<keyof Console> = [
    'log', 'info', 'warn', 'error', 'debug', 'trace',
    'table', 'dir', 'dirxml', 'group', 'groupCollapsed', 'groupEnd',
  ];
  methods.forEach((m) => {
    try {
      (console as unknown as Record<string, unknown>)[m] = NOOP;
    } catch {
      // ignore
    }
  });
};

const addListener = (
  target: EventTarget,
  type: string,
  handler: EventListener,
  opts?: AddEventListenerOptions | boolean
) => {
  target.addEventListener(type, handler, opts);
  listeners.push({ target, type, handler, opts });
};

export function installAntiInspect() {
  if (installed || typeof window === 'undefined' || !shouldGuard()) return;
  installed = true;

  addListener(document, 'contextmenu', swallow);
  addListener(document, 'keydown', onKeyDown, { capture: true });
  addListener(document, 'selectstart', swallow);
  addListener(document, 'copy', swallow);
  addListener(document, 'cut', swallow);
  addListener(document, 'dragstart', swallow);

  muteConsole();

  intervalId = window.setInterval(() => {
    try {
      console.clear();
    } catch {
      // ignore
    }
    detectDevTools();
  }, TICK_MS);
}

export function uninstallAntiInspect() {
  if (!installed) return;
  installed = false;
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  listeners.forEach(({ target, type, handler, opts }) => {
    target.removeEventListener(type, handler, opts);
  });
  listeners = [];
  unlockScreen();
}
