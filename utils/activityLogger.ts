/* Copyright (c) 2026 Mehmet Emin Sezgin (szgn_emin) <m.e.sezgin04@gmail.com>. Lisans: PolyForm Noncommercial 1.0.0 — Kaynak kod açıktır; yazılı izin olmadan satılamaz, ticari amaçla kullanılamaz veya ücretli bir sisteme dahil edilemez. */
import { getApiToken } from '../services/useServerData';

interface ClientLogEvent {
  category: 'CLICK' | 'KEY' | 'SYSTEM';
  action: string;
  screen: string;
  target: string;
  details: string;
  timestamp: string;
}

const queue: ClientLogEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let currentScreenGetter: () => string = () => 'genel';
let attached = false;

function getAuthToken(): string {
  return getApiToken() || sessionStorage.getItem('api_token') || '';
}

function flushEvents(useKeepalive = false) {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0) return;
  const token = getAuthToken();
  if (!token) {
    queue.length = 0;
    return;
  }
  const batch = queue.splice(0, 50);
  try {
    fetch('/api/audit-logs/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ events: batch }),
      keepalive: useKeepalive
    }).catch(() => {});
  } catch (_) {}
}

function scheduleFlush() {
  if (queue.length >= 25) {
    flushEvents(false);
    return;
  }
  if (!flushTimer) {
    flushTimer = setTimeout(() => flushEvents(false), 1200);
  }
}

export function logClientEvent(
  category: 'CLICK' | 'KEY' | 'SYSTEM',
  action: string,
  target = '',
  details = ''
) {
  if (!getAuthToken()) return;
  queue.push({
    category,
    action: action.slice(0, 200),
    screen: currentScreenGetter(),
    target: target.slice(0, 120),
    details: details.slice(0, 400),
    timestamp: new Date().toISOString()
  });
  scheduleFlush();
}

function describeElement(el: HTMLElement | null): { tag: string; label: string; isPassword: boolean } {
  if (!el) return { tag: 'unknown', label: '', isPassword: false };
  const interactive = (el.closest('button, a, input, select, textarea, [role="button"], [role="tab"]') as HTMLElement | null) || el;
  const tag = interactive.tagName.toLowerCase();
  const isPassword =
    tag === 'input' &&
    ((interactive as HTMLInputElement).type === 'password' ||
      /sifre|şifre|password/i.test((interactive as HTMLInputElement).placeholder || '') ||
      /sifre|şifre|password/i.test((interactive as HTMLInputElement).name || ''));

  const rawText =
    interactive.getAttribute('aria-label') ||
    interactive.getAttribute('title') ||
    (interactive as HTMLInputElement).placeholder ||
    interactive.innerText ||
    (interactive as HTMLInputElement).name ||
    interactive.id ||
    '';
  const label = rawText.replace(/\s+/g, ' ').trim().slice(0, 80);
  return { tag, label, isPassword };
}

function handleDocumentClick(ev: MouseEvent) {
  const targetEl = ev.target as HTMLElement | null;
  if (!targetEl) return;
  const interactive = targetEl.closest('button, a, input, select, textarea, [role="button"], [role="tab"]') as HTMLElement | null;
  if (!interactive) return;

  const { tag, label, isPassword } = describeElement(interactive);
  if (tag === 'button' || tag === 'a' || interactive.getAttribute('role') === 'button' || interactive.getAttribute('role') === 'tab') {
    logClientEvent('CLICK', `Butona Tıklandı: ${label || tag}`, tag, `Ekran: ${currentScreenGetter()}`);
  } else if (tag === 'input' && ((interactive as HTMLInputElement).type === 'checkbox' || (interactive as HTMLInputElement).type === 'radio')) {
    const checked = (interactive as HTMLInputElement).checked;
    logClientEvent('CLICK', `Seçim Değişti: ${label || 'Onay Kutusu'}`, tag, checked ? 'İşaretlendi' : 'Kaldırıldı');
  } else if (tag === 'select') {
    logClientEvent('CLICK', `Liste Açıldı: ${label || 'Seçim Listesi'}`, tag, `Ekran: ${currentScreenGetter()}`);
  } else if (tag === 'input' || tag === 'textarea') {
    logClientEvent('CLICK', `Alana Tıklandı: ${isPassword ? '[GİZLİ ŞİFRE ALANI]' : (label || tag)}`, tag, `Ekran: ${currentScreenGetter()}`);
  }
}

function handleDocumentKeyDown(ev: KeyboardEvent) {
  const targetEl = ev.target as HTMLElement | null;
  const { tag, label, isPassword } = describeElement(targetEl);
  const key = ev.key;
  if (!key || key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta') return;

  const mods: string[] = [];
  if (ev.ctrlKey) mods.push('Ctrl');
  if (ev.altKey) mods.push('Alt');
  const keyLabel = mods.length > 0 ? `${mods.join('+')}+${key}` : key;

  // Şifre alanlarında girilen karakterler güvenlik gereği gizlenir
  const safeKey = isPassword && key.length === 1 ? '*' : keyLabel;
  const fieldLabel = isPassword ? '[GİZLİ ŞİFRE ALANI]' : (label || tag);

  logClientEvent('KEY', `Tuşa Basıldı: [${safeKey}]`, fieldLabel, `Alan: ${fieldLabel} | Ekran: ${currentScreenGetter()}`);
}

function handleVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    flushEvents(true);
  }
}

function handleBeforeUnload() {
  flushEvents(true);
}

export function startActivityLogger(getScreen: () => string) {
  currentScreenGetter = getScreen;
  if (attached) return;
  attached = true;
  document.addEventListener('click', handleDocumentClick, true);
  document.addEventListener('keydown', handleDocumentKeyDown, true);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('beforeunload', handleBeforeUnload);
}

export function stopActivityLogger() {
  if (!attached) return;
  flushEvents(true);
  attached = false;
  document.removeEventListener('click', handleDocumentClick, true);
  document.removeEventListener('keydown', handleDocumentKeyDown, true);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('beforeunload', handleBeforeUnload);
}
