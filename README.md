# Seven Sunday Ethiopia — Corporate & E-Commerce Web Application

Official platform for **Seven Sunday Manufacturing & Trading PLC** (*"The Home of Quality Product"* — *"Build an Business with seven Sunday"*).

## Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, PWA (`manifest.webmanifest` + `sw.js`)
- **Backend**: Node.js + Express (`server.ts`) with normalized JSON persistence (`storage/sevensunday.db.json`)
- **Email Transport**: Nodemailer (`server/emailService.ts`) with graceful log fallback when SMTP is not configured
- **Security**: `crypto.scrypt` password hashing, HMAC-signed HTTP-only session cookies, server-authoritative order price verification, path-traversal checks on image uploads, rate limiting on auth/order/contact endpoints

## Product Catalog Coverage (8 Categories × 8 Listings = 64 Products)
1. **ምንጣፍ** (`ምንጣፍ`, `120 x 180`, `29,000 birr`)
2. **መስገጃ** (`መስገጃ`, `120 x 180`, `29,000 birr`)
3. **አልሙኒየም ሺት** (`አልሙኒየም ሺት`, `120 x 180`, `29,000 birr`)
4. **ፍራሽ — Mattresses** (`ፍራሽ`, `120 x 180`, `29,000 birr`)
5. **ሳውንድ ፕሩፍ — Soundproof** (`ሳውንድ ፕሩፍ / Soundproof`, `120 x 180`, `9,000 birr`)
6. **የስቲዲዮ ማትሪልያ — Studio Material** (`የስቲዲዮ ማትሪልያ / Studio Material`, `200 x 200`, `18,000 birr`)
7. **ትራስ — Tirase** (8 items, `"Contact for Price"`, admin-editable)
8. **ኮንፈርት ብርድልብስ — Konferete berede lebese** (8 items, `"Contact for Price"`, admin-editable)

## Local Setup & Commands
1. Copy `.env.example` values into `.env` (configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, and `SESSION_SECRET`; optionally `GEMINI_API_KEY` for AI-assisted Help Center replies).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server (port 3000):
   ```bash
   npm run dev
   ```
4. Type-check and build production bundle:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Seeded Demo Accounts (Change in Production)
- **Admin**: `admin@sevensunday.et` / `Admin@SevenSunday2026`
- **Customer**: `customer@sevensunday.et` / `Customer@SevenSunday2026`

## PostgreSQL / External SQL Migration Notes
All data entities in `server/storage.ts` (`categories`, `products`, `orders`, `users`, `passwordResets`, `blogPosts`, `staff`, `faqs`, `videos`, `subscribers`, `contacts`, `emailLogs`, `auditLogs`, `settings`) follow normalized primary/foreign-key structures and can be mapped directly to PostgreSQL tables via Drizzle ORM or Prisma with zero API contract changes.
