import React from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./Layout.jsx";
import Reservation from "./page/passenger/Reservation.jsx";
import Form from "./page/passenger/Form.jsx";
import DriverSelection from "./page/passenger/DriverSelection.jsx";
import ReservationHistory from "./page/passenger/ReservationHistory.jsx";
import Schedule from "./page/driver/Schedule.jsx";
import SetStatus from "./page/driver/SetStatus.jsx";
import Order from "./page/driver/Order.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Reservation />,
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
    ],
  },
]);

export default function App() {
  return (
    <RouterProvider router={router} />
  );
}
