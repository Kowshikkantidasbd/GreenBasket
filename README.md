# GreenBasket — Smart Grocery Marketplace & Delivery System

## Purpose
GreenBasket connects customers with neighborhood grocery stores through a unified storefront, role-based dashboards (Customer, Store Manager, Admin), real-time order tracking, and an AI-powered grocery shopping assistant.

## Project Structure
- `frontend/src/app/`: App entry (`favicon.ico`, `globals.css`, `layout.tsx`, `page.tsx`) organized cleanly for Vite and future Next.js migration.
- `frontend/src/pages/`: Route-level pages (`HomePage`, `ShopPage`, `ProductDetailsPage`, `CartPage`, `CheckoutPage`, `PaymentResultPage`, `DashboardPage`, `LoginPage`, `RegisterPage`, `WishlistPage`).
- `frontend/src/components/`: Reusable UI (`Navbar`, `Footer`, `ProductCard`, `AiAssistantDrawer`, `ErrorBoundary`, `dashboards/`).
- `frontend/src/context/`: Shared React state (`AuthContext`, `CartContext`, `ToastContext`).
- `frontend/src/lib/`: Shared helpers (`api.ts` for authenticated fetches, `pricing.ts` for totals & validation).
- `backend/`:
  - `server.ts`: All Express API routes with clear section headers.
  - `auth.ts`: CORS allowlist, BetterAuth & Google OAuth, `scrypt` password hashing, JWT HttpOnly cookies, CSRF guard, and RBAC.
  - `db.ts`: Shared data types, seed catalog, local JSON store (`backend/data/greenbasket.json`), and optional MongoDB sync.
  - `services.ts`: ImgBB image uploads, Stripe Checkout, Gemini grocery assistant, and pure analytics/filtering helpers (tested in `analytics.test.ts`).
- `server.ts`: Root runtime entry point launching `backend/server.ts` on port 3000.

## Key Features
- **Public Storefront & Catalog**: 3-slide auto-transitioning hero showcase, featured groceries, active special offers, advanced keyword/category/store/price filtering, and server-backed pagination.
- **Authentication, BetterAuth & RBAC**: BetterAuth (`better-auth`) + optional Google Sign-In, credentialed `cors` origin allowlist, custom JWT + `scrypt`-hashed credentials, HttpOnly `SameSite=None` session cookies, password strength validation, and reload-safe private route protection.
- **Smart Cart & Checkout**: Real-time quantity updates, automatic savings and free-delivery threshold calculation, coupon validation, Cash on Delivery and Stripe payment callbacks (`/payment/success`, `/payment/fail`, `/payment/cancel`).
- **Role-Based Dashboards**:
  - **Customer**: Order KPIs, order cancellation, cart, wishlist, and profile management.
  - **Store Manager**: Store-scoped inventory KPIs, Recharts sales & category charts, product CRUD with ImgBB image uploads, and order fulfillment status workflow.
  - **Admin**: Platform-wide aggregated analytics, manager activation/deactivation, transaction ledger filtering, and coupon management.
- **AI Grocery Shopping Assistant**: Powered server-side by Google Gemini (`@google/genai` Interactions API) for meal planning, weekly shopping lists, unit/quantity guidance, and out-of-stock alternatives grounded in the live store catalog.

## Server Environment Variables
- `GEMINI_API_KEY`: Enables the AI Grocery Assistant.
- `IMGBB_API_KEY`: Enables Store Manager product image uploads (`POST /api/upload`).
- `STRIPE_SECRET_KEY`: Enables Stripe Checkout payments.
- `CLIENT_URL` & `SERVER_URL`: Redirect base URLs for payment callbacks.
- `MONGODB_URI` & `MONGODB_DB_NAME`: Optional MongoDB database persistence.
- `JWT_SECRET`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Optional auth/OAuth overrides.

## Scripts
- `npm run dev` — Start Express + Vite dev server on port 3000.
- `npm run build` — Build frontend bundle (`dist/`).
- `npm run lint` — Type-check the TypeScript frontend.
- `bun test backend/analytics.test.ts` — Run backend analytics unit tests.
