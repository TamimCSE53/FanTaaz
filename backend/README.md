# Wasir Express Backend

Express + MongoDB REST API for Wasir Express.

## Setup

1. Copy `.env.example` to `.env` and fill in `MONGO_URI`, JWT secrets, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and SMTP settings.
2. Install dependencies: `npm ci`
3. Seed the fixed admin user: `npm run seed:admin`
4. Start the server: `npm run dev` (development) or `npm start` (production)
5. Run tests: `NODE_ENV=test npm test`
