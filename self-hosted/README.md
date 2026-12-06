# Run the Full Mini Bank Locally

This folder contains the server-backed version of Mini Bank. It adds server accounts stored in SQLite and an optional assistant connected to Ollama. It is an educational demo with fictional balances, not a production banking service.

## Requirements

- Windows 10 or 11, 64-bit.
- Node.js 22.16 or newer. The server uses the built-in `node:sqlite` module and its database backup API.
- Ollama is optional. `Setup-AI.cmd` installs it with `winget` if needed and downloads the `qwen2.5:1.5b` model.
- Cloudflare Tunnel (`cloudflared`) is optional and only needed to open the server from another device over the internet.

## Start on this computer

1. Install Node.js 22.16 or newer.
2. Double-click `Start-server.cmd` and leave its window open.
3. Open <http://127.0.0.1:4180/> in your browser. The server-backed account area is at <http://127.0.0.1:4180/online.html>.
4. To use the AI assistant, run `Setup-AI.cmd`, wait for the model download, then choose **ИИ на сервере** in the assistant settings.

## Optional: connect another device

Install `cloudflared` separately from [Cloudflare's installation guide](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/). Start `Start-server-public.cmd`, then run `Start-internet.cmd` in a second window. Open the temporary HTTPS address shown by Cloudflare.

That temporary link makes the demo reachable from the internet by anyone who has it. Use fictional data only; do not enter real personal information or reuse an important password. Close both windows to stop the service and tunnel.

## Local data

The SQLite database is created automatically in `private-data/` the first time the server starts. It is intentionally not included in this repository. The main simulator stores its own progress in the current browser. The two kinds of progress are separate.

Never commit the generated database or its backup files. This demo has no real bank connection, real payments, live exchange rates, or production hosting setup.
