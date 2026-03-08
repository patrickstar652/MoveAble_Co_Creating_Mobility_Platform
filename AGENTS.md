# PROJECT KNOWLEDGE BASE

**Generated:** 2026-03-03
**Project:** 安心搭車行 (Barrier-Free Transportation Booking)

## OVERVIEW
Full-stack wheelchair-accessible transport booking system. React 19 frontend + Django 5.2 backend. Multi-role: passenger, driver, leader, manager.

## STRUCTURE
```
UI/
├── frontend/              # React 19 + Vite 7 + Tailwind 4
│   └── src/
│       ├── component/    # Shared UI components
│       ├── context/      # AuthContext
│       ├── hooks/        # useResponsiveView
│       ├── page/         # Role-based pages (passenger/driver/leader/Manager)
│       └── utils/        # Helpers
├── backend/              # Django 5.2 + DRF
│   ├── backend/          # Project settings
│   └── reservation/      # Main app (models/views/serializers)
└── README.md
```

## WHERE TO LOOK
| Task | Location |
|------|----------|
| Frontend routing | `frontend/src/App.jsx` |
| Auth logic | `frontend/src/context/AuthContext.jsx` |
| API models | `backend/reservation/models.py` |
| API views | `backend/reservation/views/` |
| Role-based pages | `frontend/src/page/{passenger,driver,leader,Manager}/` |

## CONVENTIONS (THIS PROJECT)
- **API routes**: Plural form (`/api/reservations/`, not `/api/reservation/`)
- **Login**: Uses 身分證字號 (ID card number), NOT email
- **Role IDs**: 1=passenger, 2=driver, 3=manager, 4=leader
- **Component folders**: `page/` uses lowercase except `Manager/` (inconsistent)
- **Root package.json**: Only contains Tailwind devDeps (non-standard monorepo setup)

## ANTI-PATTERNS (THIS PROJECT)
- **NO CI/CD**: No GitHub Actions, no Makefile
- **NO tests**: Empty `tests.py`, no test framework configured
- **No pyproject.toml**: Python has no modern config (uses requirements.txt)
- **No .editorconfig**: Editor settings not standardized

## COMMANDS
```bash
# Frontend
cd frontend && npm install && npm run dev   # http://localhost:5173
npm run build                               # Production build

# Backend
cd backend
python -m venv venv && ./venv/Scripts/activate
pip install -r requirements.txt
python manage.py runserver                  # http://localhost:8000
```

## NOTES
- CORS required for frontend-backend communication
- Database: Supabase PostgreSQL (cloud) or SQLite (local dev)
- Google Maps API needed for MapPicker component
