# Chronos — Luxury Horology & Online Watch Store

Chronos is a full-stack e-commerce platform dedicated to luxury, mechanical, and smart timepieces. Built on the **MERN** stack (MongoDB, Express 5, React 19, Node.js), it features an Atelier Light / Midnight Dark luxury storefront, horology discovery tools (Watch Finder Quiz, Wrist-Fit Simulator, Side-by-Side Comparator), cryptographic Razorpay test/live checkout, post-purchase returns & warranty management, and an analytics-driven Admin Console.

---

## Key Features

### Customer Storefront & Horology Tools
- **Atelier Light & Midnight Dark Theme:** Persisted theme switcher with `Cormorant Garamond`, `Plus Jakarta Sans`, and `JetBrains Mono` typography and non-blocking toast notifications.
- **Instant Search & Faceted Discovery:** Debounced Navbar live-search suggestions, left sidebar filtering (category, movement type, multi-brand search, price brackets, in-stock toggle), sorting, Grid/List toggle, pagination, and a Quick View modal.
- **Watch Finder Concierge Quiz (`/finder`):** 4-step interactive guide (occasion, movement, wrist size, budget) that scores and recommends matching watches from MongoDB.
- **Interactive Wrist-Fit Simulator:** Live SVG wrist proportion preview adjusting watch case diameter against wrist circumference (`14.5 cm – 21.0 cm`) right on the product page.
- **Side-by-Side Watch Comparator (`/compare`):** Compare up to 3 timepieces across price, rating, stock, and 9 technical horology specifications.
- **Variants, Reviews & Back-in-Stock Alerts:** Select case/strap variants (`variants[]`), inspect structured horology specs, estimate PIN-code delivery dates, submit/delete verified-buyer reviews, and join the back-in-stock email waitlist when stock hits `0`.

### Cart, Checkout & Post-Purchase
- **Slide-Over Cart Drawer & Promo Coupons:** Real-time free-shipping threshold meter, stock-capped quantity steppers, and server-validated promo codes (`CHRONOS10`, `LUXURY5000`, `WELCOME500`).
- **3-Step Multi-Stage Checkout:** Saved addresses selector → Insured/Express delivery & gift note → Payment via **Razorpay** (live SDK or signed HMAC-SHA256 Test Sandbox), UPI, Card, or Cash on Delivery with atomic stock deduction.
- **Order Audit Timeline, Invoices & Returns:** Timestamped `statusHistory[]` milestones, printable Tax Invoice & **14-Point Authenticity Certificate**, self-service order cancellation (with stock restoration), and Return / Exchange / Warranty claim requests (`/api/returns`).
- **DB-Synced Wishlist & Saved Addresses:** Guest `localStorage` wishlist merges seamlessly into MongoDB upon sign-in, alongside full saved address management in the user dashboard.

### Authentication & Security Hardening
- **Complete Auth Flow:** JWT access tokens + `httpOnly` refresh token cookies (`/api/auth/refresh`, `/logout`), email verification links (`/verify-email/:token`), and SHA-256 forgot/reset password flow (`/forgot-password`, `/reset-password/:token`).
- **Transactional Emails:** Powered by **Nodemailer** (`SMTP_*` credentials when configured, automatic local dev preview links when omitted) for verification, password resets, order confirmations, and restock alerts.
- **API Protections:** `helmet` HTTP security headers, `express-rate-limit` on auth & API routes, `zod` schema validation, role-based (`protect`, `admin`) route guards, and password-hash exclusion on user queries.

### Admin Console (`/admin/overview`)
- **Analytics & KPIs:** Total revenue, average order value, 30-day revenue trend SVG chart, category breakdown chart, recent orders feed, and low-stock alerts (`<= 3` units).
- **Inventory & Variants CRUD:** Manage watches, horology specifications, pricing/MRP, stock quantities (with automatic waitlist email dispatch on restock), and hybrid **Cloudinary / local disk** Multer image uploads.
- **Operations Management:** Order inspection & courier tracking updates, Return & Warranty claim approvals/refunds, Promo Coupons CRUD, Categories, Users, and Customer Inquiries inbox.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router DOM 7, Context API, Lucide React, Vanilla CSS
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, Express Rate Limit, Nodemailer, Multer
- **Database:** MongoDB
- **Testing & DevOps:** Node Test Runner (`node --test`), Docker & Docker Compose, GitHub Actions CI

---

## Project Structure

```text
Chronos-Online-Watch-Store/
├── .github/workflows/ci.yml   # GitHub Actions CI (backend tests + frontend build)
├── docker-compose.yml         # Multi-container Mongo + Backend + Nginx Frontend
├── backend/
│   ├── app.js                 # Express app, security middleware & route mounting
│   ├── server.js              # MongoDB connection & HTTP server entrypoint
│   ├── seed.js                # Seeds users, categories, 39 watches, coupons, orders & return sample
│   ├── middleware/            # Auth (protect/admin) & Zod validation middleware
│   ├── models/                # User, Product, Order, Category, Coupon, ReturnRequest, StockAlert, Message, Subscriber
│   ├── routes/                # REST API route modules (auth, users, products, orders, payments, returns, alerts, coupons, upload, etc.)
│   ├── utils/mailer.js        # Nodemailer SMTP + local preview helper
│   └── tests/api.test.js      # Automated backend integration test suite
└── frontend/
    ├── src/
    │   ├── components/        # Navbar, CartDrawer, CompareBar, QuickViewModal, WristFitVisualizer, AdminCharts, ErrorBoundary
    │   ├── context/           # Auth, Cart, Wishlist, Compare, Theme, Toast contexts
    │   ├── pages/             # Home, Shop, ProductDetails, WatchFinder, Compare, Cart, OrderDetail, UserDashboard, AdminDashboard, Auth pages
    │   └── utils/             # Currency/date formatters & dynamic SEO page title hook
    └── public/watch-img/      # Local watch asset gallery
```

---

## API Endpoints Overview

| Group | Key Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `POST /api/auth/verify-email/:token`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token` |
| **Products** | `GET /api/products` (search, multi-filter, sort, pagination), `GET /api/products/filters`, `GET /api/products/finder`, `GET /api/products/:id/related`, `POST /api/products/:id/reviews` |
| **Orders & Payments** | `POST /api/payments/razorpay/order`, `POST /api/payments/razorpay/verify`, `POST /api/orders`, `GET /api/orders/myorders`, `PUT /api/orders/:id/cancel`, `GET /api/orders/stats` (Admin) |
| **User & Operations** | `/api/users/wishlist`, `/api/users/addresses`, `/api/coupons/validate`, `/api/returns`, `/api/alerts`, `/api/categories`, `/api/messages`, `/api/subscribers`, `/api/upload` |

---

## Getting Started Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended; tested on Node 24)
- [MongoDB](https://www.mongodb.com/) running locally or a MongoDB Atlas URI

### 1. Configure & Start Backend
```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and customize as needed:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/watchstore
JWT_SECRET=supersecretwatchstorekey123
JWT_REFRESH_SECRET=supersecretrefreshkey123
CLIENT_URL=http://localhost:3000
```
*(Optional integrations for `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`, `SMTP_*`, and `CLOUDINARY_*` are documented in `backend/.env.example`; local fallback sandboxes work automatically when omitted.)*

Seed the database and start the server:
```bash
npm run seed
npm start
```
The API server runs at `http://localhost:5000`.

**Seeded Demo Credentials:**
- **Customer:** `user@example.com` / `password123`
- **Admin:** `admin@example.com` / `password123`

**Seeded Promo Codes:** `CHRONOS10` (10% off ≥ ₹10,000, max ₹15,000), `LUXURY5000` (₹5,000 off ≥ ₹50,000), `WELCOME500` (₹500 off ≥ ₹3,000).

### 2. Configure & Start Frontend
```bash
cd frontend
npm install
npm run dev
```
The application runs at `http://localhost:3000`.

---

## Running With Docker

To launch MongoDB, the Express API, and the Nginx-served React frontend together:
```bash
docker compose up --build
```
*(After containers start, you can seed the container database via `docker compose exec backend npm run seed`.)*

---

## Testing & Production Build

### Backend Automated Test Suite
```bash
cd backend
npm test
```

### Frontend Production Build
```bash
cd frontend
npm run build
```
Compiles production assets into `frontend/dist/`.
