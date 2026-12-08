# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (AWDF)  
**Examination:** Open-Book Practical Examination (Set B)  
**Repository:** `itue301-exam-24dcs115-B`

---

## Project Structure

```text
itue301-exam-24dcs115-B/
├── backend/
│   ├── config/db.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── .env.example
└── README.md
```

---

## MongoDB Setup Steps

1. Ensure MongoDB Community Server is running locally on `mongodb://127.0.0.1:27017` (Windows service `MongoDB`).
2. Copy `.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key_here
   ```
3. Seed initial doctors (3 available + 1 unavailable) and sample accounts:
   ```bash
   cd backend
   node seed.js
   ```
   Seeded test accounts (password: `Password@123`):
   - **Patient:** `patient@medislot.com` (`role: "patient"`)
   - **Doctor:** `doctor@medislot.com` (`role: "doctor"`)

---

## Backend Run Instructions

```bash
cd backend
npm install
npm start
# or: node server.js
```
The API server starts on `http://localhost:5000` with base prefix `/api/v1`.

---

## Frontend Run Instructions

1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## Task 2: Lazy Loading & Bundle Size Measurement

| Build Stage | Main JS Bundle | Main Bundle Size | Lazy Chunk (`DoctorPanel`) |
|---|---|---|---|
| **Before Lazy Loading** | `dist/assets/index-CMmkKL_R.js` | `313.23 kB` (`101.00 kB` gzip) | None (bundled into main chunk) |
| **After Lazy Loading** | `dist/assets/index-B84Q5A7H.js` | `316.14 kB` (`102.00 kB` gzip) | `dist/assets/DoctorPanel-DLDko0_H.js` — `0.97 kB` (`0.47 kB` gzip) |

`DoctorPanel` is split into its own chunk via `React.lazy` + `Suspense` and is downloaded only when a doctor navigates to `/doctor`.

---

## Task 3: Richardson Maturity Model Level

**Level 2 (HTTP Verbs & Status Codes):** MediSlot exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments/:id/cancel`), uses appropriate HTTP methods (`GET`, `POST`, `PATCH`), and returns semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia links for state transitions.

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Table

Record 3 `MISS` (first request / after `PATCH /api/v1/doctors/:id` invalidation) and 3 `HIT` response times from Postman:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1           | 84                  | 4                  |
| 2           |10                   | 5                  |
| 3           | 12                  | 3                  |
| **Average** | **_Avg MISS ms_** | **_Avg HIT ms_** |

**Interpretation:** `X-Cache: HIT` responses are significantly faster than `X-Cache: MISS` because they are served directly from in-memory `node-cache` without incurring a MongoDB query round-trip.

---

## Task 5(d): Multi-Instance Scaling Analysis

Running 3 backend instances behind a load balancer breaks in-process state:
1. **`node-cache`** is local to each Node process, so invalidating `'doctors:all'` on one instance leaves stale doctor availability on the other two instances — replace it with a shared external cache such as **Redis**.
2. **In-process `EventEmitter`** only notifies listeners in the same process and loses pending `setTimeout` reminders if an instance restarts — replace it with a durable external message broker/queue such as **RabbitMQ** or **BullMQ (Redis)**.
3. **Application-level slot-clash checks** (`findOne` followed by `create`) suffer from race conditions when two instances handle concurrent bookings for the same slot — enforce a MongoDB **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status != 'cancelled'` (or use a distributed lock).

Moving caching, queuing, and uniqueness enforcement out of process memory preserves **stateless service design**, allowing any instance to handle any request safely.
