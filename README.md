# RecallOS

A local-first Markdown learning library and question bank. The editable GATE DA starter is a study outline, not a verified syllabus. Target date defaults to February 14, 2027.

## Start
From the repository root run `python3 tests/serve.py`. Open the /RecallOS/ path on the local server at port 8080 using 127.0.0.1. Keep the same browser profile, host and port for access to your data. Use HTTPS for remote deployments. No production build or account is required.

1. Choose Learn, open a subject and chapter, and add topics or content. Use Settings to duplicate a syllabus or the workspace selector to start blank.
2. Use **N** for Quick add, **/** for global search. Select the chapter in the form. Titled records autosave after a short pause. Done saves immediately. Closing an autosaved item leaves it in your library.
3. Write Markdown with dollar delimiters for inline math and double dollars for display math. Attach images locally. Raw HTML and remote image embedding are disabled. Use Study details to set a manual next review date.
4. Open Practice to answer and self-grade. Incorrect attempts create mistakes. Mark reviewed clears the due date. Set a new one manually.
5. Export a **full backup** in Settings regularly. Verify your downloads. Read [recovery instructions](BACKUP_AND_RESTORE.md) before restoring.

## GitHub Pages
After the application files are committed to your chosen branch, select Settings → Pages → Deploy from a branch and choose that branch and the root folder. Use the project path with a trailing slash. Never commit personal backups. The site code is public on public Pages. All sites on the same origin share storage access, including other projects under the same Pages hostname. Use a dedicated origin for sensitive notes.

For updates, keep the same origin, database name and project path. Refresh the asset list and bump the cache version in sw.js whenever shell assets change. Wait for offline installation before disconnecting. Save work in all tabs before accepting a reload. Database upgrades require separate, tested migrations.

## Development
Node 20+ and system Chromium are used only for testing. Run `npm ci`, start the server and run `npm test`. See [testing](TESTING.md), [requirements](PRD.md), [architecture](ARCHITECTURE.md), [schema](DATA_SCHEMA.md) and [roadmap](ROADMAP.md).

Vendored browser distributions from npm include Marked 18.4.2, DOMPurify 3.5.1, KaTeX 0.19.1 with WOFF2 fonts, Lucide 1.94.0, fflate 0.8.4 and Fontsource Variable Inter 5.3.2 (Latin). License files are in vendor/.
