# Page Layer Knowledge Base

**Generated:** 2026-03-03

## OVERVIEW
Role-based React components. 4 roles × multiple pages.

## STRUCTURE
```
page/
├── passenger/         # Booking, Form, History, DriverSelection
├── driver/           # Schedule, Order, SetStatus, EditSchedule
├── leader/           # OrderDistribute, DriverRequest, TeamSchedule
└── Manager/          # DispatchCenter, FleetManagement (CAPITALIZED BUG)
```

## WHERE TO LOOK
| Role | Key Files |
|------|-----------|
| Passenger | `BookingHome.jsx`, `Form.jsx`, `ReservationHistory.jsx` |
| Driver | `Schedule.jsx`, `Order.jsx`, `SetStatus.jsx` |
| Leader | `OrderDistribute.jsx`, `DriverRequest.jsx` |
| Manager | `DispatchCenter.jsx`, `FleetManagement.jsx` |

## CONVENTIONS
- Pages use `useAuth()` for role check
- API calls via axios
- Tailwind for styling

## ANTI-PATTERNS
- Duplicate `PassengerManagement.jsx` in driver/ and leader/
- Register.jsx misplaced at root instead of passenger/
- Manager/ folder name inconsistent

## ROLE ROUTING
```javascript
role_id: 1 → /booking    // passenger
role_id: 2 → /driver/schedule
role_id: 3 → /manager/dispatch
role_id: 4 → /leader/dispatch
```
