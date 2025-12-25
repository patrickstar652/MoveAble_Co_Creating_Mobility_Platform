import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";
import Reservation from "./page/passenger/Reservation.jsx";
import Form from "./page/passenger/Form.jsx";
import DriverSelection from "./page/passenger/DriverSelection.jsx";
import ReservationHistory from "./page/passenger/ReservationHistory.jsx";
import BookingHome from "./page/passenger/BookingHome.jsx";
import PlatformHome from "./page/PlatformHome.jsx";
import Schedule from "./page/driver/Schedule.jsx";
import SetStatus from "./page/driver/SetStatus.jsx";
import Order from "./page/driver/Order.jsx";
// Manager Pages
import DispatchCenter from "./page/Manager/DispatchCenter.jsx";
import ServiceArea from "./page/Manager/ServiceArea.jsx";
import FleetManagement from "./page/Manager/FleetManagement.jsx";
// Leader Pages
import OrderDistribute from "./page/leader/OrderDistribute.jsx";
import TeamStatus from "./page/leader/TeamStatus.jsx";
import TeamSchedule from "./page/leader/TeamSchedule.jsx";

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
        path: "driver/status",
        element: <SetStatus />,
      },
      {
        path: "driver/orders",
        element: <Order />,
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
    ],
  },
]);

export default function App() {
  return (
    <RouterProvider router={router} />
  );
}
