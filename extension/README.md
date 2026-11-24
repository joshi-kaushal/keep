# Keep Browser Extension

A Manifest V3 browser extension built with Vite, TypeScript, and `@crxjs/vite-plugin` to save links, required user descriptions, and selected quotes directly into your personal **Keep** memory store.

---

## Features
- **Instant Keyboard Trigger:** Open anytime via `Alt + S` (or click the toolbar icon).
- **Active Tab Capture:** Automatically retrieves the current tab's URL, page title, and favicon.
- **Selected Text / Quote Capture:** Automatically grabs highlighted text on the page as context.
- **Required Description:** Auto-focused textarea for your thoughts and takeaways.
- **Asynchronous Execution:** Delegates save operations to the background service worker, ensuring network requests complete even if the popup is closed.
- **Quick Submission:** Press `Ctrl + Enter` (or `Cmd + Enter` on Mac) to save instantly.
- **Locked Build-Time Configuration:** Backend URL, Extension Token, and User ID are baked in via `.env` at build time—no settings forms or user configuration required in the browser.
- **Hot Module Reloading (HMR):** Powered by `@crxjs/vite-plugin` during development.

---

## Configuration & Installation

1. **Configure Environment:**
   Create or edit `extension/.env`:
   ```env
   VITE_API_URL=http://localhost:3005
   VITE_EXTENSION_TOKEN=replace_with_extension_token
   VITE_USER_ID=bottlerekt
   ```
   *(Ensure `VITE_EXTENSION_TOKEN` matches `EXTENSION_TOKEN` in your `backend/.env`)*.

2. **Build the extension:**
   ```bash
   cd extension
   npm install
   npm run build
   ```
   This generates the compiled extension in `extension/dist/`.

3. **Load into Chromium Browser (Chrome, Brave, Edge, Arc):**
   - Open your browser and navigate to: `chrome://extensions/`
   - Enable **Developer mode** (toggle in top-right corner).
   - Click **Load unpacked**.
   - Select the `keep/extension/dist` folder.
   - The **Keep** extension will appear in your extensions list.

---

## Keyboard Shortcuts
- Default shortcut: **`Alt + S`** (opens the link saver popup on any page)
- To customize shortcuts: Navigate to `chrome://extensions/shortcuts` in your browser.

---

## Development

- Start Vite dev server with Hot Module Reloading:
  ```bash
  npm run dev
  ```
- Build for production:
  ```bash
  npm run build
  ```
