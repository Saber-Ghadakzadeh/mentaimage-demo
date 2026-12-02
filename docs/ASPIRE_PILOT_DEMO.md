# PulseKey Practitioner Edition: Aspire Health pilot demo (v2)

Prototype for requirements review with Dr. Odessa Gill, ND, Melanie and colleagues at Aspire Health (Toronto). Prepared after the December 1, 2026 meeting. **Prototype, illustrative data only.** It is not a clinical application and is not an endorsement or adoption by Aspire Health.

- Aspire demo: https://saber-ghadakzadeh.github.io/mentaimage-demo/aspire (manufacturer preview by direct link only: /aspire/manufacturer)
- Original demo (unchanged): https://saber-ghadakzadeh.github.io/mentaimage-demo/

## 1. How it is built

The Aspire edition is a separate entry point (`/aspire/*`) inside the existing Vite/React app. The existing routes (`/`, `/client`, `/practitioner`, `/manufacturer`) and their components are untouched. The only change to existing code is one import and one route in `src/app/App.tsx`.

```
src/core/editions.ts                 Shared edition config + feature flags (workplace, clinic, manufacturer module)
src/editions/aspire/
  AspireApp.tsx                      Edition entry: provider, routes, top bar (role switch, reset, feedback)
  AspireLanding.tsx                  Landing: short hero + Patient / Practitioner cards (same layout as the original demo)
  config.ts                          Edition config, measures, question library, templates, wording (all editable)
  types.ts                           Data model
  seed.ts                            Deterministic fictional data (3 practitioners, 15 patients, products, stock)
  summary.ts                         Deterministic "Since last visit" and cross-symptom logic (no AI)
  store.tsx                          Reducer + localStorage persistence; all mutations by record id
  ui.tsx                             Shared UI primitives
  patient/                           Patient mobile experience (reuses AuthenticPulseKeyFlow for voice + drawing)
  practitioner/                      Dark dashboard matching the original demo: Today (summary first, details in drawers), programs, inventory, settings
  operations/ClinicOperations.tsx    Refill approvals, inventory, replenishment, clinic activity
  manufacturer/                      Simulated future analytics preview (synthetic, aggregate only)
  feedback/FeedbackDialog.tsx        Share feedback (mailto + copy fallback)
```

The multimodal PulseKey check-in (`src/app/components/AuthenticPulseKeyFlow.tsx`) is reused. In the Aspire edition it is daily and always included (not optional); a `timeframe="day"` option changes its wording from "this week" to "today". The original demo still uses the weekly wording. No new interpretation of voice or drawing is introduced.

GitHub Pages: deep links and refresh work because `scripts/pages-fallback.mjs` copies `index.html` to `404.html`, and the Aspire views keep their state in the URL (for example `/aspire/practitioner?nd=ND-A&p=AH-01&tab=patients`).

Data is stored per browser under the localStorage key `pulsekey-aspire-demo-v1`. "Reset demo" in the top bar restores the original records.

## 2. Summary logic (deterministic)

For each patient and period (since last visit, 14 days, 30 days):

- Baseline = mean of up to 3 completed check-ins in the 10 days up to the period start. If there are none, the first 2 completed check-ins in the period are used.
- Recent = mean of the last 3 completed check-ins in the period.
- The change is oriented so that positive means better (stress is inverted). On 0 to 10 scales: under 0.75 is "little change", 0.75 to 2.5 is "modest", 2.5 or more is "marked". For sleep hours the thresholds are 0.4 h and 1.2 h.
- Cross-symptom observation: shown when the presenting-concern measure shows little change or decline while another measure improved, or when any other measure improved markedly. The wording is always "observation only, does not indicate cause".
- Adherence = doses logged as taken divided by doses logged, for care-plan items with adherence tracking.

The practitioner can open "View data behind this summary" to see every row used.

## 3. Functional local interactions vs visual simulations

| Feature | Status |
|---|---|
| Role switching (Patient / Practitioner / optional Manufacturer preview) | Functional (URL based) |
| ND monitoring check-in built from the patient's program | Functional, saved locally, updates dashboard |
| Daily PulseKey voice + drawing check-in (always included) | Functional UI reused from existing demo; audio is not recorded or uploaded, no analysis |
| Supplement adherence logging | Functional, feeds adherence % |
| Refill request, approve/reject, picked up | Functional state transitions |
| Inventory decrement on in-clinic approval, low-stock flags, replenishment order and receipt | Functional (simulated stock only) |
| External dispensary channel | Simulated: status only, no integration |
| Program builder (templates, custom questions, frequency, wording, preview) | Functional, changes appear in patient check-in |
| Follow-up prompts ("remind me to ask") | Functional, appear in the patient's check-in on the due date |
| Since-last-visit summary, cross-symptom observation, trends | Functional, derived from stored records |
| Concern review ("mark reviewed") | Functional; deliberately not a messaging inbox |
| Self-care resources | Visual placeholders |
| Manufacturer analytics | Operational section derived from local activity; health-outcome section is a synthetic future-scale simulation |
| Share feedback | Opens a prefilled email (mailto) or copies text; no backend |
| Authentication, notifications, reminders, clinic isolation | Not implemented (concepts only) |

The demo date is fixed to December 1, 2026 so every reviewer sees the same data.

## 4. What production deployment would require (not built)

1. **Clinic isolation (multi-tenancy):** each clinic as a tenant, with row-level scoping on every query and separate encryption keys where needed.
2. **Authentication and access control:** real accounts for patients, practitioners and clinic staff. Roles: patient, practitioner, clinic admin, front desk. Practitioners see only patients assigned to them or shared with them. Manufacturer users never see patient-level data.
3. **Patient consent:** granular, versioned consent records (sharing with practitioner, use of voice and drawing, research or aggregate use), with withdrawal and data deletion. Must meet PHIPA (Ontario), PIPEDA and, for Quebec patients, Law 25.
4. **Secure storage:** encryption at rest and in transit, Canadian data residency, backup and retention policy, and secure media storage for voice recordings with expiring URLs.
5. **Audit logs:** every view, export and change of patient data, including who approved refills and changed programs.
6. **Notifications and reminders:** push, SMS or email reminders on the configured frequency, with quiet hours.
7. **Inventory and ordering:** a real inventory ledger, plus optional integration with dispensary or supplier platforms (only if the clinic wants it). Payment stays outside PulseKey unless agreed.
8. **Manufacturer analytics:** an aggregation service with k-anonymity or minimum cell sizes, complementary suppression, explicit consent for aggregate use, and data agreements. Not viable at pilot scale (~15 patients).
9. **Clinical safety copy and escalation:** crisis wording, "not monitored in real time" notices, and a defined clinic process for flagged concerns.
10. **Interoperability (later):** export or summary into the clinic's EMR (for example Jane), and optional wearable data (Oura, HRV apps), which Odessa mentioned patients already send her.

## 5. Initial technical assessment: reuse the PulseKey platform, do not build a new app

The existing PulseKey platform (`mentAImage/main`: Express + TypeScript backend, PostgreSQL + Prisma, Expo / React Native mobile) already provides most of the shared core:

| Need | Existing in PulseKey core | Gap for the clinic edition |
|---|---|---|
| Accounts, roles, tenancy | `User`, `Organization`, `Department`, `UserRole` (USER, HR_ADMIN, ORG_ADMIN, SYSTEM_ADMIN), join codes and invites | Add PRACTITIONER and CLINIC_ADMIN roles; practitioner-to-patient assignment |
| Check-ins and multimodal capture | `AssessmentSession`, `CheckIn`, voice, drawing and text exercises; voice pipeline | Configurable question programs (questions, frequency, follow-up prompts) per patient |
| Consent and privacy | `ConsentRecord`, PHI consent middleware, consent withdrawal | Consent scopes for sharing with a practitioner and with the clinic |
| Audit | `AuditLog` | Extend events to practitioner actions |
| Aggregate analytics with privacy | Org metrics with k-anonymity, count suppression | Reuse for manufacturer aggregates at scale |
| Care plan, products, inventory, refills | Not present | New module (care plan items, products, stock ledger, refill requests) |

Recommendation: implement the practitioner edition as configuration plus a small set of new modules on the same backend and mobile app, controlled by edition feature flags (as in `src/core/editions.ts`). The patient experience stays the PulseKey mobile app with a clinic configuration; the practitioner dashboard becomes a web view similar to the existing big-screen HR dashboard. This avoids duplicating authentication, consent, voice processing and analytics. The demo's `types.ts` and `summary.ts` can serve as a starting specification for the new tables and the summary service.

Main risks: health-data compliance for clinics (PHIPA) is stricter than for workplace use; the clinic edition must keep practitioner-identifiable patient data separate from any workplace or HR tenant; and wording must stay non-diagnostic.

## 6. Open questions for Odessa and Melanie

- Which questions and wording feel natural for your patients? (All wording is editable in Programs and Settings.)
- Default check-in frequency, and whether patients can choose their own.
- Do you want flagged concerns routed to the front desk email, or kept only in the dashboard?
- In-clinic inventory, external dispensary, or both?
- Which 3 features matter most for the first 8 to 12 week pilot?
