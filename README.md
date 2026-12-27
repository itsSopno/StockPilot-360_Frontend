# StockPilot 360

Your warehouse, counted to the last carton.

StockPilot 360 is a multi-tenant SaaS platform (5-day MVP) for centralized inventory, procurement, sales, multi-warehouse transfers, FIFO and Weighted Average Cost (WAC) valuation, and audit logging.

## Problems and solutions

| Problem | Solution |
| --- | --- |
| Stock mismatches across multiple warehouses | Strict multi-tenant isolation per organization, immutable stock movement ledger |
| Overselling when two orders hit the same units | Row-locked reservations |
| Expired or damaged batches shipped by mistake | Batch expiry checks block expired dispatches |
| Slow, error-prone manual costing and profit math | Real-time FIFO layers and WAC with decimal precision |
| No audit trail for critical stock adjustments | Smart reorder alerts and immutable audit logs |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, HeroUI v3, light and dark themes |
| Backend | Node.js, Express.js, TypeScript, Zod, Swagger OpenAPI |
| Database | Supabase PostgreSQL (isolated `stockpilot` schema), Drizzle ORM, `postgres.js` |
| Testing | Vitest with v8 coverage |

**At a glance:** 22 PostgreSQL tables, 14 backend modules (API routers), 17 frontend routes, 9 RBAC roles.

## Security and multi-tenancy

- `tenantId` is derived only from the verified JWT
- A mismatched `x-organization-id` returns `403`
- Every DB query filters by `organizationId`, so one tenant cannot read or edit another tenant's data
- JWT access and refresh tokens with DB `sessions`, for instant logout and organization suspension
- `bcryptjs` password hashing, `helmet` and `cors`
- Subscription limits for users, warehouses and products

**Roles:** `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, `INVENTORY_MANAGER`, `WAREHOUSE_MANAGER`, `PROCUREMENT_OFFICER`, `SALES_MANAGER`, `FINANCE_OFFICER`, `AUDITOR`

## Core workflows

- **Partial GRN (BB-05):** receiving part of a PO updates stock, FIFO layer, WAC and supplier payable atomically
- **Sales reservation (BB-06):** `SELECT ... FOR UPDATE` prevents overselling under concurrency
- **Partial fulfillment:** tracks fulfilled, reserved and backorder quantities
- **Transfers:** `REQUESTED → APPROVED → DISPATCHED → RECEIVED`, with discrepancies recorded on short receipts
- **Stock buckets:** Available, Reserved, In transit, Damaged, Quarantined, Expired

## Finance and intelligence

Reference sample `SKU-FIFO-DEMO`: receive 100 units at ৳100, then 100 units at ৳120.

- Issuing 150 units gives a FIFO COGS of **৳16,000**
- WAC is **৳110.00 per unit**
- Calculations use `decimal.js` and PostgreSQL `numeric`

Inventory intelligence:

- **Low stock and reorder (BB-07):** `max − available − pending PO`
- **Aging buckets:** 0–30, 31–60, 61–90, 91–180 and 180+ days
- **Expiry control (BB-08):** expired batch `BATCH-MILK-EXP` is blocked from dispatch

## Getting started

Start the development server:

```bash
npm run dev
# or: yarn dev / pnpm dev / bun dev
```

| Service | URL |
| --- | --- |
| App | https://stock-pilot-360-frontend.vercel.app |
| API docs (Swagger) | https://stockpilot-360-backend.onrender.com/api/docs |

## Demo accounts

| Tenant | Plan | Email | Password |
| --- | --- | --- | --- |
| Tenant A | STARTER | `owner@apextraders.demo` | `DemoPass@123` |
| Tenant B | FREE_TRIAL | `owner@metroretail.demo` | `DemoPass@123` |

## Testing

27 of 27 unit tests passed (4 files, 1.15s).

| Module | Statements | Branches |
| --- | --- | --- |
| `tenant-context.ts` | 100% | 100% |
| `plan-limit.engine.ts` | 100% | 100% |
| `expiry.engine.ts` | 100% | 94.1% |
| `intelligence.engine.ts` | 100% | 93.3% |
| `costing.engine.ts` | 97.8% | 95.0% |
| `authenticate.ts` | 96.9% | 92.0% |

Critical finance and security logic exceeds the 90% target. Global repository coverage is 16.87%, as route files still await Supertest API tests.

**Black box tests (BB-01 to BB-15)** include onboarding, invalid login, partial GRN, oversell block, expiry block, FIFO vs WAC and cross-tenant denial.
