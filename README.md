<div align="center">

<a href="https://green-basket-eight-omega.vercel.app">
  <img src="./docs/hero-3d.svg" alt="GreenBasket 3D Holographic Marketplace Showcase" width="100%" />
</a>

<br />

[![Live App](https://img.shields.io/badge/LIVE%20STOREFRONT-green--basket--eight--omega.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://green-basket-eight-omega.vercel.app)
[![Backend API](https://img.shields.io/badge/BACKEND%20REPO-GreenBasket--API-0284c7?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Kowshikkantidasbd/GreenBasket-API)
[![API Health](https://img.shields.io/badge/API%20HEALTH-200%20OK-22c55e?style=for-the-badge&logo=fastapi&logoColor=white)](https://greenbasket-api-xi.vercel.app/api/health)

<br />

![React](https://img.shields.io/badge/React-19-06b6d4?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3b82f6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-8b5cf6?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-14b8a6?style=for-the-badge&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React%20Router-v7-f43f5e?style=for-the-badge&logo=reactrouter&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-15-f59e0b?style=for-the-badge&logo=framer&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3-10b981?style=for-the-badge)

<br />

[About](#about-greenbasket) • [3D Features](#-3d-feature-showcase) • [3D Architecture](#-3d-frontend-architecture) • [Tech Stack](#-tech-stack--packages-used) • [Quick Start](#-local-setup--commands)

</div>

---

## About GreenBasket

**GreenBasket** is a full-stack **Smart Organic Grocery Marketplace & Delivery Platform** connecting shoppers directly with local organic farms, creameries, bakeries, and artisan neighborhood grocers.

| Highlight | What It Delivers |
| :---: | :--- |
| **4 Partner Stores** | Curated organic produce, pasture-raised dairy, bakery loaves & specialty pantry catalogs |
| **Direct Buy Now + Cart** | Isolated `mode=buynow` single-item fast checkout alongside a full multi-store shopping cart |
| **3 Role Portals** | Dedicated **Customer**, **Store Manager** (store-isolated CRUD), and **Admin** dashboards |
| **AI Grocery Concierge** | Real-time SSE floating assistant grounded in live catalog prices, coupons, stores & user orders |
| **Live Order Alerts** | Auto-syncing notification bell (`NotificationCenter`) & animated toast banners every poll cycle |

---

## 3D Feature Showcase

<div align="center">
  <img src="./docs/features-3d.svg" alt="GreenBasket 3D Feature Matrix" width="100%" />
</div>

---

## 3D Frontend Architecture

<div align="center">
  <img src="./docs/architecture-3d.svg" alt="GreenBasket 3D Frontend Architecture" width="100%" />
</div>

> **Architecture Note:** GreenBasket Frontend runs purely on **Vite 8 + React Router v7** (SPA). `index.html` mounts `/src/app/page.tsx`, while `src/app/` organizes `layout.tsx`, the route table (`page.tsx`), global Tailwind CSS v4 styles (`globals.css`), and favicon cleanly. Production requests to `/api/*` and `/auth/callback` proxy seamlessly via `vercel.json` to [`greenbasket-api-xi.vercel.app`](https://greenbasket-api-xi.vercel.app).

---

## Tech Stack & Packages Used

Everything powering the GreenBasket frontend (`package.json`):

| Layer | Technology / Package | Version | Where & Why It Is Used |
| :--- | :--- | :--- | :--- |
| **UI Runtime** | `react` & `react-dom` | `^19.0.1` | Core UI components, hooks & concurrent DOM rendering |
| **Client Routing** | `react-router-dom` | `^7.18.8` | 12 SPA pages, protected role dashboards & payment callback routes |
| **Build & Dev** | `vite` + `@vitejs/plugin-react` | `^8.3.0` | Instant HMR dev server & chunked production asset bundling |
| **Styling Engine** | `tailwindcss` + `@tailwindcss/vite` | `^4.3.3` | Responsive grids, emerald/gold visual theme & utility styling |
| **Animations** | `motion` | `^15.0.3` | Card depth transitions, drawer motion & micro-interactions |
| **Data Charts** | `recharts` | `^3.11.3` | Responsive Area & Bar sales analytics inside Manager & Admin portals |
| **Vector Icons** | `lucide-react` | `^0.546.0` | UI icons across navbar, bell alerts, checkout, cards & forms |
| **Type Safety** | `typescript` | `^7.0.2` | End-to-end static type checking (`tsc -p tsconfig.json --noEmit`) |

---

<details>
<summary><b>Complete File & Folder Map (Click to expand)</b></summary>

```text
frontend/
├── docs/
│   ├── hero-3d.svg               # 3D holographic README hero banner
│   ├── features-3d.svg           # 3D isometric feature bento matrix
│   ├── architecture-3d.svg       # 3D frontend dataflow diagram
│   └── footer-3d.svg             # 3D horizon wave footer banner
├── src/
│   ├── app/                      # Root layout, router entry, globals.css & favicon
│   ├── assets/                   # Curated grocery & store photography
│   ├── components/
│   │   ├── dashboards/           # AdminDashboard, ManagerDashboard, CustomerDashboard, ProfileSection
│   │   ├── AiAssistantDrawer.tsx # Streaming SSE AI concierge popup
│   │   ├── Navbar.tsx            # Top navigation + cart & notification badges
│   │   ├── NotificationCenter.tsx# Real-time activity bell popover
│   │   ├── ProductCard.tsx       # Responsive store item card
│   │   └── ...                   # AuthPromptModal, ErrorBoundary, Footer, PageActionBar, LoadingSkeletons
│   ├── context/                  # AuthContext, CartContext, ToastContext
│   ├── lib/                      # API client (api.ts), pricing helpers & pricing.test.ts
│   ├── pages/                    # Home, Shop, ProductDetails, Cart, Checkout, PaymentResult, Wishlist, Auth, Dashboard, 404
│   └── types/                    # Shared TypeScript interfaces
├── index.html
├── package.json
├── vite.config.ts
└── vercel.json                   # SPA rewrite + /api/* & /auth/callback proxy rules
```

</details>

---

## Local Setup & Commands

### 1. Environment Variables (`frontend/.env.example`)

Copy `.env.example` to `.env.local`:

```env
# Leave empty when served from the same origin as Express,
# or set to your deployed API URL (e.g. https://greenbasket-api-xi.vercel.app)
VITE_API_BASE_URL=""
```

> **Security:** Keep all private keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, `MONGODB_URI`) strictly server-side in [GreenBasket-API](https://github.com/Kowshikkantidasbd/GreenBasket-API).

### 2. Install, Verify & Run

```bash
npm install
npm run dev       # Start Vite dev server on port 3000
npm run lint      # Type-check with TypeScript (tsc -p tsconfig.json --noEmit)
npm run build     # Build optimized production bundle
npm run preview   # Preview production build on port 3000
npm test          # Run pricing & validation unit tests
```

---

<div align="center">

<a href="https://green-basket-eight-omega.vercel.app">
  <img src="./docs/footer-3d.svg" alt="GreenBasket 3D Horizon Banner" width="100%" />
</a>

</div>
