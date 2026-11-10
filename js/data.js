const dayMilliseconds = 24 * 60 * 60 * 1000;
const pageOpenedAt = Date.now();

function daysAgo(days) {
  return pageOpenedAt - days * dayMilliseconds;
}

const parcels = [
  {
    id: "P-001", recipient: "Ayesha Khan", studentId: "2024-001",
    courier: "TCS", tracking: "TCS104826", note: "Small envelope.",
    code: "A4R8K2", status: "arrived", arrivedAt: daysAgo(0.1),
    notifiedAt: 0, collectedAt: 0, returnedAt: 0
  },
  {
    id: "P-002", recipient: "Hamza Ali", studentId: "2024-002",
    courier: "Leopards", tracking: "LP304812", note: "",
    code: "K7M4Q2", status: "notified", arrivedAt: daysAgo(1),
    notifiedAt: daysAgo(0.9), collectedAt: 0, returnedAt: 0
  },
  {
    id: "P-003", recipient: "Sara Ahmed", studentId: "2024-003",
    courier: "M&P", tracking: "MP208193", note: "Handle with care.",
    code: "S3N9B6", status: "unclaimed", arrivedAt: daysAgo(8),
    notifiedAt: daysAgo(7.9), collectedAt: 0, returnedAt: 0
  },
  {
    id: "P-004", recipient: "Bilal Hassan", studentId: "2024-004",
    courier: "Pakistan Post", tracking: "PP510274", note: "",
    code: "B2H6T8", status: "collected", arrivedAt: daysAgo(3),
    notifiedAt: daysAgo(2.9), collectedAt: daysAgo(2), returnedAt: 0
  },
  {
    id: "P-005", recipient: "Zainab Malik", studentId: "2024-005",
    courier: "TCS", tracking: "TCS760392", note: "Returned after no collection.",
    code: "Z5P2D7", status: "returned", arrivedAt: daysAgo(12),
    notifiedAt: daysAgo(11.9), collectedAt: 0, returnedAt: daysAgo(3)
  },
  {
    id: "P-006", recipient: "Omar Farooq", studentId: "2024-006",
    courier: "M&P", tracking: "MP610283", note: "Book parcel.",
    code: "O8F3L5", status: "arrived", arrivedAt: daysAgo(0.2),
    notifiedAt: 0, collectedAt: 0, returnedAt: 0
  },
  {
    id: "P-007", recipient: "Ayesha Khan", studentId: "2024-001",
    courier: "Leopards", tracking: "LP904183", note: "Second delivery.",
    code: "A9D2W4", status: "notified", arrivedAt: daysAgo(2),
    notifiedAt: daysAgo(1.9), collectedAt: 0, returnedAt: 0
  },
  {
    id: "P-008", recipient: "Noor Fatima", studentId: "2024-008",
    courier: "Pakistan Post", tracking: "PP840217", note: "",
    code: "N6C4V2", status: "unclaimed", arrivedAt: daysAgo(9),
    notifiedAt: daysAgo(8.9), collectedAt: 0, returnedAt: 0
  }
];

