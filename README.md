# Multi-Organization Employee Management System (EMS)

A full-stack, responsive web application that lets **multiple organizations** securely manage their own employees through a **role-based authentication system**.

Built with **React.js**, **Node.js**, **Express.js** and **MySQL**.

---

## Table of Contents

1. [Key Features](#key-features)
2. [Tech Stack](#tech-stack)
3. [Architecture Overview](#architecture-overview)
4. [Roles & Permissions (RBAC)](#roles--permissions-rbac)
5. [Project Structure](#project-structure)
6. [Prerequisites](#prerequisites)
7. [Quick Start (Docker — recommended)](#quick-start-docker--recommended)
8. [Manual Setup (local MySQL / XAMPP)](#manual-setup-local-mysql--xampp)
9. [Environment Variables](#environment-variables)
10. [Login Credentials](#login-credentials)
11. [API Reference](#api-reference)
12. [Bonus Features](#bonus-features)
13. [Testing](#testing)
14. [Troubleshooting](#troubleshooting)
15. [Submission Checklist](#submission-checklist)

---

## Key Features

- 🔐 **JWT authentication** with **access + refresh tokens** and **bcrypt** password hashing.
- 👥 **Role-Based Access Control** — Super Admin, Organization Admin, Employee.
- 🏢 **Multi-tenancy** — organizations are fully isolated; an org admin can never see another org's data.
- 📇 **Employee management** — full CRUD, profile pictures, per-org auto-generated employee codes.
- 🔎 **Search, filter & pagination** — search by name/email/department, filter by department & status, ~10 records/page.
- 📊 **Role-aware dashboard** — live statistics + charts (Super Admin sees the whole platform, Org Admin sees only their org).
- ✅ **Validation everywhere** — client-side and server-side (required fields, email format, 10-digit mobile, numeric salary, duplicate-email checks).
- 📱 **Fully responsive** — works on desktop, laptop, tablet and mobile.
- 🎨 Clean, professional UI with **dark mode**, loading indicators, confirmation dialogs and toast notifications.

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18 (Vite), React Router v6, Axios, Tailwind CSS, Recharts, React-Toastify, Lucide Icons |
| Backend    | Node.js, Express.js |
| Database   | MySQL 8 / MariaDB 10 (via `mysql2` connection pool, parameterized queries) |
| Auth       | JWT (access + refresh), bcryptjs |
| Validation | express-validator (backend), custom validators (frontend) |
| Docs       | Swagger UI (`/api/docs`) + Postman collection |
| Security   | Helmet, CORS, express-rate-limit |
| Testing    | Jest |

---

## Architecture Overview

```
┌──────────────┐        REST / JWT        ┌──────────────┐        SQL        ┌──────────┐
│   React SPA  │ ───────────────────────► │  Express API │ ────────────────► │  MySQL   │
│  (Vite)      │ ◄─────────────────────── │  (RBAC)      │ ◄──────────────── │          │
└──────────────┘   access + refresh token └──────────────┘   mysql2 pool     └──────────┘
```

The backend follows a **layered architecture**:

```
routes → middleware (auth, rbac, validation) → controllers → models → MySQL
```

- **Routes** declare endpoints and attach middleware.
- **Middleware** handles authentication, role authorization, validation and centralized error handling.
- **Controllers** contain business logic and transaction handling.
- **Models** are the only place that talks to the database (parameterized SQL).

---

## Roles & Permissions (RBAC)

| Capability                                   | Super Admin | Org Admin | Employee |
|----------------------------------------------|:-----------:|:---------:|:--------:|
| Manage organizations (CRUD)                  | ✅ | ❌ | ❌ |
| Create Org Admin users                       | ✅ | ❌ | ❌ |
| View all organizations & employees           | ✅ | ❌ | ❌ |
| Manage employees in **own** org (CRUD)       | ✅ | ✅ | ❌ |
| Access data from **other** orgs              | ✅ | ❌ | ❌ |
| View organization dashboard                  | ✅ (global) | ✅ (own org) | ❌ |
| View & update **own** profile                | — | — | ✅ |
| Access other employees / admin modules       | ✅ | ✅ (own org) | ❌ |

Enforcement happens in two layers: the `authorize(...roles)` middleware guards routes, and controllers additionally **scope every query to the caller's organization**.

---

## Project Structure

```
employee-management-system/
├── backend/
│   ├── src/
│   │   ├── config/          # env + MySQL pool
│   │   ├── controllers/     # auth, organization, employee, department, dashboard
│   │   ├── middleware/      # auth (JWT), rbac, validate, upload, errorHandler
│   │   ├── models/          # data-access layer (parameterized SQL)
│   │   ├── routes/          # express routers
│   │   ├── validators/      # express-validator rule chains
│   │   ├── utils/           # ApiError, token, asyncHandler, constants, apiResponse
│   │   ├── docs/            # swagger spec
│   │   ├── seed/            # database seeder
│   │   ├── app.js           # express app wiring
│   │   └── server.js        # entry point
│   ├── tests/               # jest unit tests
│   ├── .env.example         # copy to .env
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/             # axios instance (+refresh) & service modules
│   │   ├── components/      # reusable UI + layout (Sidebar, Navbar)
│   │   ├── context/         # AuthContext, ThemeContext
│   │   ├── hooks/           # useDebounce
│   │   ├── pages/           # login, dashboard, organizations, employees, profile
│   │   ├── routes/          # ProtectedRoute (role guards)
│   │   ├── utils/           # validators, helpers, constants
│   │   ├── App.jsx          # router
│   │   └── main.jsx         # entry
│   ├── .env.example         # copy to .env
│   ├── Dockerfile + nginx.conf
│   └── package.json
│
├── database/
│   └── schema.sql           # normalized MySQL schema (creates the ems_db database)
│
├── docs/
│   └── EMS.postman_collection.json
│
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

Pick **one** of the two setup paths below.

**Path A — Docker (easiest, nothing else to install):**
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose)

**Path B — Local install:**
- **Node.js** ≥ 18 and **npm** ≥ 9 — <https://nodejs.org>
- A **MySQL 8** or **MariaDB 10** server. Any of these works:
  - MySQL Community Server, **or**
  - **XAMPP** (bundles MariaDB + phpMyAdmin — the easiest way to import the schema on Windows)

> To confirm what you have on the new laptop: `node -v`, `npm -v`, and `docker -v`.

---

## Quick Start (Docker — recommended)

This is the most reliable way to run the project on another laptop, because the database, backend and frontend all run in containers — you don't install or configure MySQL yourself.

```bash
# 1. from the project root
docker compose up --build          # builds & starts db + backend + frontend

# 2. in a second terminal, seed the demo data (first run only)
docker compose exec backend npm run seed
```

The schema is loaded automatically the first time the database container starts. When the seed finishes, open:

| Service   | URL |
|-----------|-----|
| **Web app** | <http://localhost:8080> |
| API       | <http://localhost:5000/api> |
| Swagger   | <http://localhost:5000/api/docs> |
| MySQL     | host port **3307** (inside Docker it is 3306) |

To stop: `Ctrl+C`, then `docker compose down`. Add `-v` to also wipe the database volume and start fresh.

---

## Manual Setup (local MySQL / XAMPP)

Use this if you'd rather run Node directly and use your own MySQL/XAMPP.

### 1. Get the code

```bash
git clone <your-repo-url>
cd employee-management-system
```

### 2. Create the database (import the schema)

The schema file **creates the `ems_db` database itself** (it runs `DROP DATABASE IF EXISTS ems_db; CREATE DATABASE ems_db; …`), so you only need to import it — you do **not** need to create the database first.

**Option A — MySQL command line** (if the `mysql` client is on your PATH):

```bash
mysql -u root -p < database/schema.sql
```

**Option B — XAMPP / phpMyAdmin** (no command line needed):
1. Start **MySQL** from the XAMPP Control Panel.
2. Open **phpMyAdmin** → <http://localhost/phpmyadmin>.
3. Click **Import** → **Choose File** → select `database/schema.sql` → **Go**.

### 3. Backend

```bash
cd backend
cp .env.example .env          # Windows PowerShell: copy .env.example .env
```

Now **edit `backend/.env`** so the DB settings match your MySQL server (see [Environment Variables](#environment-variables) — the port and password are the parts you usually have to change). Then:

```bash
npm install
npm run seed                  # loads roles + demo organizations, admins & employees
npm run dev                   # starts on http://localhost:5000
```

- API base URL: <http://localhost:5000/api>
- Swagger docs: <http://localhost:5000/api/docs>

### 4. Frontend

Open a **new terminal**:

```bash
cd frontend
cp .env.example .env          # Windows PowerShell: copy .env.example .env
npm install
npm run dev                   # starts on http://localhost:5173
```

Open **<http://localhost:5173>** and log in with the credentials below.

> The default `VITE_API_URL=/api` works out of the box — the Vite dev server proxies `/api` to the backend on port 5000, so you don't have to change it.

---

## Environment Variables

`.env` files are **not** committed (they're in `.gitignore`), so on every machine you must copy the example files and adjust them.

### `backend/.env`

```env
# ---- Server ----
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# ---- Database ----
DB_HOST=127.0.0.1
DB_PORT=3306          # 3306 = default MySQL/XAMPP. Use 3307 only if 3306 is taken.
DB_USER=root
DB_PASSWORD=          # your MySQL root password. XAMPP default is BLANK (leave empty).
DB_NAME=ems_db

# ---- JWT (use any long random strings) ----
JWT_ACCESS_SECRET=change_this_access_secret_to_a_long_random_string
JWT_REFRESH_SECRET=change_this_refresh_secret_to_a_long_random_string
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# ---- Seed default password (used by npm run seed) ----
SEED_DEFAULT_PASSWORD=Password@123
```

**The two fields you almost always need to check:**

| Field | Set it to… |
|-------|------------|
| `DB_PORT` | `3306` for a standard MySQL or XAMPP install. Use **`3307`** only if another MySQL is already using 3306 and you configured your server on 3307. |
| `DB_PASSWORD` | Your MySQL `root` password. For a **default XAMPP** install this is **blank** — leave it empty. |

### `frontend/.env`

```env
# Leave as /api to use the Vite dev proxy (recommended for local dev).
# For a deployed build, set the full backend URL e.g. https://api.example.com/api
VITE_API_URL=/api
```

### Database Schema (normalized, 3NF)

| Table          | Purpose |
|----------------|---------|
| `roles`        | super_admin / org_admin / employee |
| `organizations`| tenant orgs (name, email, contact, address, status) |
| `users`        | every login (hashed password, role, org) |
| `departments`  | departments scoped per organization |
| `employees`    | employee HR records, linked to org, dept and optionally a login user |
| `activity_logs`| audit trail of key actions (bonus) |

Relationships: `organizations 1—N users`, `organizations 1—N departments`, `organizations 1—N employees`, `departments 1—N employees`, `users 1—1 employees` (optional login).

---

## Login Credentials

All demo accounts use the password **`Password@123`** (configurable via `SEED_DEFAULT_PASSWORD` before you run the seed).

| Role         | Email                    | Scope |
|--------------|--------------------------|-------|
| Super Admin  | `superadmin@ems.com`     | Whole platform |
| Org Admin    | `admin@acme.com`         | Acme Corporation |
| Org Admin    | `admin@globex.com`       | Globex Solutions |
| Employee     | `employee1@acme.com`     | Acme (own profile) |
| Employee     | `employee1@globex.com`   | Globex (own profile) |

> The login screen also has one-click **demo login buttons** for convenience.

---

## API Reference

Base URL: `/api`. All protected routes require `Authorization: Bearer <accessToken>`.

### Auth
| Method | Endpoint                  | Description                        | Access |
|--------|---------------------------|------------------------------------|--------|
| POST   | `/auth/login`             | Login, returns access+refresh JWT  | Public |
| POST   | `/auth/refresh`           | Exchange refresh token             | Public |
| GET    | `/auth/me`                | Current authenticated user         | Auth   |
| POST   | `/auth/forgot-password`   | Generate password reset token      | Public |
| POST   | `/auth/reset-password`    | Reset password using token         | Public |
| POST   | `/auth/change-password`   | Change own password                | Auth   |

### Organizations (Super Admin)
| Method | Endpoint             | Description |
|--------|----------------------|-------------|
| GET    | `/organizations`     | List (search, status filter, pagination) |
| GET    | `/organizations/:id` | Get one |
| POST   | `/organizations`     | Create (+ optional org admin) |
| PUT    | `/organizations/:id` | Update |
| DELETE | `/organizations/:id` | Delete (cascades) |

### Employees
| Method | Endpoint                | Description | Access |
|--------|-------------------------|-------------|--------|
| GET    | `/employees`            | List (search, dept & status filters, pagination) | Admins |
| GET    | `/employees/:id`        | Get one (scoped) | Auth |
| GET    | `/employees/me`         | Own profile | Employee |
| POST   | `/employees`            | Create (multipart, optional avatar & login) | Admins |
| PUT    | `/employees/:id`        | Update (employees limited to own name/mobile) | Auth |
| POST   | `/employees/:id/avatar` | Upload profile picture | Auth (scoped) |
| GET    | `/employees/export`     | Export employees as CSV | Admins |
| DELETE | `/employees/:id`        | Delete | Admins |

### Departments & Dashboard
| Method | Endpoint            | Description |
|--------|---------------------|-------------|
| GET    | `/departments`      | List departments for an org |
| POST   | `/departments`      | Create department |
| PUT    | `/departments/:id`  | Update |
| DELETE | `/departments/:id`  | Delete |
| GET    | `/dashboard/stats`  | Role-scoped statistics + chart data |

**Response envelope** — success: `{ success: true, message, data, meta? }`; error: `{ success: false, message, errors? }`.

A ready-to-use **Postman collection** is in [`docs/EMS.postman_collection.json`](docs/EMS.postman_collection.json) (Login requests auto-save the token). Interactive docs are served at `/api/docs`.

---

## Bonus Features

- ✅ **Refresh Token Authentication** (silent token refresh in the Axios interceptor)
- ✅ **Forgot / Reset Password** flow
- ✅ **Profile Image Upload** (Multer, 2 MB, type-validated)
- ✅ **Dark Mode** (persisted)
- ✅ **Export Employee List (CSV)**
- ✅ **Dashboard Charts** (Recharts bar + pie)
- ✅ **Activity Logs** (audit trail shown on the dashboard)
- ✅ **Docker Support** (`docker compose up`)
- ✅ **Unit Testing** (Jest)
- ✅ **API Documentation** (Swagger + Postman)
- ✅ **Rate limiting & Helmet** security hardening

---

## Testing

```bash
cd backend
npm test
```

Unit tests cover the JWT helpers and the RBAC authorization middleware. They run in isolation and **do not require a database connection**.

---

## Troubleshooting

Common issues when running on another laptop and how to fix them:

| Symptom | Cause & Fix |
|---------|-------------|
| Backend logs `ER_ACCESS_DENIED_ERROR` or `Access denied for user 'root'` | `DB_PASSWORD` in `backend/.env` doesn't match your MySQL. For default **XAMPP** it must be **blank**; for MySQL Server it's the password you set at install. |
| Backend logs `ECONNREFUSED` / `connect ETIMEDOUT` on the DB | MySQL isn't running, or `DB_PORT` is wrong. Start MySQL (XAMPP Control Panel or the MySQL service) and make sure `DB_PORT` matches it (**3306** by default). |
| `Unknown database 'ems_db'` | You skipped the import. Run the schema import step (`mysql -u root -p < database/schema.sql`, or import via phpMyAdmin). |
| Login works but there are no orgs/employees | You imported the schema but didn't seed. Run `npm run seed` in `backend/`. |
| `EADDRINUSE: port 5000` (or 5173 / 8080) | Another process is using that port. Stop it, or change `PORT` in `backend/.env` (and restart). |
| `mysql: command not found` when importing | The MySQL client isn't on your PATH. Use **phpMyAdmin's Import** tab instead (XAMPP), or use the **Docker** path which imports the schema automatically. |
| Frontend loads but every API call fails | Make sure the **backend is running** on port 5000 and `frontend/.env` has `VITE_API_URL=/api`. Restart `npm run dev` after editing `.env`. |
| Changed a `.env` value but nothing changed | `.env` is read at startup — **stop and restart** `npm run dev` (backend and/or frontend). |

**Full local run, start to finish (copy-paste):**

```bash
# 0. import schema first (CLI example; or use phpMyAdmin)
mysql -u root -p < database/schema.sql

# 1. backend
cd backend && cp .env.example .env   # then edit DB_PORT / DB_PASSWORD
npm install && npm run seed && npm run dev

# 2. frontend (new terminal)
cd frontend && cp .env.example .env
npm install && npm run dev
# open http://localhost:5173
```

---

## Submission Checklist

- [x] Complete source code (frontend & backend)
- [x] MySQL schema SQL file (`database/schema.sql`)
- [x] README with setup, DB config, API details & login credentials
- [x] Postman collection (`docs/EMS.postman_collection.json`)
- [x] Swagger API documentation
- [x] Docker support
- [x] Unit tests

---

### Notes for Reviewers

- Every database query is **parameterized** (no string concatenation) to prevent SQL injection.
- Multi-tenant isolation is enforced **server-side** in controllers, not just via UI hiding.
- Passwords are never returned by the API; sensitive fields are stripped in the auth responses.
- The frontend and backend both validate input, so the app degrades gracefully even if one layer is bypassed.
