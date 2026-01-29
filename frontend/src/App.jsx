import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";
import Reservation from "./page/passenger/Reservation.jsx";
import Form from "./page/passenger/Form.jsx";
import DriverSelection from "./page/passenger/DriverSelection.jsx";
import ReservationHistory from "./page/passenger/ReservationHistory.jsx";
import BookingHome from "./page/passenger/BookingHome.jsx";
import PlatformHome from "./page/PlatformHome.jsx";
import Schedule from "./page/driver/Schedule.jsx";
import Order from "./page/driver/Order.jsx";
import PassengerManagementDriver from "./page/driver/PassengerManagement.jsx";
// Manager Pages
import DispatchCenter from "./page/Manager/DispatchCenter.jsx";
import ServiceArea from "./page/Manager/ServiceArea.jsx";
import FleetManagement from "./page/Manager/FleetManagement.jsx";
import DriverRequestReview from "./page/Manager/DriverRequestReview.jsx";
// Leader Pages
import OrderDistribute from "./page/leader/OrderDistribute.jsx";
import TeamStatus from "./page/leader/TeamStatus.jsx";
import TeamSchedule from "./page/leader/TeamSchedule.jsx";
import PassengerManagementLeader from "./page/leader/PassengerManagement.jsx";
import DriverRequest from "./page/leader/DriverRequest.jsx";

import Member from './component/Member';
import AdminPanel from './component/AdminPanel';

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        index: true,
        element: <PlatformHome />,
      },
      {
        path: "booking",
        element: <BookingHome />,
      },
      {
        path: "form",
        element: <Form />,
      },
      {
        path: "drivers",
        element: <DriverSelection />,
      },
      {
        path: "history",
        element: <ReservationHistory />,
      },
      // Driver Routes
      {
        path: "driver/schedule",
        element: <Schedule />,
      },
      {
        path: "driver/orders",
        element: <Order />,
      },
      {
        path: "driver/passengers",
        element: <PassengerManagementDriver />,
      },
      // Manager Routes (New Structure)
      {
        path: "manager/dispatch",
        element: <DispatchCenter />,
      },
      {
        path: "manager/service-area",
        element: <ServiceArea />,
      },
      {
        path: "manager/fleet",
        element: <FleetManagement />,
      },
      {
        path: "manager/driver-requests",
        element: <DriverRequestReview />,
      },
      // Leader Routes
      {
        path: "leader/dispatch",
        element: <OrderDistribute />,
      },
      {
        path: "leader/team",
        element: <TeamStatus />,
      },
      {
        path: "leader/team-schedule",
        element: <TeamSchedule />,
      },
      {
        path: "leader/passengers",
        element: <PassengerManagementLeader />,
      },
      {
        path: "leader/driver-request",
        element: <DriverRequest />,
      },
    ],
  },
  // 會員登入相關頁面 (獨立佈局)
  {
    path: "/member",
    element: <Member />,
  },
  {
    path: "/login",
    element: <Member />,
  },
  // 後台管理頁面 (獨立佈局)
  {
    path: "/admin",
    element: <AdminPanel />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
