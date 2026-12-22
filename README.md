# GreenBasket — Frontend Client

**Live Preview URL:** https://ais-pre-hpsjwnve7tpgqmfiwzesoi-647036273379.asia-southeast1.run.app

React 19 + Vite + Tailwind CSS v4 frontend for the GreenBasket Smart Grocery Marketplace & Delivery System.

## Architecture Note
This app runs purely on **Vite + React Router v7** (NOT Next.js). `frontend/index.html` mounts `/src/app/page.tsx`, and the `frontend/src/app/` folder simply holds the entry layout (`layout.tsx`), route table (`page.tsx`), global CSS (`globals.css`), and favicon cleanly.

## Key Features
- **Public Storefront**: Seamless auto-crossfading 3-slide hero banner, featured groceries, special offers, partner store profiles with clean top-left back navigation, debounced search, category/store/price filters, and pagination.
- **Product Details**: Balanced quantity/total/wishlist controls, **Add to Cart** & **Buy Now** actions, provenance & storage guidance, verified buyer reviews, and fullscreen photo lightbox.
- **Authentication & Reload-Safe Routes**: Email/password registration (uppercase, lowercase, 6+ chars validation), login redirect preserving target route, Google Sign-In support, and `ProtectedRoute` session restoration on refresh.
- **Cart, Wishlist & Checkout**: Live totals, coupon application, Cash on Delivery & Stripe Checkout, and payment result pages (`/payment/success`, `/payment/fail`, `/payment/cancel`).
- **Role-Based Dashboards**:
  - **Customer**: Order KPIs, cancellation, wishlist, cart, and profile editor.
  - **Store Manager**: Store-scoped inventory KPIs, Recharts charts, product CRUD with ImgBB image upload, and order fulfillment status workflow.
  - **Admin**: Platform-wide KPIs & charts, **Manage Stores & Images** (ImgBB cover/logo upload), manager activation/deactivation, transaction ledger, and coupons.
- **Compact Floating AI Popup**: Bottom-right fast SSE chat assistant grounded in real site data (catalog, stores, coupons, reviews, policies, cart, and signed-in user's own orders), with zero voice clutter and max 1 product suggestion card.
- **Smooth Mobile UX**: 2-column mobile product grids, `content-visibility: auto` lazy sections, zero visible scrollbars while preserving wheel/touch/keyboard scrolling, and custom 404/ErrorBoundary views.

## Environment Variables (`frontend/.env.example`)
- `VITE_API_BASE_URL` — Leave empty when served from the same origin as Express; set to your deployed backend URL when hosted separately (e.g. `https://api.greenbasket.example`).
- Never place private API keys (`GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, `MONGODB_URI`) in frontend env files.

## Key npm Packages
- Runtime: `react`, `react-dom`, `react-router-dom`, `lucide-react`, `motion`, `recharts`
- Dev: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `autoprefixer`, `typescript`, `@types/react`, `@types/react-dom`

## Scripts
```bash
npm run dev       # Run Vite dev server on port 3000
npm run build     # Build production bundle
npm run preview   # Preview production build
npm run lint      # Type-check with tsc
npm test          # Run pricing & validation unit tests
```
