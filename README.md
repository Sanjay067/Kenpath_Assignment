# BGT (Blood Glucose Tracker)

Full-stack Blood Glucose Tracker built with React (Vite), Express, and PostgreSQL (Neon Cloud).

## Features

- **Sign up & Log in**
  - Register with name, email, and password (hashed with `bcrypt`).
  - Log in with JWT authentication.
  - Each user only sees and manages their own readings.

- **Readings Management (CRUD)**
  - Add, view, edit, and delete blood glucose readings (`mg/dl`).
  - Supports 4 daily time slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
  - Filter readings by date.

- **Validation**
  - Glucose value is required and must be a whole number between `40` and `600 mg/dl`.
  - Only one reading per slot per day and a maximum of 4 readings per day.
  - Future dates are rejected, with clear error messages in both the UI and API.

- **Reports**
  - **Daily:** Summary for the selected date plus all 4 slots (`Not recorded` if missing).
  - **Month-to-date:** 1st of the selected month up to the selected date.
  - **Monthly:** The entire previous calendar month.
  - Shows highest, lowest, average (rounded to 1 decimal), and reading count, with a friendly empty state when there are no readings.
  - Includes a Recharts line chart plotting month-to-date readings chronologically.
  - Report results are cached in Redis (`REDIS_URL`) and automatically cleared whenever a reading is added, updated, or deleted.

- **Doctor Role**
  - Doctor accounts log in through the shared login screen and access a Doctor Portal.
  - Doctors can only view reports and charts for patients assigned to them in `doctor_patients` (returns `403` for unassigned patients).

## Project Structure

```text
BGT/
├── client/          # React + Vite frontend
├── server/          # Express + PostgreSQL backend API
├── docker-compose.yml
├── .dockerignore
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 20+ and npm
- A PostgreSQL database (configured for [Neon](https://neon.tech) Cloud PostgreSQL)

## Installation

Install dependencies for both the backend and frontend:

```bash
cd server
npm install

cd ../client
npm install
```

## Environment Setup

1. Copy `server/.env.example` to `server/.env` and fill in your values:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
REDIS_URL=redis://localhost:6379
```

2. *(Optional)* Copy `client/.env.example` to `client/.env` if your API runs on a different URL:

```env
VITE_API_URL=http://localhost:5000/api
```

## Database Setup & Seed

From the `server/` directory:

1. Create the `users` and `readings` tables:

```bash
npm run db:init
```

2. Seed a demo account and 13 sample readings across today, earlier this month, and last month:

```bash
npm run seed
```

Demo credentials (also available via the **Patient** / **Doctor** quick-fill links on the login page):
- **Demo Patient:** `demo@gmail.com` / `password123`
- **Demo Doctor:** `drsrinivas@bgt.com` / `password123` (assigned to `demo@gmail.com` and `arjun@gmail.com`)

## Running the App

Run the backend and frontend in two separate terminals:

- **Server** (`http://localhost:5000`):
  ```bash
  cd server
  npm run dev
  ```
- **Client** (`http://localhost:5173`):
  ```bash
  cd client
  npm run dev
  ```

### Using Docker Compose

Starts **PostgreSQL 16**, **Redis 7**, the **Express server**, and the **React client**, and initializes the database tables automatically:

```bash
docker compose up --build
```

- Client: `http://localhost:5173`
- Server: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

To seed the demo user and sample readings inside the Docker database:

```bash
docker compose exec server npm run seed
```

## Running Tests & Checks

- **Server unit & API tests** (Jest + Supertest):
  ```bash
  cd server
  npm test
  ```
- **Client tests, lint & production build**:
  ```bash
  cd client
  npm test
  npm run lint
  npm run build
  ```

## API Overview

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | No | Server health check |
| `POST` | `/api/auth/register` | No | Register user & return JWT |
| `POST` | `/api/auth/login` | No | Log in & return JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user |
| `GET` | `/api/readings` | Bearer | List paginated user readings (`?page=1&limit=20&date=YYYY-MM-DD`) |
| `POST` | `/api/readings` | Bearer | Create a reading |
| `PUT` | `/api/readings/:id` | Bearer | Update a reading |
| `DELETE` | `/api/readings/:id` | Bearer | Delete a reading |
| `GET` | `/api/reports` | Bearer | Daily, month-to-date & monthly reports (`?date=YYYY-MM-DD`) |
| `GET` | `/api/doctor/patients` | Doctor | List patients assigned to the logged-in doctor |
| `GET` | `/api/doctor/patients/:patientId/reports` | Doctor | View reports for an assigned patient (`?date=YYYY-MM-DD`) |

## Notes

### Assumptions
- **Calendar dates without timezone drift:** Readings store `reading_date` as a PostgreSQL `DATE` (`YYYY-MM-DD`) and `pg` keeps it as a plain date string so daily and monthly report boundaries do not shift across UTC/local timezones. "Today" is evaluated using the local calendar date.
- **PostgreSQL:** Local development connects to a hosted Neon PostgreSQL instance over TLS using `DATABASE_URL` in `server/.env`, while `docker-compose.yml` provisions a local PostgreSQL 16 container for self-contained container runs.
- **Test isolation:** Server Jest tests mock `userModel.js` and `readingModel.js` in-memory so `npm test` runs quickly and safely without mutating Neon data, while still testing Express routing, `bcrypt` hashing, JWT verification, and validation rules.
- **Doctor assignments:** Patient-to-doctor assignments (`doctor_patients`) are managed externally by an administrator or via `seed.js` rather than self-assigned by doctors, ensuring doctors can only view reports for patients explicitly assigned to them.

### What I Would Improve With More Time
- Add debouncing (with `AbortController` cancellation) for date changes on Reports/Readings filters instead of manual Apply/immediate fetching.
- Add React Testing Library tests for `ReportsPage` and `ReadingsList`.
- Add an automated integration test suite running against a dedicated test PostgreSQL database.
- Pass the user's IANA timezone or client local date explicitly so users in different timezones from the server always get accurate "today" validation.
