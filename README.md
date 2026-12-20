# Fundora Frontend (formerly CrowdSpark)

![Fundora Preview](/public/CrowdSparkHero.png)

**Fundora** is a full-stack **MERN crowdfunding platform**. This repository contains the frontend built with **React 19**, **Vite 7**, **Redux Toolkit**, **React Router 7**, **Tailwind CSS v3**, and **Socket.IO Client**—connecting creators and community backers with transparent goals, reward tiers, milestone tracking, verified INR payments, and real-time notifications.

- **Live Demo:** [https://crowdspark-frontend-gamma.vercel.app/](https://crowdspark-frontend-gamma.vercel.app/)
- **Backend Repository:** [CrowdSpark Backend Repository](https://github.com/Anirudh-Singh-26/crowdspark-backend)
- **Backend API:** [https://crowdspark-backend.onrender.com](https://crowdspark-backend.onrender.com)

---

## Project Overview

Fundora provides a clean, responsive crowdfunding experience with role-based access control (`backer`, `campaignOwner`, `admin`), live analytics, and persisted notifications.

![Dashboard Preview](/public/CrowdSparkDash.png)

---

## Technology Stack

- **React 19 + Vite 7** — lazy-loaded routes with route-matched loading skeletons
- **Tailwind CSS v3** — responsive utility styling, custom scrollbar, reduced-motion support
- **Redux Toolkit** — authenticated user session and saved-campaign state
- **React Router 7** — history-aware navigation (`PageNav`), URL-synced filters, protected routes
- **Axios** — centralized API instance with cookie credentials and timeout handling
- **Socket.IO Client** — live backing and campaign milestone update alerts
- **Razorpay Checkout** — INR payments verified server-side

---

## Key Features

### Discovery & Campaigns
- **Homepage** with animated live platform counters, Featured Snapshot showcase, Funding Momentum & Leading Cause highlights, Trending Campaigns, Explore by Cause grid, and Impact metrics
- **Explore Directory (`/explore`)** with URL-synced search, curated category filters, 3-way sliding status filter (`All` | `Active` | `Ended`), and sorting
- **Creators Directory (`/creators`) & Public Creator Profiles (`/creator/:id`)** with bio, avatar, live funding stats, and published campaigns
- **Campaign Details (`/campaign/:id`)** with `About` (including structured **Funding Milestones** checklist), `Updates`, and `Discussion` tabs, **Reward Tiers** sidebar, bookmarking, share link, and creator edit shortcut
- **Support Checkout (`/support/:id`)** with full-bleed split layout, dual-segment projected progress bar, optional reward tier selection (with min-amount & sold-out checks), and Razorpay checkout

### Creator & Backer Accounts
- **Authentication (`/login`, `/register`)** with HttpOnly JWT cookies, split edge-to-edge layouts, and optional one-click **Quick Demo Login** shortcuts on `/login`
- **Account Dashboard (`/dashboard`)** with 6-per-page `Load More` pagination for owned campaigns, status badges, contribution history, authenticated PDF receipt downloads, and Backer → Campaign Owner upgrade requests
- **Campaign Builder & Editor (`/create`, `/campaign/:id/edit`)** with image URL or file upload (Cloudinary), live card preview, optional **Reward Tiers** & **Funding Milestones** editor, and delete confirmation modal
- **Profile, Security & Privacy (`/profile`)** with avatar upload, bio editing, password change, **Data Export** (CSV contributions & JSON full account data), and password-confirmed **Self-Service Account Deletion**
- **Saved Campaigns (`/saved`)** and **Notifications (`/notifications`)** with persisted `All` / `Unread` filters, pagination, mark-read, and clear-all controls
- **Analytics (`/analytics`)** scoped to owner or platform-wide for admins, with monthly/category charts and CSV export

### Admin Panel (`/admin`)
- **Overview charts** built with lightweight inline SVG/CSS: Monthly Funding Trend, Campaign Status Donut, Funding by Category, and User Role Mix
- **Universal confirmation modal** for every action across Upgrade Requests, Campaigns (status change / delete), Users (role change / delete), Manual Expiry Sweep, and CSV Export
- **10-minute Admin Step-Up Verification (sudo mode)** prompting for the admin password on the first action and keeping actions unlocked for 10 minutes (`Unlocked · Xm left | Lock`)
- **Search & filter controls** plus a **Transactions** audit table

### UX & Reliability
- Shared **`PageHeader`** emerald gradient band and divider across inner pages
- Shared **`PageNav`** with URL-accurate breadcrumbs and history-aware `Back to {Previous Page}` button
- Shared **`PageSkeleton`** matched to each route during auth check, lazy chunk load, and API fetch
- Global **React Error Boundary** (`ErrorBoundary`) and **Toast Notifications** (`ToastProvider`)
- Footer pages: **About** (`/about`), **How It Works** (`/how-it-works`), **FAQ** (`/faq`), **Trust & Safety** (`/trust-safety`), **Privacy Policy** (`/privacy`), and **Terms of Service** (`/terms`)

---

## Application Routes

| Access | Routes |
|---|---|
| Public | `/`, `/explore`, `/creators`, `/creator/:id`, `/campaign/:id`, `/support/:id`, `/about`, `/how-it-works`, `/faq`, `/trust-safety`, `/privacy`, `/terms`, `/login`, `/register` |
| Authenticated | `/dashboard`, `/profile`, `/saved`, `/notifications` |
| Creator / Admin | `/create`, `/campaign/:id/edit`, `/analytics` |
| Admin Only | `/admin` |

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Anirudh-Singh-26/crowdspark-frontend.git
cd crowdspark-frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

Create a `.env` file in the root directory:

```env
VITE_BACKEND=https://crowdspark-backend.onrender.com
# Optional fallback (backend /create-order also returns keyId)
# VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

### 4. Run Locally or Build

```bash
npm run dev      # Development server at http://localhost:5173
npm run lint     # ESLint check
npm run build    # Production build
npm run preview  # Preview production build
```

---

## Security Reminder

Remove the hardcoded Admin **Quick Demo Login** button in `src/pages/Login.jsx` and rotate account passwords before using this app publicly with real users or live Razorpay funds.

---

## Author

Anirudh Singh Rathore  
[GitHub Profile](https://github.com/Anirudh-Singh-26)

---

## License

MIT © Anirudh Singh Rathore
