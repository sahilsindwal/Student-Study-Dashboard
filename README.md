# Student Study Dashboard (Study Room PWA)

<p align="center">
  <img src="./assets/readme-preview.png" alt="Student Study Dashboard Preview" width="100%" />
</p>

## 🚀 Demo

https://sahilsindwal.github.io/Student-Study-Dashboard/

---

## ✨ Key Features

- **3-Pane Smooth Scrolling & Animations:** Hardware-accelerated scrolling across the left sidebar, center workspace, and right study panel.
- **5-Minute Pre-Task Reminders:** Bell notification badge, history popover, clear action, sound chime, and readable glassmorphic toast banners.
- **Bulk Task Transfer:** Move all scheduled tasks from one date to another selected date in a single click.
- **Client-Side Security:** No persistent auth tokens stored in `localStorage`, auto-clearing of token fields after sync, CSP headers, and strict repository path validation.
- **Focus & Progress Tools:** Welcome banner rising bubbles, syllabus manager, countdown timer, Pomodoro, and GitHub JSON snapshot sync.

## 📦 Quick Deploy (GitHub Pages)

1. Extract the build files into your repository root.
2. Commit and push to `main`.
3. In **Settings → Pages**, deploy from the `main` branch (`/ (root)`).
4. Open DevTools → **Application → Service Workers** and click **Update** if an older cache is active.
