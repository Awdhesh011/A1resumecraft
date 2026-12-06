# ResumeCraft

A responsive resume builder with:
- A home view linking to the resume maker, grade calculators, and study planner
- An original sample resume illustration on the home screen
- Separate tool views with persistent navigation and browser back/forward support
- Live preview as you type
- Edit and view modes, with guided section editing on mobile
- High-resolution PNG and JPG resume exports
- Weighted CGPA, CGPA-to-percentage, and marks-to-percentage calculators
- A study planner with due dates, completion tracking, and local autosave
- Modern, Classic, Minimal, Executive, Sidebar, Two-column, Peach, Editorial, and Professional templates
- Accent color customization
- Add/remove education, experience, and project entries
- Import resume details from a PDF or image using local text extraction and OCR
- Print-to-PDF export
- Browser-local autosave
- Small Node.js + Express backend

## Requirements

- Node.js 18 or newer
- VS Code (recommended)

## Run locally

1. Extract this project folder.
2. Open the `resumecraft` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

   ```bash
   npm install
   npm start
   ```

5. Open http://localhost:3000 in your browser.

Check the backend with http://localhost:3000/api/health. It should return JSON with `"status":"ok"`.

## Use the website

- Choose Resume maker, CGPA & percentage, or Study planner from the home cards or the tool navigation. Each opens its own workspace; browser back/forward and Home take you between views.
- Edit the form fields on the left; the preview updates automatically.
- Use **Edit Mode** to switch between the editor and a clean resume preview. On mobile, choose a section and use **Next** or **Previous** to move through its fields.
- Choose a template and accent color under Customize design.
- All templates use ATS-readable Arial typography: 22 pt name, 11 pt section headings, 10 pt body text, and 9 pt contact/date text. Choose **Professional** for the plain, single-column layout; multi-column designs may be less reliable with some ATS software.
- Add or remove education, experience, and project entries.
- Use **Upload resume** to import text from a PDF or image (JPG, PNG, or WebP). PDF text is extracted in the browser; scanned PDFs and images use English OCR and may need an internet connection to load the OCR engine and language data. Files are not sent to the app server. Review imported fields for accuracy.
- Click the resume preview to download a high-resolution PNG or JPG. Image exports include the full resume, including content that extends beyond one A4 page. PDF export continues to use the browser's print dialog; Word export is also available.
- The preview fits content to one A4 page when possible. Very long resumes show a warning to shorten content rather than shrinking text below a readable size.

## Notes

- This starter version does not include AI, accounts, or a database. Resume import uses browser-based text extraction and OCR, not AI.
- Resume information is saved in the browser's localStorage on that device; it is not sent to the Express server.
- Study planner tasks are also saved in localStorage on that device. Grade calculations run in the browser and are not saved.
- CGPA-to-percentage conversion uses a user-editable multiplier (default 9.5); grading formulas vary by institution, so confirm the official formula before relying on a converted score.
- PDF export uses the browser's print dialog, which avoids requiring a paid PDF service.
- Google Fonts are optional; if offline, system fallback fonts will be used.
- To clear saved data, clear this site's local storage in your browser or use the browser's site data controls.

## Project structure

```text
resumecraft/
├── package.json
├── server.js
├── README.md
└── public/
    ├── index.html
    ├── styles.css
    └── app.js
```
