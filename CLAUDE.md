# College Application Tracker

A local web app to track college applications, activities, essays, and deadlines. Built for a high school junior applying to colleges in fall 2027.

## Stack

- Vanilla JavaScript (ES6+), no frameworks, no npm packages
- Single `index.html`, `app.js`, `styles.css`
- `localStorage` for all data persistence

## File Map

- `index.html` — all HTML structure
- `styles.css` — all styling
- `app.js` — all JavaScript logic
- `CLAUDE.md` — project rules (never modify)

## Rules

- Never use `var`, only `const` and `let`
- All functions must have a JSDoc comment
- Never create new files without asking the user first
- **Never modify CLAUDE.md** — if a rule conflicts, stop and ask the user to update it manually
- All data must persist via `localStorage`
- Mobile-friendly layout

## Banned Patterns

- No inline event handlers in HTML (e.g., `onclick="..."`)
- No `document.write()`
- No external libraries or CDN imports
