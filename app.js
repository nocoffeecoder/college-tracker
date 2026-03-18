'use strict';

const AWARDS_KEY = 'collegeTracker_awards';
const ACTIVITIES_KEY = 'collegeTracker_activities';
const GOALS_KEY = 'collegeTracker_goals';
const PLANNER_KEY = 'collegeTracker_planner';
const THEME_KEY = 'collegeTracker_theme';

const ACTIVITY_CATEGORY_ORDER = ['Academic', 'Athletic', 'Arts', 'Community Service', 'Work', 'Other'];
const GOAL_CATEGORY_ORDER = ['Academic', 'Extracurricular', 'Test Prep', 'Application', 'Personal'];
const AWARD_LEVEL_ORDER = ['International', 'National', 'State', 'Regional', 'School'];

// ── Utilities ──────────────────────────────────────────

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

// ── Awards & Honors ────────────────────────────────────

/**
 * Retrieves the awards array from localStorage.
 * @returns {Array<Object>} The saved awards, or an empty array.
 */
const getAwards = () => {
  const data = localStorage.getItem(AWARDS_KEY);
  return data ? JSON.parse(data) : [];
};

/**
 * Saves the awards array to localStorage.
 * @param {Array<Object>} awards - The awards array to persist.
 */
const saveAwards = (awards) => {
  localStorage.setItem(AWARDS_KEY, JSON.stringify(awards));
};

/**
 * Renders all awards as cards inside #award-list,
 * grouped by level in descending prestige order.
 */
const renderAwards = () => {
  const list = document.getElementById('award-list');
  const awards = getAwards();
  list.innerHTML = '';

  const grouped = {};
  for (const level of AWARD_LEVEL_ORDER) {
    grouped[level] = [];
  }
  for (const a of awards) {
    if (!grouped[a.level]) grouped[a.level] = [];
    grouped[a.level].push(a);
  }

  for (const level of AWARD_LEVEL_ORDER) {
    if (grouped[level].length === 0) continue;

    const group = document.createElement('div');
    group.className = 'award-level-group';

    const label = document.createElement('div');
    label.className = 'award-level-label';
    label.textContent = level;
    group.appendChild(label);

    for (const award of grouped[level]) {
      const card = document.createElement('div');
      card.className = 'award-card';

      const dateText = award.date
        ? new Date(award.date + 'T00:00:00').toLocaleDateString()
        : '';

      card.innerHTML = `
        <div class="award-card-header">
          <h3>${escapeHtml(award.name)}</h3>
          <button class="delete-btn">Delete</button>
        </div>
        <div class="award-card-details">
          ${award.org ? `<span>${escapeHtml(award.org)}</span>` : ''}
          ${dateText ? `<span>${escapeHtml(dateText)}</span>` : ''}
          <span class="level-badge" data-level="${escapeHtml(award.level)}">${escapeHtml(award.level)}</span>
        </div>
        ${award.description ? `<div class="award-card-desc">${escapeHtml(award.description)}</div>` : ''}
      `;

      card.querySelector('.delete-btn').addEventListener('click', () => handleDeleteAward(award.id));
      group.appendChild(card);
    }

    list.appendChild(group);
  }
};

/**
 * Handles the award form submission. Creates a new award,
 * saves it, re-renders, and resets the form.
 * @param {Event} event - The form submit event.
 */
const handleAddAward = (event) => {
  event.preventDefault();

  const name = document.getElementById('award-name').value.trim();
  if (!name) return;

  const award = {
    id: Date.now(),
    name,
    org: document.getElementById('award-org').value.trim(),
    date: document.getElementById('award-date').value,
    level: document.getElementById('award-level').value,
    description: document.getElementById('award-desc').value.trim(),
  };

  const awards = getAwards();
  awards.push(award);
  saveAwards(awards);
  renderAwards();
  renderSummaryBar();
  event.target.reset();
  updateAwardCharCounter();
};

/**
 * Deletes an award by its ID, saves, and re-renders.
 * @param {number} id - The award ID to remove.
 */
const handleDeleteAward = (id) => {
  const awards = getAwards().filter((a) => a.id !== id);
  saveAwards(awards);
  renderAwards();
  renderSummaryBar();
};

/**
 * Updates the character counter for the award description field.
 */
const updateAwardCharCounter = () => {
  const desc = document.getElementById('award-desc');
  const counter = document.getElementById('award-char-counter');
  const len = desc.value.length;
  counter.textContent = `${len} / 100`;
  counter.classList.toggle('over-limit', len >= 100);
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
      if (act.continueInCollege) detailParts.push('<span class="continue-badge">Continuing</span>');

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
  continueInCollege: document.getElementById('activity-continue').checked,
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
  document.getElementById('activity-continue').checked = !!act.continueInCollege;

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

// ── Goals ──────────────────────────────────────────────

/**
 * Retrieves the goals array from localStorage.
 * @returns {Array<Object>} The saved goals, or an empty array.
 */
const getGoals = () => {
  const data = localStorage.getItem(GOALS_KEY);
  return data ? JSON.parse(data) : [];
};

/**
 * Saves the goals array to localStorage.
 * @param {Array<Object>} goals - The goals array to persist.
 */
const saveGoals = (goals) => {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
};

/**
 * Updates a goal's status by ID, saves, and re-renders.
 * Sets completedDate when marking Done, clears it otherwise.
 * @param {number} id - The goal ID to update.
 * @param {string} newStatus - The new status value.
 */
const handleGoalStatusChange = (id, newStatus) => {
  const goals = getGoals();
  const goal = goals.find((g) => g.id === id);
  if (!goal) return;

  if (newStatus === 'Done') {
    if (!confirm(`Mark "${goal.title}" as complete?`)) {
      renderGoals();
      return;
    }
  }

  goal.status = newStatus;
  if (newStatus === 'Done') {
    goal.completedDate = new Date().toISOString().split('T')[0];
  } else {
    delete goal.completedDate;
  }

  saveGoals(goals);
  renderGoals();
  renderSummaryBar();
};

/**
 * Renders all goals as cards inside #goal-list,
 * grouped by category in a fixed order. Active goals show
 * a status dropdown. Completed goals appear in a ghost-style
 * "Completed" subsection at the bottom.
 */
const renderGoals = () => {
  const list = document.getElementById('goal-list');
  const goals = getGoals();
  list.innerHTML = '';

  const activeGoals = goals.filter((g) => g.status !== 'Done');
  const completedGoals = goals.filter((g) => g.status === 'Done');

  const grouped = {};
  for (const cat of GOAL_CATEGORY_ORDER) {
    grouped[cat] = [];
  }
  for (const g of activeGoals) {
    if (!grouped[g.category]) grouped[g.category] = [];
    grouped[g.category].push(g);
  }

  for (const cat of GOAL_CATEGORY_ORDER) {
    if (grouped[cat].length === 0) continue;

    const group = document.createElement('div');
    group.className = 'goal-category-group';

    const label = document.createElement('div');
    label.className = 'goal-category-label';
    label.textContent = cat;
    group.appendChild(label);

    for (const goal of grouped[cat]) {
      const card = document.createElement('div');
      card.className = 'goal-card';
      card.dataset.status = goal.status;

      const deadlineText = goal.deadline
        ? new Date(goal.deadline + 'T00:00:00').toLocaleDateString()
        : '';
      const days = goal.deadline ? daysUntil(goal.deadline) : null;
      const daysText = days !== null ? formatDaysRemaining(days) : '';

      card.innerHTML = `
        <div class="goal-card-header">
          <h3>${escapeHtml(goal.title)}</h3>
          <button class="delete-btn">Delete</button>
        </div>
        <div class="goal-card-details">
          <select class="goal-status-select" data-id="${goal.id}">
            <option value="Not Started"${goal.status === 'Not Started' ? ' selected' : ''}>Not Started</option>
            <option value="In Progress"${goal.status === 'In Progress' ? ' selected' : ''}>In Progress</option>
            <option value="Done"${goal.status === 'Done' ? ' selected' : ''}>Done</option>
          </select>
          <span class="priority-badge" data-priority="${escapeHtml(goal.priority)}">${escapeHtml(goal.priority)}</span>
          ${deadlineText ? `<span>${escapeHtml(deadlineText)}</span>` : ''}
          ${daysText ? `<span class="goal-days-remaining">${escapeHtml(daysText)}</span>` : ''}
        </div>
        ${goal.notes ? `<div class="goal-card-notes">${escapeHtml(goal.notes)}</div>` : ''}
      `;

      card.querySelector('.goal-status-select').addEventListener('change', (e) => {
        handleGoalStatusChange(goal.id, e.target.value);
      });
      card.querySelector('.delete-btn').addEventListener('click', () => handleDeleteGoal(goal.id));
      group.appendChild(card);
    }

    list.appendChild(group);
  }

  if (completedGoals.length > 0) {
    const section = document.createElement('div');
    section.className = 'completed-section';

    const title = document.createElement('div');
    title.className = 'completed-section-title';
    title.textContent = 'Completed';
    section.appendChild(title);

    for (const goal of completedGoals) {
      const card = document.createElement('div');
      card.className = 'goal-card goal-card-completed';

      const completedText = goal.completedDate
        ? new Date(goal.completedDate + 'T00:00:00').toLocaleDateString()
        : '';

      card.innerHTML = `
        <div class="goal-card-header">
          <h3>${escapeHtml(goal.title)}</h3>
          <button class="delete-btn">Delete</button>
        </div>
        <div class="goal-card-details">
          <span class="status-badge" data-status="Done">Done</span>
          <span class="priority-badge" data-priority="${escapeHtml(goal.priority)}">${escapeHtml(goal.priority)}</span>
          ${completedText ? `<span>Completed ${escapeHtml(completedText)}</span>` : ''}
        </div>
      `;

      card.querySelector('.delete-btn').addEventListener('click', () => handleDeleteGoal(goal.id));
      section.appendChild(card);
    }

    list.appendChild(section);
  }
};

/**
 * Handles the goal form submission. Creates a new goal,
 * saves it, re-renders, and resets the form.
 * @param {Event} event - The form submit event.
 */
const handleAddGoal = (event) => {
  event.preventDefault();

  const title = document.getElementById('goal-title').value.trim();
  if (!title) return;

  const goal = {
    id: Date.now(),
    title,
    category: document.getElementById('goal-category').value,
    deadline: document.getElementById('goal-deadline').value,
    status: document.getElementById('goal-status').value,
    priority: document.getElementById('goal-priority').value,
    notes: document.getElementById('goal-notes').value.trim(),
  };

  const goals = getGoals();
  goals.push(goal);
  saveGoals(goals);
  renderGoals();
  renderSummaryBar();
  event.target.reset();
};

/**
 * Deletes a goal by its ID, saves, and re-renders.
 * @param {number} id - The goal ID to remove.
 */
const handleDeleteGoal = (id) => {
  const goals = getGoals().filter((g) => g.id !== id);
  saveGoals(goals);
  renderGoals();
  renderSummaryBar();
};

// ── Planner ────────────────────────────────────────────

/**
 * Returns an array of 7 date strings (YYYY-MM-DD) for Mon–Sun
 * of the current week.
 * @returns {Array<string>} Array of ISO date strings.
 */
const getWeekDates = () => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));

  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
};

/**
 * Retrieves all planner data from localStorage.
 * @returns {Object} Map of date strings to text content.
 */
const getPlannerData = () => {
  const data = localStorage.getItem(PLANNER_KEY);
  return data ? JSON.parse(data) : {};
};

/**
 * Saves a single day's planner text to localStorage.
 * @param {string} dateStr - The date key (YYYY-MM-DD).
 * @param {string} text - The text content for that day.
 */
const savePlannerDay = (dateStr, text) => {
  const data = getPlannerData();
  if (text.trim()) {
    data[dateStr] = text;
  } else {
    delete data[dateStr];
  }
  localStorage.setItem(PLANNER_KEY, JSON.stringify(data));
};

/**
 * Renders the top 5 most urgent incomplete goals
 * inside #focus-list as compact cards.
 */
const renderFocus = () => {
  const list = document.getElementById('focus-list');
  const goals = getGoals();
  list.innerHTML = '';

  const incomplete = goals
    .filter((g) => g.status !== 'Done')
    .map((g) => ({
      ...g,
      days: g.deadline ? daysUntil(g.deadline) : Infinity,
    }))
    .sort((a, b) => {
      const priorityOrder = { High: 0, Medium: 1, Low: 2 };
      if (a.days !== b.days) return a.days - b.days;
      return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
    })
    .slice(0, 5);

  if (incomplete.length === 0) {
    list.innerHTML = '<div class="focus-empty">No active goals. Add some in the Goals tab!</div>';
    return;
  }

  for (const goal of incomplete) {
    const card = document.createElement('div');
    card.className = 'focus-card';

    const daysText = goal.deadline ? formatDaysRemaining(goal.days) : 'No deadline';

    card.innerHTML = `
      <div class="focus-card-main">
        <span class="focus-card-title">${escapeHtml(goal.title)}</span>
        <span class="priority-badge" data-priority="${escapeHtml(goal.priority)}">${escapeHtml(goal.priority)}</span>
      </div>
      <div class="focus-card-meta">
        <span class="status-badge" data-status="${escapeHtml(goal.status)}">${escapeHtml(goal.status)}</span>
        <span class="focus-card-days">${escapeHtml(daysText)}</span>
      </div>
    `;

    list.appendChild(card);
  }
};

/**
 * Renders the Mon–Sun weekly planner with textareas
 * that auto-save to localStorage on input.
 */
const renderPlanner = () => {
  const grid = document.getElementById('planner-grid');
  const dates = getWeekDates();
  const plannerData = getPlannerData();
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  grid.innerHTML = '';

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  for (let i = 0; i < 7; i++) {
    const dateStr = dates[i];
    const isToday = dateStr === todayStr;

    const day = document.createElement('div');
    day.className = `planner-day${isToday ? ' planner-day-today' : ''}`;

    const dateObj = new Date(dateStr + 'T00:00:00');
    const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    day.innerHTML = `
      <div class="planner-day-label">
        <span class="planner-day-name">${dayNames[i]}</span>
        <span class="planner-day-date">${escapeHtml(monthDay)}</span>
      </div>
      <textarea class="planner-day-textarea" data-date="${escapeHtml(dateStr)}" rows="4" placeholder="Plan your day...">${escapeHtml(plannerData[dateStr] || '')}</textarea>
    `;

    const textarea = day.querySelector('.planner-day-textarea');
    textarea.addEventListener('input', () => {
      savePlannerDay(dateStr, textarea.value);
    });

    grid.appendChild(day);
  }
};

/**
 * Renders both focus cards and weekly planner grid.
 */
const renderPlannerTab = () => {
  renderFocus();
  renderPlanner();
};

// ── Summary Bar ────────────────────────────────────────

/**
 * Updates the summary bar with live stats from localStorage.
 * Shows total activities, total awards, goals done vs total,
 * and the next upcoming goal deadline.
 */
const renderSummaryBar = () => {
  const activities = getActivities();
  const awards = getAwards();
  const goals = getGoals();

  document.getElementById('stat-activities').textContent = activities.length;
  document.getElementById('stat-awards').textContent = awards.length;

  const goalsDone = goals.filter((g) => g.status === 'Done').length;
  document.getElementById('stat-goals').textContent = `${goalsDone} / ${goals.length}`;

  const upcoming = goals
    .filter((g) => g.deadline && g.status !== 'Done')
    .map((g) => ({ title: g.title, days: daysUntil(g.deadline) }))
    .filter((g) => g.days >= 0)
    .sort((a, b) => a.days - b.days);

  const nextEl = document.getElementById('stat-next-goal');
  if (upcoming.length > 0) {
    const next = upcoming[0];
    const shortTitle = next.title.length > 12 ? next.title.slice(0, 12) + '...' : next.title;
    nextEl.textContent = `${shortTitle} · ${next.days}d`;
    nextEl.title = `${next.title} in ${next.days} day${next.days !== 1 ? 's' : ''}`;
  } else {
    nextEl.textContent = '—';
    nextEl.title = '';
  }
};

// ── PDF Export ─────────────────────────────────────────

/**
 * Builds a clean, resume-formatted HTML summary of Awards and
 * Activities into #print-view for the browser print dialog.
 */
const buildPrintView = () => {
  const view = document.getElementById('print-view');
  const awards = getAwards();
  const activities = getActivities();
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  let html = `<div class="print-header"><h1>Activities &amp; Extracurriculars</h1><p>${escapeHtml(today)}</p></div>`;

  /* Awards & Honors */
  html += '<div class="print-section"><h2>Awards &amp; Honors</h2>';
  if (awards.length === 0) {
    html += '<p class="print-empty">No awards recorded.</p>';
  } else {
    for (const level of AWARD_LEVEL_ORDER) {
      const group = awards.filter((a) => a.level === level);
      if (group.length === 0) continue;
      html += `<h3>${escapeHtml(level)}</h3>`;
      for (const a of group) {
        const dateText = a.date ? new Date(a.date + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short' }) : '';
        html += '<div class="print-entry">';
        html += `<div class="print-entry-header"><strong>${escapeHtml(a.name)}</strong>`;
        if (dateText) html += `<span>${escapeHtml(dateText)}</span>`;
        html += '</div>';
        if (a.org) html += `<div class="print-entry-sub">${escapeHtml(a.org)}</div>`;
        if (a.description) html += `<div class="print-entry-desc">${escapeHtml(a.description)}</div>`;
        html += '</div>';
      }
    }
  }
  html += '</div>';

  /* Activities */
  html += '<div class="print-section"><h2>Activities</h2>';
  if (activities.length === 0) {
    html += '<p class="print-empty">No activities recorded.</p>';
  } else {
    for (const cat of ACTIVITY_CATEGORY_ORDER) {
      const group = activities.filter((a) => a.category === cat);
      if (group.length === 0) continue;
      html += `<h3>${escapeHtml(cat)}</h3>`;
      for (const act of group) {
        html += '<div class="print-entry">';
        html += `<div class="print-entry-header"><strong>${escapeHtml(act.name)}</strong>`;
        const meta = [];
        if (act.hours) meta.push(`${act.hours} hrs/wk`);
        if (act.weeks) meta.push(`${act.weeks} wks/yr`);
        if (meta.length) html += `<span>${escapeHtml(meta.join(' · '))}</span>`;
        html += '</div>';
        const sub = [act.role, act.org].filter(Boolean).join(' — ');
        if (sub) html += `<div class="print-entry-sub">${escapeHtml(sub)}</div>`;
        if (act.description) html += `<div class="print-entry-desc">${escapeHtml(act.description)}</div>`;
        if (act.continueInCollege) html += '<div class="print-entry-continuing">Will continue in college</div>';
        html += '</div>';
      }
    }
  }
  html += '</div>';

  view.innerHTML = html;
};

/**
 * Populates the print view and triggers the browser print dialog.
 */
const handleExport = () => {
  buildPrintView();
  window.print();
};

// ── Navigation & Theme ─────────────────────────────────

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

      if (btn.dataset.tab === 'planner') renderPlannerTab();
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
  document.getElementById('export-btn').addEventListener('click', handleExport);
  document.getElementById('award-form').addEventListener('submit', handleAddAward);
  document.getElementById('award-desc').addEventListener('input', updateAwardCharCounter);
  document.getElementById('activity-form').addEventListener('submit', handleActivitySubmit);
  document.getElementById('activity-cancel-btn').addEventListener('click', resetActivityForm);
  document.getElementById('activity-desc').addEventListener('input', updateActivityCharCounter);
  document.getElementById('goal-form').addEventListener('submit', handleAddGoal);
  renderAwards();
  renderActivities();
  renderGoals();
  renderSummaryBar();
};

document.addEventListener('DOMContentLoaded', init);
