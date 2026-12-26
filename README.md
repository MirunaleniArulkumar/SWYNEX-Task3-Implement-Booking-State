# FieldEase – Service Booking Management

**Internship:** SWYNEX Technologies App Development Internship
**Task:** Task 3 — Implement Booking State

## Overview
FieldEase shows service bookings and lets you create new ones. Task 3 makes the booking state reliable and stops a technician being double-booked.

## Technologies
HTML5, CSS3, JavaScript, JSON, CSV, browser LocalStorage, VS Code Live Server.

## Features
- Dashboard counts and recent bookings
- Booking list with search, filters and details
- Booking creation with unique IDs and confirmation
- Bookings kept after refresh
- Duplicate active booking rejection

## Folder structure
```
SWYNEX_Task3_Completed/
├── index.html, script.js, style.css, README.md
├── input/          practice-data.csv, data-dictionary.csv (originals)
├── output/         booking-data.json
├── evidence/       5 screenshots
├── documentation/  implementation summary, test cases, structure, run_tests.py
└── submission/     submission-checklist.md
```

## How to run
1. Unzip, then in VS Code choose **File > Open Folder** and pick `SWYNEX_Task3_Completed`.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

Do not open `index.html` by double-clicking: the browser will block loading the JSON file.

## How booking state is stored
The 24 original records are read from `output/booking-data.json` and never changed. New bookings are saved in LocalStorage under the key `fieldEaseBookings`. The list is rebuilt from these two sources, so reloading does not add copies.

## How slot validation works
A booking is rejected when the **same technician** already has a booking in the **same slot** with status `pending` or `open`. `closed` bookings do not block.

## Test results
| Test | Steps (Service, Slot, Technician) | Expected and actual result | Status |
|---|---|---|---|
| 04 Duplicate rejected | Repair, 09:00, Tech-B | Alert shown, nothing saved | PASS |
| 05 Booking created | Installation, 14:00, Tech-B | BOOKING-0025 confirmed and saved; form reset | PASS |
| 06 Different technician | Consultation, 09:00, Tech-C | BOOKING-0026 accepted while Tech-A and Tech-B are busy at 09:00 | PASS |
| Refresh | Reload twice | Saved bookings remain; 26 unique IDs | PASS |
| Closed does not block | Tests 05 and 06 | Those slots had only closed bookings for that technician | PASS |
| Saved booking blocks | Repair, 14:00, Tech-B after reload | Rejected | PASS |
| Dashboard | After tests 05 and 06 | Total 26, Pending 12, Open 3, Closed 11 | PASS |
| Damaged storage | Invalid text in LocalStorage | App loads; text is not overwritten | PASS |

Screenshots are in `evidence/`. Test 04 was captured in WebKitGTK's MiniBrowser; the other tests and screenshots used Chromium.

## Assumptions and limitations
- Synthetic practice data; no server, database or login.
- Bookings have no date, so a slot means the same time slot in general.
- LocalStorage belongs to one browser and address. Task 2 bookings saved at the same Live Server address will also appear here.
- The original data already has BOOKING-0001, 0005, 0010 and 0021 all pending for Tech-B at 09:00. They are preserved; the rule applies to new bookings.
- Saved records with invalid values or a repeated ID are hidden, not deleted.
- There is no edit, cancel or close feature.
- Fonts come from Google Fonts; offline, a fallback font is used.
