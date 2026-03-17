<div align="center">

# 💸 Expense Tracker API

### A production-grade REST API built with Node.js, Express & MySQL

[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://mysql.com)
[![Jest](https://img.shields.io/badge/Tested_with-Jest-C21325?style=flat-square&logo=jest&logoColor=white)](https://jestjs.io)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

<br/>

> Clean layered architecture · Centralized error handling · Input validation · Pagination & filtering · Integration tested

<br/>

[Features](#-features) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [API Reference](#-api-reference) · [Testing](#-testing) · [Deployment](#-deployment)

</div>

---

## ✨ Features

| | Feature | Details |
|---|---|---|
| 🏗️ | **Layered Architecture** | Routes → Controllers → Services → DB pool — clean separation of concerns |
| 🛡️ | **Input Validation** | `express-validator` on every endpoint — typed, sanitized, never trusted raw |
| ⚡ | **Connection Pooling** | `mysql2/promise` pool with retry logic — survives cold starts and DB blips |
| 📋 | **HTTP Logging** | `morgan` in dev mode, combined format in production |
| 🔒 | **Security Headers** | `helmet` sets 11 security-related HTTP headers out of the box |
| 🎯 | **Centralized Errors** | One error handler for the whole app — no try/catch clutter in controllers |
| 📄 | **Pagination** | Page/limit/offset with full pagination metadata in every list response |
| 🔍 | **Filtering** | Filter by category, date range — dynamic query building, fully parameterized |
| 🧪 | **Integration Tests** | Jest + Supertest covering all 4 routes, happy paths and edge cases |
| 🚀 | **Deploy Ready** | Env validation on startup, no leaked stack traces, `.env.example` included |

---

## 🏛️ Architecture

```
backend/
│
├── config/
│   └── env.js               # Validates all env vars on startup, exports typed config
│
├── db/
│   └── pool.js              # mysql2/promise pool + testConnection() with retry logic
│
├── routes/
│   └── expenseRoutes.js     # Route definitions + express-validator chains
│
├── controllers/
│   └── expenseController.js # req/res handling only — delegates everything to service
│
├── services/
│   └── expenseService.js    # All business logic + parameterized SQL queries
│
├── middlewares/
│   └── errorHandler.js      # Centralized error handler + 404 handler
│
├── __tests__/
│   └── expenses.test.js     # Integration tests (Jest + Supertest)
│
├── .env.example             # Safe-to-commit env template
└── server.js                # App bootstrap — middleware, routes, startServer()
```

### Request lifecycle

```
HTTP Request
    │
    ▼
[ helmet · cors · morgan · express.json ]   ← middlewares
    │
    ▼
[ expenseRoutes.js ]                         ← validates input with express-validator
    │
    ▼
[ expenseController.js ]                     ← extracts data, calls service, shapes response
    │
    ▼
[ expenseService.js ]                        ← business logic, dynamic query building
    │
    ▼
[ db/pool.js → MySQL ]                       ← parameterized queries only

    ✦ any throw() at any layer →  errorHandler.js  → structured JSON error
```

---

## ⚡ Quick Start

### Prerequisites

- Node.js `v20+`
- MySQL `8.0+`
- npm `v9+`

### 1 · Clone & install

```bash
git clone https://github.com/yourusername/expense-tracker-api.git
cd expense-tracker-api/backend
npm install
```

### 2 · Configure environment

```bash
cp .env.example .env
# Open .env and fill in your values
```

### 3 · Set up the database

```sql
CREATE DATABASE expense_tracker;
USE expense_tracker;

CREATE TABLE expenses (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(255)    NOT NULL,
  amount      DECIMAL(10, 2)  NOT NULL,
  category    VARCHAR(100)    NOT NULL,
  date        DATE            NOT NULL DEFAULT (CURDATE()),
  created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### 4 · Run the server

```bash
# Development (nodemon + morgan dev logs)
npm run dev

# Production
npm start
```

You should see:
```
[info] Database connected after 1 attempt(s)
[info] Server running on port 3001 in development mode
```

---

## 📡 API Reference

**Base URL:** `http://localhost:3001/api/v1`

All responses follow this envelope:

```jsonc
// Success
{ "success": true, "data": { ... }, "message": "..." }

// Error
{ "success": false, "error": { "message": "...", "code": "..." } }
```

---

### GET `/expenses`

Fetch all expenses with optional filtering and pagination.

**Query Parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | integer ≥ 1 | `1` | Page number |
| `limit` | integer 1–100 | `10` | Results per page |
| `category` | string | — | Filter by category |
| `startDate` | ISO 8601 date | — | Filter from date (inclusive) |
| `endDate` | ISO 8601 date | — | Filter to date (inclusive) |

**Example**
```bash
GET /api/v1/expenses?category=Food&page=1&limit=5
```

**Response `200`**
```json
{
  "success": true,
  "data": [
    {
      "id": 3,
      "title": "Lunch",
      "amount": "12.50",
      "category": "Food",
      "date": "2025-03-15"
    }
  ],
  "pagination": {
    "total": 24,
    "page": 1,
    "limit": 5,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### POST `/expenses`

Create a new expense.

**Request Body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `title` | string | ✅ | Max 255 chars |
| `amount` | float | ✅ | Greater than 0.00 |
| `category` | string | ✅ | One of the valid categories |
| `date` | ISO 8601 date | ❌ | Defaults to today |

**Valid categories:** `Food` · `Transport` · `Shopping` · `Health` · `Entertainment` · `Other`

**Example**
```bash
POST /api/v1/expenses
Content-Type: application/json

{
  "title": "Morning coffee",
  "amount": 4.50,
  "category": "Food",
  "date": "2025-03-17"
}
```

**Response `201`**
```json
{
  "success": true,
  "data": { "id": 7, "title": "Morning coffee", "amount": "4.50", "category": "Food", "date": "2025-03-17" },
  "message": "Expense created"
}
```

---

### PUT `/expenses/:id`

Update an existing expense. All fields are optional — send only what needs changing.

**URL Parameter:** `id` — integer, must exist

**Request Body** — same fields as POST, all optional

**Example**
```bash
PUT /api/v1/expenses/7
Content-Type: application/json

{ "amount": 5.00, "title": "Large coffee" }
```

**Response `200`**
```json
{
  "success": true,
  "data": { "id": 7, "title": "Large coffee", "amount": "5.00", "category": "Food", "date": "2025-03-17" },
  "message": "Expense updated"
}
```

---

### DELETE `/expenses/:id`

Delete an expense by ID.

**Example**
```bash
DELETE /api/v1/expenses/7
```

**Response `200`**
```json
{
  "success": true,
  "message": "Expense deleted"
}
```

---

### Error Responses

| Status | When |
|---|---|
| `400` | Validation failed — missing or invalid fields |
| `404` | Expense ID not found |
| `409` | Duplicate entry conflict |
| `500` | Unexpected server error (stack trace hidden in production) |

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "code": "VALIDATION_ERROR"
  }
}
```

---

## 🧪 Testing

Integration tests run against a real database (make sure your `.env` is configured).

```bash
# Run all tests
npm test

# Run with coverage report
npm test -- --coverage
```

**Test coverage**

| Suite | Tests | What's covered |
|---|---|---|
| `GET /expenses` | 3 | 200 response shape, category filter, pagination |
| `POST /expenses` | 3 | Create success (201), missing title (400), negative amount (400) |
| `PUT /expenses/:id` | 2 | Update success, 404 on missing id |
| `DELETE /expenses/:id` | 2 | Delete success, 404 on missing id |

> Tests clean up after themselves — any record with `title LIKE 'Test%'` is removed after each run.

---

## 🌍 Environment Variables

```bash
# .env.example
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `DB_HOST` | ✅ | — | MySQL host (e.g. `localhost`) |
| `DB_USER` | ✅ | — | MySQL username |
| `DB_PASSWORD` | ✅ | — | MySQL password |
| `DB_NAME` | ✅ | — | Database name |
| `DB_PORT` | ❌ | `3306` | MySQL port |
| `DB_CONNECTION_LIMIT` | ❌ | `10` | Pool connection limit |
| `PORT` | ✅ | — | API server port (e.g. `3001`) |
| `NODE_ENV` | ✅ | — | `development` or `production` |
| `ALLOWED_ORIGINS` | ❌ | `http://localhost:5173` | Comma-separated CORS origins |

> The app validates all required variables on startup and exits with a clear error list if any are missing.

---

## 🚀 Deployment

### Railway (recommended — free tier includes MySQL)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and init
railway login
railway init

# Add a MySQL plugin in the Railway dashboard, then:
railway variables set NODE_ENV=production
railway variables set ALLOWED_ORIGINS=https://your-frontend.vercel.app

# Deploy
railway up
```

### Environment checklist before going live

- [ ] `NODE_ENV` set to `production`
- [ ] All required env vars set
- [ ] `ALLOWED_ORIGINS` points to your actual frontend URL, not `*`
- [ ] No `console.log()` debug statements in source files
- [ ] `npm test` passes clean

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Runtime | Node.js 20 | LTS, fast, async-first |
| Framework | Express 4 | Minimal, battle-tested |
| Database | MySQL 8 | Relational, ACID, widely supported |
| DB Driver | mysql2/promise | Promise-based, connection pooling |
| Validation | express-validator | Declarative, composable |
| Logging | morgan | Standard HTTP request logger |
| Security | helmet | Sets security headers in one line |
| Async errors | express-async-errors | Eliminates try/catch boilerplate |
| Testing | Jest + Supertest | Integration tests against real DB |

---

## 📁 Scripts

```bash
npm run dev      # Start with nodemon (hot reload)
npm start        # Start for production
npm test         # Run integration tests
npm test -- --coverage   # With coverage report
```

---

<div align="center">

Built with focus on clean architecture and production readiness.

## Author
Harsh Gehlot
**[⬆ Back to top](#-expense-tracker-api)**

</div>