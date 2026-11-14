# Batch sessions (0.9.10)

In Step 2 (Generate), choose **New batch** or **Existing batch** above the prompt fields.

- **New batch:** Start creates a dated folder (`YYYY-MM-DD-NN`). After creation, the picker switches to that existing batch, so later starts and reloads keep using it. Select New batch again to start another project.
- **Existing batch:** Choose a past project from the website's current folder list. The list includes folders created outside this browser, and excludes My AI Videos. Selection previews up to eight items with thumbnails, filenames, and the total count. Use **Peek inside** to refresh the preview.
- Reloading creates no folder. The batch choice and folder ID are stored with the existing browser settings. Missing folders require a new selection; the script does not silently create a replacement.
- Resume continues the saved generation run using its original folder. Session expiry continues to follow the existing auto-expiry setting.

Verification: `node --check videoexpress-manager.user.js` and `node --test tests/*.test.js`. A headless Chromium check with mocked website endpoints additionally verified the picker, thumbnail preview, selection persistence after reload, and absence of folder creation on reload. Live generation against an authenticated VideoExpress account was not tested.

# Organize completed batches (0.9.11)

Use **Organize into project** in Generate's Completed section or in Collect. Choose a completed batch from this browser's saved history, review its filenames and remaining download count, and choose a new named project or an existing project. **Move completed batch** transfers the videos and their source images; unrelated folder contents stay in place.

Completed runs are grouped by their saved run ID. Older queue history is grouped by source folder. Prompts, file ordering, and downloaded timestamps follow the transferred records. After success, **Open project to download** opens the destination with its completed download controls ready.

Transfers save progress after each server-confirmed asset move. If a request fails, use **Resume / retry transfer**. A pending transfer is offered again after reload and reuses its original destination. **Change destination** lets you replan a failed transfer, including items already transferred; **Cancel unstarted transfer** is available if no assets have moved. Source history remains intact until both the video and image have moved. Generation, downloads, upload, and export must finish before a transfer starts. Background follow-up and automatic session expiry cannot interfere with a pending transfer.

New archive projects are not enrolled in automatic session expiry. Existing destinations keep their current expiry settings. The organizer requires this browser's saved completed video history; it does not reconstruct batches from unrelated website files.

Optional browser integration check: `node tests/organize-project-browser.cjs` (requires Playwright and Chromium; set `CHROMIUM_PATH` if Chromium is elsewhere). Its website responses are mocked; it does not move live account media.
