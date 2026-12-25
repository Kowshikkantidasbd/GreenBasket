<div align="center">

<a href="https://green-basket-eight-omega.vercel.app">
  <img src="./docs/hero-3d.svg" alt="GreenBasket 3D Smart Grocery Marketplace Showcase" width="100%" />
</a>

<br />
<br />

[![Live App](https://img.shields.io/badge/LIVE%20STOREFRONT-green--basket--eight--omega.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://green-basket-eight-omega.vercel.app)
[![Backend API](https://img.shields.io/badge/BACKEND%20REPO-GreenBasket--API-0284c7?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Kowshikkantidasbd/GreenBasket-API)
[![API Health](https://img.shields.io/badge/API%20STATUS-ONLINE-22c55e?style=for-the-badge&logo=fastapi&logoColor=white)](https://greenbasket-api-xi.vercel.app/api/health)

<br />

![React](https://img.shields.io/badge/React-19-06b6d4?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3b82f6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.3-8b5cf6?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-14b8a6?style=for-the-badge&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React%20Router-v7-f43f5e?style=for-the-badge&logo=reactrouter&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-15-f59e0b?style=for-the-badge&logo=framer&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-3-10b981?style=for-the-badge)

</div>

---

## About GreenBasket

**GreenBasket** is a full-stack **Smart Organic Grocery Marketplace & Delivery Platform** built to connect shoppers with trusted local organic farms, creameries, bakeries, and specialty grocers.

- **For Customers**: Browse fresh groceries across **4 curated partner stores**, filter by category/store/price, read verified buyer reviews, save favorites to a wishlist, use **Direct Buy Now** or the full **Shopping Cart**, apply promo coupons (like `GREEN10`), check out with **Cash on Delivery** or **Stripe Checkout**, receive live bell/toast order updates, and chat with the real-time **GreenBasket AI Concierge**.
- **For Store Managers**: Manage an isolated partner storefront with live order notifications, fulfillment status workflows, product CRUD with ImgBB photo uploads, and interactive Recharts analytics.
- **For Admins**: Monitor platform-wide KPIs and revenue trends, manage stores and partner approvals, inspect transaction ledgers, and publish discount coupons.

---

## 3D Frontend Architecture

<div align="center">
  <img src="./docs/architecture-3d.svg" alt="GreenBasket 3D Frontend Architecture" width="100%" />
</div>

> **Architecture Note:** GreenBasket Frontend runs cleanly on **Vite + React Router v7** (SPA). `index.html` mounts `/src/app/page.tsx`, while `src/app/` organizes `layout.tsx`, the route table (`page.tsx`), global Tailwind v4 styles (`globals.css`), and favicon cleanly.

---

## Tech Stack & Packages Used

Everything powering the GreenBasket frontend (`package.json`):

| Layer | Technology / Package | Version | Purpose in GreenBasket |
| :--- | :--- | :--- | :--- |
| **UI Core** | `react` & `react-dom` | `^19.0.1` | Component tree, hooks, concurrent rendering |
| **Routing** | `react-router-dom` | `^7.18.8` | Client-side navigation, protected role routes & payment callbacks |
| **Build Tool** | `vite` + `@vitejs/plugin-react` | `^8.3.0` | Ultra-fast HMR dev server & optimized production bundle |
| **Styling** | `tailwindcss` + `@tailwindcss/vite` | `^4.3.3` | Utility-first emerald/cream design system & responsive grids |
| **3D / Motion** | `motion` | `^15.0.3` | Smooth hero transitions, drawer reveals & interactive card animations |
| **Analytics** | `recharts` | `^3.11.3` | Interactive Area & Bar sales/KPI charts for Manager & Admin dashboards |
| **Icons** | `lucide-react` | `^0.546.0` | Crisp UI icons across navbar, storefront cards, toast bells & dashboards |
| **Language** | `typescript` | `^7.0.2` | End-to-end static type safety (`tsc --noEmit`) |

---

## Key Features & Modules

<table>
<tr>
<td width="50%" valign="top">

### Storefront & Shopping Experience
- **Hero & Discovery**: Auto-crossfading 3-slide organic harvest banner, featured items, active deals, and store profiles (`HomePage.tsx`, `ShopPage.tsx`)
- **Product Details**: Quantity selector, provenance & storage notes, verified buyer reviews, lightbox zoom, **Add to Cart** & isolated **Direct Buy Now** (`ProductDetailsPage.tsx`)
- **Checkout & Payments**: Live pricing calculations, coupon validation, COD & **Stripe Checkout** integration, plus dedicated success/fail/cancel pages (`CheckoutPage.tsx`, `PaymentResultPage.tsx`)

</td>
<td width="50%" valign="top">

### Smart Auth, AI & Role Portals
- **Auth & OAuth PKCE**: Email/password validation, **Google Sign-In / Register** mode detection, reload-safe session bootstrap (`AuthContext.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`)
- **Live Notification Center**: Real-time bell badge & auto-syncing toast notifications (`NotificationCenter.tsx`, `ToastContext.tsx`)
- **GreenBasket AI Popup**: Floating SSE streaming assistant grounded in live products, coupons, stores & user orders (`AiAssistantDrawer.tsx`)
- **3 Role Dashboards**: `CustomerDashboard.tsx`, `ManagerDashboard.tsx`, `AdminDashboard.tsx`, and `ProfileSection.tsx`

</td>
</tr>
</table>

<details>
<summary><b>Project Structure (Click to expand)</b></summary>

```text
frontend/
├── docs/
│   ├── hero-3d.svg               # 3D isometric README hero showcase
│   └── architecture-3d.svg       # 3D frontend flow diagram
├── src/
│   ├── app/                      # Entry layout, router setup, global CSS & favicon
│   ├── assets/                   # Curated grocery & hero photography
│   ├── components/
│   │   ├── dashboards/           # AdminDashboard, ManagerDashboard, CustomerDashboard, ProfileSection
│   │   ├── AiAssistantDrawer.tsx # Streaming SSE AI concierge drawer
│   │   ├── Navbar.tsx            # Top navigation + cart/bell badges
│   │   ├── NotificationCenter.tsx# Interactive live activity bell popover
│   │   ├── ProductCard.tsx       # Responsive catalog card
│   │   └── ...                   # AuthPromptModal, ErrorBoundary, Footer, PageActionBar, Skeletons
│   ├── context/                  # AuthContext, CartContext, ToastContext
│   ├── lib/                      # API client, pricing calculations & unit tests
│   ├── pages/                    # Home, Shop, ProductDetails, Cart, Checkout, PaymentResult, Wishlist, Auth, Dashboard, 404
│   └── types/                    # Shared TypeScript interfaces
├── index.html
├── package.json
├── vite.config.ts
└── vercel.json                   # SPA fallback + /api/* & /auth/callback proxy rewrites
```

</details>

---

## Local Setup & Commands

### 1. Environment Configuration (`frontend/.env.example`)

Copy `.env.example` to `.env.local`:

```env
# Leave empty when served from the same origin as Express,
# or set to your deployed backend URL (e.g. https://greenbasket-api-xi.vercel.app)
VITE_API_BASE_URL=""
```

> **Security:** Never place private keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, `MONGODB_URI`) inside frontend env files. They live strictly in [GreenBasket-API](https://github.com/Kowshikkantidasbd/GreenBasket-API).

### 2. Install & Run

```bash
npm install
npm run dev       # Start Vite dev server on port 3000
npm run lint      # Run TypeScript check (tsc -p tsconfig.json --noEmit)
npm run build     # Build production bundle
npm run preview   # Preview production build on port 3000
npm test          # Run pricing & validation tests
```

---

<div align="center">

**Built for GreenBasket** • Live Frontend: [`green-basket-eight-omega.vercel.app`](https://green-basket-eight-omega.vercel.app) • Backend API: [`GreenBasket-API`](https://github.com/Kowshikkantidasbd/GreenBasket-API)

</div>
