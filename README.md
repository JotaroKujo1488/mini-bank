# Mini Bank — Financial Literacy Simulator

An educational web app that helps students practise budgeting with fictional money. It is a browser-based school project, not a real banking service.

## Features

- Record fictional top-ups, purchases, and transfers between a card and savings goals.
- Review transactions with search, filters, and CSV export.
- Set monthly category plans and a daily card limit.
- Freeze the virtual card and manage savings goals.
- Learn through short lessons, quizzes, and explanations.
- Use savings and loan calculators with clearly stated assumptions.
- Save progress in the browser, export a JSON backup, and restore it later.
- Use the responsive interface on desktop or mobile; the PWA can cache the app for offline use after its first online visit.

## Safety and data

All balances and transactions are fictional. The app has no bank connection, real payments, user accounts, or server-side storage. App data stays in the current browser's `localStorage`; it is not synced between devices. Clearing browser data removes that local progress unless a backup was exported. This is a learning tool, not financial advice.

## Run locally

The project has no npm dependencies. Install Node.js, open a terminal in this folder, and run:

```sh
npm start
```

Then open `http://localhost:4173`. On Windows, `Запустить.cmd` starts the local server and opens the page. For the basic interface without the local server, open `Открыть-мини-банк.html` in a browser.

## Development commands

Check JavaScript syntax:

```sh
npm run check
```

Rebuild the standalone HTML after changing files in `dist/`:

```sh
npm run build:portable
```

The PWA install prompt and service worker require HTTPS or `localhost`. The interface uses a system-font fallback if the optional Google Font is unavailable.

## Project structure

```text
dist/                    Main web app and PWA files
server.cjs               Small local static-file server
build-portable.cjs       Builds the standalone HTML copy
Открыть-мини-банк.html    Standalone copy for a quick local preview
```

The service only serves static files. It does not receive or store a user's app data.
