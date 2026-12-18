# Timeblock

A calm, modern, 100% client-side weekly time-blocking planner built with React, TypeScript, Vite, and Tailwind CSS. All data is persisted locally in `localStorage`.

## Features

- **Weekly Planner Grid**: Mon–Sun full 24-hour calendar (`00:00–24:00`, 30-min intervals, 15-min snap) with week navigation (`Prev` / `Today` / `Next`), live current-time line, click-to-create slots, and quick edit/complete/duplicate/delete modal.
- **Drag to Schedule & Resize**:
  - **Task Backlog** sidebar with quick-add tasks that drag-and-drop directly onto the weekly grid with live snap preview.
  - Drag existing blocks across hours or days, and resize block duration from the bottom handle.
  - Automatic side-by-side layout for overlapping blocks.
- **Agenda View**: Calm daily list view with Today's summary cards (Focus Blocked, Task Progress, In Progress / Up Next), category filters, and instant search.
- **Reminders & Focus Notifications**: Per-block reminders (`At start`, `5m`, `15m`, `30m` before), Reminders dropdown with upcoming & missed alerts, in-app toast notifications, optional Browser Notification API, and synthesized Web Audio chime.
- **Editorial Aesthetics**: Light & Dark mode toggle, keyboard shortcuts (`N`, `T`, `W`, `A`, `B`, `←`/`→`, `Esc`, `?`), responsive mobile experience, Reset Demo Data / Clear Week, and JSON Export/Import.

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
