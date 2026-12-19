# Demo Recorder

A small, open-source starting point for an interactive product demo tool, in the spirit of Recly, Arcade or Storylane.

1. **Record** – a Chrome extension captures a screenshot and the click position every time you click on a page.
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
2. Open the site you want to demo, click the extension icon, give the demo a title and press **Start recording**.
3. Click through your flow. Each click becomes a step (the badge shows **REC**).
4. Press **Stop recording**, then **Export demo (.json)**.

### 3. Edit and share

1. In Demo Studio, click **Open .demo.json** and pick the file.
2. Click **Edit**: rewrite captions in the sidebar, click on the screenshot to move the hotspot, and reorder or delete steps.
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
      "url": "https://…"
    }
  ]
}
```

## Known limitations

- The screenshot is taken as the click is reported, so a click that navigates instantly can sometimes capture the next page.
- Only the visible viewport is captured (no full-page or HTML-clone capture yet).
- Images are stored inline as data URLs, so long demos make large files.

## Ideas for next steps

- Capture the DOM (HTML clone) instead of screenshots, so demos stay sharp and text stays selectable
- Blur or redact sensitive fields before export
- AI-generated captions from the clicked element and page text
- Zoom and pan per step, branching paths, intro and outro cards
- A backend with accounts, share links and view analytics

## License

MIT
