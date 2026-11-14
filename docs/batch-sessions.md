# Batch sessions (0.9.10)

In Step 2 (Generate), choose **New batch** or **Existing batch** above the prompt fields.

- **New batch:** Start creates a dated folder (`YYYY-MM-DD-NN`). After creation, the picker switches to that existing batch, so later starts and reloads keep using it. Select New batch again to start another project.
- **Existing batch:** Choose a past project from the website's current folder list. The list includes folders created outside this browser, and excludes My AI Videos. Selection previews up to eight items with thumbnails, filenames, and the total count. Use **Peek inside** to refresh the preview.
- Reloading creates no folder. The batch choice and folder ID are stored with the existing browser settings. Missing folders require a new selection; the script does not silently create a replacement.
- Resume continues the saved generation run using its original folder. Session expiry continues to follow the existing auto-expiry setting.

Verification: `node --check videoexpress-manager.user.js` and `node --test tests/*.test.js`. A headless Chromium check with mocked website endpoints additionally verified the picker, thumbnail preview, selection persistence after reload, and absence of folder creation on reload. Live generation against an authenticated VideoExpress account was not tested.
