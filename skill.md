---
name: performance-hub-frontend
description: Use when building the frontend of a dashboard-style web app that should follow a compact light-theme monitoring layout with left sidebar navigation, global top filters, KPI cards, dense data tables, and simple operational charts.
---

# Performance Hub Frontend Skill

## Overview

Skill ini dipakai sebagai acuan frontend untuk membangun **Dashboard Performance Hub** dengan gaya visual dan struktur yang mengikuti referensi `Inventory_Monitoring_Dashboard R4.html`.

Fokus utamanya:
- dashboard operasional yang **ringkas, padat, dan cepat dibaca**
- **tema terang** dengan kontras status yang jelas
- **navigasi sidebar kiri**
- **filter global di header atas**
- kombinasi **KPI card, tabel detail, dan chart sederhana**

## Design Intent

Frontend harus terasa seperti dashboard monitoring harian untuk operasional hub:
- informasi penting muncul cepat tanpa banyak dekorasi
- user bisa pindah tab area analisis dengan cepat
- filter berlaku global dan konsisten di semua halaman
- status baik/buruk/peringatan mudah dikenali lewat warna dan badge

## Visual Direction

### Theme
- Gunakan **light theme only**
- Background aplikasi: abu sangat terang
- Panel/card: putih
- Border: tipis, abu lembut
- Radius elemen: kecil sampai sedang, sekitar `8px–10px`
- Shadow tidak wajib; referensi lebih mengandalkan **border** daripada elevasi berat

### Color Tokens

Gunakan token seperti ini sebagai baseline:

```css
:root {
  --bg: #f6f7f9;
  --panel: #ffffff;
  --ink: #0f1115;
  --ink2: #5b6472;
  --ink3: #8a93a2;
  --line: #e3e6eb;
  --line2: #eef0f4;
  --soft: #f8f9fb;
  --hover: #f2f5fb;
  --ctl: #ccd2db;
  --focus: #bfd1ff;

  --ok: #157f3d;
  --okbg: #e8f6ed;
  --okln: #bfe3cd;

  --bad: #c02626;
  --badbg: #fdecec;
  --badln: #f0c4c4;
  --badrow: #fffafa;

  --warn: #a85d00;
  --warnbg: #fdf3e3;
  --warnln: #eccf9c;

  --violet: #6d28d9;
  --teal: #0f766e;
  --accent: #2563eb;
}
```

### Typography
- Gunakan sans-serif sistem: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- Base font kecil dan efisien: sekitar `13px`
- Judul halaman: `18px`
- Judul header top bar: `14px`
- Label section/card: uppercase kecil `10px–11px`
- Isi tabel: `11px–12px`
- Nilai KPI: besar dan tegas `22px`

## Layout Pattern

### App Shell
- Layout utama menggunakan `display: flex`
- Tinggi layar penuh (`100%`/viewport)
- Terdiri dari:
  1. **Sidebar kiri** fixed width
  2. **Main area** fleksibel

### Sidebar
- Lebar sekitar `210px`
- Isi sidebar:
  - brand/title aplikasi
  - kelompok menu kecil uppercase
  - tombol menu vertikal
- Item aktif:
  - background gelap
  - text putih
- Item hover:
  - background abu muda

### Header Top Filter
- Posisi di atas konten utama
- Selalu terlihat sebagai global control bar
- Isi utama:
  - judul tab aktif
  - filter hub
  - filter date range
  - filter role/group
  - action button sekunder
  - scope badge di sisi kanan

### Content Area
- Scroll vertikal pada area konten
- Padding longgar tapi efisien (`14px–16px`)
- Konten disusun dengan card-card modular

## Core Components

### 1. Navigation Button
Karakteristik:
- tinggi ringkas
- icon kecil di kiri
- alignment horizontal
- state: default, hover, active, focus-visible

### 2. Filter Controls
Komponen filter meliputi:
- `select`
- `text/search input`
- checkbox pill / toggle chip
- action button

Aturan:
- border tipis abu
- radius `7px`
- font kecil
- focus state harus jelas dengan outline biru muda

### 3. Card
Semua blok analitik dibungkus card:
- background putih
- border 1px
- radius `10px`
- padding `12px–13px`
- margin bawah konsisten

Setiap card bisa punya:
- title uppercase kecil
- optional subtitle atau small note di kanan
- body grid / table / chart / note

### 4. KPI Card
Struktur KPI:
- label kecil uppercase
- value besar
- helper text kecil di bawah

Variant:
- `ok`
- `bad`
- `warn`

Rules:
- nilai KPI adalah fokus utama
- gunakan angka tabular bila memungkinkan
- warna status hanya untuk penekanan, bukan dekorasi berlebihan

### 5. Tag / Badge
Gunakan badge kecil untuk status dan kategori.

Varian minimal:
- neutral
- success
- danger
- warning
- violet
- teal

Cocok untuk:
- role
- kategori warehouse
- attendance status
- warning summary

### 6. Dense Data Table
Tabel adalah komponen utama dashboard ini.

Karakteristik:
- header sticky
- teks kecil
- row padding rapat
- numeric alignment ke kanan
- text label alignment ke kiri
- hover row untuk interaksi
- selected row memiliki indikator visual di kolom pertama
- total row memakai background soft

Gunakan wrapper scroll:
- `overflow: auto`
- max-height terbatas agar tabel panjang tetap nyaman

### 7. Notes and Hints
Gunakan komponen note untuk:
- penjelasan KPI
- asumsi perhitungan
- instruksi singkat

Style:
- background soft
- border tipis lembut
- ukuran font kecil
- line-height nyaman

### 8. Simple Operational Chart
Chart di referensi bersifat sederhana dan fungsional.

Arah implementasi:
- boleh pakai SVG custom atau chart library ringan
- tampilkan target line putus-putus
- label sumbu dan nilai secukupnya
- legend sederhana di bawah/atas chart
- warna harus konsisten dengan status sistem

Chart bukan elemen dekoratif; chart harus membantu baca tren harian atau per hub.

## Page Structure Recommendation

Untuk Dashboard Performance Hub, struktur halaman bisa mengikuti pola berikut:

### Summary
- page title + deskripsi singkat scope
- grid KPI utama
- tabel ringkasan per hub / per role
- chart tren performa
- highlight area bermasalah

### Productivity
- KPI total productivity
- KPI achievement vs target
- chart tren productivity
- tabel detail per hub / per person / per role

### Attendance
- KPI attendance rate
- KPI late / no activity
- tabel detail personel
- badge status untuk memudahkan scanning

### Budget / Cost Checking
- KPI biaya aktual
- KPI selisih terhadap target/plan
- tabel detail cost driver
- note formula bila perlu

### Scheduler / Planning
- tabel atau matrix padat
- input kecil inline jika perlu edit cepat
- visual emphasis pada sel yang berubah atau warning

## Interaction Rules

### Filtering
- Filter di top bar bersifat **global**
- Perubahan filter harus langsung mempengaruhi semua widget di tab aktif
- Scope aktif harus selalu terlihat dalam bentuk ringkas

### States
Minimal sediakan state berikut:
- loading
- empty
- hover
- selected
- active
- disabled
- error ringan / validation message

### Data Readability
- Gunakan `tabular-nums` untuk angka
- Pisahkan angka besar dengan locale Indonesia bila relevan
- Untuk data penting, tampilkan nilai utama lalu helper text kecil
- Jangan terlalu banyak warna dalam satu panel

## Grid and Spacing

Gunakan utilitas grid sederhana:
- `g2`: 2 kolom
- `g3`: 3 kolom
- `g4`: 4 kolom
- `g5`: 5 kolom

Perilaku responsive:
- layar besar: tampilkan grid penuh
- tablet: kurangi jumlah kolom
- mobile: sidebar jadi horizontal/top navigation dan grid turun menjadi 1–2 kolom

## Responsive Behavior

### Desktop First
Dashboard ini didesain **desktop-first**.

### Tablet / Small Desktop
- grid `5` turun ke `3`
- grid `4` turun ke `2`

### Mobile
- sidebar berubah menjadi horizontal scroll menu
- header filter boleh wrap ke beberapa baris
- content overflow dibuat natural
- grid utama turun ke `1` atau `2` kolom

## Accessibility Rules

- Semua button dan input wajib punya state `focus-visible`
- Kontras teks sekunder tetap terbaca
- Jangan hanya mengandalkan warna; badge/label tetap harus punya teks
- Hover state tidak boleh jadi satu-satunya penanda interaksi

## Frontend Implementation Preference

Jika membangun ulang versi modernnya, gunakan pendekatan berikut:

### Recommended Stack
- **Next.js / React** untuk struktur aplikasi
- **Tailwind CSS** atau CSS Modules untuk styling
- **shadcn/ui** boleh dipakai, tapi harus disesuaikan agar tampilan tetap padat seperti referensi
- **TanStack Table** cocok untuk tabel kompleks
- **Recharts** atau SVG custom untuk chart sederhana

### Styling Principle
- Hindari UI yang terlalu rounded, terlalu banyak shadow, atau terlalu spacious
- Prioritaskan **compact enterprise dashboard style**
- Jaga konsistensi antara sidebar, filter bar, card, table, dan badge

## Component Blueprint

Urutan komponen per halaman sebaiknya:

1. `PageHeader`
2. `GlobalFilterBar`
3. `ScopeSummaryBadge`
4. `KPIGrid`
5. `InsightCard` / `ChartCard`
6. `DataTableCard`
7. `NoteCard` bila diperlukan

## Example UI Contract

### Page Header
- title besar
- subtitle kecil menjelaskan konteks filter/range

### KPI Grid
- 3–5 KPI per baris di desktop
- semua card tingginya relatif seragam

### Table Card
- title section uppercase kecil
- optional tools kecil di header card
- body tabel dalam scroll container

### Scope Badge
- tampil di kanan header top bar
- berisi ringkasan contoh: hub aktif, tanggal, role aktif

## Do

- Gunakan layout modular berbasis card
- Buat tabel sebagai pusat eksplorasi data
- Gunakan warna status secara konsisten
- Jaga jarak antar elemen tetap rapat tapi tidak sesak
- Tampilkan filter global dengan sangat jelas
- Pakai copywriting UI yang singkat dan operasional

## Don’t

- Jangan ubah menjadi landing-page style
- Jangan pakai dark mode sebagai default jika ingin setia ke referensi
- Jangan buat spacing terlalu lega seperti dashboard marketing
- Jangan gunakan chart yang terlalu ramai atau ornamental
- Jangan sembunyikan filter penting di drawer jika versi desktop

## Quick Reference

| Area | Pattern |
|---|---|
| Theme | Light, clean, compact |
| Layout | Left sidebar + top filter bar + scrollable content |
| Main surfaces | White cards with soft borders |
| Emphasis | KPI numbers, badges, dense tables |
| Tables | Sticky header, numeric-right, hoverable rows |
| Charts | Simple, operational, target-aware |
| Responsive | Desktop-first, compact mobile adaptation |

## Output Goal

Jika skill ini diikuti dengan benar, hasil frontend Dashboard Performance Hub harus terasa:
- profesional
- operasional
- cepat dipindai
- cocok untuk monitoring performa harian
- visualnya dekat dengan referensi HTML yang Anda lampirkan

