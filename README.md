# QueueQR — Healthcare

QueueQR is a front-end-only prototype of a healthcare discovery and live-queue product for Bengaluru. Patients can switch areas, find a nearby hospital or medical shop, join the queue, track their token and book a simulated appointment slot. Clinic staff get a dashboard to call the next patient, pause the queue, add walk-ins and show a queue QR.

Built for the VTU **Innovation & Design Thinking Lab (1BIDTL158)** activity book. The product concept and field work focus on outpatient waiting in Bengaluru.

**Live demo:** [queueqr.vercel.app](https://queueqr.vercel.app/) · **Source:** [github.com/Ashishranjan980/queueqr](https://github.com/Ashishranjan980/queueqr)

## Run it

No build step or dependencies.

```bash
cd queueqr-prototype
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173).

> Use `localhost` rather than opening `index.html` directly. QR codes and cross-tab sync behave correctly over HTTP. Google Fonts load from the network; everything else is local.

## Areas and facilities

The location picker covers 11 options: **All Bengaluru, Indiranagar, Koramangala, HSR Layout, Jayanagar, Malleshwaram, Rajajinagar, RR Nagar, Whitefield, Electronic City and Yelahanka**. RR Nagar is the default.

The catalogue contains **17 real hospitals/clinics** and **10 real pharmacies**:

| Area | Hospital / clinic | Pharmacy |
| --- | --- | --- |
| Indiranagar | Manipal Clinic Indiranagar | Apollo Pharmacy Indiranagar |
| Koramangala | St. John's Medical College Hospital | — |
| HSR Layout | Narayana Multispeciality Hospital, HSR Layout | — |
| Jayanagar | Sagar Hospitals, Jayanagar | MedPlus Jayanagar 4th T Block |
| Malleshwaram | Manipal Hospital Malleshwaram | — |
| Rajajinagar | Fortis Hospital, Rajajinagar | Apollo Pharmacy Rajajinagar |
| RR Nagar | SPARSH Hospital, Pathway Hospital, Anugraha Clinic, RxDx Clinics, Atreum Speciality Hospital, Jayadev Memorial Rashtrotthana Hospital | Fortis Healthworld; MedPlus Kenchenahalli; Apollo BEML Layout, Apollo RR Nagar (Ideal Homes) and Apollo RR Nagar 2; Aster Pharmacy; Vinayaka Medicals |
| Kengeri (near RR Nagar) | Gleneagles BGS Hospital, RajaRajeswari Medical College & Hospital (Kambipura) | — |
| Whitefield | Manipal Hospital Whitefield | — |
| Electronic City | Manipal Hospital Electronic City | — |
| Yelahanka | SPARSH Hospital, Yelahanka | — |

Facility names, addresses, phone numbers, specialities, doctor names/qualifications and official source links were checked against public hospital and pharmacy listings. Each facility page links back to its public source and to Google Maps.

### Public data vs simulated data

| Public listing data | Simulated demo data |
| --- | --- |
| Facility names and addresses | Fees |
| Phone numbers and official source links | Ratings and review counts |
| Specialities and doctor names/qualifications | "Open now", next-slot times and availability |
| Google Maps search/directions links | Queue tokens, positions, wait estimates and appointments |

The interface labels these differences throughout: **Public listing** chips, a public-data disclaimer above results, a source note on each facility page, and **demo** labels on fees, slots and queue values. Nothing in this repository is a real booking or medical recommendation.

## What is implemented

### Patient side

- **Area-aware discovery** — location picker in the header and hero; selected area first, plus facilities within roughly 6 km; All Bengaluru shows every listing.
- **Search and filters** — search by facility, area, speciality or doctor, with a live suggestion dropdown matching hospitals, doctors and specialties as you type; department tiles; open-now, under-₹500 and under-20-minute filters; sort by recommended, nearest, shortest wait, lowest fee or rating.
- **Hospital and pharmacy listings** — real facility details, contact links, Google Maps directions, source links and clear public/demo labels.
- **Clinic profiles** — departments, publicly listed doctors, services, simulated fees, address, hours, live demo queue snapshot and a booking card with an instant scan-to-join QR code.
- **Two booking modes** — join the live queue for the next token, or reserve a simulated appointment slot.
- **Live queue page** — token, now-serving number, position, ETA, progress bar, visit timeline, directions, reminder toggle, share QR and cancellation.
- **My visits** — every token and appointment stored in the browser.
- **Light/dark theme** — an AMOLED-black dark theme and the warm light theme, toggled from the header or clinic dashboard and remembered across visits.

### Clinic side

Open **Clinic dashboard** or go to `#/provider` (optionally `#/provider?clinic=<id>` to open a specific clinic).

- **Clinic switcher** — click the clinic card in the sidebar (or **Switch clinic** on mobile) to change the workspace between all 17 hospitals and clinics; the picked clinic is remembered and gets its own queue, walk-ins, QR code and settings.
- Today's overview: patients waiting, now serving, average consultation time and patients seen.
- **Call next**, **call a specific token** and **mark no-show**.
- Pause / resume the queue; patient tabs update immediately.
- Full queue table with estimated waits.
- **Add walk-in** and issue the next token.
- **Queue QR** with a real scannable code and copyable patient link; every clinic page also shows a scan-to-join QR that opens the booking form.
- Average-consultation stepper and **Reset demo data**.

### Under the hood

- Framework-free HTML, CSS and vanilla JavaScript.
- `localStorage` persistence under `queueqr:v4`; theme preference uses `queueqr-theme`, and the dashboard's selected clinic uses `queueqr:dashboard-clinic`.
- Cross-tab live updates with `BroadcastChannel`, plus a `storage` event fallback.
- Real QR generation with the vendored `qrcode.min.js`.
- Client-side hash routing: `#/`, `#/clinic/:id`, `#/queue/:id`, `#/visits`, `#/provider`.
- Seeded demo queue for Manipal Clinic Indiranagar (`MI-24` now serving, `MI-25`–`MI-28` waiting).

## Two-minute demo

Open the app in two tabs side by side.

1. **Patient tab:** keep **Indiranagar** selected and click **Join queue** on Manipal Clinic Indiranagar (or scan the QR on its clinic page). A token such as `MI-29` is created.
2. **Clinic tab:** open **Clinic dashboard**. The new patient appears in the queue table.
3. Click **Call next patient**. Switch to the patient tab: now-serving, position and ETA update without a reload.
4. Click **Pause queue**. The patient sees the paused notice; resume it.
5. Open the **Queue QR** (or the QR on any clinic page) and copy/scan it — it opens the clinic page with the booking modal ready.
6. Use **Add walk-in** to issue a front-desk token, or **Reset demo data** to return to the seeded state.
7. Use the header area pill to switch to **Jayanagar**, **Rajajinagar**, **RR Nagar** or **All Bengaluru** and watch the hospital and pharmacy lists change.

## Prototype boundaries

This is a student prototype, not a production medical system.

- No backend, authentication, payments, SMS or real appointment inventory.
- All queue, fee, rating and availability values are simulated.
- Bookings live only in the current browser profile.
- QR links use the current page address, so they work on localhost during development and on the deployed demo.
- Facility data is from public listings and can change; confirm directly with the facility.
- Not for real medical bookings or clinical decisions.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell, icon sprite, fonts, script imports |
| `styles.css` | Design system, layouts, responsive rules |
| `app.js` | Facility catalogue, routing, state, views, booking, queue and dashboard logic |
| `vendor/qrcode.min.js` | Local QR generation library |

## Design

A warm neutral design system with a single burnt-orange accent and Geist typography. Light mode uses warm off-white surfaces; dark mode is true AMOLED black with near-black elevated cards, soft hairlines and a brighter accent for contrast. The header and clinic dashboard each carry a theme toggle, and the choice is applied before first paint so there is no flash. Layouts are responsive from small phones through desktop.
