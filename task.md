# 安心搭車行 — 全功能開發 Checklist（依 pseudocode_v4）

---

## Phase 0：資料庫重建（Supabase）

> 所有表直接在 Supabase Dashboard 操作，不走 Django migration

### 🔴 需刪除的表
- [ ] 刪除 `roles` 表（改用 `users.user_role`）

### ⚠️ 需修改的現有表

- [ ] `users`：移除 `name`, `id_card_number`, `email`, `profile_image_url`, `date_joined`；加 `user_role` varchar(20)、`is_active` boolean、`updated_at`；移除 `role` FK
- [ ] `reservation` → 重命名為 `rides`：大幅修改欄位（見 gap_analysis.md）
- [ ] `driver_profile` → 重命名為 `drivers`：加 `gender`, `license_photo_url`, `vehicle_registration_url`, `id_card_photo_url`, `has_stair_climber`, `notes`, `created_by`；移除 `address`, `emergency_contact`, `vehicle_model`, `license_number`, `driver_license_expiry`
- [ ] `driver_status`：啟用 PostGIS extension；`current_lat`+`current_lng` 改為 `current_location` geography(POINT, 4326)；`is_available`+`status` 合併為 `is_online`
- [ ] `teams`：加 `team_code`, `district_id` FK, `status`, `created_at`, `updated_at`；移除 `team_name`
- [ ] `service_areas` → 拆為 `cities` + `districts`
- [ ] `member_profile` → 刪除，由 `passengers` 取代
- [ ] `driver_notifications`：加 `type` varchar(30)

### 🔴 需新建的表

- [ ] `passengers`（§1.2 乘客表單）
- [ ] `companions`（§1.2 陪同者）
- [ ] `ride_companions`（§2.1 每趟車的陪同者）
- [ ] `rides`（§2.1 預約表單 — 如果選擇新建而非修改 reservation）
- [ ] `ride_assignments`（§3.1+3.2+3.3 派遣/搶單紀錄）
- [ ] `team_split_requests`（§6.2 拆組審核）
- [ ] `cities`（§6.3 縣市）
- [ ] `districts`（§6.3 行政區）
- [ ] `products`（§7.1.2 團購商品）
- [ ] `buy_record`（§7.2 購買紀錄）
- [ ] `wish_items`（§7.1.1 許願清單）
- [ ] `system_settings`（§9.1+9.2 系統參數）
- [ ] `notifications`（§9.3 通知+推播）

### 驗證
- [ ] 所有 FK 關係在 Supabase 設定正確
- [ ] PostGIS extension 已啟用
- [ ] 舊資料遷移（如有）

---

## Phase 1：後端 models.py 同步

> 配合 Supabase 新表結構更新 Django models（managed=False）

- [ ] 更新 `Users` model
- [ ] 新增 `Passengers` model（取代 MemberProfile）
- [ ] 新增 `Companions` model
- [ ] 新增 `RideCompanions` model
- [ ] 更新 `Reservation` → `Rides` model
- [ ] 更新 `DriverProfile` → `Drivers` model
- [ ] 更新 `DriverStatus` model
- [ ] 更新 `Teams` model
- [ ] 新增 `Cities` model
- [ ] 新增 `Districts` model
- [ ] 新增 `RideAssignments` model
- [ ] 新增 `TeamSplitRequests` model
- [ ] 新增 `Products` model
- [ ] 新增 `BuyRecord` model
- [ ] 新增 `WishItems` model
- [ ] 新增 `SystemSettings` model
- [ ] 新增 `Notifications` model
- [ ] 更新 `DriverNotifications` model
- [ ] 刪除 `Roles` model
- [ ] 刪除 `MemberProfile` model
- [ ] 刪除 `ServiceAreas` model
- [ ] 刪除 `views_old_backup.py`

---

## Phase 2：後端 API 開發

### 🧑‍🦽 乘客組 API（passenger_views.py）

- [ ] 修改 `LoginView`：純 phone+password 登入，移除 id_card/email
- [ ] 新增 `POST /api/register/`：§1.2 乘客註冊
- [ ] 新增 `GET/POST /api/passengers/`：§5.1 乘客管理
- [ ] 新增 `GET/PUT /api/passengers/<id>/`：§5.1 乘客編輯
- [ ] 新增 `GET/POST /api/companions/`：§1.2 陪同者 CRUD
- [ ] 修改 `ReservationListCreateView`：配合 rides 新欄位
- [ ] 修改 `ReservationDetailView`：配合 rides 新欄位
- [ ] 新增 `POST /api/rides/<id>/return/`：§2.2 我要回程
- [ ] 新增 `GET/POST /api/products/`：§7.1.2 團購上架
- [ ] 新增 `GET/POST /api/buy-records/`：§7.2 團購訂單
- [ ] 新增 `GET/POST /api/wish-items/`：§7.1.1 許願清單

### 🚗 司機組 API（driver_views.py）

- [ ] 修改 `DriverOrdersView`：配合新 rides 表
- [ ] 修改 `TeamDispatchView`：改用 ride_assignments 搶單
- [ ] 修改 `DriverStatusUpdateView`：配合 PostGIS
- [ ] 修改 `DriverListView`：配合新 drivers 表
- [ ] 新增 `POST /api/rides/<id>/accept/`：§3.3 司機接單
- [ ] 新增 `POST /api/rides/<id>/reject/`：§3.3 司機不接
- [ ] 新增 `GET/POST /api/ride-assignments/`：§3.1 派遣紀錄
- [ ] 新增 `GET/POST /api/teams/`：§6.1 小組設定
- [ ] 新增 `GET/PUT /api/teams/<id>/`：§6.1 小組編輯
- [ ] 新增 `GET/POST /api/team-split/`：§6.2 拆組申請
- [ ] 新增 `PUT /api/team-split/<id>/review/`：§6.2 拆組審核
- [ ] 新增 `GET/POST /api/districts/`：§6.3 行政區管理

### 📊 數據組 API（admin_views.py）

- [ ] 新增 `GET /api/orders/dashboard/`：§8.1 訂單看板
- [ ] 新增 `PATCH /api/orders/<id>/assign/`：§8.1.3 手動指派
- [ ] 新增 `GET /api/orders/abandoned/`：§8.2 棄單列表
- [ ] 新增 `PATCH /api/orders/<id>/reassign/`：§8.2 重新派單
- [ ] 新增 `GET /api/orders/return-trips/`：§8.3 回程管理
- [ ] 新增 `GET/PUT /api/settings/`：§9.1+9.2 系統參數
- [ ] 修改 `NotificationListView`：配合新 notifications 表
- [ ] 新增 `POST /api/notifications/push/`：§9.3.2 手動推播

### 後端 urls.py
- [ ] 新增所有上述端點到 urls.py
- [ ] 保持組別註解分隔

---

## Phase 3：前端頁面開發

### 🧑‍🦽 乘客組 — 前台

#### §1 首頁 + 登入/註冊
- [ ] `PlatformHome.jsx`：加「我要加入」入口按鈕
- [ ] `Member.jsx`（登入）：改為純 phone+password
- [ ] `Register.jsx`：表單欄位對齊 passengers 表（姓名/手機/身分別/住家地址/身體狀況/陪同者/指定司機/備註）

#### §2.1 預約搭車
- [ ] `Form.jsx`：加「乘車用途」下拉（醫療/非醫療）
- [ ] `Form.jsx`：加「補助/自費」判斷邏輯
- [ ] `Form.jsx`：加「陪同者」選擇區塊
- [ ] `Form.jsx`：加「特殊需求（爬梯機）」勾選
- [ ] `Form.jsx`：加「上/下車地點描述」下拉

#### §2.2 行程記錄
- [ ] `ReservationHistory.jsx`：加「我要回程」按鈕
- [ ] `ReservationHistory.jsx`：回程建立回程訂單 API
- [ ] `ReservationHistory.jsx`：歷史行程顯示用途/補助

#### §2.3 加值服務（新頁面）
- [ ] 新增 `ValueAddedService.jsx`：團購/許願/購買紀錄入口
- [ ] 新增 `GroupPurchase.jsx`：§2.3.1 團購加一
- [ ] 新增 `WishList.jsx`：我要許願
- [ ] 新增 `PurchaseHistory.jsx`：§2.3.2 購買紀錄
- [ ] 新增「智慧補貨提醒」元件：§2.3.3

### 🧑‍🦽 乘客組 — 後台

- [ ] 新增 `AdminPassengers.jsx`：§5.1 乘客管理（查詢/新增/編輯/長照/帳號）
- [ ] 新增 `AdminDrivers.jsx`：§5.2 司機管理（查詢/新增/編輯/換組/帳號）
- [ ] 新增 `AdminGroupPurchase.jsx`：§7 加值服務管理（上架/訂單/流團）

---

### 🚗 司機組 — 前台

#### §3.3 司機接單
- [ ] `Order.jsx`：顯示完整乘客資訊（姓名/電話/用途/特殊需求）
- [ ] `Order.jsx`：接單/不接按鈕 + 呼叫 accept/reject API
- [ ] `Order.jsx`：不接 → 通知小組長

#### §3.4 個資維護
- [ ] `PassengerManagement(Driver).jsx`：配合新 passengers 表

#### §3.5 行程管理
- [ ] `Schedule.jsx`：即將到來 / 歷史紀錄 tab
- [ ] `Schedule.jsx`：KPI 進度條（400×13）
- [ ] `AddSchedule.jsx`：自拉客 → 新增乘客 → 組長確認流程

#### §3.1 + §3.5.2 小組長功能
- [ ] `OrderDistribute.jsx`：搶單 UI（ride_assignments）
- [ ] `OrderDistribute.jsx`：接單評估（KPI/需求/時段）
- [ ] `TeamStatus.jsx`：配合新 drivers/teams 表
- [ ] `TeamSchedule.jsx`：小組行程總覽
- [ ] `DriverRequest.jsx`：改為拆組申請 UI（team_split_requests）

### 🚗 司機組 — 後台

- [ ] 新增 `AdminTeams.jsx`：§6.1 小組設定（查詢/新增/編輯/乘客分配）
- [ ] 新增 `AdminTeamSplit.jsx`：§6.2 拆組審核
- [ ] 新增 `AdminDistricts.jsx`：§6.3 行政區管理

---

### 📊 數據組 — 後台

- [ ] 新增/改造 `AdminOrders.jsx`：§8.1 訂單看板（查詢/篩選/詳情/手動介入/補助判定紀錄）
- [ ] 新增 `AdminAbandon.jsx`：§8.2 棄單處理（列表/重新派單/通知乘客）
- [ ] 新增 `AdminReturnTrip.jsx`：§8.3 回程管理（請求列表/手動介入）
- [ ] 新增 `AdminSettings.jsx`：§9 系統參數（乘車/小組/通知）
- [ ] 新增 `AdminAnalytics.jsx`：營運數據 Dashboard

---

### 共用

#### 前端 App.jsx 路由
- [ ] 新增加值服務相關路由
- [ ] 新增後台子頁面路由（/admin/members, /admin/teams, /admin/orders, /admin/services, /admin/settings, /admin/analytics）
- [ ] 移除 `SetStatus.jsx` 路由（如有）

#### Navbar.jsx
- [ ] 配合新頁面更新導航選項

#### 清理
- [ ] 刪除 `SetStatus.jsx`
- [ ] 刪除 `views_old_backup.py`

---

## Phase 4：整合測試

### 核心流程測試
- [ ] 乘客註冊 → 登入 → 預約搭車
- [ ] 訂單 → 系統分配小組 → 小組長搶單 → 接單評估 → 指派司機
- [ ] 司機接單 → 狀態更新（前往中 → 已抵達 → 行程中 → 已完成）
- [ ] 乘客看到司機資訊與訂單狀態
- [ ] 我要回程 → 回程三順位派遣
- [ ] 棄單 → 後台處理 → 重新派單或通知乘客
- [ ] 補助判定流程（長照資格 → 醫療目的 → 提前天數 → 額度）

### 加值服務測試
- [ ] 管理者揪團 → 乘客加購 → 成團 → 出貨 → 簽收
- [ ] 乘客許願 → 管理者發起團購 → 系統發送「許願開團成功」通知給有許願的乘客
- [ ] 團購成團 → 後台出貨 → 系統發送「商品出貨通知」給訂購乘客

### 後台測試
- [ ] 會員管理 CRUD（乘客+司機）
- [ ] 小組設定 + 拆組審核
- [ ] 行政區管理
- [ ] 訂單看板篩選 + 手動介入
- [ ] 系統參數修改

### 其他
- [ ] 手機版 RWD
- [ ] 角色 Navbar 正確（乘客/司機/組長/管理者）
- [ ] 各角色只能看到對應功能
