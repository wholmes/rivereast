import {
  addDays,
  createId,
  daysInMonth,
  downloadFile,
  emptyState,
  formatDate,
  formatHours,
  formatMoney,
  formatMonth,
  grossTips,
  jobName,
  loadState,
  monthKey,
  netTips,
  parseHours,
  parseIsoDate,
  parseMoneyToCents,
  parseState,
  saveState,
  shiftsToCsv,
  startOfWeek,
  todayIso,
  totalsFor,
  weekDates,
  type Job,
  type Shift,
  type TrackerView,
  type WeekStart,
} from '../lib/tip-tracker';

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function $(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

function input(root: ParentNode, selector: string): HTMLInputElement {
  const el = root.querySelector<HTMLInputElement>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

function select(root: ParentNode, selector: string): HTMLSelectElement {
  const el = root.querySelector<HTMLSelectElement>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

function textarea(root: ParentNode, selector: string): HTMLTextAreaElement {
  const el = root.querySelector<HTMLTextAreaElement>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

function dialogEl(root: ParentNode, selector: string): HTMLDialogElement {
  const el = root.querySelector<HTMLDialogElement>(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
}

export function initTipTracker(root: HTMLElement): void {
  const state = loadState();
  let view: TrackerView = 'week';
  let cursor = todayIso();
  let editingId: string | null = null;
  let monthCursor = monthKey(cursor);

  const status = $(root, '[data-status]');
  const summary = $(root, '[data-summary]');
  const heading = $(root, '[data-period-label]');
  const weekPanel = $(root, '[data-week-panel]');
  const monthPanel = $(root, '[data-month-panel]');
  const yearPanel = $(root, '[data-year-panel]');
  const form = root.querySelector<HTMLFormElement>('[data-shift-form]');
  const settingsDialog = dialogEl(root, '[data-settings-dialog]');
  const jobList = $(root, '[data-job-list]');
  if (!form) throw new Error('Missing shift form');

  const persist = () => saveState(state);

  const announce = (message: string) => {
    status.textContent = message;
  };

  const visibleShifts = (): Shift[] => {
    const year = String(state.settings.taxYear);
    switch (view) {
      case 'week': {
        const start = startOfWeek(cursor, state.settings.weekStartsOn);
        const end = addDays(start, 6);
        return state.shifts.filter((shift) => shift.date >= start && shift.date <= end);
      }
      case 'month':
        return state.shifts.filter((shift) => monthKey(shift.date) === monthCursor);
      case 'year':
        return state.shifts.filter((shift) => shift.date.startsWith(year));
      default: {
        const unreachable: never = view;
        return unreachable;
      }
    }
  };

  const periodLabel = (): string => {
    switch (view) {
      case 'week': {
        const start = startOfWeek(cursor, state.settings.weekStartsOn);
        const end = addDays(start, 6);
        return `${formatDate(start, { month: 'short', day: 'numeric' })} – ${formatDate(end, { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
      case 'month': {
        const [year, month] = monthCursor.split('-').map(Number);
        return formatMonth(year ?? state.settings.taxYear, (month ?? 1) - 1);
      }
      case 'year':
        return `${state.settings.taxYear} tax year`;
      default: {
        const unreachable: never = view;
        return unreachable;
      }
    }
  };

  const renderSummary = () => {
    const totals = totalsFor(visibleShifts(), state.settings);
    const hourly = totals.hours > 0 ? totals.netTips / totals.hours : 0;
    const cards = [
      { label: 'Shifts', value: String(totals.shifts) },
      { label: 'Net tips', value: formatMoney(totals.netTips) },
      ...(state.settings.columns.hours
        ? [
            { label: 'Hours', value: formatHours(totals.hours) },
            { label: 'Tips / hour', value: formatMoney(Math.round(hourly)) },
          ]
        : [{ label: 'Tips due', value: formatMoney(totals.tipsDue) }]),
    ].slice(0, 4);

    summary.innerHTML = cards
      .map(
        (card) => `<div class="trust__item">
          <span class="trust__value">${escapeHtml(card.value)}</span>
          <span class="trust__label">${escapeHtml(card.label)}</span>
        </div>`,
      )
      .join('');
  };

  const moneyCell = (cents: number) => `<td class="num">${formatMoney(cents)}</td>`;

  const tableHeaders = (): string => {
    const { columns, labels, jobs } = state.settings;
    return [
      '<th>Date</th>',
      jobs.length > 1 ? '<th>Job</th>' : '',
      columns.hours ? '<th class="num">Hours</th>' : '',
      columns.splitCashCard
        ? `<th class="num">${escapeHtml(labels.cashTips)}</th><th class="num">${escapeHtml(labels.cardTips)}</th><th class="num">Total</th>`
        : `<th class="num">${escapeHtml(labels.tips)}</th>`,
      columns.tipOut ? `<th class="num">${escapeHtml(labels.tipOut)}</th><th class="num">Net</th>` : '',
      columns.tipsDue ? `<th class="num">${escapeHtml(labels.tipsDue)}</th>` : '',
      columns.wages ? `<th class="num">${escapeHtml(labels.wages)}</th>` : '',
      columns.notes ? '<th>Notes</th>' : '',
      '<th><span class="sr-only">Actions</span></th>',
    ].join('');
  };

  const shiftRow = (shift: Shift): string => {
    const { columns, jobs } = state.settings;
    const gross = grossTips(shift, columns.splitCashCard);
    return `<tr>
      <td>${escapeHtml(formatDate(shift.date))}</td>
      ${jobs.length > 1 ? `<td>${escapeHtml(jobName(state.settings, shift.jobId))}</td>` : ''}
      ${columns.hours ? `<td class="num">${formatHours(shift.hours)}</td>` : ''}
      ${
        columns.splitCashCard
          ? `${moneyCell(shift.cashTips)}${moneyCell(shift.cardTips)}${moneyCell(gross)}`
          : moneyCell(shift.tips)
      }
      ${columns.tipOut ? `${moneyCell(shift.tipOut)}${moneyCell(netTips(shift, state.settings))}` : ''}
      ${columns.tipsDue ? moneyCell(shift.tipsDue) : ''}
      ${columns.wages ? moneyCell(shift.wages) : ''}
      ${columns.notes ? `<td>${escapeHtml(shift.notes)}</td>` : ''}
      <td>
        <button type="button" class="btn btn--outline btn--sm" data-edit="${shift.id}">Edit</button>
        <button type="button" class="btn btn--outline btn--sm" data-delete="${shift.id}">Delete</button>
      </td>
    </tr>`;
  };

  const totalsRow = (shifts: Shift[]): string => {
    const totals = totalsFor(shifts, state.settings);
    const { columns, jobs } = state.settings;
    return `<tr>
      <td>Total</td>
      ${jobs.length > 1 ? '<td></td>' : ''}
      ${columns.hours ? `<td class="num">${formatHours(totals.hours)}</td>` : ''}
      ${
        columns.splitCashCard
          ? `${moneyCell(totals.cashTips)}${moneyCell(totals.cardTips)}${moneyCell(totals.grossTips)}`
          : moneyCell(totals.grossTips)
      }
      ${columns.tipOut ? `${moneyCell(totals.tipOut)}${moneyCell(totals.netTips)}` : ''}
      ${columns.tipsDue ? moneyCell(totals.tipsDue) : ''}
      ${columns.wages ? moneyCell(totals.wages) : ''}
      ${columns.notes ? '<td></td>' : ''}
      <td></td>
    </tr>`;
  };

  const shiftCard = (shift: Shift): string => {
    const { columns, labels } = state.settings;
    const bits = [
      jobName(state.settings, shift.jobId),
      columns.hours ? `${formatHours(shift.hours)} hrs` : '',
      columns.splitCashCard
        ? `${labels.cashTips} ${formatMoney(shift.cashTips)} · ${labels.cardTips} ${formatMoney(shift.cardTips)}`
        : `${labels.tips} ${formatMoney(shift.tips)}`,
      columns.tipOut ? `${labels.tipOut} ${formatMoney(shift.tipOut)}` : '',
      columns.tipsDue ? `${labels.tipsDue} ${formatMoney(shift.tipsDue)}` : '',
      columns.wages ? `${labels.wages} ${formatMoney(shift.wages)}` : '',
    ].filter(Boolean);

    return `<article class="shift-card">
      <div class="shift-card__money">${formatMoney(netTips(shift, state.settings))} net tips</div>
      <div class="shift-card__meta">${bits.map((bit) => `<span>${escapeHtml(bit)}</span>`).join('')}</div>
      ${columns.notes && shift.notes ? `<p>${escapeHtml(shift.notes)}</p>` : ''}
      <div class="shift-card__actions">
        <button type="button" class="btn btn--outline btn--sm" data-edit="${shift.id}">Edit shift</button>
        <button type="button" class="btn btn--outline btn--sm" data-delete="${shift.id}">Delete shift</button>
      </div>
    </article>`;
  };

  const renderWeek = () => {
    const start = startOfWeek(cursor, state.settings.weekStartsOn);
    const dates = weekDates(start);
    const today = todayIso();
    const weekShifts = visibleShifts();

    if (!weekShifts.length) {
      weekPanel.innerHTML = `<div class="tracker-empty">
        <h3>No shifts logged this week</h3>
        <p>Add the date, hours, and tips after each shift. Weekly totals update as you go, the same way a paper tip book does.</p>
        <button type="button" class="btn" data-add-today>Log today’s shift</button>
      </div>`;
      return;
    }

    const desktopRows = dates
      .flatMap((date) => {
        const dayShifts = weekShifts.filter((shift) => shift.date === date);
        return dayShifts.map(shiftRow);
      })
      .join('');

    const mobileDays = dates
      .map((date) => {
        const dayShifts = weekShifts.filter((shift) => shift.date === date);
        return `<section class="tracker-day${date === today ? ' is-today' : ''}">
          <div class="tracker-day__head">
            <h3>${escapeHtml(formatDate(date, { weekday: 'long', month: 'short', day: 'numeric' }))}</h3>
            <button type="button" class="btn btn--outline btn--sm" data-add-date="${date}">Add shift</button>
          </div>
          ${
            dayShifts.length
              ? dayShifts.map(shiftCard).join('')
              : '<p class="tracker-help">No shift logged.</p>'
          }
        </section>`;
      })
      .join('');

    weekPanel.innerHTML = `
      <div class="tracker-desktop tracker-table-wrap">
        <table class="tracker-table">
          <thead><tr>${tableHeaders()}</tr></thead>
          <tbody>${desktopRows}</tbody>
          <tfoot>${totalsRow(weekShifts)}</tfoot>
        </table>
      </div>
      <div class="tracker-mobile">${mobileDays}</div>
    `;
  };

  const renderMonth = () => {
    const [year, month] = monthCursor.split('-').map(Number);
    const yearNum = year ?? state.settings.taxYear;
    const monthIndex = (month ?? 1) - 1;
    const dates = daysInMonth(yearNum, monthIndex);
    const first = dates[0] ?? `${yearNum}-01-01`;
    const lead = (parseIsoDate(first).getDay() - state.settings.weekStartsOn + 7) % 7;
    const blanks = Array.from({ length: lead }, () => '<div class="month-cell is-outside" aria-hidden="true"></div>');
    const today = todayIso();
    const dows = Array.from({ length: 7 }, (_, index) => {
      const day = (state.settings.weekStartsOn + index) % 7;
      return `<div class="month-grid__dow">${WEEKDAYS_SHORT[day]}</div>`;
    });

    const cells = dates.map((date) => {
      const dayShifts = state.shifts.filter((shift) => shift.date === date);
      const totals = totalsFor(dayShifts, state.settings);
      const label = dayShifts.length
        ? `${formatDate(date, { month: 'long', day: 'numeric' })}, ${formatMoney(totals.netTips)} net tips`
        : `${formatDate(date, { month: 'long', day: 'numeric' })}, no shifts`;
      return `<button type="button" class="month-cell${date === today ? ' is-today' : ''}" data-open-date="${date}" aria-label="${escapeHtml(label)}">
        <span class="month-cell__day">${Number(date.slice(-2))}</span>
        ${dayShifts.length ? `<span class="month-cell__tips">${formatMoney(totals.netTips)}</span>` : ''}
      </button>`;
    });

    monthPanel.innerHTML = `<div class="month-grid">${dows.join('')}${blanks.join('')}${cells.join('')}</div>`;
  };

  const renderYear = () => {
    const months = Array.from({ length: 12 }, (_, monthIndex) => {
      const key = `${state.settings.taxYear}-${String(monthIndex + 1).padStart(2, '0')}`;
      const monthShifts = state.shifts.filter((shift) => monthKey(shift.date) === key);
      const totals = totalsFor(monthShifts, state.settings);
      return `<button type="button" class="year-month" data-open-month="${key}">
        <strong>${escapeHtml(formatMonth(state.settings.taxYear, monthIndex))}</strong>
        <span>${totals.shifts} ${totals.shifts === 1 ? 'shift' : 'shifts'} · ${formatMoney(totals.netTips)} net tips</span>
        ${state.settings.columns.hours ? `<span>${formatHours(totals.hours)} hours</span>` : ''}
      </button>`;
    });
    yearPanel.innerHTML = `<div class="year-months">${months.join('')}</div>`;
  };

  const fillJobSelect = () => {
    const jobSelect = select(form, '[name="jobId"]');
    const current = jobSelect.value;
    jobSelect.innerHTML = state.settings.jobs
      .map((job) => `<option value="${escapeHtml(job.id)}">${escapeHtml(job.name)}</option>`)
      .join('');
    if (state.settings.jobs.some((job) => job.id === current)) jobSelect.value = current;
    $(form, '[data-job-field]').hidden = state.settings.jobs.length < 2;
  };

  const syncFormFields = () => {
    const { columns, labels } = state.settings;
    $(form, '[data-hours-field]').hidden = !columns.hours;
    $(form, '[data-tips-field]').hidden = columns.splitCashCard;
    $(form, '[data-cash-field]').hidden = !columns.splitCashCard;
    $(form, '[data-card-field]').hidden = !columns.splitCashCard;
    $(form, '[data-tipout-field]').hidden = !columns.tipOut;
    $(form, '[data-tipsdue-field]').hidden = !columns.tipsDue;
    $(form, '[data-wages-field]').hidden = !columns.wages;
    $(form, '[data-notes-field]').hidden = !columns.notes;
    $(form, '[data-tips-label]').textContent = labels.tips;
    $(form, '[data-cash-label]').textContent = labels.cashTips;
    $(form, '[data-card-label]').textContent = labels.cardTips;
    $(form, '[data-tipout-label]').textContent = labels.tipOut;
    $(form, '[data-tipsdue-label]').textContent = labels.tipsDue;
    $(form, '[data-wages-label]').textContent = labels.wages;
    fillJobSelect();
  };

  const resetForm = (date = todayIso()) => {
    editingId = null;
    form.reset();
    input(form, '[name="date"]').value = date;
    $(root, '[data-form-title]').textContent = 'Log a shift';
    $(form, '[data-submit]').textContent = 'Save shift';
    $(form, '[data-cancel-edit]').hidden = true;
    syncFormFields();
  };

  const fillForm = (shift: Shift) => {
    editingId = shift.id;
    input(form, '[name="date"]').value = shift.date;
    select(form, '[name="jobId"]').value = shift.jobId;
    input(form, '[name="hours"]').value = shift.hours ? String(shift.hours) : '';
    input(form, '[name="tips"]').value = shift.tips ? (shift.tips / 100).toFixed(2) : '';
    input(form, '[name="cashTips"]').value = shift.cashTips ? (shift.cashTips / 100).toFixed(2) : '';
    input(form, '[name="cardTips"]').value = shift.cardTips ? (shift.cardTips / 100).toFixed(2) : '';
    input(form, '[name="tipOut"]').value = shift.tipOut ? (shift.tipOut / 100).toFixed(2) : '';
    input(form, '[name="tipsDue"]').value = shift.tipsDue ? (shift.tipsDue / 100).toFixed(2) : '';
    input(form, '[name="wages"]').value = shift.wages ? (shift.wages / 100).toFixed(2) : '';
    textarea(form, '[name="notes"]').value = shift.notes;
    $(root, '[data-form-title]').textContent = 'Edit shift';
    $(form, '[data-submit]').textContent = 'Update shift';
    $(form, '[data-cancel-edit]').hidden = false;
    syncFormFields();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    input(form, '[name="date"]').focus();
  };

  const renderJobsEditor = () => {
    jobList.innerHTML = state.settings.jobs
      .map(
        (job) => `<div class="job-row">
          <label class="sr-only" for="job-${job.id}">Job name</label>
          <input id="job-${job.id}" data-job-name="${job.id}" value="${escapeHtml(job.name)}" />
          <button type="button" class="btn btn--outline btn--sm" data-remove-job="${job.id}" ${
            state.settings.jobs.length === 1 ? 'disabled' : ''
          }>Remove</button>
        </div>`,
      )
      .join('');
  };

  const fillSettingsForm = () => {
    const { settings } = state;
    input(settingsDialog, '[name="trackerName"]').value = settings.name;
    input(settingsDialog, '[name="taxYear"]').value = String(settings.taxYear);
    select(settingsDialog, '[name="weekStartsOn"]').value = String(settings.weekStartsOn);
    input(settingsDialog, '[name="colHours"]').checked = settings.columns.hours;
    input(settingsDialog, '[name="colSplit"]').checked = settings.columns.splitCashCard;
    input(settingsDialog, '[name="colTipOut"]').checked = settings.columns.tipOut;
    input(settingsDialog, '[name="colTipsDue"]').checked = settings.columns.tipsDue;
    input(settingsDialog, '[name="colWages"]').checked = settings.columns.wages;
    input(settingsDialog, '[name="colNotes"]').checked = settings.columns.notes;
    input(settingsDialog, '[name="labelTips"]').value = settings.labels.tips;
    input(settingsDialog, '[name="labelCash"]').value = settings.labels.cashTips;
    input(settingsDialog, '[name="labelCard"]').value = settings.labels.cardTips;
    input(settingsDialog, '[name="labelTipOut"]').value = settings.labels.tipOut;
    input(settingsDialog, '[name="labelTipsDue"]').value = settings.labels.tipsDue;
    input(settingsDialog, '[name="labelWages"]').value = settings.labels.wages;
    textarea(settingsDialog, '[name="yearNotes"]').value = settings.yearNotes;
    renderJobsEditor();
  };

  const owner = root.querySelector<HTMLElement>('[data-owner]');
  const ownerHeading = root.querySelector<HTMLElement>('[data-owner-heading]');

  const render = () => {
    heading.textContent = periodLabel();
    const name = state.settings.name.trim();
    if (ownerHeading) {
      ownerHeading.textContent = name ? `${name}’s tip log` : 'Keep this week’s tips in one place.';
    }
    if (owner) {
      owner.hidden = !name;
      owner.textContent = name ? 'Your shifts stay on this device, ready for tax season.' : '';
    }
    renderSummary();
    weekPanel.hidden = view !== 'week';
    monthPanel.hidden = view !== 'month';
    yearPanel.hidden = view !== 'year';
    root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });
    switch (view) {
      case 'week':
        renderWeek();
        break;
      case 'month':
        renderMonth();
        break;
      case 'year':
        renderYear();
        break;
      default: {
        const unreachable: never = view;
        return unreachable;
      }
    }
    syncFormFields();
  };

  const movePeriod = (direction: -1 | 1) => {
    switch (view) {
      case 'week':
        cursor = addDays(startOfWeek(cursor, state.settings.weekStartsOn), direction * 7);
        break;
      case 'month': {
        const [year, month] = monthCursor.split('-').map(Number);
        const next = new Date(year ?? state.settings.taxYear, (month ?? 1) - 1 + direction, 1);
        monthCursor = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
        cursor = `${monthCursor}-01`;
        break;
      }
      case 'year':
        state.settings.taxYear += direction;
        persist();
        break;
      default: {
        const unreachable: never = view;
        return unreachable;
      }
    }
    render();
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const date = input(form, '[name="date"]').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      announce('Enter a valid date.');
      input(form, '[name="date"]').focus();
      return;
    }

    const next: Shift = {
      id: editingId ?? createId('shift'),
      date,
      jobId: select(form, '[name="jobId"]').value || state.settings.jobs[0]?.id || 'job-default',
      hours: parseHours(input(form, '[name="hours"]').value),
      tips: parseMoneyToCents(input(form, '[name="tips"]').value),
      cashTips: parseMoneyToCents(input(form, '[name="cashTips"]').value),
      cardTips: parseMoneyToCents(input(form, '[name="cardTips"]').value),
      tipOut: parseMoneyToCents(input(form, '[name="tipOut"]').value),
      tipsDue: parseMoneyToCents(input(form, '[name="tipsDue"]').value),
      wages: parseMoneyToCents(input(form, '[name="wages"]').value),
      notes: textarea(form, '[name="notes"]').value.trim(),
    };

    if (editingId) {
      state.shifts = state.shifts.map((shift) => (shift.id === editingId ? next : shift));
      announce('Shift updated.');
    } else {
      state.shifts.push(next);
      announce('Shift saved on this device.');
    }
    persist();
    cursor = date;
    monthCursor = monthKey(date);
    resetForm(date);
    render();
  });

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const viewButton = target.closest<HTMLButtonElement>('[data-view]');
    if (viewButton?.dataset.view === 'week' || viewButton?.dataset.view === 'month' || viewButton?.dataset.view === 'year') {
      view = viewButton.dataset.view;
      render();
      return;
    }

    if (target.closest('[data-prev]')) {
      movePeriod(-1);
      return;
    }
    if (target.closest('[data-next]')) {
      movePeriod(1);
      return;
    }
    if (target.closest('[data-today]')) {
      cursor = todayIso();
      monthCursor = monthKey(cursor);
      if (view === 'year') state.settings.taxYear = new Date().getFullYear();
      persist();
      render();
      return;
    }
    if (target.closest('[data-open-settings]')) {
      fillSettingsForm();
      settingsDialog.showModal();
      return;
    }
    if (target.closest('[data-close-settings]')) {
      settingsDialog.close();
      return;
    }
    if (target.closest('[data-add-today]')) {
      resetForm(todayIso());
      input(form, '[name="date"]').focus();
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const addDate = target.closest<HTMLElement>('[data-add-date]')?.dataset.addDate;
    if (addDate) {
      resetForm(addDate);
      input(form, '[name="date"]').focus();
      return;
    }

    const openDate = target.closest<HTMLElement>('[data-open-date]')?.dataset.openDate;
    if (openDate) {
      cursor = openDate;
      view = 'week';
      render();
      return;
    }

    const openMonth = target.closest<HTMLElement>('[data-open-month]')?.dataset.openMonth;
    if (openMonth) {
      monthCursor = openMonth;
      cursor = `${openMonth}-01`;
      view = 'month';
      render();
      return;
    }

    const editId = target.closest<HTMLElement>('[data-edit]')?.dataset.edit;
    if (editId) {
      const shift = state.shifts.find((item) => item.id === editId);
      if (shift) fillForm(shift);
      return;
    }

    const deleteId = target.closest<HTMLElement>('[data-delete]')?.dataset.delete;
    if (deleteId) {
      if (!confirm('Delete this shift? This cannot be undone.')) return;
      state.shifts = state.shifts.filter((shift) => shift.id !== deleteId);
      persist();
      if (editingId === deleteId) resetForm();
      announce('Shift deleted.');
      render();
      return;
    }

    if (target.closest('[data-cancel-edit]')) {
      resetForm();
      announce('Edit cancelled.');
      return;
    }

    if (target.closest('[data-export-csv]')) {
      downloadFile(`tip-tracker-${state.settings.taxYear}.csv`, shiftsToCsv(state), 'text/csv;charset=utf-8');
      announce('CSV downloaded.');
      return;
    }
    if (target.closest('[data-export-backup]')) {
      downloadFile(`tip-tracker-backup.json`, JSON.stringify(state, null, 2), 'application/json');
      announce('Backup downloaded.');
      return;
    }
    if (target.closest('[data-print]')) {
      window.print();
      return;
    }
    if (target.closest('[data-add-job]')) {
      const job: Job = { id: createId('job'), name: `Job ${state.settings.jobs.length + 1}` };
      state.settings.jobs.push(job);
      persist();
      renderJobsEditor();
      fillJobSelect();
      return;
    }

    const removeJob = target.closest<HTMLElement>('[data-remove-job]')?.dataset.removeJob;
    if (removeJob && state.settings.jobs.length > 1) {
      const fallback = state.settings.jobs.find((job) => job.id !== removeJob)?.id;
      state.settings.jobs = state.settings.jobs.filter((job) => job.id !== removeJob);
      if (fallback) {
        state.shifts = state.shifts.map((shift) => (shift.jobId === removeJob ? { ...shift, jobId: fallback } : shift));
      }
      persist();
      renderJobsEditor();
      render();
    }
  });

  const applySettingsEvent = (event: Event) => {
    const target = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    const name = target.getAttribute('name');
    if (!name) {
      if (target instanceof HTMLInputElement && target.dataset.jobName) {
        const job = state.settings.jobs.find((item) => item.id === target.dataset.jobName);
        if (job) job.name = target.value.trim() || job.name;
        persist();
        fillJobSelect();
      }
      return;
    }

    switch (name) {
      case 'trackerName':
        state.settings.name = target.value.trim();
        break;
      case 'taxYear':
        state.settings.taxYear = Number.parseInt(target.value, 10) || new Date().getFullYear();
        break;
      case 'weekStartsOn':
        state.settings.weekStartsOn = (target.value === '0' ? 0 : 1) as WeekStart;
        break;
      case 'colHours':
        state.settings.columns.hours = (target as HTMLInputElement).checked;
        break;
      case 'colSplit':
        state.settings.columns.splitCashCard = (target as HTMLInputElement).checked;
        break;
      case 'colTipOut':
        state.settings.columns.tipOut = (target as HTMLInputElement).checked;
        break;
      case 'colTipsDue':
        state.settings.columns.tipsDue = (target as HTMLInputElement).checked;
        break;
      case 'colWages':
        state.settings.columns.wages = (target as HTMLInputElement).checked;
        break;
      case 'colNotes':
        state.settings.columns.notes = (target as HTMLInputElement).checked;
        break;
      case 'labelTips':
        state.settings.labels.tips = target.value.trim() || 'Tips';
        break;
      case 'labelCash':
        state.settings.labels.cashTips = target.value.trim() || 'Cash tips';
        break;
      case 'labelCard':
        state.settings.labels.cardTips = target.value.trim() || 'Card tips';
        break;
      case 'labelTipOut':
        state.settings.labels.tipOut = target.value.trim() || 'Tip-out';
        break;
      case 'labelTipsDue':
        state.settings.labels.tipsDue = target.value.trim() || 'Tips due';
        break;
      case 'labelWages':
        state.settings.labels.wages = target.value.trim() || 'Wages';
        break;
      case 'yearNotes':
        state.settings.yearNotes = target.value;
        break;
      default:
        break;
    }
    persist();
    render();
  };

  settingsDialog.addEventListener('input', applySettingsEvent);
  settingsDialog.addEventListener('change', applySettingsEvent);

  const importInput = input(root, '[data-import-file]');
  root.querySelector('[data-import-backup]')?.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const parsed = parseState(JSON.parse(await file.text()) as unknown);
      state.settings = parsed.settings;
      state.shifts = parsed.shifts;
      persist();
      resetForm();
      render();
      announce('Backup restored.');
    } catch {
      announce('That backup file could not be read.');
    }
    importInput.value = '';
  });

  root.querySelector('[data-clear-data]')?.addEventListener('click', () => {
    if (!confirm('Clear every shift and setting stored in this browser? Download a backup first if you need these records.')) {
      return;
    }
    const fresh = emptyState();
    state.settings = fresh.settings;
    state.shifts = [];
    persist();
    resetForm();
    fillSettingsForm();
    render();
    announce('Tracker cleared.');
  });

  resetForm();
  render();
}
