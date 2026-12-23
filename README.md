# FanTaaz — Full-Stack E-Commerce Platform

**FanTaaz** is a full-stack e-commerce web application built with React, Tailwind CSS, Express 5, and MongoDB. It includes a modern storefront, customer authentication with email OTP verification, multi-option checkout (Cash on Delivery, bKash, Card, and QR Pay), real-time order tracking, MongoDB-persisted image uploads, and a protected Admin Portal.

Live Storefront: `https://fantaaz.vercel.app`

---

## Features

### Customer Storefront
- **Responsive Marketplace UI**: Category sidebar directory, hero carousel, announcement ticker, trust guarantees strip, **Flash Deals** section, **Trending Picks** quick-filter tabs (`All Products`, `On Sale`, `Under ৳5,000`, `Ready to Ship`), and category showcases.
- **Live Product Search & Filtering**: Keyword search with autocomplete suggestions, price range filtering in BDT (`৳`), discount/sale filtering, and sorting.
- **Product Quick View & Cart**: Product modal with stock status, quantity selector, **Add to Cart**, **Buy Now**, and persistent user cart synced with the backend (`Free shipping over ৳5,000`, otherwise `৳60`).
- **Authentication & Profile**:
  - Signup and password reset protected by **6-digit email OTP verification** (`10 min` expiry, resend cooldown, attempt limits).
  - JWT access & refresh token sessions with `bcryptjs` password hashing.
  - Customer profile management (profile picture upload, account details, password change, and order history).
- **Checkout & Payments**:
  - Supports **Cash on Delivery (COD)**, **bKash**, **Card**, and **QR Pay**.
  - QR Pay generates a scannable payment QR code, lets customers submit their paid amount and transaction reference, and sends an itemized payment verification email to the admin.
  - Unpaid orders can also be paid later from the **Profile** or **Track Order** pages.
- **Public & Profile Order Tracking**: Track any order by order number (`WE-...`) and receive automated email notifications when an order is placed, shipped, delivered, or cancelled.

### Admin Portal
- **Two-Factor Admin Login**: Restricted to the fixed `ADMIN_EMAIL` configured on the server, verified with a 6-digit email OTP and an isolated `JWT_ADMIN_SECRET` session.
- **Catalog & Store Management**: Create/edit/delete products, categories, hero carousel slides, and top announcement banners.
- **Persistent Image Uploads**: Uploaded product images, hero banners, and avatars (PNG, JPG, WebP up to 2 MB) are stored directly in MongoDB (`UploadedImage`) and served via `/uploads/:filename` so images persist across container restarts on hosts like Render.
- **Order & User Management**: Filter orders (All, QR Payments, Processing, Shipped, Delivered, Cancelled), verify QR payment submissions, toggle payment status (`Paid` / `Pending`), advance order status with customer email alerts, delete orders (with automatic stock restoration for `processing` orders), and manage registered users.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, React Router 7, Vite 8, Tailwind CSS 4, Motion (`framer-motion`) |
| **Backend** | Node.js (>=20), Express 5, Mongoose 9 (MongoDB Atlas), Zod 4, Pino |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, input sanitization |
| **Email Delivery** | Brevo HTTPS API (recommended on Render), Resend HTTPS API, or Nodemailer SMTP |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── admin/             # Admin router mount & requireAdmin guard
│   │   ├── config/            # Env validation (Zod), MongoDB, Pino logger, Nodemailer
│   │   ├── constants/         # Order statuses, OTP rules, shipping pricing, roles
│   │   ├── middleware/        # Auth, error handler, rate limits, sanitization, image upload
│   │   ├── models/            # Mongoose schemas (User, Product, Category, Order, Cart, UploadedImage, etc.)
│   │   ├── modules/           # Modular routes, controllers, services & validation
│   │   ├── seed/              # seedAdmin.js, seedCatalog.js, emptyDb.js
│   │   └── services/          # Email (Brevo/Resend/SMTP), OTP, JWT tokens, MongoDB image storage
│   ├── tests/                 # Unit and API tests
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── admin/             # Admin portal pages (Products, Categories, Hero, Sales, Orders, Users)
    │   ├── api/               # Fetch client and API wrappers
    │   ├── components/        # Reusable UI (Header, HeroCarousel, ProductCard, ProductDetailModal, etc.)
    │   ├── context/           # AuthContext, StoreContext, CartContext
    │   ├── pages/             # Customer pages (Home, Category, Search, Cart, Checkout, QrPay, Profile, Auth)
    │   └── utils/             # Admin route helper, formatting, product search
    ├── vercel.json
    └── .env.example
```

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20`
- **MongoDB Atlas** URI (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone https://github.com/TamimCSE53/Wasir-Tech.git
cd Wasir-Tech
```

### 2. Configure & Run Backend
```bash
cd backend
npm install
cp .env.example .env
```
Edit `backend/.env` with your MongoDB URI, two distinct 32+ character JWT secrets, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and email credentials (`BREVO_API_KEY`, `RESEND_API_KEY`, or `SMTP_*`).

Seed the fixed admin account (optional):
```bash
npm run seed:admin
```

Start the backend dev server (`http://localhost:3005`):
```bash
npm run dev
```

### 3. Configure & Run Frontend
Open a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
```
Default `frontend/.env`:
```env
VITE_API_URL=http://localhost:3005
VITE_ADMIN_PATH=/admin
```

Start the frontend dev server (`http://localhost:5173`):
```bash
npm run dev
```

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start development server with `--watch`
- `npm start` — Start production server
- `npm test` — Run test suite (`node --test tests/*.test.js`)
- `npm run seed:admin` — Create or promote the fixed admin user from `ADMIN_EMAIL`
- `npm run seed:catalog` — Seed sample catalog items
- `npm run db:empty` — Clear all collections and uploaded files

### Frontend (`frontend/`)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

---

## API Overview

| Group | Base Endpoint | Access |
| :--- | :--- | :--- |
| Health & Root | `GET /health`, `GET /api` | Public |
| Customer Auth & Profile | `/api/auth/*` (`signup`, `verify`, `login`, `forgot-password`, `reset-password`, `refresh`, `logout`, `me`, `profile`, `avatar`, `password`) | Public / Customer JWT |
| Catalog | `GET /api/categories`, `GET /api/products`, `GET /api/hero-slides`, `GET /api/announcements` | Public |
| Cart | `/api/cart/*` | Customer JWT |
| Orders & Tracking | `GET /api/orders/track/:orderNumber`, `/api/orders/*` | Public (track) / Customer JWT |
| Admin Auth | `/api/admin/auth/*` (`login`, `verify`, `resend-otp`, `logout`, `me`, `profile`, `avatar`, `password`) | Fixed Admin + 2FA OTP / Admin JWT |
| Admin Management | `/api/admin/products`, `/api/admin/categories`, `/api/admin/hero-slides`, `/api/admin/announcements`, `/api/admin/orders`, `/api/admin/users`, `/api/admin/uploads` | Admin JWT |
| Uploaded Media | `GET /uploads/:filename` | Public |

---

## Deployment (Render + Vercel)

- **Backend (Render Web Service)**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Environment Variables: `NODE_ENV=production`, `CLIENT_URL=https://fantaaz.vercel.app`, `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_ADMIN_SECRET`, `BREVO_API_KEY`, `MAIL_FROM`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- **Frontend (Vercel)**
  - Root Directory: `frontend`
  - Environment Variables:
    - `VITE_API_URL` = your Render backend URL (no trailing slash)
    - `VITE_ADMIN_PATH` = your private admin portal path (e.g. `/fantaaz-portal-admin`)
  - Includes `frontend/vercel.json` SPA rewrites so client routes work on page refresh.

---

## Testing

```bash
cd backend
NODE_ENV=test npm test
```
