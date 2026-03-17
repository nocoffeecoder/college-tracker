'use strict';

const STORAGE_KEY = 'collegeTracker_colleges';
const THEME_KEY = 'collegeTracker_theme';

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
 * attaches the college form listener, and renders saved colleges.
 */
const init = () => {
  initTheme();
  initTabs();
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('college-form').addEventListener('submit', handleAddCollege);
  renderColleges();
};

document.addEventListener('DOMContentLoaded', init);
