import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';
import PermissionRoute from './PermissionRoute.jsx';
import { getAllowedRoles } from '../config/permissions.js';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import DashboardPage from '../pages/dashboards/DashboardPage.jsx';
import CompaniesPage from '../pages/companies/CompaniesPage.jsx';
import UsersPage from '../pages/users/UsersPage.jsx';
import VehiclesPage from '../pages/vehicles/VehiclesPage.jsx';
import DriversPage from '../pages/drivers/DriversPage.jsx';
import TripsPage from '../pages/trips/TripsPage.jsx';
import FuelPage from '../pages/fuel/FuelPage.jsx';
import MaintenancePage from '../pages/maintenance/MaintenancePage.jsx';
import ExpensesPage from '../pages/expenses/ExpensesPage.jsx';
import DocumentsPage from '../pages/documents/DocumentsPage.jsx';
import ReportsPage from '../pages/reports/ReportsPage.jsx';
import SettingsPage from '../pages/settings/SettingsPage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* Protected Dashboard Routes */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          path="/vehicles"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('vehicles')}>
              <VehiclesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/drivers"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('drivers')}>
              <DriversPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/trips"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('trips')}>
              <TripsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/fuel"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('fuel')}>
              <FuelPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/maintenance"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('maintenance')}>
              <MaintenancePage />
            </PermissionRoute>
          }
        />
        <Route
          path="/expenses"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('expenses')}>
              <ExpensesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('documents')}>
              <DocumentsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/companies"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('companies')}>
              <CompaniesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/users"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('users')}>
              <UsersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <PermissionRoute allowedRoles={getAllowedRoles('reports')}>
              <ReportsPage />
            </PermissionRoute>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
