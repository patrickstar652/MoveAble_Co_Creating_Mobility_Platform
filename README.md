# 🚗 安心搭車行

一個專為無障礙交通服務設計的車輛預約調度管理系統。提供乘客預約、司機管理、團隊調度等完整功能。

## 📋 目錄

- [專案簡介](#專案簡介)
- [功能特色](#功能特色)
- [技術架構](#技術架構)
- [專案結構](#專案結構)
- [安裝與設定](#安裝與設定)
- [使用說明](#使用說明)
- [角色權限](#角色權限)
- [API 端點](#api-端點)

---

## 專案簡介

「安心搭車行」是一個全方位的無障礙交通預約系統，致力於為有特殊需求的乘客提供安全、便捷的交通服務。系統整合乘客預約、司機調度、團隊管理等功能，實現高效率的車輛調度管理。

## 功能特色

### 🧑‍🦽 乘客端 (role_id: 1)
- **線上預約** - 快速填寫預約表單，選擇日期時間與上下車地點
- **地圖選點** - 透過 Google Maps 選擇精確的上下車位置
- **自動指派** - 系統根據會員資料自動指派專屬司機
- **預約紀錄** - 查詢歷史預約記錄
- **回程呼叫** - 看診結束後一鍵呼叫返程車輛

### 🚕 司機端 (role_id: 2)
- **行程管理** - 查看每日行程安排（卡片式與時間軸）
- **狀態切換** - 即時切換上線/下線狀態
- **訂單處理** - 接收並管理乘客訂單
- **乘客管理** - 查看負責的乘客資訊

### 👥 司機組長 (role_id: 4)
- **派單調度** - 將訂單分配給團隊成員
- **團隊狀態** - 監控團隊成員即時狀態
- **小組行程** - 查看整個團隊的行程表
- **申請司機** - 申請新司機加入團隊

### 🏢 平台管理員 (role_id: 3)
- **全域調度中心** - 監控全平台訂單與司機狀態
- **服務區域配置** - 設定可服務的地區範圍
- **車隊管理** - 管理所有司機與車輛
- **申請審核** - 審核司機加入申請

## 技術架構

### 前端 (Frontend)
| 技術 | 版本 | 說明 |
|------|------|------|
| React | 19.x | 前端框架 |
| Vite | 7.x | 建構工具 |
| React Router DOM | 7.x | 路由管理 |
| Tailwind CSS | 4.x | CSS 框架 |
| Axios | 1.x | HTTP 請求 |
| Lucide React | 0.560+ | 圖標庫 |
| @react-google-maps/api | - | Google Maps 整合 |

### 後端 (Backend)
| 技術 | 版本 | 說明 |
|------|------|------|
| Django | 4.2.x | 後端框架 |
| Django REST Framework | 3.14.x | RESTful API |
| PostgreSQL | 14+ | 資料庫 (Supabase) |
| psycopg2-binary | 2.9.x | PostgreSQL 連接器 |
| django-cors-headers | 4.3.x | 跨域請求處理 |

## 專案結構

```
安心搭車行/
├── frontend/                      # 前端專案
│   ├── src/
│   │   ├── component/            # 共用元件
│   │   │   ├── Home/             # 首頁相關元件
│   │   │   ├── AdminPanel.jsx    # 管理後台
│   │   │   ├── Member.jsx        # 會員登入/管理
│   │   │   ├── Navbar.jsx        # 動態導航列
│   │   │   └── MapPicker.jsx     # 地圖選點元件
│   │   ├── context/
│   │   │   └── AuthContext.jsx   # 認證狀態管理
│   │   ├── page/                 # 頁面元件
│   │   │   ├── passenger/        # 乘客相關頁面
│   │   │   ├── driver/           # 司機相關頁面
│   │   │   ├── leader/           # 司機組長頁面
│   │   │   ├── Manager/          # 平台管理員頁面
│   │   │   └── PlatformHome.jsx  # 平台首頁
│   │   ├── App.jsx               # 主應用程式 & 路由設定
│   │   └── main.jsx              # 進入點
│   ├── .env                      # 環境變數
│   └── package.json
│
├── backend/                       # 後端專案
│   ├── backend/                  # Django 設定
│   │   └── settings.py           # 專案設定
│   ├── reservation/              # 預約模組
│   │   ├── models.py             # 資料模型
│   │   ├── views.py              # API 視圖
│   │   ├── serializers.py        # 序列化器
│   │   └── urls.py               # URL 路由
│   ├── manage.py
│   ├── requirements.txt
│   └── .env                      # 環境變數 (資料庫連線)
│
└── README.md
```

## 安裝與設定

### 環境需求
- Node.js 18+
- Python 3.10+
- PostgreSQL 14+ (或 Supabase)

### 後端設定

1. **進入後端目錄並建立虛擬環境**
   ```bash
   cd backend
   python -m venv venv
   
   # Windows
   venv\Scripts\activate
   
   # macOS/Linux
   source venv/bin/activate
   ```

2. **安裝依賴套件**
   ```bash
   pip install -r requirements.txt
   ```

3. **設定環境變數**
   
   在 `backend/.env` 檔案中設定：
   ```env
   DEBUG=True
   SECRET_KEY=your-secret-key
   DB_NAME=postgres
   DB_USER=postgres.xxxxx
   DB_PASSWORD=your-password
   DB_HOST=aws-0-ap-southeast-1.pooler.supabase.com
   DB_PORT=6543
   ```

4. **啟動開發伺服器**
   ```bash
   python manage.py runserver
   ```

### 前端設定

1. **進入前端目錄並安裝依賴**
   ```bash
   cd frontend
   npm install
   ```

2. **設定環境變數**
   
   在 `frontend/.env` 檔案中設定：
   ```env
   VITE_GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```

3. **啟動開發伺服器**
   ```bash
   npm run dev
   ```

4. **建置生產版本**
   ```bash
   npm run build
   ```

## 角色權限

系統根據使用者的 `role_id` 動態調整導航列與可存取的功能：

| role_id | 角色名稱 | 導航項目 | 登入後導向 |
|---------|----------|----------|------------|
| 1 | 乘客(會員) | 首頁、安心搭車行、活動服務站、無障礙體驗 | `/` |
| 2 | 司機 | 行程表、訂單、乘客管理 | `/driver/schedule` |
| 3 | 平台管理員 | 全域調度中心、服務區域配置、車隊管理、申請審核 | `/admin` |
| 4 | 司機組長 | 行程表、訂單、乘客管理、申請司機、訂單分配、小組行程 | `/driver/schedule` |

## 使用說明

### 路由說明

#### 通用頁面
| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/` | 平台首頁 | 系統入口頁面 |
| `/login` | 會員登入 | 統一登入頁面 |
| `/admin` | 後台管理 | 管理員專用後台 |

#### 乘客頁面
| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/booking` | 預約首頁 | 乘客預約入口 |
| `/form` | 預約表單 | 填寫預約資訊 |
| `/drivers` | 司機選擇 | 選擇可用司機 |
| `/history` | 預約紀錄 | 查看歷史預約 |

#### 司機頁面
| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/driver/schedule` | 行程表 | 查看每日行程 |
| `/driver/orders` | 訂單管理 | 管理訂單 |
| `/driver/passengers` | 乘客管理 | 查看乘客資訊 |

#### 組長頁面
| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/leader/dispatch` | 訂單分配 | 分派訂單給團隊 |
| `/leader/passengers` | 乘客管理 | 團隊乘客資訊 |
| `/leader/driver-request` | 申請司機 | 申請新司機 |
| `/leader/team-schedule` | 小組行程 | 團隊行程總覽 |

#### 管理員頁面
| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/manager/dispatch` | 全域調度中心 | 全平台調度 |
| `/manager/service-area` | 服務區域配置 | 服務範圍設定 |
| `/manager/fleet` | 車隊管理 | 管理所有司機 |
| `/manager/driver-requests` | 申請審核 | 審核司機申請 |

## API 端點

### 認證 API
| 方法 | 端點 | 說明 |
|------|------|------|
| POST | `/api/login/` | 使用者登入 |
| POST | `/api/logout/` | 使用者登出 |

### 預約 API
| 方法 | 端點 | 說明 |
|------|------|------|
| GET/POST | `/api/reservations/` | 預約列表與新增 |
| GET/PUT/DELETE | `/api/reservations/<id>/` | 單筆預約操作 |

### 司機 API
| 方法 | 端點 | 說明 |
|------|------|------|
| GET | `/api/drivers/` | 取得司機列表 |
| GET/PUT | `/api/driver-status/<id>/` | 司機狀態管理 |
| GET | `/api/driver-orders/` | 司機訂單查詢 |

### 團隊派單 API
| 方法 | 端點 | 說明 |
|------|------|------|
| GET | `/api/team-dispatch/` | 取得待派單訂單 |
| POST | `/api/team-dispatch/assign/` | 分配訂單給司機 |

### 通知 API
| 方法 | 端點 | 說明 |
|------|------|------|
| GET | `/api/notifications/` | 取得通知列表 |
| PATCH | `/api/notifications/` | 標記通知已讀 |

---

## 📝 開發備註

- 前端預設開發伺服器運行於 `http://localhost:5173`
- 後端 API 預設運行於 `http://localhost:8000`
- 確保 CORS 設定正確以允許前後端通訊
- 資料庫使用 Supabase PostgreSQL 雲端服務

## 🔐 資料庫角色表 (roles)

| id | name | 說明 |
|----|------|------|
| 1 | 會員 | 一般乘客 |
| 2 | 司機 | 一般司機 |
| 3 | 平台管理者 | 系統管理員 |
| 4 | 司機組長 | 團隊領隊 |

## 📄 授權

此專案為私人專案。

---

© 2024-2026 安心搭車行 - 專為無障礙交通服務設計
