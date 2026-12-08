# FreelanceHub — Modern Freelance Business & Project Management Platform

> An executive-grade freelance management and operations suite designed for independent contractors, consultants, and boutique agencies.

[![Next.js](https://img.shields.io/badge/Next.js-16.4-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_%26_Mongoose_9-green?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
<!-- [![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Components-black?style=for-the-badge)](https://ui.shadcn.com/) -->
<!-- [![Zod](https://img.shields.io/badge/Zod-Validation-3068b7?style=for-the-badge)](https://zod.dev/) -->
[![Vercel](https://img.shields.io/badge/Vercel-Deployment-black?style=for-the-badge&logo=vercel)](https://vercel.com/)

---

## 🌐 Live Demo

- **Live Application**: [https://freelance-hub-vert.vercel.app](https://freelance-hub-vert.vercel.app)
- **Demo Account**: `demo@example.com` / `Demo@1234` (Pre-seeded with realistic agencies, contracts, deliverables, tasks, and payments)

---

## 🎯 Problem Statement & Target Audience

### Problem Statement
Freelancers, independent consultants, and boutique agencies frequently juggle scattered spreadsheets, chat threads, and disparate tools to track clients, deliverables, deadlines, and project invoices. This fragmentation causes missed project milestones, lost deliverable revisions, client misunderstandings, and uncollected revenue. **FreelanceHub** eliminates spreadsheet sprawl and disconnected tools by centralizing client CRM, contract workspaces, Kanban task management, link-only deliverable reviews with audit trails, and strict financial balance tracking into a single, cohesive source of truth.

### Who It Is For
- **Independent Contractors & Technical Freelancers**: Software engineers, UI/UX designers, copywriters, and marketers managing multiple concurrent client contracts.
- **Solo Consultants & Advisors**: Professionals needing clear project phase tracking, revision sign-offs, and structured financial accounting.
- **Boutique Agencies**: Small creative or engineering teams requiring multi-client visibility, deliverable review histories, and aggregate financial cash-flow analytics.

---

## ✨ Features by Module

### 🔐 Authentication & Multi-User Isolation
- **Email & Password Auth**: Secure account registration (`/signup`) and login (`/login`) with `bcryptjs` password hashing.
- **Stateless JWT Sessions**: Signed HS256 JWT tokens (`jose`, 7-day expiry) stored in `httpOnly`, `sameSite=lax` cookies.
- **Route Protection (`src/proxy.js`)**: Automatically redirects unauthenticated visitors to `/login`, blocks protected `/api/*` endpoints with `401 Unauthorized`, and redirects logged-in users away from `/login` and `/signup`.
- **Per-User Data Isolation**: Every Client, Project, Task, Deliverable, Payment, Activity, and Comment is scoped by owner `user` ObjectId; cross-user resource lookups return `404`.

### 👥 Clients (CRM)
- **Directory & Quick Search**: Paginated directory with real-time name, company, and email filtering.
- **Comprehensive Profiles**: View client contact details, address, website, notes, and full contract history.
- **Financial Rollups**: Instant rollups for total projects, total contract value, total amount paid, and outstanding balances.
- **Safe Cascade Deletion**: Deleting a client safely cascades and cleans up all related projects, tasks, deliverables, payments, activity logs, and discussion comments with confirmation dialog safeguards.

### 📁 Projects (Workspaces)
- **Centralized Project Directory**: Filter projects by status (`Planning`, `In Progress`, `On Hold`, `Completed`, `Cancelled`) and priority (`Low`, `Medium`, `High`, `Urgent`).
- **Comprehensive Workspace (`/projects/[id]`)**: Multi-tab interface organizing project data into:
  - **Overview**: Key metadata, timeline progress bar, budget vs. agreed amount, client summary, dynamic activity timeline, and comments.
  - **Tasks**: Interactive Kanban board.
  - **Deliverables**: Deliverable card grid with status badges and links.
  - **Payments**: Project financial ledger and balance summaries.
- **Financial Summaries**: Automatic calculation of total agreed amount, total receipts, outstanding receivables, and settlement state (`Unpaid`, `Partially Paid`, `Fully Paid`).

### ✅ Tasks & Milestones
- **Interactive Kanban Board**: 3-column drag/click workflow (*To Do*, *In Progress*, *Completed*).
- **Task Types & Milestones**: Distinguish routine development tasks from major project checkpoints (*Milestones*).
- **Automated Progress Calculation**: Parent project progress percentage updates in real-time based on task completion.
- **Completion Timestamping**: Automatically records `completedAt` timestamp on transition to `Completed`, and clears it if reopened.
- **Overdue Indicators & Deadline Validation**: Rejects tasks scheduled before the project start date; flags overdue tasks in UI.
- **Cross-Project Tasks Directory (`/tasks`)**: Global task list with filters for *All*, *Upcoming (due in next 7 days)*, and *Overdue*.

### 📦 Deliverables
- **Link-Only Submissions**: Clean integration for external links (Google Drive, Figma, GitHub, Notion, Loom) with URL validation and zero file storage overhead.
- **Lifecycle Statuses**: Clear status progression (`Pending`, `Submitted`, `Approved`, `Revision Required`).
- **Submission Date Auto-fill**: Automatically sets `submissionDate` to today upon first transition to `Submitted`.
- **Immutable Revision History**: Every status transition appends a permanent history record with the old/new status, client feedback note, and timestamp.

### 💳 Payments & Financial Tracking
- **Project & Global Ledgers**: Track advance retainers, milestone payments, final settlements, and miscellaneous adjustments.
- **Strict Overpayment Prevention**: Backend validation rejects any payment that would cause `totalPaid` to exceed the project's `agreedAmount` with HTTP 400.
- **Payment Methods & Dates**: Records transaction date (future dates disallowed), payment method (NEFT, UPI, Bank Transfer, RTGS), and reference notes.
- **Auto-Derived Client Reference**: Client ID is automatically denormalized from the parent project for fast cross-entity aggregation without N+1 queries.

### 📊 Executive Analytics Dashboard (`/`)
- **KPI Stat Cards**: Total Lifetime Earnings, Total Outstanding Receivables, Active Projects Count, and Overdue Tasks Count.
- **Project Status Distribution**: Interactive **Recharts** donut chart displaying all 5 project statuses with a custom legend.
- **Monthly Revenue Chart**: Interactive **Recharts** bar chart showing rolling 6-month earnings formatted in Indian Rupee (**INR ₹**).
- **Upcoming Deadlines**: Top 5 nearest deliverables, tasks, and project milestones due in the next 14 days with urgent highlights.
- **Recent Transactions Ledger**: Quick snapshot of the last 5 payment transactions across all clients.

### 📈 Reports & CSV Export (`/reports`)
- **Multi-Filter Aggregation**: Filter by Client, Project Status, and Date Range (start date or deadline).
- **Executive Summary Cards**: Real-time totals for filtered projects count, total budget, total agreed amount, total paid, and total outstanding.
- **Pinned Totals Footer**: Responsive table with a pinned footer displaying grand totals.
- **Streaming CSV Export**: Built-in CSV generation and download (`reports-YYYY-MM-DD.csv`) with RFC-4180 compliant cell escaping.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | **Next.js 16 (App Router)** | Full-stack architecture, React Server Components, dynamic Route Handlers |
| **Database** | **MongoDB Atlas** | Scalable NoSQL cloud document database |
| **ODM** | **Mongoose 9** | Schema modeling, validation, global connection caching for serverless runtimes |
| **Styling** | **Tailwind CSS v4** | Modern, performance-focused utility-first CSS |
| **Component Library** | **shadcn/ui & Radix UI** | Accessible, headless, fully customizable UI primitives |
| **Data Visualization** | **Recharts 3** | Responsive SVG charts (Donut status breakdown, Monthly revenue bars) |
| **Schema Validation** | **Zod 4** | Strict server and client-side request validation schemas |
| **Authentication** | **bcryptjs & jose** | Password hashing and HS256 JWT session cookies (`httpOnly`) |
| **Date & Currency** | **date-fns** & `Intl.NumberFormat` | ISO date manipulation, relative timestamps, and Indian Rupee (₹) formatting |
| **Toasts** | **Sonner** | Non-blocking, responsive toast notifications |
| **Deployment** | **Vercel** | Serverless hosting with Edge network routing and CI/CD automation |

---

## 📁 Folder Structure

```text
freelance-hub/
├── public/                 # Static assets (favicons, icons)
├── scripts/
│   ├── seed.js             # Standalone database seed script (4 clients, 8 projects)
│   └── smoke-test.js       # Automated end-to-end API test suite (13 validation steps)
├── src/
│   ├── app/
│   │   ├── (dashboard)/    # Dashboard layout & pages
│   │   │   ├── clients/    # Client directory and profile views
│   │   │   ├── payments/   # Global payment ledger
│   │   │   ├── projects/   # Project list and multi-tab workspace
│   │   │   ├── reports/    # Financial reports & CSV export
│   │   │   ├── tasks/      # Cross-project Kanban & task list
│   │   │   ├── layout.tsx  # Dashboard layout with responsive sidebar & mobile drawer
│   │   │   └── page.tsx    # Executive analytics dashboard
│   │   ├── api/            # Route Handlers (All force-dynamic server routes)
│   │   │   ├── auth/       # Auth endpoints (signup, login, logout, me)
│   │   │   ├── clients/    # Client CRUD & cascade delete
│   │   │   ├── dashboard/  # Dashboard aggregation pipelines
│   │   │   ├── deliverables/# Deliverable status mutations & revision history
│   │   │   ├── health/     # Database connection check
│   │   │   ├── payments/   # Payment ledger & overpayment prevention
│   │   │   ├── projects/   # Projects & project-scoped subroutes (tasks, payments, deliverables, comments)
│   │   │   ├── reports/    # Financial report aggregation & CSV download
│   │   │   └── tasks/      # Task status mutations & progress recalculation
│   │   ├── globals.css     # Tailwind CSS tokens
│   │   ├── layout.tsx      # Root HTML shell
│   │   ├── login/          # Sign-in page
│   │   └── signup/         # Account registration page
│   ├── components/
│   │   ├── clients/        # Client modals, forms, and deletion dialogs
│   │   ├── dashboard/      # Status donut chart & monthly revenue bar chart
│   │   ├── deliverables/   # Deliverable cards, link forms, and history timeline
│   │   ├── layout/         # Sidebar, mobile navigation, and top bar
│   │   ├── payments/       # Payment dialogs and transaction tables
│   │   ├── projects/       # Project dialogs, Activity Feed, and Comments
│   │   ├── tasks/          # Kanban columns, task cards, and task dialogs
│   │   └── ui/             # shadcn/ui primitives (Button, Card, Dialog, Table, etc.)
│   ├── lib/
│   │   ├── activity.js     # Asynchronous project activity logger
│   │   ├── api.js          # API envelope helpers, ObjectId validators, and error handler
│   │   ├── auth.js         # Session cookie & getCurrentUser(request) helper
│   │   ├── db.js           # Serverless Mongoose connection manager with global caching
│   │   ├── jwt.js          # Edge/Proxy-safe HS256 JWT signing & verification
│   │   ├── projectStats.js # Reusable progress recalculation & financial settlement logic
│   │   └── utils.ts        # Currency formatting and class name merger
│   ├── models/             # Mongoose schemas (User, Client, Project, Task, Deliverable, Payment, Activity, Comment)
│   ├── validators/         # Zod schemas for input validation
│   └── proxy.js            # Next.js 16 route protection proxy (JWT auth guard)
├── .env.example            # Environment variable template
├── .env.local              # Local secrets (never committed to git)
├── .gitignore              # Git ignore rules (.env*, node_modules, .next)
├── package.json            # Scripts and dependencies
└── tsconfig.json           # TypeScript configuration
```

---

## 🗄️ Database Schema & Relationships

### Entity Relationships

```
User (1) ────────────< Client (N) ──< Project (N)
  │                                       │
  ├───────────────────────────────────────┼──< Task (N)
  ├───────────────────────────────────────┼──< Deliverable (N)
  ├───────────────────────────────────────┼──< Payment (N)
  ├───────────────────────────────────────┼──< Activity (N)
  └───────────────────────────────────────┴──< Comment (N)

Client (1) ──────────< Payment (N)  [Denormalized client reference on Payment]
```

- **User $\rightarrow$ All Resources (1-to-N)**: Every Client, Project, Task, Deliverable, and Payment stores a `user` ObjectId reference. API routes filter strictly by `getCurrentUser(request)`.
- **Client $\rightarrow$ Project (1-to-N)**: A client owns multiple projects. Deleting a client cascades down and deletes all associated projects.
- **Project $\rightarrow$ Task (1-to-N)**: Each project has many tasks/milestones. Progress of the project is derived from completed tasks.
- **Project $\rightarrow$ Deliverable (1-to-N)**: Deliverables contain external asset links and audit logs for review cycles.
- **Project $\rightarrow$ Payment (1-to-N)**: Payments settle project contracts; sum of payments cannot exceed project `agreedAmount`.
- **Client $\rightarrow$ Payment (1-to-N)**: Payments store the client ID directly to allow fast cross-project revenue aggregations.

---

### Model Schemas

#### 0. User Model (`User.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique user identifier |
| `name` | `String` | Required, Trimmed | Display name shown in sidebar |
| `email` | `String` | Required, Unique, Lowercase | Account login email |
| `passwordHash` | `String` | Required, `select: false` | bcryptjs hash (never returned in API responses) |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

#### 1. Client Model (`Client.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique client identifier |
| `user` | `ObjectId` | Required, Ref `User` | Owning user identifier |
| `name` | `String` | Required, Trimmed | Full contact name |
| `email` | `String` | Required, Unique per user | Primary contact email address |
| `phone` | `String` | Optional, Trimmed | Phone or WhatsApp number |
| `companyName` | `String` | Optional, Trimmed | Company or organization name |
| `contactDetails` | `Object` | Optional (`address`, `website`) | Structured address & website URL |
| `notes` | `String` | Optional | Internal relationship notes |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

#### 2. Project Model (`Project.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique project identifier |
| `client` | `ObjectId` | Required, Ref `Client` | Parent client identifier |
| `title` | `String` | Required, Trimmed | Project name / contract title |
| `description` | `String` | Optional | Scope of work overview |
| `budget` | `Number` | Min: 0, Default: 0 | Initial client budget |
| `agreedAmount` | `Number` | Min: 0, Required | Final agreed contract fee |
| `startDate` | `Date` | Optional | Project start date |
| `deadline` | `Date` | Optional | Project delivery deadline |
| `status` | `String` | Enum, Default: `Planning` | `Planning`, `In Progress`, `On Hold`, `Completed`, `Cancelled` |
| `priority` | `String` | Enum, Default: `Medium` | `Low`, `Medium`, `High`, `Urgent` |
| `progress` | `Number` | Min: 0, Max: 100, Default: 0 | Auto-calculated completion percentage |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

#### 3. Task Model (`Task.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique task identifier |
| `project` | `ObjectId` | Required, Ref `Project` | Parent project identifier |
| `title` | `String` | Required, Trimmed | Task title / milestone name |
| `description` | `String` | Optional | Detailed instructions |
| `type` | `String` | Enum, Default: `Task` | `Task` or `Milestone` |
| `priority` | `String` | Enum, Default: `Medium` | `Low`, `Medium`, `High`, `Urgent` |
| `status` | `String` | Enum, Default: `To Do` | `To Do`, `In Progress`, `Completed` |
| `deadline` | `Date` | Must be $\ge$ project start date | Due date |
| `completedAt` | `Date` | Auto-set on `Completed` | Timestamp when marked completed |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

#### 4. Deliverable Model (`Deliverable.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique deliverable identifier |
| `project` | `ObjectId` | Required, Ref `Project` | Parent project identifier |
| `title` | `String` | Required, Trimmed | Deliverable name |
| `description` | `String` | Optional | Deliverable specifications |
| `submissionDate` | `Date` | Auto-set on `Submitted` | Date asset was handed off |
| `links` | `Array` | Max 10 valid HTTP/HTTPS URLs | `[{ label, url }]` (Figma, GitHub, Drive) |
| `status` | `String` | Enum, Default: `Pending` | `Pending`, `Submitted`, `Approved`, `Revision Required` |
| `history` | `Array` | Ordered revision trail | `[{ status, note, changedAt }]` |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

#### 5. Payment Model (`Payment.js`)
| Field | Type | Rules | Description |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Unique payment transaction identifier |
| `project` | `ObjectId` | Required, Ref `Project` | Associated project identifier |
| `client` | `ObjectId` | Required, Ref `Client` | Denormalized parent client identifier |
| `amount` | `Number` | Min: 0.01, Cannot exceed balance | Amount received |
| `date` | `Date` | Cannot be in future | Transaction date |
| `type` | `String` | Enum, Default: `Milestone` | `Advance`, `Milestone`, `Final`, `Other` |
| `method` | `String` | Enum, Default: `Bank Transfer` | `Bank Transfer`, `UPI`, `NEFT`, `RTGS`, `Other` |
| `note` | `String` | Optional | Transaction notes / reference IDs |
| `createdAt` / `updatedAt` | `Date` | Managed by Mongoose | Timestamps |

---

## ⚙️ Key Business Logic

### 1. Project Progress Auto-Calculation
- Computed in `src/lib/projectStats.js` via `recalculateProjectProgress(projectId)`:
  $$\text{Progress} = \begin{cases} 0\% & \text{if totalTasks} = 0 \\ \text{round}\left(\frac{\text{completedTasks}}{\text{totalTasks}} \times 100\right) & \text{if totalTasks} > 0 \end{cases}$$
- Triggered automatically on every task creation, update, and deletion.
- Automatically maintains `completedAt = new Date()` when moving a task to `Completed`, and clears it (`null`) if reverted to `To Do` or `In Progress`.

### 2. Payment Overpay Validation
- Computed in `src/lib/projectStats.js` via `getProjectFinancials(projectId)`:
  $$\text{Outstanding} = \max(0, \text{agreedAmount} - \text{totalPaid})$$
  $$\text{Payment Status} = \begin{cases} \text{Unpaid} & \text{if totalPaid} = 0 \\ \text{Partially Paid} & \text{if } 0 < \text{totalPaid} < \text{agreedAmount} \\ \text{Fully Paid} & \text{if totalPaid} \ge \text{agreedAmount} \end{cases}$$
- On `POST /api/projects/[id]/payments` and `PUT /api/payments/[paymentId]`, the backend validates:
  $$\text{totalPaidOther} + \text{newAmount} \le \text{agreedAmount}$$
  If the sum exceeds `agreedAmount`, the request is rejected with `HTTP 400 Bad Request` and a helpful message:
  `"Payment exceeds outstanding amount of ₹X"`.

### 3. Cascading Deletion
- Deleting a client (`DELETE /api/clients/[id]`) automatically deletes all child projects.
- Deleting a project (`DELETE /api/projects/[id]`) automatically cleans up all associated tasks, deliverables, payments, activity records, and discussion comments.
- All cascaded deletions execute via robust multi-collection queries, ensuring no orphan records remain in the database.

### 4. Mongoose Connection Caching (Serverless Pattern)
- Implemented in `src/lib/db.js` using `globalThis.mongoose` singleton cache:
  ```javascript
  let cached = globalThis.mongoose;
  if (!cached) {
    cached = globalThis.mongoose = { conn: null, promise: null };
  }
  ```
- Reuses active MongoDB connections and in-flight promises across Vercel serverless function warm re-invocations.
- Enforces strict environment checks (throws `"Please define the MONGODB_URI environment variable"` if missing) and applies `bufferCommands: false, serverSelectionTimeoutMS: 10000` to prevent request hangs.

---

## 🔌 API Endpoints Table

All API endpoints return consistent JSON envelopes (`{ success: true, data }` or `{ success: false, message, details }`) and validate ObjectIds:

| Method | Endpoint | Description | Status Codes |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/signup` | Register user account (`bcryptjs` hash), set `httpOnly` JWT cookie | `201`, `400`, `409`, `500` |
| **POST** | `/api/auth/login` | Verify credentials, sign 7d HS256 JWT (`jose`), set cookie | `200`, `400`, `401`, `500` |
| **POST** | `/api/auth/logout` | Clear authentication `"token"` cookie | `200`, `500` |
| **GET** | `/api/auth/me` | Return currently authenticated user profile (no `passwordHash`) | `200`, `401`, `500` |
| **GET** | `/api/dashboard` | Aggregated dashboard KPIs, status distribution, 6-month earnings, deadlines | `200`, `401`, `500` |
| **GET** | `/api/clients` | List clients with search (`?search=`) and pagination (`?page=`, `?limit=`) | `200`, `500` |
| **POST** | `/api/clients` | Create a new client (Zod validated, unique email check) | `201`, `400`, `409`, `500` |
| **GET** | `/api/clients/[id]` | Fetch client details with projects, payments, and financial totals | `200`, `400`, `404`, `500` |
| **PUT** | `/api/clients/[id]` | Update client details | `200`, `400`, `404`, `409`, `500` |
| **DELETE** | `/api/clients/[id]` | Cascade delete client and all linked projects, tasks, deliverables, payments | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects` | List projects with payment metrics, search, client, and status filters | `200`, `400`, `500` |
| **POST** | `/api/projects` | Create a new project linked to a valid client | `201`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]` | Fetch project details, task summary, and financial settlement stats | `200`, `400`, `404`, `500` |
| **PUT** | `/api/projects/[id]` | Update project details, budget, agreed amount, timeline, or status | `200`, `400`, `404`, `500` |
| **DELETE** | `/api/projects/[id]` | Cascade delete project and associated tasks, deliverables, and payments | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]/tasks` | Get all tasks and milestones for a project | `200`, `400`, `404`, `500` |
| **POST** | `/api/projects/[id]/tasks` | Create task/milestone and auto-recalculate project progress | `201`, `400`, `404`, `500` |
| **GET** | `/api/tasks` | Global tasks directory with query filters (`?filter=all\|upcoming\|overdue`) | `200`, `400`, `500` |
| **GET** | `/api/tasks/[taskId]` | Fetch a single task by ID | `200`, `400`, `404`, `500` |
| **PUT** | `/api/tasks/[taskId]` | Update task status, maintain `completedAt`, and recalculate progress | `200`, `400`, `404`, `500` |
| **DELETE** | `/api/tasks/[taskId]` | Delete task and recalculate parent project progress | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]/deliverables` | List project deliverables with links and status history | `200`, `400`, `404`, `500` |
| **POST** | `/api/projects/[id]/deliverables` | Create deliverable with external URLs and initial history note | `201`, `400`, `404`, `500` |
| **GET** | `/api/deliverables/[deliverableId]` | Fetch a single deliverable by ID | `200`, `400`, `404`, `500` |
| **PUT** | `/api/deliverables/[deliverableId]` | Transition deliverable status, append to history, and update links | `200`, `400`, `404`, `500` |
| **DELETE** | `/api/deliverables/[deliverableId]` | Delete deliverable record | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]/payments` | List project payments sorted by date descending | `200`, `400`, `404`, `500` |
| **POST** | `/api/projects/[id]/payments` | Record payment with strict overpayment rejection validation | `201`, `400`, `404`, `500` |
| **GET** | `/api/payments` | Global payment ledger with client, project, and date filters | `200`, `400`, `500` |
| **GET** | `/api/payments/[paymentId]` | Fetch a single payment record by ID | `200`, `400`, `404`, `500` |
| **PUT** | `/api/payments/[paymentId]` | Update payment amount with balance overage checks | `200`, `400`, `404`, `500` |
| **DELETE** | `/api/payments/[paymentId]` | Delete payment and refresh project financials | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]/activities` | Activity feed of project events (creation, edits, payments) | `200`, `400`, `404`, `500` |
| **GET** | `/api/projects/[id]/comments` | Fetch project discussion comments | `200`, `400`, `404`, `500` |
| **POST** | `/api/projects/[id]/comments` | Add a comment to a project and log activity | `201`, `400`, `404`, `500` |
| **GET** | `/api/reports` | Aggregated report querying projects, clients, and payments | `200`, `400`, `500` |
| **GET** | `/api/reports/export` | Download filtered report as a structured `.csv` file | `200`, `400`, `500` |
| **GET** | `/api/health` | Health check endpoint returning database connectivity status | `200`, `500` |

---

## 🔐 Environment Variables

| Variable | Type | Description | Required | Example |
| :--- | :--- | :--- | :--- | :--- |
| `MONGODB_URI` | `string` | MongoDB connection URI (local instance or MongoDB Atlas cluster) | **Yes** | `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/freelancehub?retryWrites=true&w=majority` |
| `AUTH_SECRET` | `string` | Secret key used to sign/verify HS256 session JWT tokens | **Yes** | `your-32-char-random-secret-key` |

See [`.env.example`](./.env.example) for a clean reference template.

> [!IMPORTANT]
> Never commit `.env.local` or any production secrets to version control. Both root and application `.gitignore` files strictly ignore all `.env*` files except `.env.example`.

---

## 💻 Local Setup & Installation

### 1. Prerequisites
- **Node.js**: `v20.x` or later (tested on Node `v25.2`)
- **MongoDB**: A running local MongoDB instance (`mongodb://localhost:27017`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- **Git**

### 2. Clone the Repository
```bash
git clone https://github.com/pateldrup/worksphere.git
cd worksphere/freelance-hub
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Copy `.env.example` to create your local `.env.local`:
```bash
cp .env.example .env.local
```
Edit `.env.local` with your MongoDB URI and auth secret:
```env
MONGODB_URI=mongodb://localhost:27017/freelance-hub
AUTH_SECRET=replace-with-a-strong-random-32-char-secret
```
*(If using MongoDB Atlas, replace with your connection string. Remember to URL-encode special characters in passwords, e.g. `@` as `%40`.)*

### 5. Seed the Database
Populate the database with realistic demo data (4 clients, 8 projects, 28 tasks, 12 deliverables, 18 payments):
```bash
npm run seed
```

### 6. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7. Run Code Quality Checks & Smoke Test Suite
```bash
# Run ESLint validation (0 errors, 0 warnings)
npm run lint

# Run the automated 13-point API smoke test suite (with dev server running)
npm run test:smoke

# Test production build
npm run build
```

---

## ☁️ Deployment on Vercel

FreelanceHub is optimized for zero-config serverless deployment on [Vercel](https://vercel.com):

### Step-by-Step Vercel Deployment

1. **Push Code to GitHub**:
   Ensure your latest code is pushed to your GitHub repository:
   ```bash
   git push origin main
   ```

2. **Import Project on Vercel**:
   - Log in to your [Vercel Dashboard](https://vercel.com/dashboard) and click **"Add New..." $\rightarrow$ "Project"**.
   - Select your GitHub repository (`worksphere`).
   - If deploying from the monorepo root, set the **Root Directory** setting to `freelance-hub`.

3. **Configure Environment Variables**:
   - In the Vercel project configuration screen, open the **Environment Variables** accordion.
   - Key: `MONGODB_URI`
   - Value: Your MongoDB Atlas production connection string (e.g., `mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/freelancehub?retryWrites=true&w=majority`).

4. **Deploy**:
   - Click **Deploy**. Vercel will build and launch your application in under 2 minutes.

### ⚠️ Crucial MongoDB Atlas Network Access Note
Because Vercel functions run in dynamic serverless IP pools that change on every request:
1. Go to **MongoDB Atlas** $\rightarrow$ **Security** $\rightarrow$ **Network Access**.
2. Click **"Add IP Address"**.
3. Select **"Allow Access from Anywhere"** (`0.0.0.0/0`) and confirm.
4. Without this setting, MongoDB Atlas will reject incoming connections from Vercel's serverless functions with connection timeouts (`MongooseServerSelectionError`).

---

## 📜 Available Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `dev` | `next dev` | Starts the Next.js local development server on port 3000 |
| `build` | `next build --webpack` | Compiles and optimizes production assets with Webpack |
| `start` | `next start` | Runs the compiled production server |
| `lint` | `eslint` | Runs ESLint across all JavaScript, TypeScript, and JSX/TSX files |
| `seed` | `node scripts/seed.js` | Clears collections and seeds 4 clients, 8 projects, 28 tasks, 12 deliverables, and 18 payments |
| `test:smoke` | `node scripts/smoke-test.js` | Runs automated 13-point end-to-end API verification against target server |

---

## 📸 Application Screenshots

### Executive Analytics Dashboard
![Executive Dashboard Placeholder](<ADD_DASHBOARD_SCREENSHOT_URL_HERE>)
*High-level business KPIs, Recharts status distribution donut chart, 6-month earnings bar chart, upcoming deadlines, and recent payment ledger.*

### Projects Directory & Workspace
![Projects Workspace Placeholder](<ADD_PROJECTS_SCREENSHOT_URL_HERE>)
*Contract status directory with client tags, budget vs. agreed value, and progress indicators.*

### Kanban Tasks & Milestones Board
![Kanban Tasks Placeholder](<ADD_PROJECT_WORKSPACE_SCREENSHOT_URL_HERE>)
*3-column Kanban board within project workspace supporting drag/click task state changes and milestone tracking.*

### Financial Payment Ledger
![Financial Payments Placeholder](<ADD_PAYMENTS_SCREENSHOT_URL_HERE>)
*Payment transaction tracking with advance, milestone, and final settlement records enforcing overpayment rules.*

### Financial Reports & CSV Export
![Reports and CSV Placeholder](<ADD_REPORTS_SCREENSHOT_URL_HERE>)
*Dynamic multi-parameter financial report generator with real-time totals and one-click CSV download.*

---

## 🔮 Future Improvements

1. **Role-Based Access & Client Portal**: Multi-freelancer agency teams, role-based permissions, and read-only client portal links.
2. **Automated Email & Webhook Notifications**: Integration with Resend / SendGrid to dispatch automated client payment reminder emails and deadline alerts.
3. **Direct File Uploads**: Cloud object storage integration (AWS S3 / Cloudflare R2 / UploadThing) for direct PDF deliverable uploads and signed contract attachments.
4. **AI-Powered Proposals & Scope Estimations**: AI assistant using Gemini / Anthropic API to generate structured scope-of-work proposals and deliverables breakdowns from initial client requirements.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
