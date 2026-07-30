# DarshanEase 🛕

A full-stack temple *darshan* (visit) slot-booking platform, built with the MERN stack. DarshanEase lets pilgrims browse temples, book time-slotted darshan seats, download a PDF receipt, and get nearby itinerary suggestions for their visit — while temple organizers and admins get dedicated dashboards to manage temples, slots, bookings, and revenue.

## Overview

Most temple visit systems rely on physical queues or informal booking. DarshanEase digitizes this with a slot-based system: each temple has time slots with a fixed seat capacity, and users book seats against those slots in real time — with concurrency-safe seat allocation so two people can't book the same last seat. On top of the core booking flow, it integrates two third-party APIs (Geoapify for location-aware itinerary suggestions) and generates real PDF receipts server-side.

## Features

**User**
- Register / login (JWT-based auth)
- Browse all temples, with search/filter by name or city
- View temple details and available darshan slots
- Book seats in a slot (price calculated automatically)
- Download a branded PDF receipt for any booking, complete with a QR code
- **Plan Visit** — get nearby attractions, food, and other places of worship around the temple, with a message tailored to the time of day of the booked slot
- View and cancel their own bookings (seats are restored to the slot on cancellation)

**Organizer**
- Manage slots (create / update / delete) only for temples assigned to them — enforced server-side, not just hidden in the UI
- View stats for their own temples: total temples, slots, bookings, and revenue
- View full booking details for their temple(s): who booked, how many seats, for which date/time, and how much they paid
- Organizer accounts can **only** be created by an Admin — there is no public signup path for this role

**Admin**
- Full temple management (create / update / delete any temple)
- Full slot management across all temples
- Create new Organizer accounts directly from the dashboard, and view the full organizer list
- Dashboard with platform-wide stats: total users, temples, slots, bookings, and revenue
- Monthly booking analytics (aggregated via MongoDB's aggregation pipeline)
- Export all bookings as a CSV report

## Tech Stack

**Frontend:** React (Vite), React Router, Bootstrap + Bootstrap Icons, Chart.js (`react-chartjs-2`), Axios
**Backend:** Node.js, Express, MongoDB with Mongoose
**Auth:** JWT (`jsonwebtoken`), password hashing with `bcryptjs`
**Documents:** `pdfkit` for PDF receipt generation, `qrcode` for embedded QR codes
**Location data:** [Geoapify](https://www.geoapify.com/) Geocoding API + Places API for nearby itinerary suggestions
**Other:** `json2csv` for report export, `morgan` for request logging

## Architecture

```
DarshanEase/
├── client/                 # React (Vite) frontend
│   └── src/
│       ├── api/            # Axios instance (attaches JWT, handles 401)
│       ├── context/        # AuthContext (JWT + user session)
│       ├── components/     # Navbar, shared UI
│       └── pages/          # Temples, TempleDetails, MyBookings, Login,
│                            # Register, AdminDashboard, OrganizerDashboard,
│                            # OrganizerSlots
└── server/                 # Express backend
    ├── config/             # MongoDB connection (with DNS resilience, see below)
    ├── controllers/        # auth, temple, slot, booking, organizer, admin
    ├── middleware/          # protect (JWT auth), authorize (role-based access)
    ├── models/              # User, Temple, DarshanSlot, Booking
    ├── routes/              # auth, temples, slots, bookings, organizer, admin
    ├── seed.js              # One-time DB bootstrap: admin + organizers + temples + slots
    └── fixSlotPrices.js     # One-off migration script (see git history)
```

Three user roles (`USER`, `ORGANIZER`, `ADMIN`) are enforced through two middleware layers: `protect` verifies the JWT and attaches the user to the request, and `authorize(...roles)` restricts a route to specific roles. Ownership checks (e.g. an organizer can only touch their own temple's slots) are done inside the controllers, on top of the role check.

## Key implementation details

### Concurrency-safe booking

Seat booking and cancellation both use a single atomic MongoDB update instead of a read-then-write:

```js
const slot = await DarshanSlot.findOneAndUpdate(
  { _id: slotId, availableSeats: { $gte: numberOfSeats } },
  { $inc: { availableSeats: -numberOfSeats } },
  { new: true }
);
```

This prevents a race condition where two users booking the last available seat(s) at the same time could both succeed and oversell the slot — the seat check and the deduction happen as one atomic database operation.

### Privileged roles are never self-assignable

Public registration always creates a `USER` — there is no client-supplied `role` field the frontend can send. Organizer accounts can only be created by an existing Admin, through the Admin Dashboard. The very first Admin account is created by running `server/seed.js` once, locally, against the target database — the standard way to bootstrap an app's first privileged account without exposing an insecure "become admin" endpoint.

### PDF receipts

`GET /api/bookings/:id/receipt` generates a ticket-style PDF on the fly with `pdfkit` — booking details, a QR code (via `qrcode`) encoding the booking ID, and the app's brand colors. Only the booking's owner or an Admin can access it.

### Nearby itinerary suggestions

`GET /api/temples/:id/itinerary` geocodes the temple's stored `location` string once via Geoapify's Geocoding API and caches the resulting `lat`/`lon` on the Temple document, then queries Geoapify's Places API within a 5km radius for attractions, restaurants/cafes, and other places of worship. Results are grouped by category, and the intro message adapts to the time of day of the slot being booked (morning/afternoon/evening). If `GEOAPIFY_API_KEY` isn't set, the endpoint degrades gracefully with `available: false` instead of erroring.

### DNS resilience

`server/config/db.js` explicitly sets Node's DNS resolver to Google's public DNS before connecting to MongoDB Atlas. Some networks (college/hostel wifi, certain ISPs, some antivirus/firewall software) block or mishandle the DNS SRV record lookups that `mongodb+srv://` connection strings require — this avoids depending on whatever network happens to run the app.

## API Endpoints

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user (always role `USER`) |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/temples` | Public | List all temples |
| GET | `/api/temples/:id` | Public | Get a single temple |
| GET | `/api/temples/:id/itinerary` | Public | Nearby attractions/food/worship suggestions |
| GET | `/api/temples/my` | Organizer | Get the organizer's assigned temple |
| POST | `/api/temples` | Admin | Create a temple |
| PUT | `/api/temples/:id` | Admin | Update a temple |
| DELETE | `/api/temples/:id` | Admin | Delete a temple |
| GET | `/api/slots` | Public | List all slots |
| GET | `/api/slots/:templeId` | Public | List slots for a temple |
| POST | `/api/slots` | Admin, Organizer | Create a slot |
| PUT | `/api/slots/:id` | Admin, Organizer | Update a slot |
| DELETE | `/api/slots/:id` | Admin, Organizer | Delete a slot |
| POST | `/api/bookings` | User | Book seats in a slot |
| GET | `/api/bookings/my` | User | Get the logged-in user's bookings |
| DELETE | `/api/bookings/:id` | User | Cancel a booking (restores seats) |
| GET | `/api/bookings/:id/receipt` | User (owner) / Admin | Download a PDF receipt |
| GET | `/api/organizer/stats` | Organizer | Stats for the organizer's temples |
| GET | `/api/organizer/bookings` | Organizer | Full booking details for the organizer's temples |
| GET | `/api/admin/dashboard` | Admin | Platform-wide stats |
| GET | `/api/admin/analytics` | Admin | Monthly booking analytics |
| GET | `/api/admin/export` | Admin | Export all bookings as CSV |
| POST | `/api/admin/create-organizer` | Admin | Create a new Organizer account |
| GET | `/api/admin/organizers` | Admin | List all organizers |

## Getting Started

### Prerequisites
- Node.js
- MongoDB (local or Atlas)
- A free [Geoapify](https://myprojects.geoapify.com/) API key (no credit card required) — for itinerary suggestions

### Backend setup

```bash
cd server
npm install
```

Create a `.env` file in `server/`:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET_KEY=your_jwt_secret
GEOAPIFY_API_KEY=your_geoapify_api_key
```

```bash
npm run dev
```

**First-time setup:** run the seed script once to create your first Admin account, several Organizer accounts, and 7 sample temples with bookable slots:

```bash
node seed.js
```

It prints the admin login and organizer logins to the terminal when done — change those passwords after first login.

### Frontend setup

```bash
cd client
npm install
npm run dev
```

The client runs on Vite's default port (typically `5173`) and talks to the backend via `VITE_API_URL` (set this in a `client/.env` file, or in your hosting provider's environment settings for a deployed frontend).

## Roadmap / Possible Improvements
- Automated tests around booking concurrency and the itinerary fallback path
- Move itinerary lookups to a background job to avoid a slow API call blocking the response
- Real payment gateway integration
- Password reset flow (currently, only an Admin creating a new account resets access)
- QR-code check-in scanning screen at the temple entrance (the receipt QR code is already wired to support this)
