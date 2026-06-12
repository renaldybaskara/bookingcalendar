# Automatic Calendar Block — Booking Calendar

Aplikasi kalender booking berbasis web dengan sinkronisasi iCal (Airbnb, dll), pembuatan booking langsung, pemblokiran tanggal, dan pencegahan konflik otomatis.

---

## Fitur yang Sudah Dibangun

### Backend (Node.js + Express, Clean Architecture)

| Fitur | File | Keterangan |
|---|---|---|
| **Direct Booking** | `CreateBookingUseCase.js` | Buat booking dengan nama tamu + range tanggal. Otomatis cek konflik. |
| **Block Dates** | `BlockDatesUseCase.js` | Blokir tanggal dengan alasan opsional. Otomatis cek konflik. |
| **Delete Event** | `DeleteEventUseCase.js` | Hapus booking, blokir, atau event iCal. |
| **Get Calendar Events** | `GetCalendarEventsUseCase.js` | Ambil semua event dalam rentang tanggal tertentu. |
| **Add iCal Feed** | `AddICalFeedUseCase.js` | Tambah URL feed iCal (Airbnb, dll) dengan nama label. |
| **Sync Single Feed** | `SyncICalFeedUseCase.js` | Sinkronisasi satu feed: fetch remote → upsert ke DB, skip duplikat. |
| **Sync All Feeds** | `SyncAllFeedsUseCase.js` | Sinkronisasi semua feed sekaligus, kembalikan ringkasan per feed. |
| **Delete iCal Feed** | `DeleteICalFeedUseCase.js` | Hapus feed beserta semua event terkait (CASCADE). |
| **Auto Migration** | `Database.js` | Tabel `events` dan `ical_feeds` dibuat otomatis saat server start. |
| **Conflict Detection** | `PostgresEventRepository.js` | Query overlap `start_date < $2 AND end_date > $1` mencegah double-booking. |

**API Endpoints:**
```
GET    /api/events?start=YYYY-MM-DD&end=YYYY-MM-DD
POST   /api/events/booking    { guestName, startDate, endDate }
POST   /api/events/block      { reason, startDate, endDate }
DELETE /api/events/:id

GET    /api/feeds
POST   /api/feeds             { url, name }
POST   /api/feeds/sync-all
POST   /api/feeds/:id/sync
DELETE /api/feeds/:id
```

### Frontend (React + Vite + TailwindCSS)

| Komponen | File | Keterangan |
|---|---|---|
| **CalendarView** | `CalendarView.jsx` | FullCalendar dengan warna per tipe event (biru/merah/abu-abu). |
| **BookingModal** | `BookingModal.jsx` | Form input nama tamu + date picker range. |
| **BlockModal** | `BlockModal.jsx` | Form blokir tanggal dengan alasan opsional. |
| **EventDetail** | `EventDetail.jsx` | Tampilan detail event + tombol hapus. |
| **SyncPanel** | `SyncPanel.jsx` | Panel manajemen feed iCal: tambah, lihat, sync, hapus. |
| **App** | `App.jsx` | Orchestrator utama, state management, koordinasi antar komponen. |

**Warna event di kalender:**
- Biru — Direct Booking
- Merah — Airbnb (dari iCal sync)
- Abu-abu — Blocked dates

---

## Status Docker Build

Docker **belum pernah dijalankan**. Semua config sudah tersedia namun belum diverifikasi berjalan:

| File | Status |
|---|---|
| `backend/Dockerfile` | Tersedia — Node.js 20 Alpine, production install |
| `frontend/Dockerfile` | Tersedia — Multi-stage: build Vite → serve Nginx |
| `frontend/nginx.conf` | Tersedia — proxy `/api` ke `backend:3001`, SPA fallback |
| `docker-compose.yml` | Tersedia — postgres + backend + frontend + volume |

> Perlu dicoba `docker compose up --build` untuk verifikasi sebelum deploy ke server.

---

## Cara Menjalankan (Development)

**Prasyarat:** Node.js 20+, PostgreSQL berjalan lokal.

```bash
# 1. Buat database
psql -U postgres -c "CREATE USER booking WITH PASSWORD 'booking123';"
psql -U postgres -c "CREATE DATABASE booking_calendar OWNER booking;"

# 2. Backend
cd backend
cp .env.example .env    # sesuaikan DATABASE_URL jika perlu
npm install
npm run dev             # port 3001

# 3. Frontend (terminal baru)
cd frontend
npm install
npm run dev             # port 5173 — proxy /api ke localhost:3001
```

---

## Cara Menjalankan (Docker — Local Test)

```bash
# Dari root project
docker compose up --build

# Akses
# Frontend: http://localhost
# Backend:  http://localhost:3001
# Database: localhost:5432
```

Untuk berhenti dan hapus container:
```bash
docker compose down          # container saja
docker compose down -v       # container + volume postgres (data hilang)
```

---

## Deployment Plan

### Opsi 1 — VPS / Cloud VM (Rekomendasi untuk self-host)

Cocok untuk: DigitalOcean Droplet, AWS EC2, Hetzner, Vultr, dll.

**Langkah:**

```bash
# 1. Install Docker di server
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# 2. Clone repo ke server
git clone <repo-url> /opt/booking-calendar
cd /opt/booking-calendar

# 3. Buat file .env produksi (JANGAN pakai password default)
cat > .env.prod <<EOF
POSTGRES_USER=booking
POSTGRES_PASSWORD=<password-kuat>
POSTGRES_DB=booking_calendar
DATABASE_URL=postgresql://booking:<password-kuat>@postgres:5432/booking_calendar
PORT=3001
EOF

# 4. Build dan jalankan
docker compose up -d --build

# 5. Cek status
docker compose ps
docker compose logs -f backend
```

**Domain + SSL dengan Nginx + Certbot (di host, bukan container):**
```bash
sudo apt install nginx certbot python3-certbot-nginx

# /etc/nginx/sites-available/booking-calendar
server {
    server_name yourdomain.com;
    location / {
        proxy_pass http://localhost:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

sudo certbot --nginx -d yourdomain.com
```

---

### Opsi 2 — Railway / Render / Fly.io (Rekomendasi untuk kemudahan)

**Railway:**
1. Push repo ke GitHub
2. Buat project baru di Railway
3. Add service: PostgreSQL (dari template Railway)
4. Add service: Backend — root dir `./backend`, set env `DATABASE_URL` dari Railway
5. Add service: Frontend — root dir `./frontend`

**Render:**
1. New Web Service → connect GitHub → root dir `backend`, Runtime: Docker
2. Add PostgreSQL database dari Render dashboard
3. Set env `DATABASE_URL` dari Render connection string
4. New Static Site → root dir `frontend`, Build: `npm run build`, Publish: `dist`

---

### Opsi 3 — docker-compose.prod.yml (Production-hardened)

Hapus port expose backend dan tambahkan nginx service:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    env_file: .env.prod
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U booking -d booking_calendar"]
      interval: 5s
      timeout: 5s
      retries: 10

  backend:
    build:
      context: ./backend
    env_file: .env.prod
    depends_on:
      postgres:
        condition: service_healthy
    restart: unless-stopped
    # Tidak expose port 3001 ke publik

  frontend:
    build:
      context: ./frontend
    depends_on:
      - backend
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"

volumes:
  postgres_data:
```

---

### Checklist Sebelum Deploy ke Production

- [ ] Ganti password PostgreSQL default (`booking123`) di env produksi
- [ ] Test `docker compose up --build` berhasil di local
- [ ] Verifikasi `docker compose logs backend` tidak ada error koneksi DB
- [ ] Verifikasi `http://localhost` bisa buka frontend
- [ ] Verifikasi `GET /api/events?start=2024-01-01&end=2024-12-31` return `[]`
- [ ] Setup domain dan SSL (Certbot / Cloudflare)
- [ ] Hapus expose port 3001 backend di docker-compose produksi
- [ ] Setup backup otomatis volume postgres (`pg_dump` via cron)

---

## Struktur Project

```
Automatic-Calendar-Block/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── server.js
│   └── src/
│       ├── domain/          # Entities & repository interfaces
│       ├── application/     # Use cases (business logic)
│       ├── infrastructure/  # PostgreSQL, iCal sync
│       ├── presentation/    # Express routes & middleware
│       └── container.js     # Dependency injection
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── components/      # CalendarView, BookingModal, dll
        ├── services/        # api.js
        └── App.jsx
```
