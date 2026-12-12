# MoveAble 無障礙行動服務共創平台

**MoveAble: Co-Creating Mobility Platform**

整合無障礙接送預約、司機小組互助派遣與民生物資團購，協助高齡者、輪椅使用者及其家屬安排出行與日常採買。

## 專案背景

本專案為輔仁大學資訊管理學系 114 學年度專題，與北台灣無障礙運輸工會合作，從既有的電話與通訊軟體預約流程出發，將乘客需求、司機接單及行政調度整合至同一個 Web 平台，回應 SDG 11.2 所關注的可近用運輸需求。

平台重視無障礙接送中的信任與服務連續性：透過指定司機、乘客需求註記及小組互助，協助司機掌握輪椅、爬梯機與陪同者等需求；另提供獨立的團購與許願服務，減輕採買重物或大包裝物資的負擔。

本儲存庫為專題系統實作。以下功能依專題文件與現有程式整理，環境設定則以儲存庫中的實際設定為準。

## 核心功能

| 使用角色／模組 | 功能 |
| --- | --- |
| 乘客與家屬 | 會員註冊與登入、管理乘客及陪同者資料、地圖選點、預約接送、回程呼叫、查詢與取消行程、維護常用地點與路線 |
| 司機工作台 | 行程日曆、接單與拒單、出發與完成狀態回報、上線狀態、乘客資料與個人行程管理 |
| 司機小組與組長 | 小組派單、組員行程與狀態檢視、同組互助、鄰近區域支援及小組編制管理 |
| 加值服務 | 商品瀏覽、參與團購、購買紀錄、商品許願、依購買紀錄與消耗週期計算補貨提醒 |
| 平台管理員 | 乘客與司機資料維護、行政區與小組管理、乘車訂單查詢與指派、團購開團及出貨／流團管理 |
| 營運分析 | 熱門目的地、區域訂單與流向、乘客客群、司機趟次及加值服務統計 |

### 接送與派遣流程

1. 乘客或家屬填寫日期、上下車地點、乘客與特殊需求，送出接送預約。
2. 司機與調度人員透過指定司機、媒合與小組互助機制處理訂單。
3. 司機回報服務進度，乘客於頁面查看行程狀態；就醫結束後可提出回程需求。
4. 管理端維護人員與服務區域資料，並以營運報表支援調度決策。

團購下單、物資配送與接送服務各自運作，不要求將商品配送綁定乘車訂單。

## 技術架構

```mermaid
flowchart LR
    User[乘客／家屬／司機／管理員] --> Web[React Web 介面]
    Web --> API[Django REST API]
    API --> DB[(PostgreSQL + PostGIS)]
    Web --> Maps[Google Maps]
    Web --> Supabase[Supabase 查詢／RPC／Realtime]
    Supabase --> DB
```

| 層級 | 技術 |
| --- | --- |
| 前端 | React 19、Vite 7、React Router 7、Tailwind CSS 4、MUI、Axios、Lucide React |
| 後端 | Django 4.2.17、Django REST Framework 3.14、PyJWT、django-environ |
| 資料庫 | PostgreSQL、PostGIS；現有系統使用 Supabase |
| 地圖與定位 | Google Maps JavaScript API、瀏覽器定位功能 |
| 即時資料 | Supabase JavaScript SDK、Postgres Changes 訂閱 |

套件版本以 [前端套件清單](frontend/package.json) 與 [後端相依套件](backend/requirements.txt) 為準。

登入使用手機號碼與密碼。資料庫角色為 `passenger`、`driver`、`admin`；司機組長以 `drivers.is_team_leader` 區分。

## 專案結構

```text
.
├── frontend/
│   ├── public/                 # 靜態資源
│   ├── src/
│   │   ├── component/          # 共用介面、預約、會員與團購元件
│   │   ├── context/            # 登入與認證狀態
│   │   ├── hooks/              # 預約、行程與即時更新邏輯
│   │   ├── lib/                # Supabase 客戶端
│   │   ├── page/               # 乘客、司機、組長與管理端頁面
│   │   ├── utils/              # 日期、距離與服務工具
│   │   └── App.jsx             # 前端路由
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── backend/                # Django 設定與根路由
│   ├── reservation/
│   │   ├── migrations/         # 既有遷移紀錄
│   │   ├── views/              # 認證、乘客、司機與管理端 API
│   │   ├── models.py           # 資料模型
│   │   ├── serializers.py
│   │   └── urls.py             # API 路由
│   ├── .env.example
│   ├── manage.py
│   └── requirements.txt
└── README.md
```

## 本機開發

### 環境需求

- Node.js 22.12 以上與 npm。
- Python 3.10 至 3.12，以及 Python 虛擬環境。
- 已建置專案資料結構的 PostgreSQL／Supabase 資料庫，並啟用 PostGIS。
- GeoDjango 所需的 GDAL、GEOS 系統函式庫。
- Google Maps API 金鑰；完整的小組支援查詢與即時更新另需 Supabase 設定。

### 1. 取得專案

```bash
git clone https://github.com/patrickstar652/MoveAble_Co_Creating_Mobility_Platform.git
cd MoveAble_Co_Creating_Mobility_Platform
```

### 2. 設定資料庫與 GIS 環境

核心資料表多數設為 `managed = False`，由既有資料庫管理；目前儲存庫未附完整建庫 SQL、初始資料及 Supabase RPC 定義，**僅執行 `python manage.py migrate` 無法建立全部核心資料表**。請先向專案維護者取得相容的資料庫結構與初始設定，再連接開發用資料庫。

小組鄰近支援查詢使用 `get_teams_in_donut_radius` RPC。Supabase 端須準備對應函式、資料存取政策，以及行程即時更新所需的 Realtime 設定；相關呼叫可參考 [小組派遣頁面](frontend/src/page/leader/OrderDistribute.jsx) 與 [即時訂閱 Hook](frontend/src/hooks/useRidesRealtime.js)。

Windows 目前在 [Django 設定](backend/backend/settings.py) 中指定 `C:\OSGeo4W\bin\gdal312.dll` 與 `C:\OSGeo4W\bin\geos_c.dll`，請依本機 GDAL／GEOS 的安裝位置調整。macOS 會嘗試依 Homebrew 路徑尋找函式庫。

### 3. 啟動後端

```bash
cd backend
python -m venv venv
```

啟用虛擬環境：

```powershell
# Windows PowerShell
.\venv\Scripts\Activate.ps1
Copy-Item .env.example .env
```

```bash
# macOS / Linux
source venv/bin/activate
cp .env.example .env
```

編輯 `backend/.env`，填入自己的 Django 金鑰與開發資料庫連線資訊：

```dotenv
DEBUG=True
SECRET_KEY=replace-with-your-local-secret-key
DB_ENGINE=django.contrib.gis.db.backends.postgis
DB_NAME=postgres
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_HOST=your-database-host
DB_PORT=5432
```

使用 Supabase 時，請依該專案的連線資訊設定主機、使用者與連接埠。完成資料庫準備後，安裝套件、檢查設定並啟動：

```bash
python -m pip install -r requirements.txt
python manage.py check
python manage.py runserver
```

後端 API 位於 `http://127.0.0.1:8000/api/`。現有遷移紀錄仍予保留，需套用遷移時請先核對既有資料庫狀態。

### 4. 啟動前端

另開終端機，由專案根目錄進入前端：

```bash
cd frontend
npm ci
```

複製 `frontend/.env.example` 為 `frontend/.env`，填入對應資訊：

```dotenv
VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_URL=http://127.0.0.1:8000/api
```

`VITE_SUPABASE_ANON_KEY` 使用前端可公開的 anon key；資料存取權限由 Supabase 政策限制。未設定 Supabase 時，Realtime 訂閱會停用，依賴 Supabase 查詢的功能亦需完成設定才能使用。

目前多數 API 請求仍固定指向 `http://127.0.0.1:8000/api`，`VITE_API_URL` 僅用於部分管理頁面；更換後端位置時需一併調整程式中的 API 位址。

```bash
npm run dev
```

瀏覽 `http://localhost:5173`。前端套件與建置指令皆在 `frontend/` 目錄執行。

### 常用指令

| 目錄 | 指令 | 用途 |
| --- | --- | --- |
| `frontend/` | `npm run dev` | 啟動前端開發伺服器 |
| `frontend/` | `npm run build` | 產生 `dist/` 建置結果 |
| `frontend/` | `npm run preview` | 預覽前端建置結果 |
| `frontend/` | `npm run lint` | 執行 ESLint |
| `backend/` | `python manage.py check` | 檢查 Django 設定 |
| `backend/` | `python manage.py runserver` | 啟動後端開發伺服器 |

## 主要入口與 API

| 入口 | 路徑 |
| --- | --- |
| 平台首頁／會員登入／註冊 | `/`、`/login`、`/register` |
| 乘客預約／行程紀錄／加值服務 | `/booking`、`/booking/form`、`/history`、`/value-added` |
| 司機行程／派遣／小組行程 | `/driver/schedule`、`/driver/dispatch`、`/driver/team-schedule` |
| 管理後台 | `/admin` |
| 管理資料與訂單 | `/admin/passengers`、`/admin/drivers`、`/admin/teams`、`/admin/districts`、`/admin/orders` |
| 團購管理／營運分析 | `/admin/services`、`/admin/analytics/*` |

REST API 統一以 `/api/` 為前綴，包含認證、行程、乘客、司機、小組、團購與通知等端點。完整定義請參閱 [後端路由](backend/reservation/urls.py)；前端入口請參閱 [App.jsx](frontend/src/App.jsx)。

## 系統範圍與後續方向

- 接送服務以合作工會既有車隊為範圍；不整合第三方叫車平台。
- 平台處理預約、媒合與派遣資訊；即時車資試算、線上支付及政府補助核銷不在目前範圍內。
- 定位與行程更新以開啟中的 Web 頁面為基礎，未提供原生 App 等級的持續背景 GPS 追蹤。
- LINE 與正式簡訊通知、政府長照資料介接，以及 iOS／Android App 為後續方向。目前註冊頁的驗證碼流程屬介面原型，尚未串接簡訊驗證服務。
- 現有版本供專題展示與開發驗證；正式部署前仍需完善密碼雜湊、API 權限、資料存取政策及正式環境設定。

## 專題團隊

輔仁大學資訊管理學系 114 學年度專題。

- 指導老師：林雅文
- 組長：劉惟恩
- 組員：廖品涵、黃奕寧、范辰威、郭輔友

本儲存庫尚未提供開源授權條款。
