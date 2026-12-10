# Parent Letters · رسائل أولياء الأمور

Build editable Arabic and English messages from notes you enter in each language. Copy or download drafts. This release uses local templates.

أنشئ مسودات عربية وإنجليزية بقوالب محلية قابلة للتعديل.

Choose a formal letter or short WhatsApp template. Each language uses its own notes. Copy or download the draft and send it yourself; the tool does not send anything.

## Run locally

Run `docker compose up` and open `http://localhost:8000`. You can also run `python3 -m http.server 8000` from this directory. Open one project at a time on the default port.

## Deploy to GitHub Pages

In the repository settings, select **GitHub Actions** under **Pages → Build and deployment → Source**. Run **Deploy to GitHub Pages** from the Actions tab or push to `main`.

## Data and license

The app processes data in the browser, has no analytics or external runtime dependencies, and includes a fictional demo. App inputs are held in memory. Export work before closing or refreshing the tab. The browser saves the language preference locally.

Licensed under Apache-2.0.
