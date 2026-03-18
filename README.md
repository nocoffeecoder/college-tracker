# EC Tracker

A local web app for high school students to organize extracurricular activities, awards, goals, and weekly planning — all in one place. Built for college prep with no accounts, no servers, and no dependencies.

## Features

### Activities
Track extracurriculars in Common App format: name, role, organization, hours/week, weeks/year, category, and a 150-character description. Mark activities you plan to continue in college.

### Awards & Honors
Log awards with organization, date received, recognition level (School through International), and a short description. Grouped by level for easy reference.

### Goals
Set and track goals across categories (Academic, Extracurricular, Test Prep, Application, Personal). Assign priority, deadlines, and status. Completed goals move to an archived section automatically.

### Planner
A weekly view with your top 5 most urgent goals surfaced as "This Week's Focus," plus a Mon–Sun planner with freeform notes per day. Updates automatically each week.

### Extras
- **Summary bar** with live stats across all tabs
- **PDF export** for a printable resume-style summary of activities and awards
- **Dark mode** toggle
- **Mobile-friendly** responsive layout

## Getting Started

No build step or install required. Open `index.html` in any modern browser.

```
git clone <repo-url>
open index.html
```

All data is saved to `localStorage` in your browser.

## Tech Stack

- Vanilla JavaScript (ES6+)
- HTML5 / CSS3
- localStorage for persistence
- Zero dependencies
