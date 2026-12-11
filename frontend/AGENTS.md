# Frontend Knowledge Base

**Generated:** 2026-03-03

## OVERVIEW
React 19 + Vite 7 + Tailwind 4 SPA. Role-based routing.

## STRUCTURE
```
frontend/
├── src/
│   ├── component/       # Shared (Navbar, MapPicker, LoginModal)
│   │   └── Home/       # Landing page subcomponents
│   ├── context/        # AuthContext.jsx
│   ├── hooks/          # useResponsiveView.js
│   ├── page/           # Role pages
│   │   ├── passenger/
│   │   ├── driver/
│   │   ├── leader/
│   │   └── Manager/    # INCONSISTENT: capitalized
│   ├── utils/          # Helpers
│   ├── App.jsx         # Router
│   └── main.jsx        # Entry
└── package.json
```

## WHERE TO LOOK
| Task | File |
|------|------|
| Routing | `App.jsx` |
| Auth | `context/AuthContext.jsx` |
| Role check | `AuthContext.jsx` (role_id) |
| API calls | Axios in components |

## CONVENTIONS
- Component files: PascalCase (`Navbar.jsx`)
- Page files: PascalCase
- Hooks: camelCase (`useResponsiveView.js`)
- CSS: Tailwind utility classes

## ANTI-PATTERNS
- No test files
- No TypeScript
- Manager folder capitalized (bug)

## COMMANDS
```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
npm run build  # Production
```
