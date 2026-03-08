# Backend Knowledge Base

**Generated:** 2026-03-03

## OVERVIEW
Django 5.2 + Django REST Framework. SQLite/PostgreSQL.

## STRUCTURE
```
backend/
├── backend/            # Project settings
│   ├── settings.py
│   └── urls.py
├── reservation/       # Main app
│   ├── models.py      # Data models
│   ├── views/         # API views (split by role)
│   │   ├── auth_views.py
│   │   ├── passenger_views.py
│   │   ├── driver_views.py
│   │   └── admin_views.py
│   ├── serializers.py
│   └── urls.py
├── manage.py
└── requirements.txt
```

## WHERE TO LOOK
| Task | File |
|------|------|
| Models | `reservation/models.py` |
| API endpoints | `reservation/urls.py` |
| Auth logic | `views/auth_views.py` |
| Reservation logic | `views/passenger_views.py` |

## CONVENTIONS
- API routes: plural (`/api/reservations/`)
- Views separated by role
- No tests configured

## ANTI-PATTERNS
- No pyproject.toml
- No pytest configured
- Empty tests.py

## COMMANDS
```bash
cd backend
python -m venv venv
./venv/Scripts/activate
pip install -r requirements.txt
python manage.py runserver  # http://localhost:8000
```
