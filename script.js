/* =========================================
   FIELDEASE - SERVICE BOOKING MANAGEMENT
   Main JavaScript
========================================= */

const DATA_URL = "./output/booking-data.json";

const STORAGE_KEY = "fieldEaseBookings";

// Values the app accepts in a saved record.
const SERVICES = ["Installation", "Repair", "Consultation"];
const SLOTS = ["09:00", "10:30", "14:00"];
const TECHNICIANS = ["Tech-A", "Tech-B", "Tech-C"];
const STATUSES = ["pending", "open", "closed"];

let originalBookings = [];  // from the JSON file, never changed
let bookings = [];          // original + saved records
let selectedBooking = null;


// =========================================
// 1. DOM ELEMENTS
// =========================================

const screens = {
    dashboard: document.getElementById("dashboardScreen"),
    list: document.getElementById("listScreen"),
    detail: document.getElementById("detailScreen"),
    create: document.getElementById("createScreen"),
    confirmation: document.getElementById("confirmationScreen")
};

const pageTitle = document.getElementById("pageTitle");


// =========================================
// 2. LOAD BOOKING DATA
// =========================================

async function loadBookings() {
    try {
        const response = await fetch(DATA_URL);

        if (!response.ok) {
            throw new Error("Unable to load booking data.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid booking data format.");
        }

        originalBookings = data;
        refreshState();

        showScreen("dashboard");

        console.log("Bookings loaded successfully:", bookings.length);

    } catch (error) {

        console.error("Data loading error:", error);

        document.getElementById("recentBookings").innerHTML = `
            <div class="empty-state">
                Unable to load booking data.
                Please check the JSON file and run the application
                using Live Server.
            </div>
        `;
    }
}


// =========================================
// BOOKING STATE (LocalStorage)
// =========================================

// Returns the saved records, [] if none, or null if storage is unreadable.
function readStoredBookings() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved : null;
    } catch (error) {
        console.warn("Saved bookings could not be read:", error);
        return null;
    }
}

function isValidBooking(booking) {
    return Boolean(booking) &&
        /^BOOKING-\d+$/.test(booking.booking_id) &&
        SERVICES.includes(booking.service) &&
        SLOTS.includes(booking.slot) &&
        TECHNICIANS.includes(booking.technician) &&
        STATUSES.includes(booking.status);
}

// Rebuild the list from scratch, so records are never added twice.
// Invalid or repeated IDs are hidden, but stay in LocalStorage.
function refreshState() {
    bookings = [...originalBookings];
    const usedIds = new Set(bookings.map(booking => booking.booking_id));

    (readStoredBookings() || []).forEach(booking => {
        if (isValidBooking(booking) && !usedIds.has(booking.booking_id)) {
            bookings.push(booking);
            usedIds.add(booking.booking_id);
        }
    });

    updateDashboard();
    renderBookings();
    renderRecentBookings();
}

// Keep this tab up to date when another tab saves a booking.
window.addEventListener("storage", () => {
    if (originalBookings.length > 0) refreshState();
});


// =========================================
// 3. SCREEN NAVIGATION
// =========================================

function showScreen(screenName) {

    Object.values(screens).forEach(screen => {
        screen.classList.add("hidden");
    });

    screens[screenName].classList.remove("hidden");

    const titles = {
        dashboard: "Dashboard",
        list: "All Bookings",
        detail: "Booking Details",
        create: "Create Booking",
        confirmation: "Booking Confirmation"
    };

    pageTitle.textContent = titles[screenName];

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
    });

    if (screenName === "dashboard") {
        document.getElementById("dashboardNav").classList.add("active");
    }

    if (screenName === "list") {
        document.getElementById("bookingsNav").classList.add("active");
    }

    if (screenName === "create") {
        document.getElementById("createNav").classList.add("active");
    }
}


// =========================================
// 4. DASHBOARD STATISTICS
// =========================================

function updateDashboard() {

    const total = bookings.length;

    const pending = bookings.filter(
        booking => booking.status === "pending"
    ).length;

    const open = bookings.filter(
        booking => booking.status === "open"
    ).length;

    const closed = bookings.filter(
        booking => booking.status === "closed"
    ).length;

    document.getElementById("totalBookings").textContent = total;

    document.getElementById("pendingBookings").textContent = pending;

    document.getElementById("openBookings").textContent = open;

    document.getElementById("closedBookings").textContent = closed;
}


// =========================================
// 5. STATUS BADGE
// =========================================

function getStatusBadge(status) {

    return `
        <span class="status-badge status-${status}">
            ${status}
        </span>
    `;
}


// =========================================
// 6. BOOKING TABLE
// =========================================

function renderBookings() {

    const tableBody = document.getElementById("bookingTableBody");

    const searchValue = document.getElementById("searchInput")
        .value.trim().toLowerCase();

    const serviceValue = document.getElementById("serviceFilter").value;

    const statusValue = document.getElementById("statusFilter").value;

    const filteredBookings = bookings.filter(booking => {

        const matchesSearch = booking.booking_id
            .toLowerCase()
            .includes(searchValue);

        const matchesService = serviceValue === "" ||
            booking.service === serviceValue;

        const matchesStatus = statusValue === "" ||
            booking.status === statusValue;

        return matchesSearch && matchesService && matchesStatus;

    });

    if (filteredBookings.length === 0) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="empty-state">
                        No bookings found. Try another search or filter.
                    </div>
                </td>
            </tr>
        `;

    } else {

        tableBody.innerHTML = filteredBookings.map(booking => `

            <tr>

                <td>${booking.booking_id}</td>

                <td>${booking.service}</td>

                <td>${booking.slot}</td>

                <td>${booking.technician}</td>

                <td>${getStatusBadge(booking.status)}</td>

                <td>
                    <button
                        class="view-btn"
                        data-booking-id="${booking.booking_id}">
                        View
                    </button>
                </td>

            </tr>

        `).join("");

    }

    document.getElementById("bookingCount").textContent =
        `Showing ${filteredBookings.length} of ${bookings.length} bookings`;
}


// =========================================
// 7. RECENT BOOKINGS
// =========================================

function renderRecentBookings() {

    const container = document.getElementById("recentBookings");

    const recent = bookings.slice(-5).reverse();

    if (recent.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                No bookings available.
            </div>
        `;

        return;
    }

    container.innerHTML = recent.map(booking => `

        <div class="booking-item">

            <div>
                <strong>${booking.booking_id}</strong>
                <small>${booking.service} · ${booking.slot}</small>
            </div>

            ${getStatusBadge(booking.status)}

        </div>

    `).join("");
}


// =========================================
// 8. BOOKING DETAILS
// =========================================

function viewBooking(bookingId) {

    const booking = bookings.find(
        item => item.booking_id === bookingId
    );

    if (!booking) {

        alert("Booking not found.");

        return;
    }

    selectedBooking = booking;

    document.getElementById("detailBookingId").textContent =
        booking.booking_id;

    document.getElementById("detailService").textContent =
        booking.service;

    document.getElementById("detailSlot").textContent =
        booking.slot;

    document.getElementById("detailTechnician").textContent =
        booking.technician;

    document.getElementById("detailStatusText").textContent =
        booking.status;

    document.getElementById("detailStatus").className =
        `status-badge status-${booking.status}`;

    document.getElementById("detailStatus").textContent =
        booking.status;

    showScreen("detail");
}


// =========================================
// 9. GENERATE UNIQUE BOOKING ID
// =========================================

function generateBookingId(savedRecords) {

    // Count every saved ID, even on records that are hidden.
    const numbers = [...bookings, ...savedRecords].map(booking => {
        const match = /^BOOKING-(\d+)$/.exec(booking?.booking_id);
        return match ? Number(match[1]) : 0;
    });

    const nextNumber = Math.max(0, ...numbers) + 1;

    return `BOOKING-${String(nextNumber).padStart(4, "0")}`;
}


// =========================================
// 10. CHECK TECHNICIAN AVAILABILITY
// =========================================

function isSlotOccupied(slot, technician) {

    const selectedSlot = String(slot).trim().toLowerCase();

    const selectedTechnician = String(technician)
        .trim()
        .toLowerCase();

    return bookings.some(booking => {

        const bookingSlot = String(booking.slot || "")
            .trim()
            .toLowerCase();

        const bookingTechnician = String(booking.technician || "")
            .trim()
            .toLowerCase();

        const bookingStatus = String(booking.status || "")
            .trim()
            .toLowerCase();

        const sameSlot = bookingSlot === selectedSlot;

        const sameTechnician =
            bookingTechnician === selectedTechnician;

        const isActive =
            ["pending", "open"].includes(bookingStatus);

        return sameSlot && sameTechnician && isActive;

    });
}


// =========================================
// 11. CREATE NEW BOOKING
// =========================================

document.getElementById("bookingForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();

        const service = document.getElementById("service").value;

        const slot = document.getElementById("slot").value;

        const technician = document.getElementById("technician").value;


        // Validate required fields.

        if (!service || !slot || !technician) {

            alert("Please complete all required fields.");

            return;
        }


        // Without the original data, IDs and availability would be wrong.
        if (originalBookings.length === 0) {
            alert("Booking data is not loaded yet. Please refresh the page.");
            return;
        }

        const savedRecords = readStoredBookings();

        if (savedRecords === null) {
            alert("Saved bookings cannot be read, so nothing was changed.");
            return;
        }

        // Use the latest saved data before checking.
        refreshState();

        // Prevent duplicate active bookings.
        if (isSlotOccupied(slot, technician)) {
            alert(
                "This technician already has an active booking for this time slot. Please choose another slot or technician."
            );
            return;
        }


        // Create new booking.

        const newBooking = {

            booking_id: generateBookingId(savedRecords),

            service: service,

            slot: slot,

            status: "pending",

            technician: technician

        };


        // Save first, so we only confirm a booking that was stored.
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify([...savedRecords, newBooking])
            );
        } catch (error) {
            alert("The booking could not be saved in this browser.");
            return;
        }


        // Update selected booking.

        selectedBooking = newBooking;


        // Update the dashboard, booking table and recent list.
        refreshState();


        // Display confirmation.

        showConfirmation(newBooking);


        // Reset form.

        this.reset();

    }
);


// =========================================
// 12. CONFIRMATION SCREEN
// =========================================

function showConfirmation(booking) {

    document.getElementById("confirmBookingId").textContent =
        booking.booking_id;

    document.getElementById("confirmService").textContent =
        booking.service;

    document.getElementById("confirmSlot").textContent =
        booking.slot;

    document.getElementById("confirmTechnician").textContent =
        booking.technician;

    document.getElementById("confirmStatus").textContent =
        booking.status;

    showScreen("confirmation");
}


// =========================================
// 13. SEARCH AND FILTER EVENTS
// =========================================

document.getElementById("searchInput").addEventListener(
    "input",
    renderBookings
);

document.getElementById("serviceFilter").addEventListener(
    "change",
    renderBookings
);

document.getElementById("statusFilter").addEventListener(
    "change",
    renderBookings
);


// =========================================
// 14. TABLE VIEW BUTTON
// =========================================

document.getElementById("bookingTableBody").addEventListener(
    "click",
    function(event) {

        const button = event.target.closest("[data-booking-id]");

        if (button) {

            viewBooking(button.dataset.bookingId);

        }

    }
);


// =========================================
// 15. NAVIGATION EVENTS
// =========================================

document.getElementById("dashboardNav").addEventListener(
    "click",
    function(event) {

        event.preventDefault();

        updateDashboard();

        showScreen("dashboard");

    }
);


document.getElementById("bookingsNav").addEventListener(
    "click",
    function(event) {

        event.preventDefault();

        renderBookings();

        showScreen("list");

    }
);


document.getElementById("createNav").addEventListener(
    "click",
    function(event) {

        event.preventDefault();

        showScreen("create");

    }
);


document.getElementById("newBookingBtn").addEventListener(
    "click",
    function() {

        showScreen("create");

    }
);


document.getElementById("viewAllBtn").addEventListener(
    "click",
    function() {

        renderBookings();

        showScreen("list");

    }
);


document.getElementById("backToList").addEventListener(
    "click",
    function() {

        renderBookings();

        showScreen("list");

    }
);


document.getElementById("cancelBooking").addEventListener(
    "click",
    function() {

        document.getElementById("bookingForm").reset();

        showScreen("dashboard");

    }
);


document.getElementById("returnDashboard").addEventListener(
    "click",
    function() {

        updateDashboard();

        showScreen("dashboard");

    }
);


// =========================================
// 16. INITIALIZE APPLICATION
// =========================================

document.addEventListener("DOMContentLoaded", loadBookings);