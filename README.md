# RideNow – Smart Ride Booking & Bus Ticket Reservation Platform

RideNow is a centralized full-stack **MERN** transportation booking platform that combines **on-demand local ride booking** (Bikes, Autos, Cabs) with **scheduled intercity bus ticket reservations** in a single unified web application.

---

## Key Features by Role

### 1. Rider (`user`)
- Register and log in with role-based redirection to the Rider Dashboard.
- **Smart Fare Calculation:** Select vehicle category (`bike`, `auto`, `cab`), pickup, destination, and distance to preview transparent fare breakdowns (`Base Fare + Distance Fare − Promo Discount`).
- **Automatic Driver Matching & Live Status:** System automatically assigns an online approved driver or queues the ride (`requested → accepted → arrived → in_progress → completed`).
- **In-Ride Communication:** Exchange messages with the assigned driver inside the ride tracking modal.
- **Bus Ticket Reservation:** Search scheduled buses by origin, destination, and travel date; pick specific available seats on an interactive seat map with atomic double-booking prevention.
- **Payments & Invoices:** Mock checkout (UPI/Card/Wallet/Cash) generates a unique Transaction ID and Invoice Number with downloadable `.txt` invoice receipts.
- **Safety / SOS & Notifications:** Trigger SOS or safety reports and view real-time in-app notifications.

### 2. Driver (`driver`)
- Submit personal driving licence details, vehicle details, and upload a licence document (`multer` stored in `StarterPack/server/uploads`).
- Wait for Administrator approval before going online.
- Toggle availability (`Online` / `Offline`), accept or decline ride requests, advance ride milestones (`arrived → in_progress → completed`), chat with riders, and track earnings and ratings.

### 3. Bus Operator (`bus_operator`)
- Full CRUD management for **Buses** (`AC Sleeper`, `AC Seater`, `Non-AC Seater`, `Volvo Multi-Axle`), **Bus Routes** (origin, destination, stops, distance, duration), and **Bus Schedules** (departure/arrival times, fare per seat, status).
- Monitor passenger reservations and booked seat counts.

### 4. Administrator (`admin`)
- Platform-wide overview metrics (total users, pending/approved drivers, completed rides, bus bookings, open safety alerts, total revenue).
- Approve or reject driver applications (with document inspection and rejection notes).
- Activate or deactivate user accounts.
- Configure **Smart Fare Rules** (`baseFare`, `perKmRate`, `minimumFare`, `surgeMultiplier`) per vehicle category.
- Create and manage promotional coupon codes (`RIDE20`, `BUS100`, `FIRST50`).
- Monitor all rides, bus operations, payments, and resolve safety/SOS alerts.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React
- **Backend:** Node.js, Express.js (ES Modules), JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** MongoDB with Mongoose ODM

---

## Folder Structure (Strict MVC Pattern)

```text
RideNow-Smart Ride Booking and Bus Ticket Reservation platform/
├── .gitignore
├── README.md
└── StarterPack/
    ├── server/                     # Express + Mongoose API (MVC Backend)
    │   ├── config/db.js            # MongoDB connection
    │   ├── models/                 # Mongoose Schemas (Data Layer)
    │   ├── controllers/            # Business Logic Layer
    │   ├── routes/                 # URL -> Controller Mapping
    │   ├── middleware/             # Auth (protect/authorize), Error, Multer Upload
    │   ├── utils/                  # JWT, Fare/Promo math, Notification helper
    │   ├── uploads/                # Uploaded driver licence files (served at /uploads)
    │   ├── app.js                  # Express app & route mounting
    │   ├── server.js               # Entry point
    │   └── seed.js                 # Database seeder script
    └── client/                     # React + Vite Frontend (View Layer)
        └── src/
            ├── components/         # Reusable UI components & ProtectedRoute
            ├── context/            # AuthContext (useAuth + role redirect)
            ├── layouts/            # DashboardLayout
            ├── pages/              # Role-based Views
            ├── services/           # Axios API service modules
            ├── utils/              # Currency, date, badge helpers
            └── App.jsx             # Route definitions
```

---

## Setup & Installation

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** running locally on `mongodb://localhost:27017` (or MongoDB Atlas URI)

### 1. Configure Environment Variables
Copy `.env.example` to `.env` in both `StarterPack/server` and `StarterPack/client`:

**`StarterPack/server/.env`**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/ridenow
JWT_SECRET=your_strong_jwt_secret
```

**`StarterPack/client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install Dependencies
```bash
# Backend
cd StarterPack/server
npm install

# Frontend
cd ../client
npm install
```

### 3. Seed Sample Data
```bash
cd StarterPack/server
npm run seed
```

### 4. Run Both Servers
```bash
# Terminal 1 - Backend API (http://localhost:5000)
cd StarterPack/server
npm run dev

# Terminal 2 - Frontend App (http://localhost:5173)
cd StarterPack/client
npm run dev
```

---

## Seeded Login Accounts

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@ridenow.com` | `Admin@123` | Full platform administration |
| **Rider** | `rider@ridenow.com` | `Rider@123` | Sample rides, bus tickets & payments |
| **Driver (Cab)** | `driver@ridenow.com` | `Driver@123` | Approved & Online (`Hyundai Aura`) |
| **Driver (Bike)** | `bike.driver@ridenow.com` | `Driver@123` | Approved & Online (`TVS Apache`) |
| **Driver (Pending)** | `pending.driver@ridenow.com` | `Driver@123` | Pending Admin approval (`Auto`) |
| **Bus Operator** | `operator@ridenow.com` | `Operator@123` | Owns seeded buses, routes & schedules |

**Sample Promo Codes:** `RIDE20` (20% off rides), `BUS100` (₹100 off bus tickets ≥ ₹400), `FIRST50` (₹50 off any booking).

---

## REST API Reference

| Method | Endpoint | Access | Controller |
|---|---|---|---|
| POST | `/api/auth/register` | Public (blocks `admin`) | `registerUser` |
| POST | `/api/auth/login` | Public | `loginUser` |
| GET | `/api/auth/me` | Logged-in | `getUserProfile` |
| PUT | `/api/auth/me` | Logged-in | `updateUserProfile` |
| GET | `/api/admin/overview` | `admin` | `getAdminOverview` |
| GET | `/api/users` | `admin` | `getUsers` |
| PATCH | `/api/users/:id/status` | `admin` | `toggleUserStatus` |
| GET | `/api/drivers/me` | `driver` | `getMyDriverProfile` |
| POST | `/api/drivers/profile` | `driver` (multipart) | `upsertDriverProfile` |
| PATCH | `/api/drivers/availability` | `driver` | `toggleAvailability` |
| GET | `/api/drivers` | `admin` | `getDrivers` |
| PATCH | `/api/drivers/:id/approval` | `admin` | `updateDriverApproval` |
| GET | `/api/fare-rules` | Logged-in | `getFareRules` |
| PUT | `/api/fare-rules/:vehicleType` | `admin` | `upsertFareRule` |
| POST | `/api/rides/estimate` | Logged-in | `estimateRideFare` |
| POST | `/api/rides` | `user` | `createRide` |
| GET | `/api/rides` | Logged-in (role-scoped) | `getRides` |
| GET | `/api/rides/available` | `driver` | `getAvailableRides` |
| GET | `/api/rides/:id` | Owner / Driver / `admin` | `getRideById` |
| PATCH | `/api/rides/:id/accept` | `driver` | `acceptRide` |
| PATCH | `/api/rides/:id/reject` | `driver` | `rejectRide` |
| PATCH | `/api/rides/:id/status` | `driver` / `user` / `admin` | `updateRideStatus` |
| PATCH | `/api/rides/:id/rate` | `user` | `rateRide` |
| GET / POST | `/api/messages/ride/:rideId` | Ride Participants / `admin` | `getRideMessages` / `sendRideMessage` |
| GET / POST / PUT / DELETE | `/api/buses` | Logged-in / `bus_operator`, `admin` | `busController` |
| GET / POST / PUT / DELETE | `/api/bus-routes` | Logged-in / `bus_operator`, `admin` | `busRouteController` |
| GET / POST / PUT / DELETE | `/api/bus-schedules` | Logged-in / `bus_operator`, `admin` | `busScheduleController` |
| GET / POST / PATCH | `/api/bus-bookings` | `user` / `bus_operator` / `admin` | `busBookingController` |
| GET / POST | `/api/payments` | Logged-in (`admin` sees all) | `paymentController` |
| GET | `/api/payments/:id/invoice` | Owner / `admin` | `getPaymentInvoice` |
| GET / POST / PUT / DELETE | `/api/promotions` | Logged-in / `admin` | `promotionController` |
| POST | `/api/promotions/validate` | Logged-in | `validatePromotion` |
| GET / PATCH | `/api/notifications` | Logged-in | `notificationController` |
| GET / POST / PATCH | `/api/safety-alerts` | Logged-in / `admin` | `safetyAlertController` |

---

## Screenshots

- `[Placeholder: Login & Role Registration Screen]`
- `[Placeholder: Rider Dashboard & Smart Fare Ride Booking]`
- `[Placeholder: Bus Search & Interactive Seat Selection Modal]`
- `[Placeholder: Driver Hub — Ride Queue & Earnings]`
- `[Placeholder: Bus Operator Fleet, Routes & Schedules]`
- `[Placeholder: Admin Control Center — Driver Approvals & Fare Rules]`
