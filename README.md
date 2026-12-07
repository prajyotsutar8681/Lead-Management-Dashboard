# Lead Management Dashboard

A full-stack MERN (**MongoDB, Express, React, Node.js**) Lead Management System with JWT authentication, a multipage dashboard, pipeline analytics, follow-up tracking, and full CRUD operations.

## Live Demo

- **Frontend App:** [https://lead-management-dashboard-6yaw.vercel.app](https://lead-management-dashboard-6yaw.vercel.app)
- **Backend API:** [https://lead-management-dashboard-tan.vercel.app](https://lead-management-dashboard-tan.vercel.app)

### Demo Account (Auto-Seeded)
- **Email:** `admin@stravedatech.com`
- **Password:** `password123`

*(You can also register a new account from the **Create an account** page.)*

---

## Features

- **JWT Authentication:** Separate **Sign In** (`/login`) and **Register** (`/register`) pages with `bcryptjs` password hashing, 7-day JWT tokens, and automatic session verification via `/api/auth/me`.
- **Multipage Dashboard:**
  - **Overview (`/overview`):** KPI summary cards, pipeline status chart, and follow-up highlights.
  - **Leads (`/leads`):** Search by name/company/email/phone, filter by status & source, sort (`Newest`, `Oldest`, `Name A-Z`, `Next Follow-Up`), paginate, and create/edit/delete leads.
  - **Follow-Ups (`/follow-ups`):** Dedicated view for **Overdue** and **Due Today** leads with one-click status updates.
  - **Analytics (`/analytics`):** Conversion rate, qualified pipeline count, status distribution bar chart, and lead source breakdown.
- **Auto-Seeding:** Automatically populates 15 realistic sample leads and the demo user on first run when collections are empty (`seedIfEmpty()`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express 5, Mongoose 9, JSON Web Token (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` |
| **Database** | MongoDB Atlas (Cloud) |
| **Deployment** | Vercel (Frontend & Serverless Backend) |

---

## Project Structure

```text
Straveda Tech/
├── backend/
│   ├── config/db.js                # MongoDB connection via MONGO_URI
│   ├── controllers/
│   │   ├── authController.js       # Register, Login, Logout, GetMe
│   │   └── leadController.js       # Lead CRUD + search/filter/sort
│   ├── models/
│   │   ├── User.js                 # User schema + bcrypt pre-save hook
│   │   └── Lead.js                 # Lead schema + validation rules
│   ├── routes/
│   │   ├── authRoutes.js           # /api/auth/*
│   │   └── leadRoutes.js           # /api/leads/*
│   ├── seed.js                     # Auto-seeds 15 leads & demo user if empty
│   ├── server.js                   # Express app & Vercel serverless export
│   └── vercel.json                 # Vercel Node serverless config
└── frontend/
    ├── src/
    │   ├── components/             # SignInPage, RegisterPage, StatsCards, StatusChart,
    │   │                           # FollowUpPanel, LeadControls, LeadsTable, Modals, AnalyticsPage
    │   ├── config/api.js           # Environment-aware API base URL
    │   ├── constants/themes.js     # Midnight Cobalt color template
    │   ├── context/                # AuthContext & ThemeContext
    │   ├── utils/dateUtils.js      # Local calendar date helpers
    │   ├── App.jsx                 # Multipage router, layout & state
    │   └── main.jsx                # Root providers
    └── vercel.json                 # SPA rewrite rules
```

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Get current user from `Bearer` token |
| `POST` | `/api/auth/logout` | Log out user |

### Leads (`/api/leads`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/leads` | Get all leads (supports `?search=`, `?status=`, `?source=`) |
| `GET` | `/api/leads/:id` | Get a single lead by ID |
| `POST` | `/api/leads` | Create a new lead |
| `PUT` | `/api/leads/:id` | Update a lead by ID |
| `DELETE` | `/api/leads/:id` | Delete a lead by ID |

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/prajyotsutar8681/Lead-Management-Dashboard.git
cd Lead-Management-Dashboard
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file inside `backend/`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```
Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
