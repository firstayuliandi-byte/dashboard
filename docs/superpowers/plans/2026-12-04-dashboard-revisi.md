# Dashboard revision plan

## Scope
- Rebuild `index.html` into a 6-menu dashboard shell.
- Keep `Asset/complaint-dashboard.css` as external CSS.
- Add global date filters and global target inputs.
- Implement live data views for `Performance` and `Complaint`.
- Leave `Productivity`, `Raport Mitra`, `Peta`, and `Upload File` as placeholders.
- Parse and render data from the latest CSV references by embedding current CSV source into a JS data file.

## Tasks
1. Create pure dashboard logic helpers and browser-based tests for metrics, anomalies, and complaint comparison.
2. Replace the old page structure with the new menu layout and global controls.
3. Implement performance rendering from SLA CSV.
4. Implement complaint rendering from complaint CSV.
5. Refresh styles for the new layout and placeholder menus.
6. Verify in browser, run the test page, and fix any runtime issues.
