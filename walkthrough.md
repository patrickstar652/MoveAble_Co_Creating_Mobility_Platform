# Phase 0 共同基礎 — 完成紀錄

## 完成的工作

### 1. 後端 views.py 拆分為 views/ 資料夾

原本 522 行的 `views.py` 拆成 4 個獨立檔案：

| 檔案 | 內容 | 負責組 |
|------|------|--------|
| [auth_views.py](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/backend/reservation/views/auth_views.py) | LoginView（支援 phone_number）、LogoutView | 共用 |
| [passenger_views.py](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/backend/reservation/views/passenger_views.py) | ReservationListCreateView、ReservationDetailView | 乘客組 |
| [driver_views.py](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/backend/reservation/views/driver_views.py) | DriverOrdersView、TeamDispatchView、DriverStatusUpdateView、DriverListView | 司機組 |
| [admin_views.py](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/backend/reservation/views/admin_views.py) | NotificationListView | 數據組 |

`__init__.py` 統一 re-export 所有 view，所以 `urls.py` 的 `from .views import ...` 不用改。

### 2. LoginView 支援手機號碼登入

```diff
-id_card_number = request.data.get('id_card_number') or request.data.get('email')
-user = Users.objects.get(id_card_number=id_card_number)
+phone_number = request.data.get('phone_number')
+id_card_number = request.data.get('id_card_number') or request.data.get('email')
+if phone_number:
+    user = Users.objects.get(phone_number=phone_number)
+else:
+    user = Users.objects.get(id_card_number=id_card_number)
```

向下相容：還是可以用 `id_card_number` 登入。

### 3. urls.py 加入組別區塊

render_diffs(file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/backend/reservation/urls.py)

### 4. App.jsx 路由加入組別註解

所有 imports 和 routes 都加上 `// ========== 乘客組 ==========` 等分隔註解。

### 5. 新增 AdminLayout.jsx 共用元件

[AdminLayout.jsx](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/frontend/src/component/AdminLayout.jsx) — 後台側邊欄 + 內容區，三組新增後台頁面都套這個。

### 6. AdminPanel.jsx 改為 Dashboard

[AdminPanel.jsx](file:///c:/Users/fachw/Desktop/%E5%AE%89%E5%BF%83%E6%90%AD%E8%BB%8A%E8%A1%8C/frontend/src/component/AdminPanel.jsx) — 從 317 行的單體管理頁面改為 Dashboard 入口（4 統計卡 + 6 模組卡片）。

## 驗證結果

- ✅ `vite build` 編譯成功，無錯誤
- ⚠️ Django 後端需在 venv 中驗證（本機未安裝 Django）

## 你還需要做的

- [ ] 在 Supabase 上新增 `Reservation` 的欄位（`purpose`、`is_subsidy` 等）
- [ ] 建 Git 分支：`dev/passenger`、`dev/driver`、`dev/analytics`
