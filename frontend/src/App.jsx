import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";

// ========== 乘客組頁面 ==========
import ReservationHistory from "./page/passenger/ReservationHistory.jsx";
import BookingHome from "./page/passenger/BookingHome.jsx";
import BookingForm from "./page/passenger/BookingForm.jsx";
import PendingRide from "./page/passenger/PendingRide.jsx";
import BookingSuccess from "./page/passenger/BookingSuccess.jsx";
import Register from './page/Register';
import Member from './component/Member';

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
]);

export default function App() {
  return <RouterProvider router={router} />;
}
