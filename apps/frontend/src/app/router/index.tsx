import {
  createBrowserRouter,
  Navigate,
  Outlet
} from 'react-router-dom';

import { RequireAuth } from '@/app/guards/require-auth';
import { RequireRole } from '@/app/guards/require-role';
import { AuthLayout } from '@/app/layouts/auth-layout';
import { EmployeeLayout } from '@/app/layouts/employee-layout';
import { ManagerLayout } from '@/app/layouts/manager-layout';
import { TechnicianLayout } from '@/app/layouts/technician-layout';
import { HomePage } from '@/pages/home-page';
import { LoginPage } from '@/pages/auth/login-page';
import { LogoutPage } from '@/pages/auth/logout-page';
import { RegisterRequestPage } from '@/pages/auth/register-request-page';
import { ForbiddenPage } from '@/pages/errors/forbidden-page';
import { NotFoundPage } from '@/pages/errors/not-found-page';
import { ServerErrorPage } from '@/pages/errors/server-error-page';
import { EmployeeRequestsPage } from '@/pages/employee/employee-requests-page';
import { EmployeeCreateRequestPage } from '@/pages/employee/employee-create-request-page';
import { EmployeeRequestDetailPage } from '@/pages/employee/employee-request-detail-page';
import { ManagerAllRequestsPage } from '@/pages/manager/manager-all-requests-page';
import { ManagerDashboardPage } from '@/pages/manager/manager-dashboard-page';
import { ManagerQueuePage } from '@/pages/manager/manager-queue-page';
import { ManagerRequestDetailPage } from '@/pages/manager/manager-request-detail-page';
import { ManagerReportsPage } from '@/pages/manager/manager-reports-page';
import { ManagerSettingsPage } from '@/pages/manager/manager-settings-page';
import { ManagerTechnicianProfilePage } from '@/pages/manager/manager-technician-profile-page';
import { ManagerTechniciansPage } from '@/pages/manager/manager-technicians-page';
import { RegistrationRequestDetailPage } from '@/pages/manager/registration-request-detail-page';
import { RegistrationRequestsPage } from '@/pages/manager/registration-requests-page';
import { ProfilePage } from '@/pages/profile/profile-page';
import { TechnicianDashboardPage } from '@/pages/technician/technician-dashboard-page';
import { TechnicianNotificationsPage } from '@/pages/technician/technician-notifications-page';
import { TechnicianProfilePage } from '@/pages/technician/technician-profile-page';
import { TechnicianTaskDetailPage } from '@/pages/technician/technician-task-detail-page';
import { TechnicianTasksPage } from '@/pages/technician/technician-tasks-page';
import { RouteErrorBoundary } from './route-error-boundary';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Outlet />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: <HomePage />
      },
      {
        path: 'login',
        element: <AuthLayout />,
        children: [
          {
            index: true,
            element: <LoginPage />
          }
        ]
      },
      {
        path: 'register-request',
        element: <AuthLayout />,
        children: [
          {
            index: true,
            element: <RegisterRequestPage />
          }
        ]
      },
      {
        path: 'logout',
        element: (
          <RequireAuth>
            <LogoutPage />
          </RequireAuth>
        )
      },
      {
        path: 'employee',
        element: (
          <RequireAuth>
            <RequireRole allowedRoles={['EMPLOYEE']}>
              <EmployeeLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate replace to="requests" /> },
          { path: 'requests', element: <EmployeeRequestsPage /> },
          { path: 'requests/new', element: <EmployeeCreateRequestPage /> },
          { path: 'requests/:requestId', element: <EmployeeRequestDetailPage /> }
        ]
      },
      {
        path: 'manager',
        element: (
          <RequireAuth>
            <RequireRole allowedRoles={['MANAGER']}>
              <ManagerLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate replace to="dashboard" /> },
          { path: 'dashboard', element: <ManagerDashboardPage /> },
          { path: 'queue', element: <ManagerQueuePage /> },
          { path: 'requests', element: <ManagerAllRequestsPage /> },
          { path: 'requests/:requestId', element: <ManagerRequestDetailPage /> },
          {
            path: 'technicians',
            element: <ManagerTechniciansPage />
          },
          {
            path: 'technicians/:technicianId',
            element: <ManagerTechnicianProfilePage />
          },
          { path: 'reports', element: <ManagerReportsPage /> },
          {
            path: 'registration-requests',
            element: <RegistrationRequestsPage />
          },
          {
            path: 'registration-requests/:id',
            element: <RegistrationRequestDetailPage />
          },
          { path: 'settings', element: <ManagerSettingsPage /> }
        ]
      },
      {
        path: 'technician',
        element: (
          <RequireAuth>
            <RequireRole allowedRoles={['TECHNICIAN']}>
              <TechnicianLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate replace to="dashboard" /> },
          { path: 'dashboard', element: <TechnicianDashboardPage /> },
          { path: 'assignments', element: <TechnicianTasksPage /> },
          {
            path: 'assignments/:requestId',
            element: <TechnicianTaskDetailPage />
          },
          {
            path: 'notifications',
            element: <TechnicianNotificationsPage />
          },
          {
            path: 'profile',
            element: <TechnicianProfilePage />
          }
        ]
      },
      {
        path: 'profile',
        element: (
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        )
      },
      {
        path: '403',
        element: <ForbiddenPage />
      },
      {
        path: '500',
        element: <ServerErrorPage />
      },
      {
        path: '*',
        element: <NotFoundPage />
      }
    ]
  }
]);
