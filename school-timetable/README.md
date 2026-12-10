# School Timetable · مولّد الجدول المدرسي

A browser-based constraint solver for weekly and Ramadan timetables. Export Excel, CSV, a print-ready A4 timetable, or JSON for Teacher Cover.

مولّد جداول أسبوعية ورمضانية يعمل في المتصفح ويصدر Excel وCSV ونسخة طباعة وملف JSON للبدلاء.

Short Friday is configured separately for regular and Ramadan schedules. Select the last Friday period or choose Same as other days. Additional breaks still apply and the solver never trims required teaching hours.

## Run locally

Run `docker compose up` and open `http://localhost:8000`. You can also run `python3 -m http.server 8000` from this directory. Open one project at a time on the default port.

## Deploy to GitHub Pages

In the repository settings, select **GitHub Actions** under **Pages → Build and deployment → Source**. Run **Deploy to GitHub Pages** from the Actions tab or push to `main`.

## Data and license

The app processes data in the browser, has no analytics or external runtime dependencies, and includes a fictional demo. App inputs are held in memory. Export work before closing or refreshing the tab. The browser saves the language preference locally.

Licensed under Apache-2.0. The browser bundle includes JSZip under its MIT license as documented in `vendor/JSZip-LICENSE.md`.

## Scheduling inputs

School details include names, addresses, titles, and principal names in both languages plus a signature-line option. The print dialog can save the current class timetable as PDF.

Period settings use Monday through Friday. A blocked slot is zero-based `day:period`. Teacher availability uses the same syntax and a pipe separator between slots. Weekly assignments define class, teacher, subject, count, and number of double blocks. For example, four lessons with one double block require two single lessons and one pair. A subject’s `roomType` restricts eligible rooms. Paste CSV or load the first sheet of an XLSX using the headings displayed in the editor.

Each mode has its own start time, length, period count, and blocked periods. Both modes share the same assignment requirements. The solver checks teacher, room, and class conflicts, and distinguishes infeasibility from hitting the search limit. It runs in a Web Worker when generating on demand.
