# SOP: Deploy Automatic-Calendar-Block ke VPS

> **Setup ini mengasumsikan FinTracker sudah berjalan di VPS yang sama.**
> PostgreSQL dikelola oleh FinTracker dan dibagikan ke Calendar via Docker network `shared-db`.

## Prasyarat

- VPS dengan OS **Ubuntu 22.04** (minimal 2 vCPU, 2 GB RAM, 40 GB disk untuk 2 aplikasi)
- Akses SSH sebagai root atau user dengan sudo
- **FinTracker sudah running** (`docker compose ps` di folder FinTracker menunjukkan `postgres-shared` healthy)
- Git repo sudah siap di-clone (atau upload manual via SCP)

---

## 1. Persiapan VPS

### 1.1 Update sistem

```bash
sudo apt update && sudo apt upgrade -y
```

### 1.2 Install Docker

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker
```

Verifikasi:

```bash
docker --version
docker compose version
```

### 1.3 (Opsional) Install Nginx sebagai reverse proxy host

Jika ingin expose lewat domain + HTTPS:

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

---

## 2. Deploy FinTracker Terlebih Dahulu

FinTracker mengelola PostgreSQL yang akan dipakai bersama. **Wajib jalan duluan.**

```bash
cd /opt/fintracker
cp .env.example .env
nano .env          # isi semua variabel yang dibutuhkan
docker compose up -d
```

Verifikasi PostgreSQL FinTracker sudah siap:

```bash
docker ps --filter name=postgres-shared
# Harus muncul: postgres-shared   Up (healthy)
```

---

## 3. Upload / Clone Proyek Calendar

### Opsi A — Clone dari Git

```bash
cd /opt
git clone <URL_REPO> automatic-calendar-block
cd automatic-calendar-block
```

### Opsi B — Upload manual via SCP (dari laptop)

```bash
scp -r /path/to/Automatic-Calendar-Block user@<IP_VPS>:/opt/automatic-calendar-block
```

---

## 4. Buat Database untuk Calendar di PostgreSQL Shared

PostgreSQL dikelola FinTracker, tapi `booking_calendar` database harus dibuat manual sekali:

```bash
# Masuk ke container postgres-shared (milik FinTracker)
docker exec -it postgres-shared psql -U fintrackr

# Di dalam psql, jalankan:
CREATE USER booking WITH PASSWORD 'PASSWORD_KUAT_UNTUK_CALENDAR';
CREATE DATABASE booking_calendar OWNER booking;
GRANT ALL PRIVILEGES ON DATABASE booking_calendar TO booking;
\q
```

> Ganti `PASSWORD_KUAT_UNTUK_CALENDAR` dengan password yang kuat. Catat passwordnya.

---

## 5. Konfigurasi Environment Calendar

Buat file `.env` di `/opt/automatic-calendar-block/`:

```bash
cat > .env << 'EOF'
DATABASE_URL=postgresql://booking:PASSWORD_KUAT_UNTUK_CALENDAR@postgres-shared:5432/booking_calendar
PORT=3001
SYNC_CRON=0 * * * *
BACKEND_PORT=3001
FRONTEND_PORT=8080
EOF
```

---

## 6. Build dan Jalankan Calendar

```bash
cd /opt/automatic-calendar-block
docker compose up -d --build
```

Cek status:

```bash
docker compose ps
```

Semua service harus `running`. Cek log jika error:

```bash
docker compose logs backend
docker compose logs frontend
```

---

## 7. Konfigurasi Nginx Host (Domain + HTTPS)

> Lewati jika hanya pakai IP langsung (akses via `http://IP:8080`).

FinTracker sudah pakai Caddy di port 80/443. Untuk Calendar di subdomain berbeda, tambahkan konfigurasi di Caddyfile FinTracker:

```
calendar.DOMAIN_KAMU.com {
    reverse_proxy localhost:8080
}
```

Atau jika pakai Nginx terpisah (bukan Caddy):

```bash
sudo nano /etc/nginx/sites-available/calendar
```

```nginx
server {
    listen 80;
    server_name calendar.DOMAIN_KAMU.com;

    location /api/ {
        proxy_pass http://localhost:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/calendar /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d calendar.DOMAIN_KAMU.com
```

---

## 8. Verifikasi Deployment

| Test | Perintah / URL |
|------|----------------|
| Network shared-db ada | `docker network ls \| grep shared-db` |
| postgres-shared healthy | `docker ps --filter name=postgres-shared` |
| Database booking_calendar ada | `docker exec postgres-shared psql -U fintrackr -c "\l"` |
| Frontend Calendar tampil | Buka `http://IP:8080` di browser |
| Backend Calendar | `curl http://IP:3001/api/events` → harus return JSON `[]` |

---

## 9. Konfigurasi Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Port `3001` dan `8080` **tidak perlu dibuka** jika sudah pakai Nginx/Caddy sebagai reverse proxy.

---

## 10. Update Aplikasi (Re-deploy)

```bash
cd /opt/automatic-calendar-block
git pull
docker compose down
docker compose up -d --build
```

> Data di `booking_calendar` aman — disimpan di volume PostgreSQL milik FinTracker.

---

## 11. Backup Database

Backup semua database sekaligus dari postgres-shared:

```bash
docker exec postgres-shared pg_dump -U booking booking_calendar > backup-calendar-$(date +%Y%m%d).sql
```

Cron otomatis (tambahkan di VPS):

```bash
crontab -e
```

```cron
0 2 * * * docker exec postgres-shared pg_dump -U booking booking_calendar > /opt/backups/calendar-$(date +\%Y\%m\%d).sql
```

---

## 12. Troubleshooting Umum

| Masalah | Solusi |
|---------|--------|
| `Error: network shared-db not found` | FinTracker belum jalan. Jalankan `docker compose up -d` di folder FinTracker dulu |
| Backend tidak bisa konek DB | Cek `DATABASE_URL` di `.env`, pastikan password sama dengan yang dibuat di langkah 4 |
| Frontend `502 Bad Gateway` | Pastikan backend running: `docker compose ps` |
| Database belum ada | Ulangi langkah 4 — buat database `booking_calendar` |
| Port 3001/8080 sudah dipakai | Ubah `BACKEND_PORT`/`FRONTEND_PORT` di `.env` |

---

## Ringkasan Arsitektur di VPS

```
VPS
├── /opt/fintracker/
│   └── docker compose (Caddy, API, Web, Redis, MinIO, Monitoring...)
│       └── postgres-shared ──────────────┐
│                                         │ network: shared-db
├── /opt/automatic-calendar-block/        │
│   └── docker compose                   │
│       ├── backend ──── connects to ────┘
│       └── frontend
│
└── Nginx/Caddy → routing domain ke tiap app
```

| Service | Port | Keterangan |
|---------|------|------------|
| PostgreSQL (shared) | 5432 | Dikelola FinTracker |
| Calendar Backend | 3001 | API |
| Calendar Frontend | 8080 | Web UI |
| FinTracker | 80/443 | Via Caddy |
