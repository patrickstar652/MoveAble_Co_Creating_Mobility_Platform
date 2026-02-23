# 安心搭車行 — 全功能 Checklist

> ⏰ 截止日：**2026/02/27（五）** 完成開發，留時間驗收
> 📅 工作天：2/23（一）→ 2/27（五），共 5 天

---

## 🔀 Git 分工合作流程

### Step 1：建立分支（組長做一次）

```bash
# 先確保 main 是最新的
git checkout main
git pull origin main

# 建立三組分支
git branch dev/passenger
git branch dev/driver
git branch dev/analytics

# 推到遠端
git push origin dev/passenger dev/driver dev/analytics
```

### Step 2：各組開工（每個人第一次）

```bash
# 乘客組的人
git checkout dev/passenger

# 司機組的人
git checkout dev/driver

# 數據組的人
git checkout dev/analytics
```

### Step 3：每天的工作流程

```bash
# 1. 開工前先拉最新
git pull origin dev/你的組

# 2. 寫 code...

# 3. 存檔 + 推上去
git add .
git commit -m "feat(passenger): 預約表單加乘車用途"
git push origin dev/你的組
```

### Step 4：合併到 main（整合日 Day 5）

```bash
# 組長操作：一組一組合併
git checkout main
git pull origin main

# 先合併乘客組
git merge dev/passenger
# 如有衝突 → 解決 → git add . → git commit

# 再合併司機組
git merge dev/driver

# 最後合併數據組
git merge dev/analytics

git push origin main
```

### ⚠️ 防衝突規則

| 規則 | 說明 |
|------|------|
| **不碰別組的目錄** | 乘客組碰 `page/passenger/` + `page/admin/passenger/`，司機組碰 `page/driver/` + `page/leader/` + `page/admin/driver/`，數據組碰 `page/Manager/` + `page/admin/analytics/` |
| **共用檔案改前通知** | `models.py`、`App.jsx`、`urls.py`、`Navbar.jsx` 改之前在群組說 |
| **Commit 格式** | `feat(passenger): 描述` / `feat(driver): 描述` / `feat(analytics): 描述` |
| **不要 force push** | 永遠用 `git push`，不要用 `git push -f` |

---

## Day 1（2/23 一）— 共同基礎 Phase 0

> 三組一起做，做完才能分頭開發

### 後端 models.py
- [ ] `Reservation` 加欄位：`purpose`、`is_subsidy`、`companion_count`、`special_needs`、`return_trip_id`、`abandon_reason`（⚠️ 你自行上 Supabase 做）
- [ ] 新增 `Companions` model（⚠️ Supabase）
- [ ] 新增 `SystemParams` model（⚠️ Supabase）
- [ ] 確認 `MemberProfile` 欄位（⚠️ Supabase）
- [ ] 跑 migration（⚠️ Supabase）

### 後端 views.py 拆分
- [x] 建立 `views/` 資料夾，加 `__init__.py` ✅
- [x] 拆出 `views/auth_views.py`（LoginView 支援 phone_number, LogoutView）✅
- [x] 拆出 `views/passenger_views.py`（ReservationListCreateView, ReservationDetailView）✅
- [x] 拆出 `views/driver_views.py`（DriverOrdersView, TeamDispatchView, DriverStatusUpdateView, DriverListView）✅
- [x] 拆出 `views/admin_views.py`（NotificationListView）✅
- [x] 原 `views.py` 改名為 `views_old_backup.py` ✅

### 後端 urls.py 加註解分隔
- [x] 加入共用/乘客組/司機組/數據組區塊註解 ✅

### 前端 App.jsx 路由加註解分隔
- [x] imports 和 routes 都加上組別註解 ✅

### 前端共用元件
- [x] 新增 `AdminLayout.jsx`（後台側邊欄 + 內容區共用殼）✅
- [x] `AdminPanel.jsx` 改為 Dashboard 入口（6 模組卡片）✅

### Git 建立分支
- [ ] 建立 `dev/passenger`、`dev/driver`、`dev/analytics` 分支

### 驗證
- [x] `vite build` 前端編譯成功 ✅
- [ ] `python manage.py runserver` 後端啟動（需 Django 環境）
- [ ] 現有功能沒有壞掉

---

## Day 2-3（2/24-25 二三）— 各組核心開發

### 🧑‍🦽 乘客組

#### 前台 — 預約搭車 §2.1
- [ ] `Form.jsx`：加入「乘車用途」下拉
- [ ] `Form.jsx`：加入「補助/自費」自動判斷邏輯
- [ ] `Form.jsx`：加入「陪同者」區塊
- [ ] `Form.jsx`：加入「特殊需求」勾選

#### 前台 — 行程記錄 §2.2
- [ ] `ReservationHistory.jsx`：加「我要回程」按鈕
- [ ] `ReservationHistory.jsx`：回程建立回程訂單
- [ ] `ReservationHistory.jsx`：歷史行程顯示用途、補助

#### 後端 — 乘客 API
- [ ] `LoginView` 改用 phone_number（✅ 已完成在 auth_views.py）
- [ ] 新增 `POST api/register/`
- [ ] 新增 OTP API（mock）
- [ ] `ReservationListCreateView` 支援新欄位

#### 後台 — 乘客組負責的管理頁面（含全部會員管理）
- [ ] `page/admin/passenger/AdminPassengers.jsx`：§5.1 乘客管理（查詢/新增/編輯/帳號狀態）
- [ ] `page/admin/passenger/AdminDrivers.jsx`：§5.2 司機管理（查詢/新增/編輯/換組/帳號狀態）
- [ ] `page/admin/passenger/AdminGroupPurchase.jsx`：§7 加值服務管理（團購上架/訂單出貨）
- [ ] `page/admin/passenger/AdminSubsidy.jsx`：§8.4 補助單管理
- [ ] 後端 `views/passenger_views.py` 加入對應 API

---

### 🚗 司機組

#### 前台 — 司機接單 §3.3
- [ ] `Order.jsx`：訂單卡片顯示完整乘客資訊
- [ ] `Order.jsx`：接單/不接按鈕 + API
- [ ] `Order.jsx`：不接 → 通知小組長

#### 前台 — 行程管理 §3.5
- [ ] `Schedule.jsx`：即將到來 / 歷史紀錄 tab
- [ ] `Schedule.jsx`：KPI 進度條
- [ ] `AddSchedule.jsx`：自拉客流程

#### 後端 — 司機 API
- [ ] `DriverOrdersView` 回傳新欄位
- [ ] `TeamDispatchView` 搶單邏輯
- [ ] 新增 accept/reject API

#### 後台 — 司機組負責的管理頁面
- [ ] `page/admin/driver/AdminTeams.jsx`：§6.1 小組設定
- [ ] `page/admin/driver/AdminTeamSplit.jsx`：§6.2 拆組審核
- [ ] `page/admin/driver/AdminDistricts.jsx`：§6.3 行政區管理
- [ ] 後端 `views/driver_views.py` 加入對應 API

---

### 📊 數據分析組
- [ ] 研讀資料表欄位
- [ ] 規劃分析方向
- [ ] 使用 `page/Manager/` 頁面改造

#### 後台 — 數據組負責的管理頁面
- [ ] `page/admin/analytics/AdminAnalytics.jsx`：營運數據 Dashboard
- [ ] `page/admin/analytics/AdminOrders.jsx`：§8.1 訂單看板
- [ ] `page/admin/analytics/AdminAbandon.jsx`：§8.2 棄單處理
- [ ] `page/admin/analytics/AdminReturnTrip.jsx`：§8.3 回程管理
- [ ] `page/admin/analytics/AdminSettings.jsx`：§9 系統參數設定
- [ ] 後端 `views/admin_views.py` 加入對應 API

---

## Day 4-5（2/26-27 四五）— 進階功能 + 整合

### 🧑‍🦽 乘客組
- [ ] 訂單狀態即時顯示
- [ ] 加值服務頁面（如時間允許）
- [ ] 確認回程 API

### 🚗 司機組
- [ ] `OrderDistribute.jsx`：搶單 UI
- [ ] `TeamSchedule.jsx`：小組行程總覽
- [ ] `TeamStatus.jsx`：成員狀態
- [ ] 回程派遣邏輯

### 📊 數據分析組
- [ ] 營運數據頁面
- [ ] 後台其他功能

---

## Day 5（2/27 五）— 整合測試

- [ ] 乘客註冊 → 登入 → 預約
- [ ] 訂單 → 小組長看到 → 搶單 → 指派
- [ ] 司機接單 → 狀態更新
- [ ] 乘客看到狀態
- [ ] 我要回程 → 回程訂單
- [ ] 後台看到所有訂單
- [ ] 手機版 RWD
- [ ] 角色 Navbar 正確
