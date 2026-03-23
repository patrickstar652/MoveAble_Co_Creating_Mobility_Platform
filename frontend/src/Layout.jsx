import React from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Navbar from './component/Navbar.jsx'

export default function Layout() {
  const location = useLocation();
  const isPlatformHome = location.pathname === '/';

  return (
    <>
      {!isPlatformHome && <Navbar />}
      <Outlet />
    </>
  )
}
