<div align="center">

# Timeblock

### Aplikasi Web Weekly Time-Blocking Planner yang Tenang, Modern, dan 100% Client-Side

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-TIMEBLOCK--DESK.VERCEL.APP-1D4ED8?style=for-the-badge&logo=vercel&logoColor=white)](https://timeblock-desk.vercel.app)
![React](https://img.shields.io/badge/REACT-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TYPESCRIPT-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/VITE-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/TAILWIND_CSS-V4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Lucide Icons](https://img.shields.io/badge/LUCIDE-ICONS-18181B?style=for-the-badge&logo=lucide&logoColor=white)

<br />

**[Coba langsung di sini → https://timeblock-desk.vercel.app](https://timeblock-desk.vercel.app)**

</div>

---

## Tentang Aplikasi

**Timeblock** adalah aplikasi web *scheduling* dan *weekly time-blocking planner* bergaya editorial yang tenang, cepat, dan berjalan sepenuhnya di sisi klien (*100% client-side* dengan penyimpanan `localStorage`). Terinspirasi dari estetika modern seperti Linear, Cron, dan Notion Calendar, Timeblock dirancang untuk membantu pengguna merencanakan minggu kerja secara visual, menjaga waktu fokus mendalam, serta memantau progres harian tanpa distraksi.

Timeblock menggabungkan kalender mingguan interaktif 24 jam, manajemen daftar tugas (*backlog*), tampilan agenda harian, pengingat lintas tab/desktop, timer fokus, hingga analitik mingguan dalam satu ruang kerja yang rapi dan responsif.

---

## Sorotan Fitur

- **Weekly Planner Grid 24 Jam (`00:00 – 24:00`)**  
  Navigasi mingguan (*Prev / Today / Next*), indikator garis waktu aktual *real-time*, *hover slot preview*, klik atau tarik langsung (*drag-to-create*) untuk membuat blok baru, pengulangan jadwal (*Daily*, *Weekdays*, *Weekly*), serta deteksi bentrok otomatis dengan tata letak berdampingan.
- **Drag to Schedule & Direct Resize**  
  Sidebar *Task Backlog* untuk mencatat tugas yang belum terjadwal lalu menyeretnya langsung ke slot jam di kalender. Blok yang sudah ada dapat dipindahkan antar jam/hari dan diubah durasinya secara langsung dari tepi bawah dengan *snap* presisi 15 menit.
- **Agenda View**  
  Tampilan daftar harian yang tenang dan terstruktur dengan garis *timeline*, ringkasan hari ini (*Blocked Today*, *Today's Progress* dengan *progress ring*, serta *In Progress / Up Next*), filter kategori warna, dan pencarian cepat.
- **Pengingat & Notifikasi Desktop**  
  Pengingat fleksibel per blok (tepat waktu, 5, 15, atau 30 menit sebelumnya), panel pengingat mendatang & terlewat, *toast* in-app, suara lonceng lembut berbasis Web Audio API, serta notifikasi desktop berbasis Browser Notification API yang dipantau menggunakan Web Worker agar tetap akurat meski tab berada di latar belakang.
- **Focus Mode & Pomodoro Timer**  
  Mode fokus terintegrasi untuk setiap blok dengan pilihan hitungan mundur durasi blok, *Pomodoro 25m*, atau *Break 5m*, lengkap dengan mode *floating pill* saat diminimalkan.
- **Command Palette, Undo/Redo & Weekly Insights**  
  Akses cepat perintah dan pembuatan blok pintar lewat `Ctrl+K`, riwayat *Undo/Redo* (`Ctrl+Z` / `Ctrl+Shift+Z`), laci *Weekly Insights* (rasio *Deep Work vs Meeting*, *Focus Streak*, grafik harian, dan distribusi kategori), *Light & Dark Mode*, serta ekspor/impor data dalam format JSON.

---

## Teknologi Pendukung

- **Penyimpanan & Ekspor**: Browser `localStorage`, JSON Export/Import
- **Browser APIs**: Native Date API, Pointer Events & HTML5 Drag-and-Drop, Notification API, Web Workers, Web Audio API
- **Tipografi**: Inter & JetBrains Mono (*tabular-nums*)
