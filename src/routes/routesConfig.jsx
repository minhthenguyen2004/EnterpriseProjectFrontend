import { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import AutomationLineManagement from '../features/management/automation_line_management/AutomationLineManagement';
import MachineStatusManagement from '../features/management/machine_status_management/MachineStatusManagement';

const Login = lazy(() => import('../features/auth/login/Login'));
const WelcomeBannerPage = lazy(() => import('../features/misc/WelcomeBannerPage'));


// CONFIG routes
const RackConfigPage = lazy(() => import('../features/config/rack/RackConfigPage'));
const RackOverviewConfigPage = lazy(() => import('../features/config/rack/RackOverviewConfigPage'));
const CarrierConfigPage = lazy(() => import('../features/config/carrier/CarrierConfigPage'));
const MachineConfigPage = lazy(() => import('../features/config/machine/MachineConfigPage'));
const AutomationLineControlPage = lazy(() => import('../features/config/automation_line_control/AutomationLineControlPage'));
const StationLayoutControlPage = lazy(() => import('../features/config/station-layout/StationLayoutControlPage'));
const UnlockCarrierPage = lazy(() => import('../features/config/carrier/components/unlock_carrier/UnlockCarrierPage'));
const AutolineOperationsPage = lazy(() => import('../features/config/autoline_operations/AutolineOperationsPage'));
const ProductNvidiaPage = lazy(() => import('../features/config/products/nvidia/ProductNvidiaPage'));
const MesErrorCodeListPage = lazy(() => import('../features/config/mes_error_code/MesErrorCodeListPage'));

// API MANAGEMENT routes
const ApiRequestHistoryPage = lazy(() => import('../features/api_management/api_request_history/ApiRequestHistoryPage'));
const AccessControlPage = lazy(() => import('../features/authorization/access_control/AccessControlPage'));
const RegisterUserPage = lazy(() => import('../features/authorization/account_registration/RegisterUserPage'));

/**
 * Danh sách Route công khai
 * `restricted: true` nghĩa là nếu user đã login thì sẽ bị chuyển hướng về trang chính.
 */
export const publicRoutes = [
  {
    path: '/login',
    element: <Login />,
    restricted: true,
  },
];

export const protectedRoutes = [
    // Chuyển hướng mặc định về Chuyền Tự Động
  {
    path: '/',
    element: <WelcomeBannerPage />,
  },
  {
    path: '/dashboard',
    element: <WelcomeBannerPage />,
  },
  {
    path: '/autoline-management',
    element: <AutomationLineManagement />,
    requiredPermissions: ['AUTOLINE_MGMT:VIEW'],
  },
  {
    path: '/autoline',
    element: <Navigate to="/autoline-management" replace />,
  },
  {
    path: '/models',
    element: <Navigate to="/autoline-management" replace />,
  },
  {
    path: '/machine-status',
    element: <MachineStatusManagement />,
    requiredPermissions: ['MACHINE_STATUS:VIEW'],
  },
  {
    path: '/access-control',
    element: <AccessControlPage />,
    requiredRoles: ['SUPER_ADMIN'],
    requiredPermissions: ['ACCESS_CONTROL:VIEW'],
  },
  {
    path: '/register-user',
    element: <RegisterUserPage />,
    requiredRoles: ['SUPER_ADMIN'],
    requiredPermissions: ['USER:CREATE'],
  },

  // Nhóm CONFIG routes
  {
    path: '/config/rack',
    element: <RackConfigPage />,
  },
  {
    path: '/config/rack-overview',
    element: <RackOverviewConfigPage />,
  },
  {
    path: '/config/carrier',
    element: <CarrierConfigPage />,
    requiredPermissions: ['CARRIER:VIEW'],
  },
  {
    path: '/config/machine',
    element: <MachineConfigPage />,
    requiredPermissions: ['MACHINE_CONFIG:VIEW'],
  },
  {
    path: '/config/automation-line',
    element: <AutomationLineControlPage />,
    requiredPermissions: ['AUTOLINE_CONTROL:VIEW'],
  },
  {
    path: '/config/station-layout',
    element: <StationLayoutControlPage />,
  },
  {
    path: '/unlock-carrier',
    element: <UnlockCarrierPage />,
  },
  {
    path: '/config/unlock-carrier',
    element: <UnlockCarrierPage />,
    requiredPermissions: ['CARRIER:VIEW'],
  },
  {
    path: '/config/autoline-operations',
    element: <AutolineOperationsPage />,
    requiredPermissions: ['AUTOLINE_OPS:VIEW'],
  },
  {
    path: '/autoline-operations',
    element: <AutolineOperationsPage />,
  },

  // Nhóm PRODUCT / NVIDIA CONFIG routes
  {
    path: '/config/product/nvidia',
    element: <ProductNvidiaPage />,
  },
  {
    path: '/config/product',
    element: <ProductNvidiaPage />,
  },
  {
    path: '/products/nvidia',
    element: <ProductNvidiaPage />,
  },

  // Nhóm MES ERROR CODE LIST routes
  {
    path: '/config/mes-error-code',
    element: <MesErrorCodeListPage />,
  },
  {
    path: '/config/error-codes',
    element: <Navigate to="/config/mes-error-code" replace />,
  },
  {
    path: '/mes-error/code-list',
    element: <MesErrorCodeListPage />,
  },
  {
    path: '/mes-error',
    element: <Navigate to="/config/mes-error-code" replace />,
  },

  // Nhóm API MANAGEMENT routes
  {
    path: '/api/request-log',
    element: <ApiRequestHistoryPage />,
    requiredPermissions: ['API_LOG:VIEW'],
  },
  {
    path: '/api/request-history',
    element: <Navigate to="/api/request-log" replace />,
  },
];
