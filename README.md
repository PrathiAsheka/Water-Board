# NWSDB Library Management System

A front-end for the National Water Supply and Drainage Board library: catalogue, members, issuing and returning books, fines, reports and an activity log.

It is plain HTML, CSS and JavaScript with no build step and no dependencies apart from Google Fonts, which fall back to system fonts when offline.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

Demo sign-in: **admin / admin123**. You can change it under Settings → Change Password.

## Pages

| Route | Page |
|---|---|
| `#/login` | Login |
| `#/dashboard` | Dashboard: stats, monthly trend, categories, upcoming returns, recent activity, quick actions |
| `#/books`, `#/books/new`, `#/books/edit/:id` | Books management, plus add/edit a book (CSV import/export, cover upload) |
| `#/issue` | Book issue (member and book lookup, borrowing-rule checks, issue slip) |
| `#/return` | Book return (search by issue ID, book ID, employee no. or name; late days and fine are calculated automatically; collect fine; receipt) |
| `#/members`, `#/members/new`, `#/members/edit/:id` | Members list, plus register/edit a member (NIC, phone and email validation, photo upload) |
| `#/overdue` | Overdue books and loans due soon |
| `#/fines` | Fine management (pending and collected cards, receive payment, receipts, export) |
| `#/reports` | Reports (issued by category, returned on time vs late, monthly borrowing, section-wise, most borrowed, fine collection; export PDF/Excel; print) |
| `#/activity` | Activity log timeline (Today / This Week / This Month filters, search) |
| `#/settings` | Library info, loan period, fine rate, borrow limit, officer profile, password, theme, backup/restore |

## Adding your own logo and login photo

- Put the official logo at `assets/logo.png` (square, transparent background works best). It replaces the placeholder emblem everywhere.
- Put a login background photo at `assets/login-bg.jpg` (for example the head-office building). Without it, a blue gradient is used.

## Important: this is a front-end prototype

All data is stored in the browser's `localStorage`, so each computer or browser has its own copy. The login check runs in the browser, which means it is **not secure**.

Before the system is used for real, it needs a backend: a database, a server-side API and proper authentication. `js/store.js` is the only file that reads or writes data. Replace its functions with API calls and the pages will keep working.

"Export Excel" saves `.csv` files, which Excel opens directly. "Export PDF" uses the browser's print dialog; choose *Save as PDF*.

## Files

```
index.html
css/styles.css
js/icons.js       icon set
js/store.js       data, business rules (loan period, fines, limits), demo seed data
js/ui.js          formatting, modals, toasts, receipts, file helpers
js/charts.js      SVG charts
js/app.js         login, layout, header, router
js/pages/*.js     one file per area
```
