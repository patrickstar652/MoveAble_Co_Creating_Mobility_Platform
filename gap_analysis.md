# 安心搭車行 — 現有系統 vs pseudocode_v4 差異分析

---

## 一、現有資料庫（Supabase）vs 新設計

### 現有表 → 新表的對應

| 現有表名 | 對應新表 | 狀態 | 說明 |
|---|---|---|---|
| `users` | `users` | ⚠️ 需修改 | 移除 `name`, `id_card_number`, `email`, `profile_image_url`, `date_joined`；改用 `user_role` varchar 取代 FK `role_id`；加 `is_active`, `created_at`, `updated_at` |
| `roles` | ❌ 刪除 | 🔴 不需要 | v4 改用 `users.user_role` ENUM，不再單獨開 roles 表 |
| `member_profile` | `passengers` | ⚠️ 需重建 | 欄位差距大：v4 有 `ltc_subsidy_type`, `health_condition`, `preferred_driver_id`, `contact_address`；現有的 `cert_number`, `cert_expiry`, `disability_type`, `certificate_image_url` 被移除 |
| `service_areas` | `districts` + `cities` | ⚠️ 需重建 | 現有只有 `city`+`district` 兩個 varchar；v4 拆成兩張表，有 `district_code`, `city_code` |
| `driver_profile` | `drivers` | ⚠️ 需修改 | 現有缺 `gender`, `license_photo_url`, `vehicle_registration_url`, `id_card_photo_url`, `has_stair_climber`, `notes`, `created_by`；移除 `address`, `emergency_contact`, `vehicle_model`, `license_number`, `driver_license_expiry` |
| `driver_status` | `driver_status` | ⚠️ 需修改 | 現有用 `Decimal` 存經緯度，v4 改用 `geography(POINT, 4326)`；加 `is_online` 取代 `is_available`+`status` 兩欄 |
| `teams` | `teams` | ⚠️ 需修改 | 現有只有 `team_name`+`area`FK；v4 需要 `team_code`, `district_id`, `status`, 移除 `leader_driver_id` |
| `reservation` | `rides` | ⚠️ 需大改 | 差距最大（見下方詳細比對） |
| `driver_notifications` | `driver_notifications` | ⚠️ 需修改 | 加 `type` 欄位，移除 `user` FK（改用 `driver_id` 即可） |

### 完全不存在、需新建的表

| 新表 | 對應虛擬碼 |
|---|---|
| `passengers` | §1.2 我要加入（取代 member_profile） |
| `companions` | §1.2 陪同者 |
| `ride_companions` | §2.1 每趟車的陪同者（如需多位） |
| `ride_assignments` | §3.1 + §3.2 + §3.3 派遣/搶單紀錄 |
| `team_split_requests` | §6.2 拆組審核 |
| `cities` | §6.3 行政區管理 |
| `products` | §7.1.2 團購商品 |
| `buy_record` | §7.2 購買紀錄 |
| `wish_items` | §7.1.1 許願清單 |
| `system_settings` | §9.1 + §9.2 系統參數 |
| `notifications` | §9.3 通知模板 + 推播 |

### `reservation` → `rides` 詳細對比

| 現有 reservation 欄位 | rides 對應 | 狀態 |
|---|---|---|
| `id` | `ride_id` | ✅ 改名 |
| `user_id` (BigInt) | `passenger_id` (FK → passengers) | ⚠️ 改為 FK |
| `pickup_location` (varchar) | `pickup_address` (text) | ⚠️ 改名+改型態 |
| `dropoff_location` (varchar) | `dropoff_address` (text) | ⚠️ 改名+改型態 |
| `datetime` | `ride_date` | ✅ 改名 |
| `status` | `status` | ⚠️ 值需擴充到 8 種 |
| `reserve_type` | `ride_purpose` | ⚠️ 改名，值改為 `medical`/`non_medical` |
| `notes` | `special_demand` | ⚠️ 改名+用途不同 |
| `actual_fare` | ❌ 移除 | v4 不記價格 |
| `is_driver_hidden` | ❌ 移除 | v4 不需要 |
| `owner_driver` (FK) | `driver_id` (FK) | ⚠️ 改名 |
| `executor_driver` (FK) | ❌ 移除 | v4 沒有分 owner/executor |
| `pickup_lat/lng` (Decimal) | `pickup_location` (geography) | ⚠️ 合併為 PostGIS POINT |
| `dropoff_lat/lng` (Decimal) | `dropoff_location` (geography) | ⚠️ 合併為 PostGIS POINT |
| `estimated_duration` | ❌ 移除 | |
| `actual_pickup_time` | ❌ 移除 | |
| `actual_completion_time` | `completed_at` | ⚠️ 改名 |
| ❌ 不存在 | `is_subsidized` | 🔴 新增 |
| ❌ 不存在 | `ride_type` (`go`/`return`) | 🔴 新增 |
| ❌ 不存在 | `pickup_description` | 🔴 新增 |
| ❌ 不存在 | `dropoff_description` | 🔴 新增 |
| ❌ 不存在 | `team_id` (FK) | 🔴 新增 |
| ❌ 不存在 | `assigned_driver_at` | 🔴 新增 |

---

## 二、現有後端 API vs 新需求

### 現有 API 端點

| 端點 | View | 對應虛擬碼 | 狀態 |
|---|---|---|---|
| `POST /api/login/` | `LoginView` | §1.1 | ⚠️ 需修改：移除 id_card/email 登入，改純 phone+password |
| `POST /api/logout/` | `LogoutView` | §1.1 | ✅ 保留 |
| `GET/POST /api/reservations/` | `ReservationListCreateView` | §2.1 | ⚠️ 需大改：配合 rides 新表+新欄位 |
| `GET/PUT/DELETE /api/reservations/<id>/` | `ReservationDetailView` | §2.1 | ⚠️ 需修改 |
| `GET /api/driver-orders/` | `DriverOrdersView` | §3.5 | ⚠️ 需修改：配合新 rides 表 |
| `GET/PATCH /api/team-dispatch/` | `TeamDispatchView` | §3.1 + §3.5.2 | ⚠️ 需大改：改用 ride_assignments |
| `GET/PATCH /api/driver-status/<id>/` | `DriverStatusUpdateView` | — | ⚠️ 需修改：配合 PostGIS |
| `GET /api/drivers/` | `DriverListView` | §5.2 | ⚠️ 需修改：配合新 drivers 表 |
| `GET/PATCH /api/notifications/` | `NotificationListView` | §9.3 | ⚠️ 需修改：配合新 notifications 表 |

### 完全不存在、需新建的 API

| 新 API | 對應虛擬碼 | 負責組 |
|---|---|---|
| `POST /api/register/` | §1.2 我要加入 | 乘客組 |
| `GET/POST /api/passengers/` | §5.1 乘客管理 | 乘客組 |
| `GET/PUT /api/passengers/<id>/` | §5.1 乘客編輯 | 乘客組 |
| `GET/POST /api/companions/` | §1.2 陪同者 | 乘客組 |
| `POST /api/rides/<id>/return/` | §2.2 我要回程 | 乘客組 |
| `GET/POST /api/products/` | §7.1.2 團購上架 | 乘客組 |
| `GET/POST /api/buy-records/` | §7.2 團購訂單 | 乘客組 |
| `GET /api/subsidy/` | §8.4 補助單 | 乘客組 |
| `POST /api/rides/<id>/accept/` | §3.3 司機接單 | 司機組 |
| `POST /api/rides/<id>/reject/` | §3.3 司機不接 | 司機組 |
| `GET/POST /api/ride-assignments/` | §3.1 派遣紀錄 | 司機組 |
| `GET/POST /api/teams/` | §6.1 小組設定 | 司機組 |
| `GET/POST /api/team-split/` | §6.2 拆組審核 | 司機組 |
| `GET/POST /api/districts/` | §6.3 行政區 | 司機組 |
| `GET /api/orders/dashboard/` | §8.1 訂單看板 | 數據組 |
| `GET /api/orders/abandoned/` | §8.2 棄單處理 | 數據組 |
| `GET /api/orders/return-trips/` | §8.3 回程管理 | 數據組 |
| `GET/PUT /api/settings/` | §9.1+§9.2 系統參數 | 數據組 |
| `GET/POST /api/wish-items/` | §7.1.1 許願清單 | 乘客組 |

---

## 三、現有前端頁面 vs 新需求

### 現有前端頁面 — 保留/修改/刪除

| 現有頁面 | 路由 | 對應虛擬碼 | 狀態 | 說明 |
|---|---|---|---|---|
| `PlatformHome.jsx` | `/` | §1 首頁 | ⚠️ 修改 | 加「我要加入」入口 |
| `Member.jsx` | `/member`, `/login` | §1.1 登入 | ⚠️ 修改 | 改為純 phone+password 登入 |
| `Register.jsx` | `/register` | §1.2 我要加入 | ⚠️ 大改 | 表單欄位需對齊 passengers 表 |
| `BookingHome.jsx` | `/booking` | §2 安心搭車行 | ⚠️ 修改 | 加「加值服務」入口 |
| `Form.jsx` | `/form` | §2.1 預約搭車 | ⚠️ 大改 | 加乘車用途/補助/陪同者/特殊需求 |
| `DriverSelection.jsx` | `/drivers` | §2.1.1 | ✅ 保留 | |
| `ReservationHistory.jsx` | `/history` | §2.2 行程記錄 | ⚠️ 大改 | 加「我要回程」、用途/補助顯示 |
| `Schedule.jsx` | `/driver/schedule` | §3.5 行程管理 | ⚠️ 修改 | 加 KPI 進度條 |
| `Order.jsx` | `/driver/orders` | §3.3 司機接單 | ⚠️ 大改 | 加接單/不接 +完整乘客資訊 |
| `PassengerManagement(Driver)` | `/driver/passengers` | §3.4.2 | ⚠️ 修改 | 配合新 passengers 表 |
| `AddSchedule.jsx` | — | §3.5.1 新增行程 | ⚠️ 修改 | 自拉客流程 |
| `EditSchedule.jsx` | — | — | ⚠️ 修改 | 配合新 rides 表 |
| `SetStatus.jsx` | — | — | 🔴 **可刪除** | 功能已併入 Schedule.jsx |
| `OrderDistribute.jsx` | `/leader/dispatch` | §3.1+§3.5.2 | ⚠️ 大改 | 搶單 UI + ride_assignments |
| `TeamStatus.jsx` | `/leader/team` | §3.4 | ⚠️ 修改 | 配合新 drivers/teams 表 |
| `TeamSchedule.jsx` | `/leader/team-schedule` | §3.5 | ⚠️ 修改 | 小組行程總覽 |
| `PassengerManagement(Leader)` | `/leader/passengers` | §3.4 | ⚠️ 修改 | 乘客共享視圖 |
| `DriverRequest.jsx` | `/leader/driver-request` | §6.2 拆組 | ⚠️ 大改 | 改為拆組申請 UI |
| `AdminPanel.jsx` | `/admin` | 後台入口 | ✅ 保留 | 已有 6 模組卡片 |
| `DispatchCenter.jsx` | `/manager/dispatch` | §8.1 訂單看板 | ⚠️ 大改 | 配合新 rides + assignments |
| `OrderStatus.jsx` | — | §8.1 | ⚠️ 修改 | 訂單看板子頁 |
| `ServiceArea.jsx` | `/manager/service-area` | §6.3 | ⚠️ 大改 | 改用 districts+cities |
| `FleetManagement.jsx` | `/manager/fleet` | §6.1 | ⚠️ 大改 | 配合新 teams/drivers 表 |
| `DriverRequestReview.jsx` | `/manager/driver-requests` | §6.2 | ⚠️ 大改 | 拆組審核 |
| `AdminOrderAssignment.jsx` | — | §8.1.3 手動介入 | ⚠️ 修改 | |
| `DriverList.jsx` | — | §5.2 | ⚠️ 修改 | 配合新 drivers 表 |
| `DriverSchedule.jsx` | — | — | ⚠️ 修改 | |
| `TeamArrangement.jsx` | — | §6.1 | ⚠️ 修改 | |

### 完全不存在、需新建的前端頁面

| 新頁面 | 對應虛擬碼 | 負責組 |
|---|---|---|
| 加值服務頁面 | §2.3 團購/許願/購買紀錄 | 乘客組 |
| 智慧補貨提醒元件 | §2.3.3 | 乘客組 |
| 後台 — 乘客管理 | §5.1 查詢/新增/編輯/長照/帳號 | 乘客組 |
| 後台 — 司機管理 | §5.2 查詢/新增/編輯/換組/帳號 | 乘客組 |
| 後台 — 團購管理 | §7 上架/訂單/流團 | 乘客組 |
| 後台 — 補助單管理 | §8.4 查詢/詳情 | 乘客組 |
| 後台 — 小組設定 | §6.1 查詢/新增/編輯 | 司機組 |
| 後台 — 拆組審核 | §6.2 審核流程 | 司機組 |
| 後台 — 行政區管理 | §6.3 行政區對應 | 司機組 |
| 後台 — 訂單看板 | §8.1 查詢/詳情/手動介入 | 數據組 |
| 後台 — 棄單處理 | §8.2 棄單列表/處理 | 數據組 |
| 後台 — 回程管理 | §8.3 請求列表/手動介入 | 數據組 |
| 後台 — 系統參數 | §9.1+§9.2+§9.3 | 數據組 |
| 後台 — 營運數據 | Dashboard | 數據組 |

---

## 四、可直接刪除的項目

| 項目 | 類型 | 原因 |
|---|---|---|
| `roles` 表 | DB | v4 改用 `users.user_role` varchar |
| `views_old_backup.py` | 後端 | 舊備份，已拆分完畢 |
| `SetStatus.jsx` | 前端 | 功能已併入 Schedule.jsx |
| `Reservation` model 的 `actual_fare` | DB 欄位 | v4 不記價格 |
| `Reservation` model 的 `is_driver_hidden` | DB 欄位 | v4 不需要 |
| `Reservation` model 的 `executor_driver` | DB 欄位 | v4 只有一個 driver_id |
| `Reservation` model 的 `estimated_duration` | DB 欄位 | v4 不需要 |
