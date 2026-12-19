# Demo Recorder

A small, open-source starting point for an interactive product demo tool, in the spirit of Recly, Arcade or Storylane.

1. **Record** – a Chrome extension captures every click: a full-page HTML clone of the page (taken before the click runs) plus a screenshot.
2. **Edit** – a web app lets you rewrite captions, move hotspots, and reorder or delete steps.
3. **Share** – export the demo as one self-contained HTML file that viewers click through at their own pace.

No build step and no dependencies: it's plain HTML, CSS and JavaScript.

```
extension/   Chrome extension (Manifest V3) that records demos
web/         Demo Studio: player + editor + HTML export
```

## Quick start

### 1. Try the player

```bash
npx serve web
```

Open the URL it prints and click **Load sample**. You can also open `web/index.html` directly, but HTML export needs the page served over http.

### 2. Record your own demo

1. Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `extension/` folder.
2. Open the site you want to demo, click the extension icon, give the demo a title, pick a capture mode and press **Start recording**.
   - **Full page (HTML clone + screenshot)** – the default. Viewers can scroll the whole page, text stays sharp at any size, and the hotspot follows the clicked element.
   - **Screenshot of visible area only** – smaller files; use it for pages the clone can't reproduce well.
3. Click through your flow. Each click becomes a step (the badge shows **REC**).
4. Press **Stop recording**, then **Export demo (.json)**.

### 3. Edit and share

1. In Demo Studio, click **Open .demo.json** and pick the file.
2. Click **Edit**: rewrite captions in the sidebar, click anywhere on the page to move the hotspot (on a full-page step, click the element it should point at), and reorder or delete steps.
3. Click **Export shareable HTML** to get one file you can host anywhere (GitHub Pages, Netlify, S3) or embed with an `<iframe>`.

## Demo file format

```jsonc
{
  "version": 1,
  "title": "Acme CRM: create a deal",
  "steps": [
    {
      "id": "…",
      "image": "data:image/jpeg;base64,…", // screenshot
      "x": 42.5,                            // hotspot position, % of width
      "y": 18.0,                            // hotspot position, % of height
      "caption": "Click New deal",
      "url": "https://…",
      "snapshot": {                         // full-page steps only (null in screenshot mode)
        "html": "<!DOCTYPE html>…",         // scripts removed, styles inlined, clicked element has data-demo-target
        "url": "https://…",
        "viewport": { "width": 1280, "height": 720 },
        "scroll": { "x": 0, "y": 700 }
      }
    }
  ]
}
```

## Known limitations

- HTML clones are static: scripts are stripped, so menus or tabs that need JavaScript stay as they were when captured.
- Stylesheets from other domains can't be read by the extension, so they're linked rather than inlined and need the network when the demo is viewed. The same goes for images and fonts.
- Shadow DOM content (some web components) and cross-origin iframes aren't captured.
- In screenshot mode, the screenshot is taken as the click is reported, so a click that navigates instantly can sometimes capture the next page. (HTML clones are taken before the click runs.)
- Everything is stored inline in the demo file, so long demos make large files.

## Ideas for next steps

- Inline cross-origin images, fonts and stylesheets through the extension so clones work fully offline
- Blur or redact sensitive fields before export
- AI-generated captions from the clicked element and page text
- Zoom and pan per step, branching paths, intro and outro cards
- A backend with accounts, share links and view analytics

## License

MIT
