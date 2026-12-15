# Slide Studio

Slide Studio is a browser-based presentation editor for Class 4 and Class 5 students, built with React and Vite. Create slides, import PowerPoint decks, follow step-by-step guides, present interactive games, and export `.pptx` files.

Website: [slidestudio.technikh.com](https://slidestudio.technikh.com/)

## User guide

### Install and work offline

Visit the app online once and wait for **Ready for offline adventures!**. On the home page, choose **Install Slide Studio** when your browser offers installation. The card is hidden when running as an installed app; **Not now** dismisses it until the page is reopened. On iPhone or iPad, Safari shows instructions to use **Share → Add to Home Screen**. Other browsers may offer installation in their browser menu. Browsers control install eligibility, so a native prompt requires pressing the install button.

After the initial download, you can reopen the app, create and edit local presentations, import/export PPTX files, use guides, and present local slides without internet. Installing is optional for offline use. Local files stay in this browser on this device; clearing site data removes them. Keep PPTX backups. Cloud login, saving/loading from cloud, shared cloud presentation links, and external website links require internet. External fonts use a system font fallback offline.

When a new version is available, the app asks you to save your work before choosing **Update now**. **Later** keeps your current session running. Offline caching requires HTTPS (or localhost for development); it is enabled in production builds, not the Vite development server.

Developers can verify the production service worker with `npm run test:pwa`, or run `npm run build` followed by `npm run preview`. The PWA browser tests use port 4174 and Chrome. Static assets and both HTML entry points are precached; school APIs and student credentials are never cached by the service worker.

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

### View, edit, and create button links

In **Normal View**, the **Buttons & links** bar appears below the ribbon. Select a text box, shape, picture, or imported answer button to see its current link in that bar. For example, selecting **12** in a maths quiz can show **Slide 5 — Correct!**.

- Choose **Edit link** to change an existing destination, or **Add link** to link an object that has no action yet.
- In **When clicked, go to**, select **A specific slide** and choose a destination by slide number and title. You can also choose **Next**, **Previous**, **First**, or **Last slide**, **End presentation**, or a website/email link.
- Choose **Save link** to apply it, **Remove link** to unlink the object, or **Cancel** to keep the old link.
- **Go to linked slide** opens the destination in the editor so you can inspect it. It does not run the presentation.
- Choose **+ Linked button** to create a new coloured button. Enter a **Button label**, choose its destination, and select **Add button**. Move, resize, or style it like any other text object.

Links activate in **Present** mode, including the separate and shared presenter pages. Clicking an object in the editor selects it for editing. To build a quiz, create the question, wrong-answer, and correct-answer slides, then link each answer button to the appropriate feedback slide. Add **Try again** and **Next** buttons the same way.

Specific slide destinations use stable slide IDs and survive reordering. If a destination is deleted, the link bar identifies it as missing so you can choose another. Next/previous actions do nothing when there is no slide in that direction. Website links must use `https://`, `http://`, or `mailto:`. No script URLs are accepted.

Button shapes, text, and supported slide/website links are included in PPTX exports. Navigation actions resolve to their destinations when exporting. **End presentation** is available in Studio only and produces an export compatibility note.

### Import a PowerPoint presentation

1. Choose **Open a PowerPoint** from the studio sidebar, the import card on the home screen, or **File → Import PPTX** in the editor. On the import page, choose **Choose a PPTX file**, or drag a file into the drop zone.
2. Select a `.pptx` file. Import creates a new presentation and leaves existing decks intact.
3. Read any compatibility notes, then choose **Continue**.
4. Review the imported slides before presenting or exporting.

Legacy `.ppt` files must first be saved as `.pptx` in PowerPoint. Imported slides retain their aspect ratio within the editor's 960 × 540 canvas. Exporting an imported presentation retains that aspect ratio.

### Present slides and interactive games

Choose **Present** in the top bar, or use **Slideshow → From Beginning** / **From Current**. The presentation opens in a separate `present.html` tab. Your editor stays open. If the browser blocks the new tab, allow pop-ups for Slide Studio and try again.

| During a presentation | Action |
| --- | --- |
| Right arrow or Space | Next slide |
| Left arrow | Previous slide |
| B | Toggle a black screen |
| W | Toggle a white screen |
| Esc | Finish the presentation and show the replay screen |

The on-screen **Previous**, **Next**, and **Esc to Exit** buttons provide the same navigation. Choose **Watch again** to replay, or switch back to the editor tab to continue editing. Local preview links use a temporary IndexedDB snapshot, work only in that browser, and remain available for up to 24 hours. Click imported answer buttons or other linked objects to follow their slide links. Game links are active in Present mode; selecting an object in the editor lets you edit it.

### Save and export

Edits save automatically in this browser's IndexedDB storage, whether or not a student is signed in. **Ctrl+S** also requests a save. Existing presentations from the older local-storage format migrate automatically.

Choose **Save a copy** in the top bar or **File → Export PPTX** to download a PowerPoint file with editable text and shapes. Read any export compatibility notes and review the downloaded file in PowerPoint before sharing it.

Presentations are stored on this device and browser profile, with separate storage for each website address. Local copies do not sync across devices. To use work on another device, use the optional student cloud described below. Clearing site data or using a different browser profile can make saved decks unavailable. Export important work for backup. If saving fails, the app reports the failure; export your work before closing the page.

PPTX import and export run in the browser without an upload service. Choosing **Save to cloud** sends a presentation copy to the school’s Supabase project. External links in a presentation open their destination when clicked.

### Optional student sign-in and cloud work

You can create, edit, import, present, and export without signing in. Local saving is always available.

To use cloud storage after your school has enabled it:

1. Choose **Student sign in** in the studio sidebar or editor top bar.
2. Enter your admission number and the phone number registered with your school. Ask a grown-up if you need help.
3. Choose **Sign in to my cloud**. The app uses the existing school student records; it does not create a new account.
4. Open a presentation and choose **My cloud → Save to cloud**. This saves the whole presentation, including embedded pictures and media.
5. On another device, open Slide Studio, sign in with the same details, and choose **Open** beside the presentation in **My cloud**.

Opening cloud work creates a local copy and opens it in the editor. Your other local presentations are kept. Edits continue to save locally; choose **Save to cloud** again to update the cloud copy. **Save a copy** in the editor top bar still downloads a PPTX file; it is separate from **Save to cloud**.

**Refresh** reloads the cloud list. If another device saved a newer version, the app reports a conflict instead of silently replacing it. Open the newer cloud version or choose **Save as a new cloud copy** to keep both. Duplicating a local presentation starts an independent cloud copy on its next cloud save.

Use **Sign out** inside **My cloud** when finished. Sign-in lasts for up to eight hours in that browser tab. It is not shared with the quiz app or other devices. Signing out removes the saved sign-in details and cloud list; local presentations, including cloud work already opened on this device, remain in this browser.

If the internet is unavailable, keep working locally and try your cloud save again later. The app never reports a failed cloud request as saved. Presentations can contain up to 500 slides and a cloud document can be up to 40 MB; repeated embedded media is stored once per document to reduce upload size. You can always export a PPTX backup.

If sign-in reports a school connection problem, a teacher can expand **School connection (for teachers)** and enter the school connection PIN. If the cloud reports a missing setup step, the teacher must apply the database migration in the developer instructions below. You can dismiss sign-in with **Keep creating on this device**.

### Share the current presentation in one click

Choose **Share** in the editor top bar. When you are signed in and the school PIN is known, the app automatically saves the current presentation, enables its read-only link, and opens a dedicated share modal. There is no separate cloud-library or Save to cloud step.

The modal shows a QR code for the share URL and a **Copy link** button. Scan the QR code from another device or copy the link to send it. The QR code is generated locally in the browser; no external QR service receives the URL. A progress indicator appears while checking the connection, saving the current slides, creating the link, and drawing the QR code.

If you are not signed in, the same modal asks for sign-in first and continues the share flow. If the school PIN is unknown, enter it once and choose **Create share link**. The PIN entered during school connection is reused automatically and kept only in memory until sign-out or reload. Sharing a newer cloud version from another device still triggers conflict protection; **Share as a new cloud copy** keeps both versions.

For an older saved presentation, **My cloud** still offers **Copy share URL** and **Stop sharing** beside each item. If the browser blocks clipboard access, select and copy the displayed URL. The read-only viewer opens in `present.html` without student login.

The URL has this shape:

```text
https://<app-host>/present.html?pin=<school-connection-PIN>&id=<slide_studio_presentations-row-UUID>#share=<read-only-token>
```

The PIN and row UUID are query parameters; an additional unguessable token in the fragment authorizes viewing that specific presentation. The link includes the school connection PIN, so share it only with the intended audience. It contains no student admission number or phone number. The viewer does not persist the PIN or replace its browser’s saved school configuration. It also sets a no-referrer policy.

Sharing is opt-in. A PIN and row UUID alone do not expose private presentations. **Stop sharing** invalidates the token; copying a new link afterwards creates a new token, and old links remain invalid. A link that remains enabled shows the latest cloud-saved version, rather than unsaved local edits. Speaking notes are excluded from shared responses. Shared viewing does not allow editing or cloud saving. Turning sharing off blocks subsequent loads; it cannot retract slides already delivered to someone’s browser.

This feature requires [the presentation sharing migration](supabase/migrations/20261214_presentation_sharing.sql) after the base student-cloud migration. Loading errors offer **Try again** and **Open Slide Studio**. Incomplete links are rejected before any school connection request.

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

Local-only use needs no backend, database server, API keys, or `.env` file. Optional cloud saving uses the school’s existing Supabase project and requires the one-time cloud setup below. Dependency installation requires access to the npm registry.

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

The build writes static files to `dist/`, including both `index.html` and `present.html`. Open the preview URL printed by Vite, normally `http://localhost:4173`. Preview is for checking the production build locally. Deploy the generated static files to a static host.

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

The reference decks are not included in the repository. To include the interactive maths quiz link-editing browser check, set `MATHS_QUIZ_SAMPLE="/absolute/path/to/Interactive_Maths_Quiz.pptx"` when running `npm run test:e2e`. Without `PPTX_SAMPLE`, tests requiring it are skipped; the other tests still run.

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

### Set up optional student cloud storage

For reuse in other apps, see [Optional student login integration](OPTIONAL_STUDENT_LOGIN_INTEGRATION.md).

The integration follows the existing quiz app’s `STUDENT_LOGIN_INTEGRATION.md` and companion specifics: admission number and registered phone are verified through `public.choice_student_identity(p_admission, p_phone)`. It does not add student rosters, SMS verification, or Supabase Auth users. There is no direct roster-table fallback in Slide Studio.

1. Use the **same Supabase project** as the school quiz app. The existing `public.choice_student_identity(text, text)` function must already be installed and usable by the public browser client.
2. In that project’s Supabase SQL Editor, run [the cloud migration](supabase/migrations/20261214_student_cloud.sql), then [the sharing migration](supabase/migrations/20261214_presentation_sharing.sql). It creates `slide_studio_presentations` and `slide_studio_student_action`. It does not modify existing quiz data or rosters. This repository change does not apply the migration to the live database automatically.
3. Supply a working public project URL and anon/publishable browser key. `src/lib/cloudConfig.js` starts with the public configuration from the quiz app. If the API rejects that configuration, update it or use the connection PIN in the login dialog. That PIN calls the existing configuration service and supports its documented URL/key aliases.
4. For a local/build-time override, copy `.env.example` to `.env.local`, set **both** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then restart Vite or rebuild. Build-time configuration takes priority over a stored school connection. These values are public client configuration: **never use a service-role or secret server key**. Alternatively, update the checked-in public configuration for the deployment.
5. Test with a school-approved test student. Verify login, cloud save, reopening on a second browser profile, sign-out, and an incorrect-credentials attempt. Do not use a real student’s contact details in automated tests.

The configuration lookup sends `POST {uuid: "", pin: "<entered PIN>"}` to `https://expressjs-api-intranet-nameserver.onrender.com/api/config/get`. The connection settings are stored under `slide-studio-cloud-config`; the PIN is not persisted. No default PIN is submitted automatically.

**Cloud authorization:** every `list`, `load`, and `save` RPC calls the existing credential-verification function inside PostgreSQL. The owner is derived from its verified admission number, never from a client-supplied owner field. The presentation table has RLS enabled and direct access revoked from `PUBLIC`, `anon`, and `authenticated`; only the restricted RPC is granted to the browser roles. The function uses an empty search path. Optimistic version checks prevent stale writes. Applying only the frontend without the migration will show setup feedback rather than silently falling back to public table reads.

**Session and document handling:** identity and the phone needed for verification are kept in memory and this tab’s namespaced `sessionStorage`, not persistent local storage. They are sent only in HTTPS RPC request bodies, never URLs. Cloud documents contain presentation data rather than login credentials. Loaded text is sanitized before rendering; media is restored from embedded data URLs. Cloud load creates a new local ID while retaining the cloud ID/version for later saves.

To change the school project, sign out before changing the connection. A local presentation’s cloud association is checked against the current project and verified student before an update; otherwise saving makes a new cloud copy for that student.

The PostgreSQL tests run the actual migration in an embedded PGlite database with synthetic identities. Browser cloud tests intercept RPCs with synthetic accounts and check guest use, save/load across browser profiles, sign-out, wrong credentials, offline requests, stale versions, missing setup, and HTML sanitization. These tests do **not** prove that the migration is installed or that live school credentials are valid.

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
| `src/components/LinkTools.jsx` | Selected-object destination inspector and linked-button editor |
| `src/lib/slideLinks.js` | Link validation, labels, navigation targets and new button creation |
| `src/components/PresentOverlay.jsx` | Presentation playback and game navigation |
| `present.html`, `src/present.jsx` | Separate static presenter entry point |
| `src/components/PresentationPage.jsx` | Local/shared loading progress, errors and replay screen |
| `src/lib/presenter.js` | Local presentation snapshots, URL creation and URL validation |
| `src/lib/slides.js` | Shared slide model and theme constants |
| `src/lib/pptx.js` | OOXML import using JSZip; PowerPoint export using PptxGenJS |
| `src/lib/presentationStorage.js` | IndexedDB persistence and migration from local storage |
| `src/components/StudentCloud.jsx` | Optional sign-in, student session, cloud library and one-click sharing |
| `src/components/ShareLinkResult.jsx` | Locally generated share QR code and clipboard controls |
| `src/lib/studentCloud.js` | Public connection config, student identity RPC, cloud requests and error handling |
| `src/lib/cloudDocument.js` | Media deduplication, document restoration and text sanitization |
| `supabase/migrations/20261214_student_cloud.sql` | Private cloud table and credential-verified RPC |
| `supabase/migrations/20261214_presentation_sharing.sql` | Owner-controlled share tokens and read-only shared loading |
| `src/index.css` | App styling and slide themes |
| `tests/pptx.test.js` | PPTX unit and round-trip tests |
| `tests/student-cloud.test.js` | Cloud service tests and actual PostgreSQL migration/ownership checks |
| `tests/student-cloud.spec.js` | Cloud browser flows with synthetic accounts and mocked endpoints |
| `tests/pptx.spec.js` | PowerPoint browser tests |
| `tests/presenter.test.js`, `tests/presenter.spec.js` | Presenter URL, new-tab, anonymous shared loading and revocation tests |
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
