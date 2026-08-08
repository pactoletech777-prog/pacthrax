/** Utilitaires de programmation (date/heure) des bannières et publicités. */

export interface Schedule {
  starts_at?: string | null;
  ends_at?: string | null;
}

/** Convertit une valeur d'input datetime-local en ISO UTC (ou null si vide). */
export function localToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

/** Convertit une date ISO en valeur d'input datetime-local (heure locale). */
export function isoToLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export type ScheduleState = 'scheduled' | 'live' | 'expired' | 'always';

export function scheduleState(item: Schedule, now: Date = new Date()): ScheduleState {
  const start = item.starts_at ? new Date(item.starts_at) : null;
  const end = item.ends_at ? new Date(item.ends_at) : null;
  if (start && start.getTime() > now.getTime()) return 'scheduled';
  if (end && end.getTime() < now.getTime()) return 'expired';
  if (!start && !end) return 'always';
  return 'live';
}

export function scheduleLabel(item: Schedule, now: Date = new Date()): string {
  const state = scheduleState(item, now);
  const fmt = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  switch (state) {
    case 'always':
      return 'Toujours affichée';
    case 'scheduled':
      return `Programmée dès le ${fmt(item.starts_at)}`;
    case 'expired':
      return `Terminée le ${fmt(item.ends_at)}`;
    default:
      return item.ends_at ? `En diffusion jusqu'au ${fmt(item.ends_at)}` : 'En diffusion';
  }
}

/** Filtre côté client (secours) pour n'afficher que ce qui est en diffusion. */
export function isVisibleNow(item: Schedule, now: Date = new Date()): boolean {
  const state = scheduleState(item, now);
  return state === 'live' || state === 'always';
}
