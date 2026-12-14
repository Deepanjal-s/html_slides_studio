# Slide Studio

Slide Studio is a browser-based presentation editor for Class 4 and Class 5 students, built with React and Vite. Create slides, import PowerPoint decks, follow step-by-step guides, present interactive games, and export `.pptx` files.

Website: [slidestudio.technikh.com](https://slidestudio.technikh.com/)

## User guide

### Create or open a presentation

1. On **My studio**, choose **New Presentation** to create a deck. Choose **Open a PowerPoint** to visit the import page, then **Choose a PPTX file** to open a file from your device.
2. Click a saved presentation card to open it.
3. Change the presentation name in the editor's top bar.
4. Choose **My studio** in the top bar to return to your saved presentations.

Saved presentation cards have **Make a copy** and **Delete** buttons. Deletion asks for confirmation. To rename a presentation, open it and change its name in the top bar.

For a head start, choose **Animal adventure**, **Space explorer**, or **All about me** under the starter templates. Each creates an editable presentation with example words and a starting design.

### Build and edit slides

- Choose **Home → New Slide** to select a layout, or use **+ New Slide** beneath the slide thumbnails.
- Click a thumbnail to select a slide. Drag thumbnails to reorder slides; right-click one for slide actions.
- Use **Home → Text Box** or **Insert → Text Box** to add text. Select the text box, then click inside it to type.
- Select an object and drag it to move it. Use its resize handles to change its size. The selection toolbar provides **Copy** and **Delete** actions.
- With a text box selected, use the **Home** tab to change the font, size, color, emphasis, and alignment.
- The **Insert** tab provides text boxes, WordArt, bullet lists, numbered lists, pictures, shapes, SmartArt, stickers, audio, and video. Lists insert editable starter lines. WordArt inserts a colourful heading with a shadow; select it to change its words and formatting.
- Use **Design** to choose a theme or background. **Animations** applies an effect to a selected object; **Transitions** chooses the effect used when the selected slide appears in Present mode. PowerPoint import/export limitations are listed below.
- Add speaker notes in the **My speaking notes** area below the slide.

The **View** tab offers Normal, Outline, Slide Sorter, Notes Page, and Reading views. Return to **Normal View** for editing objects on the canvas.

### Import a PowerPoint presentation

1. Choose **Open a PowerPoint** from the studio sidebar, the import card on the home screen, or **File → Import PPTX** in the editor. On the import page, choose **Choose a PPTX file**, or drag a file into the drop zone.
2. Select a `.pptx` file. Import creates a new presentation and leaves existing decks intact.
3. Read any compatibility notes, then choose **Continue**.
4. Review the imported slides before presenting or exporting.

Legacy `.ppt` files must first be saved as `.pptx` in PowerPoint. Imported slides retain their aspect ratio within the editor's 960 × 540 canvas. Exporting an imported presentation retains that aspect ratio.

### Present slides and interactive games

Choose **Present** in the top bar, or use **Slideshow → From Beginning** / **From Current**.

| During a presentation | Action |
| --- | --- |
| Right arrow or Space | Next slide |
| Left arrow | Previous slide |
| B | Toggle a black screen |
| W | Toggle a white screen |
| Esc | Exit the presentation |

The on-screen **Previous**, **Next**, and **Esc to Exit** buttons provide the same navigation. Click imported answer buttons or other linked objects to follow their slide links. Game links are active in Present mode; selecting an object in the editor lets you edit it.

### Save and export

Edits save automatically in this browser's IndexedDB storage. **Ctrl+S** also requests a save. Existing presentations from the older local-storage format migrate automatically.

Choose **Save a copy** in the top bar or **File → Export PPTX** to download a PowerPoint file with editable text and shapes. Read any export compatibility notes and review the downloaded file in PowerPoint before sharing it.

Presentations are stored on this device and browser profile, with separate storage for each website address. They do not sync across devices. Clearing site data or using a different browser profile can make saved decks unavailable. Export important work for backup. If saving fails, the app reports the failure; export your work before closing the page.

Import and export run in the browser without an upload service. External links in a presentation open their destination when clicked.

### Editor keyboard shortcuts

These shortcuts use **Ctrl** as implemented, including on macOS. Most editing shortcuts apply when the cursor is outside a text field.

| Shortcut | Action |
| --- | --- |
| Ctrl+M | Add a slide after the current slide |
| Ctrl+D | Duplicate the selected object, or the current slide if no object is selected |
| Ctrl+C / Ctrl+V | Copy / paste the selected object within the editor |
| Delete or Backspace | Delete the selected object |
| Ctrl+S | Save |
| F5 / Shift+F5 | Present from the beginning / current slide |

If the browser or operating system intercepts a shortcut, use the corresponding on-screen control.

### Learn with the guides

Choose **Learn & explore** in the studio sidebar to see nine short Intro.js guides. Selecting a guide from the studio creates a separate practice presentation. Your existing presentations stay intact.

| PowerPoint Basics | Presentation Software |
| --- | --- |
| Your very first presentation | Start with a design template |
| Colour, themes & text | Style your words |
| Pictures, media & SmartArt | Make a helpful list |
| Make your slides move | WordArt & creative objects |
| See your slides in new ways | |

In the editor, **Learn with me** opens a learning panel. Choose a guide to highlight the relevant controls. Guides switch ribbon tabs for you. Use **Next** and **Back** to explore, or **Esc** / the close button to leave. Finish a guide with **Let’s try it!**, then try the task in **Your turn to try**. The highlight blocks editing during the walkthrough so you can focus; finish or close it before making changes.

Guides about formatting and animations select a text box so its controls are visible. If you start one of those guides on a slide with no text, it adds a practice text box to that slide. Guide progress records walkthroughs you have finished; it does not grade your work. Progress stays in this browser. You can replay any guide.

Use **Show me around** for a quick tour of the home, learning, or import page. The editor canvas resizes to fit the available space, and the learning panel can be closed to give your slide more room.

### PowerPoint compatibility

Export rebuilds a presentation from the editor model. It does not preserve every original PowerPoint feature. Compatibility notes appear when the importer or exporter detects content it cannot fully represent.

| Content | Behavior |
| --- | --- |
| Text | Editable text with basic run formatting, font size, color, emphasis, and alignment |
| Shapes | Common shapes remain editable; advanced shapes may be approximated |
| Pictures | Embedded PNG, JPEG, GIF, SVG, and WebP images can be imported; external images are omitted from export |
| Layouts and masters | Imports inherited backgrounds, graphics, and placeholder positions/styles |
| Notes | Speaker notes import and export |
| Slide links | Imported game navigation works in Present mode; slide links export |
| Fonts | Fonts must be installed locally; embedded PowerPoint fonts are not loaded and browser fallbacks may change appearance |
| Animations and transitions | PowerPoint animations and transitions are not imported or exported |
| Groups, tables, charts, complex fills | Not fully supported; content may be omitted or approximated |
| SmartArt | Not fully imported; Studio SmartArt exports as editable text |
| Audio and video | Can be inserted in Studio, but PowerPoint media import/export is unsupported |
| Studio themes | Theme gradients and decorations export as a solid background |
| Cropped pictures | Export without the original crop |

## Developer local setup

### Prerequisites

- Node.js **24** and npm, matching the deployment workflow.
- Git to clone the repository.
- Google Chrome for the optional browser tests; the Playwright configuration uses the installed `chrome` channel.

The app needs no backend, database server, API keys, or `.env` file. Dependency installation requires access to the npm registry.

### Install and start

```sh
git clone https://github.com/Pragament/html_slides_studio.git
cd html_slides_studio
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. Vite reloads the page as source files change. Stop the server with **Ctrl+C**.

If port 5173 is busy, Vite may select another port. To choose one explicitly:

```sh
npm run dev -- --port 5174
```

Browser tests expect port 5173; stop a conflicting process before running them.

### Build and preview

```sh
npm run build
npm run preview
```

The build writes static files to `dist/`. Open the preview URL printed by Vite, normally `http://localhost:4173`. Preview is for checking the production build locally. Deploy the generated static files to a static host.

Local development, preview, and the published website have different browser storage origins. A presentation created at one address will not automatically appear at another; export and import it to move it between them.

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |
| `npm test` | Run PPTX unit and round-trip tests |
| `npm run test:e2e` | Run Playwright browser tests |

### Test with the reference game

The reference deck is not included in the repository. Without `PPTX_SAMPLE`, tests requiring it are skipped; the other tests still run.

On macOS or Linux, set its absolute path to include it:

```sh
PPTX_SAMPLE="/absolute/path/to/powerpoint-game-english_ver_2.pptx" npm test
PPTX_SAMPLE="/absolute/path/to/powerpoint-game-english_ver_2.pptx" npm run test:e2e
```

In PowerShell:

```powershell
$env:PPTX_SAMPLE = "C:\path\to\powerpoint-game-english_ver_2.pptx"
npm test
npm run test:e2e
```

Unit tests verify actual PPTX ZIP output, editable content, formatting, notes, slide links, invalid input, and compatibility reports. The sample test checks all 27 slides and their round trip through export and re-import.

Student UI browser tests also verify the home/import/editor journeys, all nine guides and their highlighted controls, saved guide progress, list/WordArt insertion, and the narrow-screen canvas.

Browser tests start Vite automatically, or reuse a running server at `http://127.0.0.1:5173` outside CI. They verify PowerPoint downloads and, when the sample is supplied, import, persistence after reload, game navigation, and exporting edited text. Browser test output goes to the ignored `test-results/` directory.

### Source map

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Presentation state, editing actions, import/export controls |
| `src/components/Desktop.jsx` | Saved presentations and home screen |
| `src/components/Ribbon.jsx` | Editor tabs and actions, including lists and WordArt |
| `src/components/StudioShell.jsx` | Shared student navigation, branding, and illustration |
| `src/components/ImportPage.jsx` | File picker and drag-and-drop import page |
| `src/components/StudentGuides.jsx` | Intro.js tours, learning panel, and guide completion |
| `src/components/SlideViewport.jsx` | Responsive slide sizing |
| `src/lib/lessons.js` | Nine lesson definitions and starter templates |
| `src/student.css` | Student interface, responsive styles, and tour styling |
| `src/components/Canvas.jsx` | Slide rendering, text editing, dragging and resizing |
| `src/components/PresentOverlay.jsx` | Presentation mode and game navigation |
| `src/lib/pptx.js` | OOXML import using JSZip; PowerPoint export using PptxGenJS |
| `src/lib/presentationStorage.js` | IndexedDB persistence and migration from local storage |
| `src/index.css` | App styling and slide themes |
| `tests/pptx.test.js` | PPTX unit and round-trip tests |
| `tests/pptx.spec.js` | PowerPoint browser tests |
| `tests/student-ui.spec.js` | Student screens, all nine guides, progress, lists, WordArt, and narrow-screen checks |
| `playwright.config.js` | Browser and development-server test configuration |
| `.github/workflows/deploy.yml` | GitHub Pages test, build, and deployment workflow |

### Troubleshooting local development

- **Dependency installation fails:** check npm registry connectivity and use Node.js 24, then retry `npm ci`.
- **Browser tests cannot find Chrome:** install Google Chrome, or change `use.channel` in `playwright.config.js` to suit your browser installation.
- **The sample test is skipped:** set `PPTX_SAMPLE` to an existing `.pptx` file using an absolute path.
- **Saved decks appear missing:** check the exact hostname, port, and browser profile used when creating them. Storage is tied to that origin.
- **A deployed page reports a JSX MIME error:** ensure the host serves `dist/`, rather than the repository's source `index.html`.

## GitHub Pages deployment

The workflow runs on pushes to `main` and can also be started manually from GitHub Actions. It installs dependencies, runs unit tests, builds `dist/`, and deploys that artifact to Pages. Browser tests and the private reference sample are not part of this workflow.

For this repository:

1. Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
2. Set the custom domain to `slidestudio.technikh.com`.
3. Set DNS CNAME `slidestudio` to `pragament.github.io`.
4. Enable **Enforce HTTPS** once GitHub has provisioned the certificate.

`public/CNAME` is copied into the build. Vite's `base` is `/` for the custom domain. If deploying to a repository URL such as `https://pragament.github.io/html_slides_studio/` instead, change `base` in `vite.config.js` to `/html_slides_studio/` and remove or update the custom-domain configuration.
