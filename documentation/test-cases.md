# Task 3 test cases
Tested on a fresh browser profile with the supplied data.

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

To repeat by hand, start with no saved bookings (a private window works) and do tests 04, 05 and 06 in order. IDs and counts differ if bookings are already saved.
