# What changed from Task 2 to Task 3
Task 2 already saved bookings and checked for busy technicians. Task 3 makes this safer. Only `script.js` changed in the app code; the design is the same.

| Problem in Task 2 code | Fix |
|---|---|
| Unreadable LocalStorage data stopped the app from loading | It is ignored for display and left untouched |
| Saved records were not checked | Only valid records with new IDs are shown |
| A second open tab could use old data and repeat an ID or double-book | Storage is re-read before every booking |
| If the JSON failed to load, a booking could get BOOKING-0001 again | Booking is blocked until data loads |
| Confirmation did not handle a failed save | Save happens first; an alert appears if it fails |

The duplicated availability function and check were in the old file `script_txt.js`. `index.html` does not load it, and it is not included here. The Task 2 `script.js` had one of each.
