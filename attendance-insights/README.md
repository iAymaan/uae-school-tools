# Attendance Insights · متابعة الحضور

Import attendance records from CSV or the first Excel worksheet. Review absence and late arrivals by class and date with adjustable alert thresholds.

استورد الحضور من Excel أو CSV واعرض الغياب والتأخر حسب الشعبة والفترة.

## Run locally

Run `docker compose up` and open `http://localhost:8000`. You can also run `python3 -m http.server 8000` from this directory. Open one project at a time on the default port.

## Deploy to GitHub Pages

In the repository settings, select **GitHub Actions** under **Pages → Build and deployment → Source**. Run **Deploy to GitHub Pages** from the Actions tab or push to `main`.

## Data and license

The app processes data in the browser, has no analytics or external runtime dependencies, and includes a fictional demo. App inputs are held in memory. Export work before closing or refreshing the tab. The browser saves the language preference locally.

Licensed under Apache-2.0. The browser bundle includes JSZip under its MIT license as documented in `vendor/JSZip-LICENSE.md`.

## Import format

The first row must be `student_id,name,class,date,status`. Use ISO dates (YYYY-MM-DD) or ordinary Excel dates in a standard 1900-date-system workbook. Use one attendance record per student per date and set status to `present`, `absent`, or `late`. Alerts are threshold flags for staff review.
