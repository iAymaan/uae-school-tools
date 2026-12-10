# Teacher Cover · بديل المعلّم

Import School Timetable JSON, choose an absent teacher and weekday, and rank available cover by subject match and weekly workload. Confirm assignments and copy a notification draft.

استورد جدول المدرسة وحدد المعلّم الغائب لاقتراح بدلاء حسب التخصص والعبء.

## Run locally

Run `docker compose up` and open `http://localhost:8000`. You can also run `python3 -m http.server 8000` from this directory. Open one project at a time on the default port.

## Deploy to GitHub Pages

In the repository settings, select **GitHub Actions** under **Pages → Build and deployment → Source**. Run **Deploy to GitHub Pages** from the Actions tab or push to `main`.

## Data and license

The app processes data in the browser, has no analytics or external runtime dependencies, and includes a fictional demo. App inputs are held in memory. Export work before closing or refreshing the tab. The browser saves the language preference locally.

Licensed under Apache-2.0.

Choose **File for Teacher Cover** in School Timetable to export the active mode. Confirmed cover assignments apply to the imported timetable's single school week. Export a CSV before leaving the app. The browser can copy a draft for manual sending.
