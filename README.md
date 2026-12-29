# Rowhouse Rumble

**Computer rivals, or pass and play:** open `index.html` in a browser.

**Online:** run `node server.js` (Node 18 or newer, nothing to install). Open the link it prints, choose Online, create a room and share the code.

- Friends on the same Wi-Fi can use the Wi-Fi link right away. If macOS asks whether Node may accept connections, allow it.
- Friends elsewhere need the server on the internet. `render.yaml` sets it up on Render's free plan: in Render, choose New, then Blueprint, and pick this repository. The free server sleeps after 15 quiet minutes, so the first visit can take about a minute. Any other host that keeps one Node process alive also works (start command `npm start`; it reads `PORT`).
- Rooms live in memory, so restarting the server ends any games. Run one copy only.

Tests: `npm test`
