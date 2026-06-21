# Silitireng

AI reply assistant untuk X/Twitter. Auto-kategorisasi tweet (HOT LEAD / RELEVANT / SKIP) dan generate 3 opsi reply natural (ID/EN, ga kebaca AI-generated) pakai [9Router](https://github.com/decolua/9router) — self-hosted AI gateway gratis (Kiro AI, GLM, MiniMax, dll).

## Prasyarat: 9Router harus jalan dulu

Silitireng bukan AI itu sendiri — dia cuma manggil 9Router. Jadi 9Router-nya harus jalan duluan, entah di komputer lokal atau VPS.

**Quick start 9Router (lokal):**

```bash
npm install -g 9router
9router
```

Dashboard kebuka di `http://localhost:20128`. Connect provider gratis (misal **Kiro AI** — Claude unlimited gratis) lewat dashboard, ambil API key dari situ.

**Kalau mau jalan di VPS** (biar bisa diakses kapan aja tanpa nyalain laptop), ikutin bagian "VPS Deployment" / "Docker" di [README 9Router](https://github.com/decolua/9router#readme), terus pakai URL VPS-nya (`http://<ip-vps>:20128/v1`) di settings Silitireng.

## Install Silitireng (Developer Mode)

1. Buka `chrome://extensions` di Chrome/Brave/Edge
2. Aktifkan **Developer mode** (toggle pojok kanan atas)
3. Klik **Load unpacked**
4. Pilih folder `silitireng/` ini
5. Extension bakal muncul di toolbar dengan icon puzzle default

## Setup

1. Klik icon **Silitireng** di toolbar Chrome
2. Isi **9Router Base URL** — default `http://localhost:20128/v1` kalau jalan lokal, atau ganti ke URL VPS kamu
3. Masukin **9Router API Key** (dari dashboard 9Router, bukan dari provider langsung)
4. Isi **model** — format `provider/model`, contoh:
   - `kr/claude-sonnet-4.5` — Claude lewat Kiro, gratis unlimited (rekomendasi default)
   - `glm/glm-5.1` — GLM, murah ($0.6/1M)
   - `oc/auto` — OpenCode Free, no-auth
   - Atau nama **combo** yang udah kamu bikin sendiri di dashboard 9Router (combo = fallback chain otomatis)
5. Klik **Save**

## Cara Pakai

1. Buka x.com atau twitter.com
2. Setiap tweet di timeline bakal ada tombol **🪶 Silitireng** di action bar (sebelah like/retweet)
3. Klik tombol → tunggu AI proses → muncul:
   - Badge kategori: **HOT LEAD** (worth di-reply, ada ajakan koneksi), **RELEVANT** (nyambung tapi ga ada ajakan langsung), **SKIP** (sebaiknya dilewatin)
   - 3 opsi reply dengan angle berbeda
4. Klik salah satu opsi reply → otomatis buka composer reply X dan insert teksnya
5. Review teksnya, edit kalau perlu, lalu klik **Reply** manual di X (sengaja gak auto-post)

## File Structure

```
silitireng/
├── manifest.json   — config extension (Manifest V3)
├── background.js   — service worker, handle API call ke 9Router
├── content.js      — inject tombol & panel ke timeline X
├── styles.css      — styling tombol & panel
├── popup.html       — UI settings (base URL, API key, model)
└── popup.js         — logic save/load settings
```

## Kenapa pakai 9Router?

- **Gratis** — combo `kr/claude-sonnet-4.5` (Kiro) itu Claude 4.5 unlimited tanpa bayar
- **Auto-fallback** — kalau bikin combo di dashboard 9Router, request otomatis lompat ke provider lain kalau quota habis
- **RTK token saver** — built-in, hemat 20-40% token (relevan banget secara kamu udah pernah pakai rtk skill buat hal lain)
- **Self-hosted** — full kontrol, data lewat infrastruktur kamu sendiri (VPS), bukan pihak ketiga

## Known Limitations / TODO

- [ ] Cache hasil AI per tweet ID biar ga query ulang pas scroll naik-turun
- [ ] Auto-hide tombol untuk tweet yang udah dikategorikan SKIP
- [ ] Rate limiting / queue biar ga spam request kalau klik cepat di banyak tweet
- [ ] Icon proper (sekarang pakai default puzzle icon Chrome)
- [ ] Selector `data-testid` X bisa berubah sewaktu-waktu (X sering update DOM) — kalau tombol tiba-tiba ga muncul, cek ulang selector di `content.js`
- [ ] Opsi publish ke Chrome Web Store (perlu icon set 16/48/128px + review Google)
- [ ] Connection check di popup — tombol "Test Connection" buat mastiin 9Router reachable sebelum dipakai
