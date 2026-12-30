/**
 * Tip tracker data model, persistence, and totals.
 * Records stay in the browser (localStorage). Nothing is sent to the server.
 */

export const STORAGE_KEY = 're_tip_tracker_v1';

export type WeekStart = 0 | 1;
export type TrackerView = 'week' | 'month' | 'year';

export interface Job {
  id: string;
  name: string;
}

export interface ColumnSettings {
  hours: boolean;
  splitCashCard: boolean;
  tipOut: boolean;
  tipsDue: boolean;
  wages: boolean;
  notes: boolean;
}

export interface LabelSettings {
  tips: string;
  cashTips: string;
  cardTips: string;
  tipOut: string;
  tipsDue: string;
  wages: string;
}

export interface TrackerSettings {
  name: string;
  taxYear: number;
  weekStartsOn: WeekStart;
  jobs: Job[];
  columns: ColumnSettings;
  labels: LabelSettings;
  yearNotes: string;
}

export interface Shift {
  id: string;
  date: string;
  jobId: string;
  hours: number;
  tips: number;
  cashTips: number;
  cardTips: number;
  tipOut: number;
  tipsDue: number;
  wages: number;
  notes: string;
}

export interface TrackerState {
  version: 1;
  settings: TrackerSettings;
  shifts: Shift[];
}

export interface ShiftTotals {
  hours: number;
  grossTips: number;
  cashTips: number;
  cardTips: number;
  tipOut: number;
  netTips: number;
  tipsDue: number;
  wages: number;
  takeHome: number;
  shifts: number;
}

const DEFAULT_JOB_ID = 'job-default';

export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function defaultSettings(now: Date = new Date()): TrackerSettings {
  return {
    name: '',
    taxYear: now.getFullYear(),
    weekStartsOn: 1,
    jobs: [{ id: DEFAULT_JOB_ID, name: 'My job' }],
    columns: {
      hours: true,
      splitCashCard: true,
      tipOut: false,
      tipsDue: true,
      wages: false,
      notes: true,
    },
    labels: {
      tips: 'Tips',
      cashTips: 'Cash tips',
      cardTips: 'Card tips',
      tipOut: 'Tip-out',
      tipsDue: 'Tips due',
      wages: 'Wages',
    },
    yearNotes: '',
  };
}

export function emptyState(now: Date = new Date()): TrackerState {
  return { version: 1, settings: defaultSettings(now), shifts: [] };
}

export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(iso: string, amount: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + amount);
  return todayIso(date);
}

export function startOfWeek(iso: string, weekStartsOn: WeekStart): string {
  const date = parseIsoDate(iso);
  const day = date.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  date.setDate(date.getDate() - diff);
  return todayIso(date);
}

export function weekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function daysInMonth(year: number, monthIndex: number): string[] {
  const count = new Date(year, monthIndex + 1, 0).getDate();
  return Array.from({ length: count }, (_, index) => {
    const day = String(index + 1).padStart(2, '0');
    const month = String(monthIndex + 1).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
}

export function parseMoneyToCents(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === '-.') return 0;
  const value = Number.parseFloat(cleaned);
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function parseHours(raw: string): number {
  const value = Number.parseFloat(raw);
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100) / 100;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export function formatHours(hours: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(hours);
}

export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', options ?? { weekday: 'short', month: 'short', day: 'numeric' }).format(
    parseIsoDate(iso),
  );
}

export function formatMonth(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(year, monthIndex, 1));
}

export function grossTips(shift: Shift, splitCashCard: boolean): number {
  return splitCashCard ? shift.cashTips + shift.cardTips : shift.tips;
}

export function netTips(shift: Shift, settings: TrackerSettings): number {
  const gross = grossTips(shift, settings.columns.splitCashCard);
  return settings.columns.tipOut ? gross - shift.tipOut : gross;
}

export function emptyTotals(): ShiftTotals {
  return {
    hours: 0,
    grossTips: 0,
    cashTips: 0,
    cardTips: 0,
    tipOut: 0,
    netTips: 0,
    tipsDue: 0,
    wages: 0,
    takeHome: 0,
    shifts: 0,
  };
}

export function addShiftToTotals(totals: ShiftTotals, shift: Shift, settings: TrackerSettings): ShiftTotals {
  const gross = grossTips(shift, settings.columns.splitCashCard);
  const net = netTips(shift, settings);
  return {
    hours: totals.hours + shift.hours,
    grossTips: totals.grossTips + gross,
    cashTips: totals.cashTips + (settings.columns.splitCashCard ? shift.cashTips : shift.tips),
    cardTips: totals.cardTips + (settings.columns.splitCashCard ? shift.cardTips : 0),
    tipOut: totals.tipOut + shift.tipOut,
    netTips: totals.netTips + net,
    tipsDue: totals.tipsDue + shift.tipsDue,
    wages: totals.wages + shift.wages,
    takeHome: totals.takeHome + net + (settings.columns.wages ? shift.wages : 0),
    shifts: totals.shifts + 1,
  };
}

export function totalsFor(shifts: readonly Shift[], settings: TrackerSettings): ShiftTotals {
  return shifts.reduce((totals, shift) => addShiftToTotals(totals, shift, settings), emptyTotals());
}

export function jobName(settings: TrackerSettings, jobId: string): string {
  return settings.jobs.find((job) => job.id === jobId)?.name ?? 'Unknown job';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function parseJob(value: unknown): Job | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id);
  const name = asString(value.name).trim();
  if (!id || !name) return null;
  return { id, name };
}

function parseShift(value: unknown): Shift | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id);
  const date = asString(value.date);
  if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return {
    id,
    date,
    jobId: asString(value.jobId, DEFAULT_JOB_ID),
    hours: Math.max(0, asNumber(value.hours)),
    tips: Math.round(asNumber(value.tips)),
    cashTips: Math.round(asNumber(value.cashTips)),
    cardTips: Math.round(asNumber(value.cardTips)),
    tipOut: Math.round(asNumber(value.tipOut)),
    tipsDue: Math.round(asNumber(value.tipsDue)),
    wages: Math.round(asNumber(value.wages)),
    notes: asString(value.notes),
  };
}

function parseSettings(value: unknown, fallback: TrackerSettings): TrackerSettings {
  if (!isRecord(value)) return fallback;
  const columns = isRecord(value.columns) ? value.columns : {};
  const labels = isRecord(value.labels) ? value.labels : {};
  const jobs = Array.isArray(value.jobs) ? value.jobs.map(parseJob).filter((job): job is Job => job !== null) : [];
  const weekStartsOn = value.weekStartsOn === 0 || value.weekStartsOn === 1 ? value.weekStartsOn : fallback.weekStartsOn;
  const taxYear = asNumber(value.taxYear, fallback.taxYear);

  return {
    name: asString(value.name),
    taxYear: taxYear >= 2000 && taxYear <= 2100 ? Math.round(taxYear) : fallback.taxYear,
    weekStartsOn,
    jobs: jobs.length ? jobs : fallback.jobs,
    columns: {
      hours: asBoolean(columns.hours, fallback.columns.hours),
      splitCashCard: asBoolean(columns.splitCashCard, fallback.columns.splitCashCard),
      tipOut: asBoolean(columns.tipOut, fallback.columns.tipOut),
      tipsDue: asBoolean(columns.tipsDue, fallback.columns.tipsDue),
      wages: asBoolean(columns.wages, fallback.columns.wages),
      notes: asBoolean(columns.notes, fallback.columns.notes),
    },
    labels: {
      tips: asString(labels.tips, fallback.labels.tips).trim() || fallback.labels.tips,
      cashTips: asString(labels.cashTips, fallback.labels.cashTips).trim() || fallback.labels.cashTips,
      cardTips: asString(labels.cardTips, fallback.labels.cardTips).trim() || fallback.labels.cardTips,
      tipOut: asString(labels.tipOut, fallback.labels.tipOut).trim() || fallback.labels.tipOut,
      tipsDue: asString(labels.tipsDue, fallback.labels.tipsDue).trim() || fallback.labels.tipsDue,
      wages: asString(labels.wages, fallback.labels.wages).trim() || fallback.labels.wages,
    },
    yearNotes: asString(value.yearNotes),
  };
}

export function parseState(value: unknown, now: Date = new Date()): TrackerState {
  const fallback = emptyState(now);
  if (!isRecord(value)) return fallback;
  const shifts = Array.isArray(value.shifts)
    ? value.shifts.map(parseShift).filter((shift): shift is Shift => shift !== null)
    : [];
  return {
    version: 1,
    settings: parseSettings(value.settings, fallback.settings),
    shifts,
  };
}

export function loadState(): TrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return parseState(JSON.parse(raw) as unknown);
  } catch {
    return emptyState();
  }
}

export function saveState(state: TrackerState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export function shiftsToCsv(state: TrackerState): string {
  const { settings, shifts } = state;
  const headers = [
    'Date',
    'Job',
    ...(settings.columns.hours ? ['Hours'] : []),
    ...(settings.columns.splitCashCard
      ? [settings.labels.cashTips, settings.labels.cardTips, 'Total tips']
      : [settings.labels.tips]),
    ...(settings.columns.tipOut ? [settings.labels.tipOut, 'Net tips'] : []),
    ...(settings.columns.tipsDue ? [settings.labels.tipsDue] : []),
    ...(settings.columns.wages ? [settings.labels.wages] : []),
    ...(settings.columns.notes ? ['Notes'] : []),
  ];

  const rows = [...shifts]
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .map((shift) => {
      const gross = grossTips(shift, settings.columns.splitCashCard);
      const net = netTips(shift, settings);
      return [
        shift.date,
        jobName(settings, shift.jobId),
        ...(settings.columns.hours ? [String(shift.hours)] : []),
        ...(settings.columns.splitCashCard
          ? [(shift.cashTips / 100).toFixed(2), (shift.cardTips / 100).toFixed(2), (gross / 100).toFixed(2)]
          : [(shift.tips / 100).toFixed(2)]),
        ...(settings.columns.tipOut ? [(shift.tipOut / 100).toFixed(2), (net / 100).toFixed(2)] : []),
        ...(settings.columns.tipsDue ? [(shift.tipsDue / 100).toFixed(2)] : []),
        ...(settings.columns.wages ? [(shift.wages / 100).toFixed(2)] : []),
        ...(settings.columns.notes ? [shift.notes] : []),
      ].map(csvEscape);
    });

  return [headers.map(csvEscape).join(','), ...rows.map((row) => row.join(','))].join('\n');
}

export function downloadFile(filename: string, contents: string, type: string): void {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
