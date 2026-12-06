# Mini Bank — Financial Literacy Simulator

An interactive browser app for practising everyday money decisions with fictional balances in Kazakhstani tenge. This is an educational school project, not a real bank.

## Live demo

[Open the demo](https://jotarokujo1488.github.io/mini-bank/?demo=1)

The demo link uses temporary browser storage for the session. Its sample progress is not shared with other visitors.

## Features

- Practise card spending, savings goals, budgets, and transaction tracking.
- Explore fictional currency exchange scenarios and financial calculators.
- Learn with short lessons, quizzes, and the Financial Academy.
- Use the responsive interface on desktop or mobile.
- Install the progressive web app after opening it online.

## Run locally

The public GitHub Pages version is a static demo. To run the complete local version with the SQLite-backed account area and optional Ollama assistant, see [`self-hosted/README.md`](self-hosted/README.md).

For a quick local preview of the static demo, Python 3 can serve `dist/` from the project root:

```sh
python -m http.server 8000 --directory dist
```

Then open `http://localhost:8000` in a browser. The service worker requires `localhost` or HTTPS.

## Project structure

```text
dist/                         Static browser app published by GitHub Pages
.github/workflows/deploy.yml  Publishes dist/ when main is updated
self-hosted/                  Full local server version and setup instructions
```

## Data and limitations

All balances and rates are fictional; there is no bank connection, real payment, or live market data. The Pages demo keeps progress in the visitor's browser and does not upload it to a server. Its server-account and Ollama assistant functions are available only in the separately documented local version.
