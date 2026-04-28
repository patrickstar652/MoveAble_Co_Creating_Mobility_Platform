import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";

// ========== 乘客組頁面 ==========
import ReservationHistory from "./page/passenger/ReservationHistory.jsx";
import BookingHome from "./page/passenger/BookingHome.jsx";
import BookingForm from "./page/passenger/BookingForm.jsx";
import PendingRide from "./page/passenger/PendingRide.jsx";
import BookingSuccess from "./page/passenger/BookingSuccess.jsx";
import Register from "./page/Register";
import Member from "./component/Member";

// ========== 司機組頁面 ==========
import Schedule from "./page/driver/Schedule.jsx";
// 小組長頁面
import OrderDistribute from "./page/leader/OrderDistribute.jsx";
import TeamStatus from "./page/leader/TeamStatus.jsx";
import TeamSchedule from "./page/leader/TeamSchedule.jsx";

// ========== 數據分析組 / 管理者頁面 ==========
import ServiceArea from "./page/Manager/ServiceArea.jsx";
import FleetManagement from "./page/Manager/FleetManagement.jsx";
import AdminTeamManagement from "./page/Manager/AdminTeamManagement.jsx";
import AdminTeamSplit from "./page/Manager/AdminTeamSplit.jsx";
import AdminDistricts from "./page/Manager/AdminDistricts.jsx";
import AdminDriverManagement from "./page/Manager/AdminDriverManagement.jsx";
import AdminRideOrders from "./page/Manager/AdminRideOrders.jsx";
import AdminPassengerManagement from "./page/Manager/AdminPassengerManagement.jsx";
import AdminPanel from "./component/AdminPanel";
import AdminServices from "./page/Manager/AdminServices.jsx";
import Destinations from "./page/Manager/Destinations.jsx";
import Regions from "./page/Manager/Regions.jsx";
import Passengers from "./page/Manager/Passengers.jsx";
import Drivers from "./page/Manager/Drivers.jsx";
import ValueAdded from "./page/Manager/Value.jsx";

// ========== 共用 ==========
import PlatformHome from "./page/PlatformHome.jsx";
// ========== 加值服務 ==========
import ValueAddedService from "./page/passenger/ValueAdded/ValueAddedService.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        index: true,
        element: <PlatformHome />,
      },

      // ========== 乘客組路由 ==========
      {
        path: "booking",
        element: <BookingHome />,
      },
      {
        path: "booking/form",
        element: <BookingForm />,
      },
      {
        path: "booking/pending",
        element: <PendingRide />,
      },
      {
        path: "booking/success",
        element: <BookingSuccess />,
      },
      {
        path: "history",
        element: <ReservationHistory />,
      },
      {
        path: "value-added",
        element: <ValueAddedService />,
      },

      // ========== 司機組路由 ==========
      {
        path: "driver/schedule",
        element: <Schedule />,
      },
      {
        path: "driver/dispatch",
        element: <OrderDistribute />,
      },
      {
        path: "driver/team-schedule",
        element: <TeamSchedule />,
      },

      // ========== 小組長路由（司機組） ==========
      {
        path: "leader/dispatch",
        element: <OrderDistribute />,
      },
      {
        path: "leader/team-schedule",
        element: <TeamSchedule />,
      },

      // ========== 管理者路由（數據分析組） ==========
      {
        path: "manager/service-area",
        element: <ServiceArea />,
      },
      {
        path: "manager/fleet",
        element: <FleetManagement />,
      },
    ],
  },
  // ========== 乘客組 — 獨立佈局頁面 ==========
  {
    path: "/member",
    element: <Member />,
  },
  {
    path: "/login",
    element: <Member />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  // ========== 數據分析組 — 後台管理 ==========
  {
    path: "/admin",
    element: <AdminPanel />,
  },
  {
    path: "/admin/passengers",
    element: <AdminPassengerManagement />,
  },
  {
    path: "/admin/teams",
    element: <TeamStatus />,
  },
  {
    path: "/admin/districts",
    element: <AdminDistricts />,
  },
  {
    path: "/admin/drivers",
    element: <AdminDriverManagement />,
  },
  {
    path: "/admin/orders",
    element: <AdminRideOrders />,
  },
  {
    path: "/admin/services",
    element: <AdminServices />,
  },
  {
    path: "/admin/analytics/destinations",
    element: <Destinations />,
  },
  {
    path: "/admin/analytics/regions",
    element: <Regions />,
  },
  {
    path: "/admin/analytics/passengers",
    element: <Passengers />,
  },
  {
    path: "/admin/analytics/drivers",
    element: <Drivers />,
  },
  {
    path: "/admin/analytics/value",
    element: <ValueAdded />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
