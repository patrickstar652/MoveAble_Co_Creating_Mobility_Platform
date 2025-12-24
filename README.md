# 🚗 安心搭車行

一個專為無障礙交通服務設計的車輛預約調度管理系統。提供乘客預約、司機管理、團隊調度等完整功能。

## 📋 目錄

- [專案簡介](#專案簡介)
- [功能特色](#功能特色)
- [技術架構](#技術架構)
- [專案結構](#專案結構)
- [安裝與設定](#安裝與設定)
- [使用說明](#使用說明)
- [API 端點](#api-端點)

---

## 專案簡介

「安心搭車行」是一個全方位的無障礙交通預約系統，致力於為有特殊需求的乘客提供安全、便捷的交通服務。系統整合乘客預約、司機調度、團隊管理等功能，實現高效率的車輛調度管理。

## 功能特色

### 🧑‍🦽 乘客端
- **線上預約** - 快速填寫預約表單，選擇日期時間與上下車地點
- **自動指派** - 系統根據會員資料自動指派專屬司機
- **預約紀錄** - 查詢歷史預約記錄
- **回程呼叫** - 看診結束後一鍵呼叫返程車輛

### 🚕 司機端
- **行程管理** - 查看每日行程安排
- **狀態設定** - 即時更新接單狀態（可接單/忙碌中/休息中）
- **訂單處理** - 接收並管理乘客訂單

### 👥 團隊領隊
- **派單調度** - 將訂單分配給團隊成員
- **團隊狀態** - 監控團隊成員即時狀態
- **班表管理** - 查看團隊成員排班

### 🏢 管理端
- **司機管理** - 司機資料的新增、編輯、查詢
- **訂單監控** - 全平台訂單狀態追蹤
- **排班管理** - 司機班表設定與管理
- **團隊編排** - 司機分組與團隊配置
- **服務區域** - 設定可服務的地區範圍

## 技術架構

### 前端 (Frontend)
| 技術 | 版本 | 說明 |
|------|------|------|
| React | 19.1.1 | 前端框架 |
| Vite | 7.1.7 | 建構工具 |
| React Router DOM | 7.9.5 | 路由管理 |
| Tailwind CSS | 4.1.16 | CSS 框架 |
| Axios | 1.13.2 | HTTP 請求 |
| Lucide React | 0.560.0 | 圖標庫 |

### 後端 (Backend)
| 技術 | 版本 | 說明 |
|------|------|------|
| Django | 4.2.17 | 後端框架 |
| Django REST Framework | 3.14.0 | RESTful API |
| PostgreSQL | - | 資料庫 |
| psycopg2-binary | 2.9.10 | PostgreSQL 連接器 |
| django-cors-headers | 4.3.1 | 跨域請求處理 |
| Gunicorn | 21.2.0 | WSGI 伺服器 |

## 專案結構

```
安心搭車行/
├── frontend/                    # 前端專案
│   ├── src/
│   │   ├── component/          # 共用元件
│   │   ├── hooks/              # 自訂 Hooks
│   │   ├── page/               # 頁面元件
│   │   │   ├── passenger/      # 乘客相關頁面
│   │   │   ├── driver/         # 司機相關頁面
│   │   │   ├── leader/         # 團隊領隊頁面
│   │   │   └── Manager/        # 管理端頁面
│   │   ├── utils/              # 工具函式
│   │   ├── App.jsx             # 主應用程式 & 路由設定
│   │   └── main.jsx            # 進入點
│   └── package.json
│
├── backend/                     # 後端專案
│   ├── backend/                # Django 設定
│   ├── reservation/            # 預約模組
│   │   ├── models.py           # 資料模型
│   │   ├── views.py            # API 視圖
│   │   ├── serializers.py      # 序列化器
│   │   └── urls.py             # URL 路由
│   ├── manage.py
│   ├── requirements.txt
│   └── .env                    # 環境變數
│
└── README.md
```

## 安裝與設定

### 環境需求
- Node.js 18+
- Python 3.10+
- PostgreSQL 14+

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
   DATABASE_URL=postgres://user:password@localhost:5432/dbname
   ```

4. **執行資料庫遷移**
   ```bash
   python manage.py migrate
   ```

5. **啟動開發伺服器**
   ```bash
   python manage.py runserver
   ```

### 前端設定

1. **進入前端目錄並安裝依賴**
   ```bash
   cd frontend
   npm install
   ```

2. **啟動開發伺服器**
   ```bash
   npm run dev
   ```

3. **建置生產版本**
   ```bash
   npm run build
   ```

## 使用說明

### 路由說明

| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/` | 平台首頁 | 系統入口頁面 |
| `/booking` | 預約首頁 | 乘客預約入口 |
| `/form` | 預約表單 | 填寫預約資訊 |
| `/drivers` | 司機選擇 | 選擇可用司機 |
| `/history` | 預約紀錄 | 查看歷史預約 |
| `/driver/schedule` | 司機行程 | 司機查看每日行程 |
| `/driver/status` | 狀態設定 | 司機設定接單狀態 |
| `/driver/orders` | 訂單管理 | 司機管理訂單 |
| `/leader/dispatch` | 派單調度 | 領隊分派訂單 |
| `/leader/team` | 團隊狀態 | 領隊監控團隊 |
| `/leader/team-schedule` | 團隊班表 | 領隊查看班表 |
| `/manager/drivers` | 司機列表 | 管理司機資料 |
| `/manager/orders` | 訂單狀態 | 管理所有訂單 |
| `/manager/schedule` | 排班管理 | 設定司機班表 |
| `/manager/team-arrangement` | 團隊編排 | 配置司機團隊 |
| `/manager/service-area` | 服務區域 | 設定服務範圍 |

## API 端點

### 主要 API 路由

| 方法 | 端點 | 說明 |
|------|------|------|
| GET/POST | `/api/reservations/` | 預約列表與新增 |
| GET/PUT/DELETE | `/api/reservations/<id>/` | 單筆預約操作 |
| GET | `/api/drivers/` | 取得司機列表 |
| GET/PUT | `/api/driver-status/<id>/` | 司機狀態管理 |
| GET | `/api/team-dispatch/` | 團隊派單相關 |
| GET | `/api/service-areas/` | 服務區域列表 |

---

## 📝 開發備註

- 前端預設開發伺服器運行於 `http://localhost:5173`
- 後端 API 預設運行於 `http://localhost:8000`
- 確保 CORS 設定正確以允許前後端通訊

## 📄 授權

此專案為私人專案。

---

© 2024 安心搭車行 - 專為無障礙交通服務設計
