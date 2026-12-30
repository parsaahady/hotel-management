import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { RoleCode } from '@hotel-os/shared';
import { useAuth } from '../context/AuthContext';
import { DemoSwitcherBar } from '../components/DemoSwitcherBar';
import { LauncherPage } from '../portals/launcher/LauncherPage';
import { LoginPage } from '../portals/login/LoginPage';
import { GuestPortal } from '../portals/guest/GuestPortal';
import { ReceptionPortal } from '../portals/reception/ReceptionPortal';
import { RestaurantPortal } from '../portals/restaurant/RestaurantPortal';
import { LaundryPortal } from '../portals/laundry/LaundryPortal';
import { HousekeepingPortal } from '../portals/housekeeping/HousekeepingPortal';
import { MaintenancePortal } from '../portals/maintenance/MaintenancePortal';
import { OperationsHub } from '../portals/operations/OperationsHub';
import { ManagementPortal } from '../portals/management/ManagementPortal';
import { AdminPortal } from '../portals/admin/AdminPortal';

const AutoSessionGate: React.FC<{
  requiredRole: RoleCode;
  allowGuest?: boolean;
  children: React.ReactNode;
}> = ({ requiredRole, allowGuest = false, children }) => {
  const { user, token, switchRole } = useAuth();
  const params = useParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const ensure = async () => {
      if (allowGuest) {
        const targetRoom = params.roomNumber || '1208';
        if (!token || user?.role !== RoleCode.GUEST || user.roomNumber !== targetRoom) {
          await switchRole(RoleCode.GUEST, targetRoom).catch(() => undefined);
        }
      } else if (!token || user?.role === RoleCode.GUEST) {
        await switchRole(requiredRole).catch(() => undefined);
      }
      if (active) setReady(true);
    };
    void ensure();
    return () => {
      active = false;
    };
  }, [token, user?.role, user?.roomNumber, requiredRole, allowGuest, params.roomNumber, switchRole]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-slate-300 text-sm">
        Connecting to Aurelia Hotel OS…
      </div>
    );
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <>
      <Routes>
        <Route path="/" element={<LauncherPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/guest/room/:roomNumber"
          element={
            <AutoSessionGate requiredRole={RoleCode.GUEST} allowGuest>
              <GuestPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/reception"
          element={
            <AutoSessionGate requiredRole={RoleCode.RECEPTIONIST}>
              <ReceptionPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/restaurant"
          element={
            <AutoSessionGate requiredRole={RoleCode.RESTAURANT_MANAGER}>
              <RestaurantPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/laundry"
          element={
            <AutoSessionGate requiredRole={RoleCode.LAUNDRY_MANAGER}>
              <LaundryPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/housekeeping"
          element={
            <AutoSessionGate requiredRole={RoleCode.HOUSEKEEPING_MANAGER}>
              <HousekeepingPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/maintenance"
          element={
            <AutoSessionGate requiredRole={RoleCode.MAINTENANCE_STAFF}>
              <MaintenancePortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/operations"
          element={
            <AutoSessionGate requiredRole={RoleCode.HOTEL_MANAGER}>
              <OperationsHub />
            </AutoSessionGate>
          }
        />
        <Route
          path="/management"
          element={
            <AutoSessionGate requiredRole={RoleCode.HOTEL_MANAGER}>
              <ManagementPortal />
            </AutoSessionGate>
          }
        />
        <Route
          path="/admin"
          element={
            <AutoSessionGate requiredRole={RoleCode.SYSTEM_ADMIN}>
              <AdminPortal />
            </AutoSessionGate>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoSwitcherBar />
    </>
  );
};
