# F.B.C CONSULTING — Enterprise Operations & Commercial Intelligence Platform

A comprehensive, full-stack corporate management and consulting assessment platform built for **F.B.C CONSULTING** based on the proprietary **CGI-OS™ (Commercial Growth Intelligence Operating System)** methodology.

The application architecture is strictly organized into **exactly two main application folders**:
1. `backend/` — Python Flask Backend (Application Factory, SQLAlchemy ORM, JWT Authentication, Blueprints, Admin & Client Services, Seed Engine).
2. `frontend/` — React 18 with TypeScript, Vite, Tailwind CSS, Lucide Icons, Client Portal, and Admin Console.

---

## 1. Project Directory Structure

```text
FBC/
├── backend/
│   ├── app/
│   │   ├── __init__.py                 # Flask application factory & blueprint registration
│   │   ├── config/
│   │   │   ├── settings.py             # Environment-based configs (Dev, Prod, Test)
│   │   │   └── extensions.py           # SQLAlchemy, JWTManager, CORS, Migrate instances
│   │   ├── core/
│   │   │   ├── security.py             # Password hashing, validation, phone normalization
│   │   │   ├── permissions.py          # Granular RBAC decorators (client, admin, manager, analyst, support)
│   │   │   ├── exceptions.py           # Structured API errors (400, 401, 403, 404, 422)
│   │   │   └── middleware.py           # Centralized JSON error handlers
│   │   ├── models/
│   │   │   ├── user.py                 # Users table with roles (client, super_admin, manager, analyst, support)
│   │   │   ├── company.py              # Companies table (1 company = 1 sector)
│   │   │   ├── country.py              # Countries (EG, SA, AE, KW, QA, BH, OM, JO, US, GB)
│   │   │   ├── currency.py             # Currencies (EGP, SAR, AED, KWD, QAR, BHD, OMR, JOD, USD, GBP)
│   │   │   ├── business_sector.py      # 8 Sectors from official CGI-OS™ V2 docx templates
│   │   │   ├── subscription_plan.py    # Plans & PlanCountryPrice (independent country pricing)
│   │   │   ├── subscription.py         # Subscriptions table with expiration logic
│   │   │   ├── payment.py              # Payments table with transaction references
│   │   │   ├── assessment_question.py  # AssessmentSection & AssessmentQuestion (240 questions)
│   │   │   ├── assessment.py           # Client assessments with SLA & assigned analyst
│   │   │   ├── assessment_answer.py    # Question scores and text responses
│   │   │   ├── report.py               # Diagnostic reports with score, leakage points & approval status
│   │   │   ├── notification.py         # In-app notifications with read/unread tracking
│   │   │   ├── support_settings.py     # Configurable WhatsApp & SLA parameters
│   │   │   ├── coupon.py               # Discount coupons (percentage/fixed, limits, validity)
│   │   │   ├── admin_task.py           # Internal team tasks with priorities and assignments
│   │   │   ├── support_ticket.py       # Multi-agent support ticket messaging threads
│   │   │   ├── audit_log.py            # Immutable administrative action logging
│   │   │   ├── notification_log.py     # External dispatch tracking (WhatsApp, Email)
│   │   │   └── impersonation.py        # Secure customer impersonation session tracking
│   │   ├── api/routes/
│   │   │   ├── auth.py                 # /api/v1/auth (register, login, me, profile, password)
│   │   │   ├── clients.py              # /api/v1/clients (dashboard, profile, company)
│   │   │   ├── countries.py            # /api/v1/countries (list, country-specific plans)
│   │   │   ├── sectors.py              # /api/v1/sectors (list active sectors)
│   │   │   ├── assessments.py          # /api/v1/assessments (questions, my, draft, submit, tracking)
│   │   │   ├── subscriptions.py        # /api/v1/subscriptions (current, plans, confirm, renew)
│   │   │   ├── payments.py             # /api/v1/payments (history)
│   │   │   ├── reports.py              # /api/v1/reports (list, detail)
│   │   │   ├── notifications.py        # /api/v1/notifications (list, read, read-all)
│   │   │   ├── support.py              # /api/v1/support (official WhatsApp, email, SLA)
│   │   │   ├── ai_assistant.py         # /api/v1/ai (chat with verified client context)
│   │   │   └── admin/                  # /api/v1/admin/* (enterprise operations)
│   │   │       ├── admin_dashboard.py  # /api/v1/admin/dashboard (KPIs, SLA, revenue)
│   │   │       ├── admin_customers.py  # /api/v1/admin/customers (360° profile, suspend, impersonate)
│   │   │       ├── admin_assessments.py# /api/v1/admin/assessments (review, assign, stage updates)
│   │   │       ├── admin_reports.py    # /api/v1/admin/reports (upload, manager review, dispatch)
│   │   │       ├── admin_subscriptions.py # /api/v1/admin/subscriptions (manual activation, extension)
│   │   │       ├── admin_coupons.py    # /api/v1/admin/coupons (CRUD & validation)
│   │   │       ├── admin_team.py       # /api/v1/admin/team (team roster & RBAC roles)
│   │   │       ├── admin_tasks.py      # /api/v1/admin/tasks (internal task assignment)
│   │   │       ├── admin_tickets.py    # /api/v1/admin/tickets (support replies & resolution)
│   │   │       ├── admin_audit.py      # /api/v1/admin/audit (immutable activity trail)
│   │   │       └── admin_integrations.py # /api/v1/admin/integrations (WhatsApp, SMTP, Gateways, AI)
│   │   ├── services/                   # Business logic services
│   │   └── seed/
│   │       ├── seed_assessments.py     # Docx native XML parser (240 questions, 8 sectors, countries)
│   │       └── seed_operations.py      # Seeds staff, test client, active coupons, tasks & tickets
│   ├── tests/
│   │   ├── conftest.py                 # Pytest session setup & auth fixtures
│   │   ├── test_api.py                 # Client API tests
│   │   └── test_admin_api.py           # Admin API & RBAC tests
│   ├── run.py                          # Flask entrypoint + CLI commands (seed, create-admin)
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── layouts/
    │   │   ├── ClientLayout/           # EXACT 8 agreed client pages + Impersonation banner
    │   │   └── AdminLayout/            # Operations console with role-filtered sidebar
    │   ├── features/
    │   │   ├── admin/                  # Admin feature modules:
    │   │   │   ├── AdminDashboard.tsx  # Live KPIs, SLA compliance & recent stream
    │   │   │   ├── AdminAssessments.tsx# Review questionnaire answers, assign analyst, upload report
    │   │   │   ├── AdminCustomers.tsx  # Customer 360° modal, suspend/activate, instant impersonation
    │   │   │   ├── AdminSubscriptions.tsx # Manual activation & extension
    │   │   │   ├── AdminCoupons.tsx    # Coupon CRUD & usage tracking
    │   │   │   ├── AdminTickets.tsx    # Live consultant-client ticket messaging
    │   │   │   ├── AdminTasks.tsx      # Operational task management
    │   │   │   ├── AdminTeam.tsx       # RBAC staff roster management
    │   │   │   ├── AdminAudit.tsx      # Queryable immutable audit trail
    │   │   │   └── AdminIntegrations.tsx # Health checks for WhatsApp, SMTP, Payments, AI
    │   │   ├── dashboard/              # Client Dashboard
    │   │   ├── assessments/            # 30-question diagnostic assessment
    │   │   ├── tracking/               # Real-time assessment progress & SLA
    │   │   ├── reports/                # Revenue leakage reports
    │   │   ├── subscriptions/          # Active plan & payments
    │   │   ├── notifications/          # Real-time notifications
    │   │   ├── profile/                # Account & company details
    │   │   ├── support/                # Ticket & direct support
    │   │   ├── auth/                   # 3-step registration wizard
    │   │   └── ai-assistant/           # Floating Mustasharak AI
    │   ├── contexts/AuthContext.tsx     # Session management with secure impersonation
    │   ├── services/api/index.ts       # Full API client for client & admin routes
    │   ├── App.tsx                     # Triple-mode router (Public, Client Portal, Admin Console)
    │   └── index.css                   # Dark Luxury + Champagne Gold theme & typography
    ├── package.json
    └── vite.config.ts
```

---

## 2. Seed Accounts & Credentials

The system comes pre-configured with operational staff accounts and a test enterprise client:

| Role | Email | Password | Scope & Responsibilities |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@fbc-consulting.com` | `Admin@FBC2026!` | Full administrative control, team management, audit logs, coupon management, system settings. |
| **Consulting Manager** | `manager@fbc-consulting.com` | `Manager@FBC2026!` | Assessment request assignment, report review & approval, multi-channel dispatch, customer status, impersonation. |
| **Business Analyst** | `analyst@fbc-consulting.com` | `Analyst@FBC2026!` | Technical evaluation of sector answers, scoring, report generation, and upload. |
| **Customer Support** | `support@fbc-consulting.com` | `Support@FBC2026!` | Ticket replies, client assistance, onboarding coordination. |
| **Test Client** | `client@test.com` | `Client@123456` | CloudSync SA enterprise client with active Diagnostic plan, submitted SaaS questionnaire, and pending report. |

---

## 3. How to Run the Backend

```bash
# Navigate to backend directory
cd backend

# Seed all questionnaires (240 questions from docx), countries, pricing, staff & test data
python run.py seed

# Create a custom super admin via CLI anytime
python run.py create-admin --email your-email@fbc.com --password YourPassword123! --name "Director Name"

# Run Flask backend server (default http://127.0.0.1:5000)
python run.py

# Run all automated tests (11/11 passing)
pytest tests/ -v
```

---

## 4. How to Run the Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies (if not installed)
npm install

# Start Vite dev server (default http://localhost:5173)
npm run dev

# Build production bundle (verified 0 errors)
npm run build
```

---

## 5. Enterprise Features Highlights

- **Client Portal (Exactly 8 agreed pages):**
  1. الرئيسية (`dashboard`)
  2. الفحص الخاص بي (`assessment`)
  3. متابعة الفحص (`tracking`)
  4. تقاريري (`reports`)
  5. اشتراكي (`subscription`)
  6. الإشعارات (`notifications`)
  7. حسابي (`profile`)
  8. الدعم الفني (`support`)

- **Admin Operations Console:**
  - **Live Dashboard:** Revenue, pending SLA assessments, active subscriptions, and real-time audit stream.
  - **Assessment Workflow:** `NEW` -> `ASSIGNED` -> `IN_PROGRESS` -> `PENDING_REVIEW` -> `APPROVED` / `REVISION_REQUIRED` -> `DELIVERED`.
  - **Customer 360° & Impersonation:** Instantly inspect client files or browse the portal from their exact viewpoint with a top exit banner.
  - **Coupon Engine:** Percentage/Fixed discounts, usage limits, expiration dates, and minimum order requirements.
  - **Audit Trail:** Immutable logging of sensitive operations (status toggles, manual activations, report dispatches).
  - **Multi-channel Integrations:** WhatsApp Cloud API, corporate SMTP, payment gateways (Paymob/Moyasar), and Mustasharak AI Core.
#   f b c  
 