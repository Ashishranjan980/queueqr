# QueueQR — Care nearby. Skip the waiting room.

A working, front-end-only prototype of the healthcare discovery and smart-queue platform described in `QueueQR_Healthcare_Marketplace_Expanded_Presentation.pptx`.

The deck outlines a two-sided product: patients discover nearby clinics, join a live queue instead of waiting in a crowded room, and receive turn updates; clinics get a dashboard to run the queue. This prototype implements that core loop end to end.

## Run it

No build step or dependencies to install.

```bash
cd queueqr-prototype
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

> Use `localhost` rather than opening `index.html` directly. QR codes and cross-tab sync behave correctly over HTTP. The page loads Google Fonts from the network; everything else is local.

## What is implemented

### Patient side

- **Marketplace home** — 8 clinics across Bengaluru, 8 specialties, search by clinic / specialty / doctor, specialty chips, "open now", "under ₹500", "short wait" filters, and sorting by recommended / rating / distance / fee.
- **Clinic profiles** — doctors, qualifications, languages, services with fees, amenities, address, hours, live queue snapshot, and a sticky booking card.
- **Two ways to book** — join the live queue and instantly get the next token, or reserve a fixed appointment slot. The booking preview shows estimated position and wait before confirming.
- **Live queue page** — token, now-serving number, position in line, estimated wait, progress, visit timeline, clinic contact, QR code to reopen the page, reminder toggle, and cancellation.
- **My visits** — every live token and appointment slot, with status and detail pages.
- **Smart turn cues** — the queue page updates automatically when the clinic advances the queue, in the same tab or another tab.

### Clinic side

Open **Clinic login** or go to `#/provider`.

- Today's overview: tokens issued, patients waiting, average consultation time, and live queue state.
- Now-serving card with **Call next**, **Call specific token**, and **Mark no-show**.
- Pause / resume the queue — patients immediately see the paused state.
- Full queue table with wait estimates and per-row call actions.
- **Add walk-in** at the front desk and issue the next token.
- **Queue QR panel** — a real scannable QR code and copyable link that opens the clinic's booking flow with the queue preselected.
- Average consultation-time stepper and **Reset demo data**.

### Under the hood

- Framework-free HTML, CSS and vanilla JavaScript.
- `localStorage` persistence under `queueqr:v2`.
- Cross-tab live updates with `BroadcastChannel`, plus a `storage` event fallback.
- Real QR generation using a vendored `qrcode.min.js`.
- Client-side hash routing (`#/`, `#/clinic/:id`, `#/queue/:id`, `#/visits`, `#/provider`).
- Seeded Nova Health Clinic queue (`N-24` now serving, `N-25`–`N-28` waiting) so the dashboard and demo states are populated from the first load.

## Two-minute demo

Open the app in two browser tabs side by side.

1. **Patient tab:** choose Nova Health Clinic, click **Join live queue**, and confirm. A token such as `N-29` is created and the live queue page opens.
2. **Clinic tab:** open **Clinic login**. The new patient appears in the queue table.
3. Click **Call next patient**. Switch to the patient tab: now-serving and the patient's position/ETA update without a reload.
4. Click **Pause queue**. The patient sees the paused notice; resume it again.
5. Back on the patient tab, open the QR code or copy the patient link — it opens the clinic page with the booking modal ready.
6. Use **Add walk-in** on the dashboard to issue a front-desk token, or **Reset demo data** to return to the seeded state.

## Prototype boundaries

This is a local product demo, not a production medical system.

- No backend, authentication, payments, SMS, or real appointment inventory.
- Data is stored only in the current browser profile.
- QR links point at `http://localhost:4173`, so they work on the machine running the demo.
- Clinic hours, doctors, fees, ratings, and queue data are seeded demo content.
- Not for real medical bookings or clinical decisions.

## Deck-to-prototype mapping

| Deck concept | Prototype |
| --- | --- |
| Healthcare marketplace | Search, specialty discovery, filters, clinic and doctor profiles |
| Smart queue / virtual waiting room | Live tokens, position, ETA, turn timeline, pause state |
| Two-sided platform | Patient booking flow + provider queue dashboard |
| QR check-in | Scannable clinic QR that opens the booking flow |
| Patient convenience | Save/bookmark token, reminder toggle, My visits, cancellation |
| Clinic operations | Call next, no-show, walk-in, average consult time, queue pause |
| Database and API architecture | Replaced by browser storage and local state for this front-end prototype |
| Trust and safety | Verified-clinic signals, transparent fees, demo/privacy notices |

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, icon sprite, fonts, script imports |
| `styles.css` | Design system, layouts, responsive rules |
| `app.js` | Data, routing, state, views, booking, queue and dashboard logic |
| `vendor/qrcode.min.js` | Local QR generation library |

## Design

The visual identity follows the deck: deep green (`#0d332b`), cream (`#faf7f0`), teal (`#33B7C9`), blue (`#2469B4`), coral, and gold, with Fraunces display type and Manrope for UI text. The layout is responsive from small phones through desktop.
