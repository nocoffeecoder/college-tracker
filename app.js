'use strict';

const STORAGE_KEY = 'collegeTracker_colleges';
const ACTIVITIES_KEY = 'collegeTracker_activities';
const ESSAYS_KEY = 'collegeTracker_essays';
const THEME_KEY = 'collegeTracker_theme';

const ACTIVITY_CATEGORY_ORDER = ['Academic', 'Athletic', 'Arts', 'Community Service', 'Work', 'Other'];

/**
 * Retrieves the colleges array from localStorage.
 * @returns {Array<Object>} The saved colleges, or an empty array.
 */
const getColleges = () => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

/**
 * Saves the colleges array to localStorage.
 * @param {Array<Object>} colleges - The colleges array to persist.
 */
const saveColleges = (colleges) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(colleges));
};

/**
 * Renders all colleges as cards inside #college-list.
 * Clears existing content and rebuilds from localStorage data.
 */
const renderColleges = () => {
  const list = document.getElementById('college-list');
  const colleges = getColleges();
  list.innerHTML = '';

  for (const college of colleges) {
    const card = document.createElement('div');
    card.className = 'college-card';

    const deadlineText = college.deadline
      ? new Date(college.deadline + 'T00:00:00').toLocaleDateString()
      : 'No deadline set';

    card.innerHTML = `
      <div class="college-card-header">
        <h3>${escapeHtml(college.name)}</h3>
        <button class="delete-btn" data-id="${college.id}">Delete</button>
      </div>
      <div class="college-card-details">
        <span><strong>Deadline:</strong> ${escapeHtml(deadlineText)}</span>
        <span class="status-badge" data-status="${escapeHtml(college.status)}">${escapeHtml(college.status)}</span>
      </div>
      ${college.notes ? `<div class="college-card-notes">${escapeHtml(college.notes)}</div>` : ''}
    `;

    const deleteBtn = card.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => handleDeleteCollege(college.id));

    list.appendChild(card);
  }
};

/**
 * Escapes HTML special characters to prevent XSS.
 * @param {string} str - The string to escape.
 * @returns {string} The escaped string.
 */
const escapeHtml = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

/**
 * Calculates the number of days between today and a given date string.
 * Positive means in the future, negative means in the past.
 * @param {string} dateStr - An ISO date string (YYYY-MM-DD).
 * @returns {number} Days remaining (negative if past).
 */
const daysUntil = (dateStr) => {
  const target = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
};

/**
 * Handles the college form submission. Creates a new college
 * object, saves it, re-renders the list, and resets the form.
 * @param {Event} event - The form submit event.
 */
const handleAddCollege = (event) => {
  event.preventDefault();

  const name = document.getElementById('college-name').value.trim();
  if (!name) return;

  const college = {
    id: Date.now(),
    name,
    deadline: document.getElementById('college-deadline').value,
    status: document.getElementById('college-status').value,
    notes: document.getElementById('college-notes').value.trim(),
  };

  const colleges = getColleges();
  colleges.push(college);
  saveColleges(colleges);
  renderColleges();
  renderSummaryBar();
  event.target.reset();
};

/**
 * Deletes a college by its ID, saves, and re-renders.
 * @param {number} id - The college ID to remove.
 */
const handleDeleteCollege = (id) => {
  const colleges = getColleges().filter((c) => c.id !== id);
  saveColleges(colleges);
  renderColleges();
  renderSummaryBar();
};

// ── Activities ──────────────────────────────────────────

/**
 * Retrieves the activities array from localStorage.
 * @returns {Array<Object>} The saved activities, or an empty array.
 */
const getActivities = () => {
  const data = localStorage.getItem(ACTIVITIES_KEY);
  return data ? JSON.parse(data) : [];
};

/**
 * Saves the activities array to localStorage.
 * @param {Array<Object>} activities - The activities array to persist.
 */
const saveActivities = (activities) => {
  localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities));
};

/**
 * Renders all activities as cards inside #activity-list,
 * grouped by category in a fixed order.
 */
const renderActivities = () => {
  const list = document.getElementById('activity-list');
  const activities = getActivities();
  list.innerHTML = '';

  const grouped = {};
  for (const cat of ACTIVITY_CATEGORY_ORDER) {
    grouped[cat] = [];
  }
  for (const act of activities) {
    if (!grouped[act.category]) grouped[act.category] = [];
    grouped[act.category].push(act);
  }

  for (const cat of ACTIVITY_CATEGORY_ORDER) {
    if (grouped[cat].length === 0) continue;

    const group = document.createElement('div');
    group.className = 'activity-category-group';

    const label = document.createElement('div');
    label.className = 'activity-category-label';
    label.textContent = cat;
    group.appendChild(label);

    for (const act of grouped[cat]) {
      const card = document.createElement('div');
      card.className = 'activity-card';

      const roleLine = act.role
        ? `<div class="activity-card-role">${escapeHtml(act.role)}${act.org ? ' — ' + escapeHtml(act.org) : ''}</div>`
        : act.org ? `<div class="activity-card-role">${escapeHtml(act.org)}</div>` : '';

      const detailParts = [];
      if (act.hours) detailParts.push(`${escapeHtml(String(act.hours))} hrs/wk`);
      if (act.weeks) detailParts.push(`${escapeHtml(String(act.weeks))} wks/yr`);

      card.innerHTML = `
        <div class="activity-card-header">
          <h3>${escapeHtml(act.name)}</h3>
          <div class="card-actions">
            <button class="edit-btn">Edit</button>
            <button class="delete-btn">Delete</button>
          </div>
        </div>
        ${roleLine}
        ${detailParts.length ? `<div class="activity-card-details">${detailParts.map((p) => `<span>${p}</span>`).join('')}</div>` : ''}
        ${act.description ? `<div class="activity-card-desc">${escapeHtml(act.description)}</div>` : ''}
      `;

      card.querySelector('.edit-btn').addEventListener('click', () => startEditActivity(act.id));
      card.querySelector('.delete-btn').addEventListener('click', () => handleDeleteActivity(act.id));

      group.appendChild(card);
    }

    list.appendChild(group);
  }
};

/**
 * Reads form values and returns an activity object.
 * @param {number|null} id - Existing ID for edits, or null for new.
 * @returns {Object} The activity data object.
 */
const readActivityForm = (id) => ({
  id: id || Date.now(),
  name: document.getElementById('activity-name').value.trim(),
  role: document.getElementById('activity-role').value.trim(),
  org: document.getElementById('activity-org').value.trim(),
  hours: document.getElementById('activity-hours').value,
  weeks: document.getElementById('activity-weeks').value,
  category: document.getElementById('activity-category').value,
  description: document.getElementById('activity-desc').value.trim(),
});

/**
 * Handles the activity form submission for both add and edit.
 * @param {Event} event - The form submit event.
 */
const handleActivitySubmit = (event) => {
  event.preventDefault();

  const editId = document.getElementById('activity-edit-id').value;
  const name = document.getElementById('activity-name').value.trim();
  if (!name) return;

  let activities = getActivities();

  if (editId) {
    const data = readActivityForm(Number(editId));
    activities = activities.map((a) => a.id === data.id ? data : a);
  } else {
    activities.push(readActivityForm(null));
  }

  saveActivities(activities);
  renderActivities();
  renderSummaryBar();
  resetActivityForm();
};

/**
 * Populates the activity form for editing an existing activity.
 * @param {number} id - The activity ID to edit.
 */
const startEditActivity = (id) => {
  const act = getActivities().find((a) => a.id === id);
  if (!act) return;

  document.getElementById('activity-edit-id').value = act.id;
  document.getElementById('activity-name').value = act.name;
  document.getElementById('activity-role').value = act.role;
  document.getElementById('activity-org').value = act.org;
  document.getElementById('activity-hours').value = act.hours;
  document.getElementById('activity-weeks').value = act.weeks;
  document.getElementById('activity-category').value = act.category;
  document.getElementById('activity-desc').value = act.description;

  document.getElementById('activity-form-title').textContent = 'Edit Activity';
  document.getElementById('activity-submit-btn').textContent = 'Save Changes';
  document.getElementById('activity-cancel-btn').hidden = false;

  updateActivityCharCounter();

  document.getElementById('activity-form-container').scrollIntoView({ behavior: 'smooth' });
};

/**
 * Resets the activity form back to "Add" mode.
 */
const resetActivityForm = () => {
  document.getElementById('activity-form').reset();
  document.getElementById('activity-edit-id').value = '';
  document.getElementById('activity-form-title').textContent = 'Add Activity';
  document.getElementById('activity-submit-btn').textContent = 'Add Activity';
  document.getElementById('activity-cancel-btn').hidden = true;
  updateActivityCharCounter();
};

/**
 * Deletes an activity by its ID, saves, and re-renders.
 * @param {number} id - The activity ID to remove.
 */
const handleDeleteActivity = (id) => {
  const activities = getActivities().filter((a) => a.id !== id);
  saveActivities(activities);
  renderActivities();
  renderSummaryBar();

  const editId = document.getElementById('activity-edit-id').value;
  if (editId && Number(editId) === id) resetActivityForm();
};

/**
 * Updates the character counter for the activity description field.
 */
const updateActivityCharCounter = () => {
  const desc = document.getElementById('activity-desc');
  const counter = document.getElementById('activity-char-counter');
  const len = desc.value.length;
  counter.textContent = `${len} / 150`;
  counter.classList.toggle('over-limit', len >= 150);
};

// ── Essays ──────────────────────────────────────────────

/**
 * Retrieves the essays array from localStorage.
 * @returns {Array<Object>} The saved essays, or an empty array.
 */
const getEssays = () => {
  const data = localStorage.getItem(ESSAYS_KEY);
  return data ? JSON.parse(data) : [];
};

/**
 * Saves the essays array to localStorage.
 * @param {Array<Object>} essays - The essays array to persist.
 */
const saveEssays = (essays) => {
  localStorage.setItem(ESSAYS_KEY, JSON.stringify(essays));
};

/**
 * Populates the essay school dropdown with colleges from localStorage.
 */
const populateEssaySchoolDropdown = () => {
  const select = document.getElementById('essay-school');
  const colleges = getColleges();
  const current = select.value;

  select.innerHTML = '<option value="" disabled selected>Select a college...</option>';
  for (const c of colleges) {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    select.appendChild(opt);
  }

  if (current) select.value = current;
};

/**
 * Renders all essays as cards inside #essay-list,
 * grouped by school name.
 */
const renderEssays = () => {
  const list = document.getElementById('essay-list');
  const essays = getEssays();
  list.innerHTML = '';

  const grouped = {};
  for (const essay of essays) {
    if (!grouped[essay.school]) grouped[essay.school] = [];
    grouped[essay.school].push(essay);
  }

  for (const school of Object.keys(grouped).sort()) {
    const group = document.createElement('div');
    group.className = 'essay-school-group';

    const label = document.createElement('div');
    label.className = 'essay-school-label';
    label.textContent = school;
    group.appendChild(label);

    for (const essay of grouped[school]) {
      const card = document.createElement('div');
      card.className = 'essay-card';

      const wordLimit = Number(essay.wordLimit) || 0;
      const wordCount = Number(essay.wordCount) || 0;
      const pct = wordLimit > 0 ? Math.min((wordCount / wordLimit) * 100, 100) : 0;
      const isOver = wordLimit > 0 && wordCount > wordLimit;

      card.innerHTML = `
        <div class="essay-card-header">
          <div class="essay-card-prompt">${escapeHtml(essay.prompt)}</div>
          <button class="delete-btn">Delete</button>
        </div>
        <div class="essay-card-details">
          <span class="status-badge" data-status="${escapeHtml(essay.status)}">${escapeHtml(essay.status)}</span>
          <span>${escapeHtml(String(wordCount))}${wordLimit ? ' / ' + escapeHtml(String(wordLimit)) + ' words' : ' words'}</span>
        </div>
        ${wordLimit ? `
          <div class="progress-bar-track">
            <div class="progress-bar-fill${isOver ? ' over-limit' : ''}" style="width: ${isOver ? 100 : pct}%"></div>
          </div>
        ` : ''}
        ${essay.notes ? `<div class="essay-card-notes">${escapeHtml(essay.notes)}</div>` : ''}
      `;

      card.querySelector('.delete-btn').addEventListener('click', () => handleDeleteEssay(essay.id));

      group.appendChild(card);
    }

    list.appendChild(group);
  }
};

/**
 * Handles the essay form submission. Creates a new essay,
 * saves it, re-renders, and resets the form.
 * @param {Event} event - The form submit event.
 */
const handleAddEssay = (event) => {
  event.preventDefault();

  const school = document.getElementById('essay-school').value;
  const prompt = document.getElementById('essay-prompt').value.trim();
  if (!school || !prompt) return;

  const essay = {
    id: Date.now(),
    school,
    prompt,
    wordLimit: document.getElementById('essay-word-limit').value,
    wordCount: document.getElementById('essay-word-count').value || '0',
    status: document.getElementById('essay-status').value,
    notes: document.getElementById('essay-notes').value.trim(),
  };

  const essays = getEssays();
  essays.push(essay);
  saveEssays(essays);
  renderEssays();
  renderSummaryBar();
  event.target.reset();
};

/**
 * Deletes an essay by its ID, saves, and re-renders.
 * @param {number} id - The essay ID to remove.
 */
const handleDeleteEssay = (id) => {
  const essays = getEssays().filter((e) => e.id !== id);
  saveEssays(essays);
  renderEssays();
  renderSummaryBar();
};

// ── Deadlines ──────────────────────────────────────────

/**
 * Builds a unified timeline of deadlines from colleges and essays,
 * sorted by date (soonest first). Each item includes school name,
 * description, days remaining, and status.
 * @returns {Array<Object>} Sorted array of deadline items.
 */
const buildDeadlineTimeline = () => {
  const colleges = getColleges();
  const essays = getEssays();
  const items = [];

  for (const c of colleges) {
    if (!c.deadline) continue;
    items.push({
      school: c.name,
      label: 'Application Deadline',
      date: c.deadline,
      status: c.status,
    });
  }

  for (const e of essays) {
    const college = colleges.find((c) => c.name === e.school);
    const deadline = college ? college.deadline : null;
    if (!deadline) continue;
    items.push({
      school: e.school,
      label: `Essay: ${e.prompt.length > 50 ? e.prompt.slice(0, 50) + '…' : e.prompt}`,
      date: deadline,
      status: e.status,
    });
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  return items;
};

/**
 * Returns a CSS urgency class based on how many days remain.
 * @param {number} days - Days until the deadline.
 * @returns {string} CSS class: 'deadline-past', 'deadline-urgent', 'deadline-soon', or ''.
 */
const getUrgencyClass = (days) => {
  if (days < 0) return 'deadline-past';
  if (days <= 7) return 'deadline-urgent';
  if (days <= 30) return 'deadline-soon';
  return '';
};

/**
 * Formats a days-remaining value into a human-readable label.
 * @param {number} days - Days until the deadline.
 * @returns {string} A formatted label like "3 days left" or "2 days ago".
 */
const formatDaysRemaining = (days) => {
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days} day${days !== 1 ? 's' : ''} left`;
};

/**
 * Renders the unified deadline timeline inside #deadline-list.
 * Pulls data automatically from colleges and essays in localStorage.
 */
const renderDeadlines = () => {
  const list = document.getElementById('deadline-list');
  const items = buildDeadlineTimeline();
  list.innerHTML = '';

  if (items.length === 0) {
    list.innerHTML = '<div class="deadline-empty">No deadlines to show. Add colleges with deadlines to get started.</div>';
    return;
  }

  for (const item of items) {
    const days = daysUntil(item.date);
    const urgency = getUrgencyClass(days);
    const dateDisplay = new Date(item.date + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const row = document.createElement('div');
    row.className = `deadline-row ${urgency}`;

    row.innerHTML = `
      <div class="deadline-date-col">
        <div class="deadline-date">${escapeHtml(dateDisplay)}</div>
        <div class="deadline-days ${urgency}">${escapeHtml(formatDaysRemaining(days))}</div>
      </div>
      <div class="deadline-info-col">
        <div class="deadline-school">${escapeHtml(item.school)}</div>
        <div class="deadline-label">${escapeHtml(item.label)}</div>
      </div>
      <div class="deadline-status-col">
        <span class="status-badge" data-status="${escapeHtml(item.status)}">${escapeHtml(item.status)}</span>
      </div>
    `;

    list.appendChild(row);
  }
};

// ── Summary Bar ────────────────────────────────────────

/**
 * Updates the summary bar with live stats from localStorage.
 * Shows total colleges, essays done vs total, activities count,
 * and the next upcoming deadline with days remaining.
 */
const renderSummaryBar = () => {
  const colleges = getColleges();
  const essays = getEssays();
  const activities = getActivities();

  document.getElementById('stat-colleges').textContent = colleges.length;
  const essaysDone = essays.filter((e) => e.status === 'Done').length;
  document.getElementById('stat-essays').textContent = `${essaysDone} / ${essays.length}`;
  document.getElementById('stat-activities').textContent = activities.length;

  const upcoming = colleges
    .filter((c) => c.deadline)
    .map((c) => ({ name: c.name, days: daysUntil(c.deadline) }))
    .filter((c) => c.days >= 0)
    .sort((a, b) => a.days - b.days);

  const deadlineEl = document.getElementById('stat-next-deadline');
  if (upcoming.length > 0) {
    const next = upcoming[0];
    deadlineEl.textContent = `${next.name} · ${next.days}d`;
    deadlineEl.title = `${next.name} in ${next.days} day${next.days !== 1 ? 's' : ''}`;
  } else {
    deadlineEl.textContent = '—';
    deadlineEl.title = '';
  }
};

/**
 * Initializes tab navigation by attaching click listeners
 * to all tab buttons. Toggles the active class on buttons
 * and their corresponding content sections.
 */
const initTabs = () => {
  const buttons = document.querySelectorAll('.tab-btn');
  const sections = document.querySelectorAll('.tab-content');

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      for (const b of buttons) b.classList.remove('active');
      for (const s of sections) s.classList.remove('active');

      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');

      if (btn.dataset.tab === 'essays') populateEssaySchoolDropdown();
      if (btn.dataset.tab === 'deadlines') renderDeadlines();
    });
  }
};

/**
 * Initializes the theme from localStorage or system preference.
 * Applies the saved theme to the document element.
 */
const initTheme = () => {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else if (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
};

/**
 * Toggles between light and dark themes.
 * Persists the choice to localStorage.
 */
const toggleTheme = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isDark) {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem(THEME_KEY, 'light');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem(THEME_KEY, 'dark');
  }
};

/**
 * Initializes the application. Sets up tab navigation, theme toggle,
 * form listeners, and renders saved data.
 */
const init = () => {
  initTheme();
  initTabs();
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('college-form').addEventListener('submit', handleAddCollege);
  document.getElementById('activity-form').addEventListener('submit', handleActivitySubmit);
  document.getElementById('activity-cancel-btn').addEventListener('click', resetActivityForm);
  document.getElementById('activity-desc').addEventListener('input', updateActivityCharCounter);
  document.getElementById('essay-form').addEventListener('submit', handleAddEssay);
  renderColleges();
  renderActivities();
  populateEssaySchoolDropdown();
  renderEssays();
  renderDeadlines();
  renderSummaryBar();
};

document.addEventListener('DOMContentLoaded', init);
