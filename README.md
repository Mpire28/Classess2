# classess – Android-ready school timetable app

A mobile-friendly Progressive Web App (PWA) starter for planning Grades 4–7.

## Included
- 19 classes: Grades 4A–4E, 5A–5E, 6A–6D and 7A–7E
- Teacher and subject setup; subjects can be assigned to multiple grades
- Separate teacher/class/subject weekly allocations, including shared subjects
- 5-day timetable with 11 periods per day
- Teacher clash prevention and reporting for lessons the first-pass generator cannot place
- Class allocation limit (55 periods per week) and subject-grade validation
- Local device storage and JSON backup/restore
- PWA manifest, offline cache, install prompt and 192/512 PNG icons

## School day currently configured
- Periods 1–4: 08:00–10:00
- Break: 10:00–10:20
- Periods 5–8: 10:20–12:20
- Break: 12:20–12:30
- Break: 12:30–12:45
- Periods 9–11: 12:45–14:00

## Publish using GitHub from your phone
1. Extract this ZIP on your phone (or upload the ZIP to GitHub and extract it on a computer if preferred).
2. In GitHub, create a repository named `classess` (Public is simplest for GitHub Pages).
3. Upload the contents of the `classess_android_project` folder to the repository root. The `index.html` file must be at the root, not inside another folder.
4. Open the repository Settings → Pages. Under Build and deployment, choose Deploy from a branch, select `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish. Your site URL will look like `https://YOUR-USERNAME.github.io/classess/`.
6. Open that HTTPS address in Chrome on Android. Test the app and use its Backup tab to export your data.
7. To package an Android APK, open https://www.pwabuilder.com/ and enter the published HTTPS URL. Follow its Android packaging/signing steps. Keep the signing key and passwords safe.

## Important limitations
- This is a PWA-ready project, not a compiled or signed APK. The APK must still be packaged and signed through PWABuilder or an Android build environment.
- Timetable generation is a first-pass greedy scheduler. Review all results before using them as the official school timetable.
- Data is stored in the browser on each device; it does not automatically sync between teachers or phones. Export backups regularly.
- The 12:20–12:30 and 12:30–12:45 breaks are configured as two consecutive breaks, as specified.
