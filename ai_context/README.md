# AI Context & Project Blueprint (`ai_context/`)

> **Important:** This folder exists **solely** for planning, AI context alignment, and step-by-step execution instructions.
> **100% Deletable:** Zero runtime application code, build scripts, or configurations import from or depend on `ai_context/`. Deleting this entire folder at any time will have **zero impact** on `user-store/`, `admin-portal/`, or `backend/`.

---

## Brand & Scope Summary

- **Working Brand Name (Placeholder):** **KromaVault** (`kromavault.com`)
- **Concept:** A safe, editorial, high-trust digital products marketplace for selling high-demand digital assets (3D/AI digital avatars, graphics & brand kits, UI templates, prompt/automation packs, and curated mega-bundles).
- **Current Build Priority:** **`user-store/` Frontend ONLY** (Phase 1).
  - `admin-portal/` will be a **completely separate frontend app** built later.
  - `backend/` will be a **completely separate backend service** built later.
- **Currency & Market:** Global-first with instant **USD (`$`)** and **INR (`₹`)** switcher (extensible for other currencies).
- **Visual Reference:** All layout, typography, spacing, and surface styling are inspired by the screenshots in [`../reference_images/`](../reference_images/).

---

## Reading Order for AI Assistants

Read these files in order before writing any code:

1. [`00-master-instructions.md`](./00-master-instructions.md) — Hard rules, separation boundaries, stack, naming conventions, and coding standards.
2. [`01-product-catalog-and-business.md`](./01-product-catalog-and-business.md) — Product categories, pricing strategy, licensing tiers, and catalog content rules.
3. [`02-design-system-and-ui-guide.md`](./02-design-system-and-ui-guide.md) — Visual tokens, typography, and exact component patterns mapped from `reference_images/`.
4. [`03-user-storefront-architecture.md`](./03-user-storefront-architecture.md) — Complete folder layout, routes, state, and component breakdown for `user-store/`.
5. [`04-future-admin-and-backend-contracts.md`](./04-future-admin-and-backend-contracts.md) — Clean separation specs & typed API contracts for future `admin-portal/` and `backend/`.
6. [`05-execution-roadmap.md`](./05-execution-roadmap.md) — Actionable, phase-by-phase build checklist and verification criteria.
7. [`milestone-checklist.md`](./milestone-checklist.md) — **Living progress tracker** showing completed features (`DONE`) vs upcoming work (`PENDING`). Always update this after finishing any milestone or major feature.
