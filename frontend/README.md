# 無障礙交通預約系統 (Barrier-Free Transportation Booking System)

一個為長照、復康服務設計的無障礙交通預約管理系統，提供乘客、司機、組長及管理員多角色功能。

## 🚀 技術棧

### 前端
- **React 18** - UI 框架
- **Vite** - 構建工具
- **React Router** - 路由管理
- **Axios** - HTTP 客戶端
- **Tailwind CSS** - 樣式框架
- **Lucide React** - 圖標庫

### 後端
- **Django 5.2** - Web 框架
- **Django REST Framework** - API 框架
- **SQLite** - 資料庫

## 📦 安裝與運行

### 前端啟動
```bash
cd frontend
npm install
npm run dev
```
訪問：http://localhost:5173

### 後端啟動
```bash
cd backend
python -m venv venv
./venv/Scripts/activate  # Windows
source venv/bin/activate  # macOS/Linux
pip install -r requirements.txt
python manage.py runserver
```
訪問：http://127.0.0.1:8000

## 🎯 核心功能

### 1. 登入系統
- ✅ 使用**身分證字號**作為登入帳號（取代電子郵件）
- ✅ 角色識別：乘客、司機、組長、管理員

### 2. 乘客功能
- ✅ **智能預約系統**
  - 2步驟預約流程（日期時段 → 行程資訊）
  - 14天內日曆視圖，顯示可用/忙碌時段
  - **時間微調器**：大數字顯示 + +/- 按鈕，精確到分鐘
  - 快速鍵選擇（:00、:15、:30、:45）
  - **強制地圖選點**：上下車地點僅能通過地圖選擇
- ✅ **預約規則**
  - 長照補助：提前 3~14 天
  - 自費服務：提前 30 分鐘~14 天
- ✅ 預約歷史記錄查詢
- ✅ 取消預約功能

### 3. 司機功能
- ✅ 訂單管理（接受/拒絕/更新狀態）
- ✅ 行程日曆檢視
- ✅ 乘客管理
  - 新增乘客資料
  - 轉讓乘客（需雙方同意）
- ✅ 司機狀態設定（可用/忙碌/離線）

### 4. 組長功能
- ✅ **調度中心**
  - 查看組內所有待派訂單
  - 手動分配訂單給組員
- ✅ **司機申請系統**
  - 填寫需求司機人數
  - 查看申請統計（待審核/已通過/已拒絕）
- ✅ 團隊行程總覽
- ✅ 團隊成員狀態監控

### 5. 管理員功能
- ✅ **司機申請審核**
  - 批准/拒絕新司機申請
  - 申請列表管理
- ✅ 車隊管理
- ✅ 服務區域設定
- ✅ 訂單分配與狀態監控

## 🔄 最近更新記錄

### 2026-01-27 (v1.5)
#### 前端改動
1. **預約系統強化**
   - ✅ 連接後端 API (`POST /api/reservations/`)
   - ✅ 自動獲取用戶資訊並創建預約
   - ✅ 成功後導向歷史記錄頁面
   
2. **地點選擇限制**
   - ✅ 移除手動輸入功能
   - ✅ 強制使用地圖選點
   - ✅ 輸入框改為只讀（`readOnly`）
   - ✅ 地圖按鈕視覺強化（藍色高亮）

3. **API 路由統一**
   - ✅ 修正所有前端 API 調用路徑
   - ✅ `/api/reservation/` → `/api/reservations/`（符合 RESTful 規範）
   - ✅ 影響文件：
     - `Form.jsx`
     - `ReservationHistory.jsx`
     - `BookingHome.jsx`
     - `Order.jsx`
     - `Schedule.jsx`
     - `EditSchedule.jsx`
     - `AddSchedule.jsx`
     - `TeamSchedule.jsx`

#### 後端改動
1. **API 路由重構**
   - ✅ `urls.py` 路由改為複數形式 (`reservations/`)
   - ✅ 保持 RESTful API 設計一致性

### 2026-01-26 (v1.4)
1. **時間選擇器 UI 重新設計**
   - ✅ 大號數字時間顯示 (6xl 字體)
   - ✅ +/- 按鈕微調分鐘 (循環 0-59)
   - ✅ 可直接輸入分鐘數
   - ✅ 保留快速鍵 (:00, :15, :30, :45)
   - ✅ 移除視覺化忙碌時段區塊

2. **模態框定位修正**
   - ✅ 時間選擇器模態框置中顯示
   - ✅ 修正原先卡在底部的問題

### 2026-01-25 (v1.3)
1. **預約流程合併**
   - ✅ 將日期/時間選擇合併為單一步驟
   - ✅ 點擊大時段 → 彈窗微調分鐘數
   - ✅ 顯示司機忙碌時段提示

### 2026-01-24 (v1.2)
1. **日期選擇規則放寬**
   - ✅ 允許當日預約（提前 30 分鐘）
   - ✅ 最長預約時間：14 天

### 2026-01-23 (v1.1)
1. **乘客管理功能**
   - ✅ 司機可新增乘客
   - ✅ 乘客轉讓功能（需雙方同意）

2. **司機申請系統**
   - ✅ 組長申請新增司機
   - ✅ 管理員審核介面

### 2026-01-22 (v1.0)
1. **登入系統更新**
   - ✅ 改用身分證字號登入（原為電子郵件）

## 📁 專案結構

```
UI/
├── frontend/               # React 前端
│   ├── src/
│   │   ├── component/     # 共用組件
│   │   ├── context/       # Context API (AuthContext)
│   │   ├── hooks/         # 自定義 Hooks
│   │   ├── page/          # 頁面組件
│   │   │   ├── passenger/ # 乘客功能
│   │   │   ├── driver/    # 司機功能
│   │   │   ├── leader/    # 組長功能
│   │   │   └── Manager/   # 管理員功能
│   │   └── utils/         # 工具函數
│   └── package.json
│
└── backend/               # Django 後端
    ├── backend/           # 專案設定
    ├── reservation/       # 主要應用
    │   ├── models.py      # 資料模型
    │   ├── views.py       # API Views
    │   ├── serializers.py # 序列化器
    │   └── urls.py        # 路由配置
    └── requirements.txt
```

## 🔌 API 端點

### 預約系統
- `GET /api/reservations/` - 獲取預約列表
- `POST /api/reservations/` - 創建新預約
- `GET /api/reservations/{id}/` - 獲取單個預約
- `PATCH /api/reservations/{id}/` - 更新預約狀態
- `DELETE /api/reservations/{id}/` - 刪除預約

### 認證
- `POST /api/login/` - 登入
- `POST /api/logout/` - 登出

### 司機管理
- `GET /api/drivers/` - 獲取司機列表
- `GET /api/driver-status/{id}/` - 獲取司機狀態
- `PATCH /api/driver-status/{id}/` - 更新司機狀態

### 組長功能
- `GET /api/team-dispatch/` - 獲取組內訂單
- `PATCH /api/team-dispatch/` - 分配訂單

## 🐛 已知問題

- [ ] 地圖選點功能使用模擬數據
- [ ] 需要實際地圖 API 整合（Google Maps / OpenStreetMap）
- [ ] 部分頁面使用 mock data（待後端 API 完善）

## 📝 開發注意事項

1. **前端開發**
   - API Base URL: `http://127.0.0.1:8000/api`
   - 所有 API 調用使用 `/api/reservations/`（複數）
   - 使用 `useAuth` Hook 獲取當前用戶

2. **後端開發**
   - 確保 CORS 設定正確
   - API 路由統一使用複數形式
   - 遵循 RESTful 設計原則

## 📄 授權

此專案為內部開發項目。

---

**最後更新時間**: 2026-01-27
**版本**: v1.5
