import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

import RiderDashboard from './pages/RiderDashboard';
import BookRide from './pages/BookRide';
import MyRides from './pages/MyRides';
import BusSearch from './pages/BusSearch';
import MyBusTickets from './pages/MyBusTickets';

import DriverDashboard from './pages/DriverDashboard';
import DriverOnboarding from './pages/DriverOnboarding';

import OperatorDashboard from './pages/OperatorDashboard';
import ManageBuses from './pages/ManageBuses';
import ManageRoutes from './pages/ManageRoutes';
import ManageSchedules from './pages/ManageSchedules';

import AdminDashboard from './pages/AdminDashboard';
import AdminUsersDrivers from './pages/AdminUsersDrivers';
import AdminFareRules from './pages/AdminFareRules';
import AdminPromotions from './pages/AdminPromotions';

import Payments from './pages/Payments';
import SafetyAlerts from './pages/SafetyAlerts';
import Notifications from './pages/Notifications';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Role Redirect Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Rider Routes */}
          <Route
            path="/rider"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <RiderDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rides/book"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <BookRide />
              </ProtectedRoute>
            }
          />
          <Route
            path="/buses/search"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <BusSearch />
              </ProtectedRoute>
            }
          />
          <Route
            path="/bus-tickets"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <MyBusTickets />
              </ProtectedRoute>
            }
          />

          {/* Shared Ride List & Tracking */}
          <Route
            path="/rides"
            element={
              <ProtectedRoute allowedRoles={['user', 'driver', 'admin']}>
                <MyRides />
              </ProtectedRoute>
            }
          />

          {/* Driver Routes */}
          <Route
            path="/driver"
            element={
              <ProtectedRoute allowedRoles={['driver']}>
                <DriverDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/driver/profile"
            element={
              <ProtectedRoute allowedRoles={['driver']}>
                <DriverOnboarding />
              </ProtectedRoute>
            }
          />

          {/* Bus Operator & Admin Bus Management Routes */}
          <Route
            path="/operator"
            element={
              <ProtectedRoute allowedRoles={['bus_operator']}>
                <OperatorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operator/buses"
            element={
              <ProtectedRoute allowedRoles={['bus_operator', 'admin']}>
                <ManageBuses />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operator/routes"
            element={
              <ProtectedRoute allowedRoles={['bus_operator', 'admin']}>
                <ManageRoutes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operator/schedules"
            element={
              <ProtectedRoute allowedRoles={['bus_operator', 'admin']}>
                <ManageSchedules />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminUsersDrivers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/fare-rules"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminFareRules />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/promotions"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPromotions />
              </ProtectedRoute>
            }
          />

          {/* Payments, Safety, Notifications, Profile */}
          <Route
            path="/payments"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin']}>
                <Payments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/safety"
            element={
              <ProtectedRoute allowedRoles={['user', 'driver', 'admin']}>
                <SafetyAlerts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* Default & 404 */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
