# PrimeTrade Task Manager

A production-ready Full-Stack application featuring a REST API with JWT Authentication, Role-Based Access Control, and a modern React (Vite) frontend. Built for the PrimeTrade.ai Backend Intern Assignment.

## 🚀 Tech Stack

### Backend
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 |
| Framework | Express.js |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (Access + Refresh tokens) |
| Validation | express-validator |
| Docs | Postman Collection |
| Logging | Winston |
| Security | Helmet, bcryptjs, Rate limiting |

### Frontend
| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| Styling | Vanilla CSS (Glassmorphism & Dark Theme) |
| API Client | Axios (with automatic token refresh interceptors) |
| Icons | Lucide React |

---

## 📁 Project Structure

```
project/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB configurations
│   │   ├── controllers/     # Route logic (Auth, Tasks, Admin)
│   │   ├── middleware/      # Auth protection & Validation rules
│   │   ├── models/          # Mongoose Schemas
│   │   ├── routes/v1/       # Express route definitions
│   │   ├── utils/           # JWT, Logger, Response helpers, Seeder
│   │   ├── app.js           # Express app setup
│   │   └── server.js        # Server entry point
│   ├── Dockerfile
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Login, Register, Dashboard
│   │   ├── App.jsx          # React Router setup
│   │   ├── index.css        # Global design system & tokens
│   │   └── api.js           # Axios interceptor service
│   ├── package.json
│   └── vite.config.js
├── docker-compose.yml
├── PrimeTrade_API.postman_collection.json
└── README.md
```

---

## ⚡ Quick Start (Local Development)

To run this project locally, you will need to start both the backend and frontend development servers.

### 1. Backend Setup

```bash
cd backend
npm install

# Setup environment variables
cp .env.example .env
# Ensure you have a local MongoDB running or update MONGODB_URI in .env

# Seed the database with a default Admin User
node src/utils/seeder.js
# This creates: admin@primetrade.com / Admin123!

# Start the backend server (runs on port 5000)
npm run dev
```

### 2. Frontend Setup

Open a **new terminal window**:

```bash
cd frontend
npm install

# Start the React application (runs on port 5173)
npm run dev
```

### 3. Access the Application
- **Web App:** http://localhost:5173
- **API Base URL:** http://localhost:5000/api/v1

---

## 🔐 Authentication

The API and Frontend use **dual JWT tokens** for seamless, secure sessions:

| Token | Expiry | Purpose |
|-------|--------|---------|
| Access Token | 7 days | API authentication (Bearer header) |
| Refresh Token | 30 days | Automatically fetches a new access token when it expires |

### Default Admin Credentials
If you ran the seeder script (`node src/utils/seeder.js`), you can log into the UI with:
- **Email:** `admin@primetrade.com`
- **Password:** `Admin123!`

---

## 📋 API Endpoints

### Auth (`/api/v1/auth`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | ❌ | Register new user (defaults to 'user' role) |
| POST | `/login` | ❌ | Login, get access & refresh tokens |
| POST | `/refresh` | ❌ | Refresh access token automatically |
| POST | `/logout` | ✅ | Invalidate refresh token |
| GET | `/me` | ✅ | Get current user profile |

### Tasks (`/api/v1/tasks`)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | ✅ | List tasks (paginated, filterable) |
| POST | `/` | ✅ | Create task |
| GET | `/:id` | ✅ | Get single task |
| PUT | `/:id` | ✅ | Update task (full) |
| PATCH | `/:id` | ✅ | Update task status (partial) |
| DELETE | `/:id` | ✅ | Delete task |

### Admin (`/api/v1/admin`) — *Admin role required*
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/stats` | Platform-wide statistics |
| GET | `/users` | List all users |
| PATCH | `/users/:id/role` | Change user role (user -> admin) |
| PATCH | `/users/:id/status` | Toggle active/inactive account |
| DELETE | `/users/:id` | Delete user + their tasks |

---

## 🛡️ Security & Scalability Note

This project is built with production-ready scalability and security in mind:

### Security
- **Password hashing**: bcrypt with 12 salt rounds.
- **JWT Handling**: Short-lived access tokens stored in memory/local storage, supported by long-lived refresh tokens.
- **Rate limiting**: 100 req/15min globally, 20 req/15min strictly on auth routes to prevent brute-force attacks.
- **Helmet**: Sets 15+ HTTP security headers (CSP, HSTS, XSS protection).
- **Sanitization**: `express-validator` to prevent NoSQL injection and XSS.

### Scalability (Microservices Ready)
- **Stateless Architecture**: The Express API holds no session state. Sessions are entirely managed by JWTs, meaning the API can be horizontally scaled across multiple instances behind a load balancer without sticky sessions.
- **Decoupled Frontend**: The React SPA is completely independent of the backend, allowing it to be hosted on edge networks (like Vercel/Netlify) while the API scales on AWS/GCP.
- **Modular Codebase**: Controllers, routes, and models are separated. The `auth` and `task` domains can be easily extracted into isolated microservices.
- **Docker Ready**: Includes `docker-compose.yml` configured for containerized orchestration alongside Redis and MongoDB.

---

## 🧪 Testing

A complete Postman Collection is included (`PrimeTrade_API.postman_collection.json`). It features automated pre-request scripts that extract and inject JWT tokens into variables, allowing you to test the entire API flow seamlessly. 

Alternatively, test visually using the React Frontend at `http://localhost:5173`.
