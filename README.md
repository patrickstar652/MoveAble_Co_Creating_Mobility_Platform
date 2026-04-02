# 🚑 無障礙行動服務共創平台 (Accessible Travel Platform)

這是一套轉為行動不便者、高齡者以及專業照護需求所設計的**智慧無障礙出行解決方案**。透過平台，我們將「需求者」、「專業司機」與「輔具服務」緊密串聯，打造全方位的智慧移動社會。

---

## 🌟 核心特色 (Key Features)

*   **專業預約流程**：支援醫療/非醫療目的預約，內建爬梯機需求偵測與陪同者管理。
*   **精緻會員中心**：模組化管理「個案資料」、「常用地點」、「購買紀錄」與「陪同者」。
*   **加值生活館**：整合輔具租借與相關生活物資的購買與週期性配送服務。
*   **Antigravity 設計風格**：基於 Premium UI 理念，採用微動效、玻璃擬態以及高對比度排版。

---

## 🗺️ 路由導覽 (Routing Guide)

### 乘客與共用端 (Frontend Routes)
| 路徑 `Path`      | 功能說明 `Description` |
| :---             | :--- |
| `/`              | **入口首頁**：乘客預約入口與司機管理入口。 |
| `/login`         | **登入頁面**：整合於會員組件中的快捷登入。 |
| `/register`      | **註冊流程**：兩階段手機驗證與個案建檔。 |
| `/booking`       | **預約主頁**：查看當前進行中行程與回程建議。 |
| `/booking/form`  | **預約表單**：多步驟導引完成複雜的行程預約。 |
| `/member`        | **會員中心**：個人化中心，含所有資產與常用地點管理。 |
| `/history`       | **行程管理**：查看過去與未來預約，支援取消與爬梯機標誌。 |
| `/value-added`   | **加值服務**：探索加值服務與商品。 |

---

## 📂 檔案架構說明 (File Structure)

### 前端 (Frontend - `/frontend`)
*   `src/component/Member/`：**核心模組化組件**
    *   `MemberProfile.jsx`：基本帳號資料與手機驗證 Demo。
    *   `PassengerManager.jsx`：負責多個案與陪同者的管理。
    *   `LocationManager.jsx`：維護使用者的常用地點。
    *   `OrderHistoryTab.jsx`：管理加值服務的採購與地址更新。
*   `src/page/passenger/`：**業務頁面**
    *   `ReservationHistory.jsx`：行程清單邏輯與狀態過濾。
    *   `BookingForm.jsx`：預約算法核心與狀態控制。
*   `src/hooks/`：**自定義 Business Logic**
    *   `useMember.js`：封裝所有會員相關 API 存取。
    *   `useReservationHistory.js`：處理行程管理的分頁、過濾與狀態轉換。

### 後端 (Backend - `/backend`)
*   `reservation/models.py`：核心資料庫模型（Passenger, RideRecords, Companions）。
*   `reservation/views/`：
    *   `passenger_views.py`：提供乘客端所有的 API Endpoints。
    *   `auth_views.py`：執行手機號碼驗證與 JWT 發行。
*   `reservation/authentication.py`：**核心認證類別**，處理跨多表的 Token 驗證。

---

## 🛠️ 技術棧 (Tech Stack)

*   **前端**：React v18, Vite, Tailwind CSS, Lucide Icons, Framer Motion (規劃中)。
*   **後端**：Django v5.2, Django Rest Framework (DRF)。
*   **資料庫**：PostgreSQL (Supabase Hosting)。
*   **認證**：Custom JWT Authentication (無內建 Auth 依賴)。

---

## 🚀 快速啟動 (Quick Start)

### 1. 前端環境
```bash
cd frontend
npm install
npm run dev
```

### 2. 後端環境 (建議使用 Python 3.10+)
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Mac/Linux
pip install -r requirements.txt
python manage.py runserver
```

### 3. 環境變數 (.env)
請在 `backend/` 目錄建立 `.env` 檔案，需包含 `DB_NAME`, `DB_USER`, `DB_PASSWORD` 及 `SECRET_KEY` 等關鍵參數。

---

## 📝 開發注意事項
*   **Git 提交**：本專案已配置嚴格的 `.gitignore`，請勿強行上傳 `.env` 或 `db.sqlite3`。
*   **API 基底**：本地開發預設 API 位址為 `http://127.0.0.1:8000/api`。

© 2026 無障礙行動服務共創平台. Powered by Antigravity Design System.
