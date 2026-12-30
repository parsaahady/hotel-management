import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthUserSummary, RoleCode, ROLE_DEFAULT_ROUTE, SocketEvents } from '@hotel-os/shared';
import { api, clearStoredSession, getStoredToken, getStoredUser, setStoredSession } from '../lib/api';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '../design-system/components';

interface AuthContextValue {
  user: AuthUserSummary | null;
  token: string | null;
  socketConnected: boolean;
  login: (email: string, password: string) => Promise<string>;
  switchRole: (role: RoleCode, roomNumber?: string) => Promise<string>;
  logout: () => Promise<void>;
  resetDemo: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserSummary | null>(() => getStoredUser<AuthUserSummary>());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [socketConnected, setSocketConnected] = useState(false);
  const queryClient = useQueryClient();
  const toast = useToast();

  // Manage authenticated Socket.IO connection
  useEffect(() => {
    if (!token) {
      setSocketConnected(false);
      return;
    }
    const socket: Socket = io({
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    const invalidateAll = (keys: string[]) => {
      keys.forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
    };

    socket.on(SocketEvents.ORDER_CREATED, () => {
      invalidateAll(['restaurant', 'guest-overview', 'guest-orders', 'analytics']);
      toast.push({ title: 'New Dining Order', body: 'Live order queue updated.', tone: 'info' });
    });
    socket.on(SocketEvents.ORDER_UPDATED, () => {
      invalidateAll(['restaurant', 'guest-overview', 'guest-orders', 'guest-folio', 'analytics']);
    });
    socket.on(SocketEvents.LAUNDRY_CREATED, () => {
      invalidateAll(['laundry', 'guest-overview', 'guest-laundry', 'analytics']);
      toast.push({ title: 'New Laundry Request', body: 'Valet queue updated.', tone: 'info' });
    });
    socket.on(SocketEvents.LAUNDRY_UPDATED, () => {
      invalidateAll(['laundry', 'guest-overview', 'guest-laundry', 'guest-folio', 'analytics']);
    });
    socket.on(SocketEvents.HOUSEKEEPING_UPDATED, () => {
      invalidateAll(['housekeeping', 'rooms', 'guest-overview', 'guest-hk', 'analytics']);
    });
    socket.on(SocketEvents.ROOM_UPDATED, () => {
      invalidateAll(['rooms', 'housekeeping', 'maintenance', 'guest-overview', 'analytics']);
    });
    socket.on(SocketEvents.MAINTENANCE_UPDATED, () => {
      invalidateAll(['maintenance', 'rooms', 'guest-overview', 'analytics']);
    });
    socket.on(SocketEvents.FOLIO_UPDATED, () => {
      invalidateAll(['guest-folio', 'guest-overview', 'folio', 'rooms', 'analytics']);
    });
    socket.on(SocketEvents.EXTENSION_CREATED, () => {
      invalidateAll(['extensions', 'guest-extensions', 'guest-overview']);
      toast.push({ title: 'Stay Extension Request', body: 'Awaiting reception review.', tone: 'warning' });
    });
    socket.on(SocketEvents.EXTENSION_UPDATED, () => {
      invalidateAll(['extensions', 'guest-extensions', 'guest-overview', 'guest-folio']);
    });
    socket.on(SocketEvents.MESSAGE_CREATED, () => {
      invalidateAll(['messages', 'guest-messages', 'guest-overview']);
    });
    socket.on(SocketEvents.RESTAURANT_CONFIG_UPDATED, () => {
      invalidateAll(['guest-menu', 'restaurant']);
    });
    socket.on(SocketEvents.CONCIERGE_UPDATED, () => {
      invalidateAll(['concierge', 'guest-concierge']);
    });
    socket.on(SocketEvents.SPA_UPDATED, () => {
      invalidateAll(['spa', 'guest-spa', 'guest-folio']);
    });
    socket.on(SocketEvents.SESSION_REVOKED, () => {
      clearStoredSession();
      setToken(null);
      setUser(null);
      toast.push({ title: 'Room Session Ended', body: 'Checked out — guest data cleared.', tone: 'warning' });
    });
    socket.on(SocketEvents.DEMO_RESET, () => {
      queryClient.invalidateQueries();
    });

    return () => {
      socket.disconnect();
    };
  }, [token, queryClient]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/api/auth/login', { email, password });
    setStoredSession(res.accessToken, res.user);
    setToken(res.accessToken);
    setUser(res.user);
    queryClient.clear();
    return res.defaultRoute as string;
  }, [queryClient]);

  const switchRole = useCallback(async (role: RoleCode, roomNumber?: string) => {
    const res = await api.post('/api/demo/switch-role', { role, roomNumber });
    setStoredSession(res.accessToken, res.user);
    setToken(res.accessToken);
    setUser(res.user);
    queryClient.clear();
    return (res.defaultRoute || ROLE_DEFAULT_ROUTE[role] || '/') as string;
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // ignore
    }
    clearStoredSession();
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const resetDemo = useCallback(async () => {
    await api.post('/api/demo/reset');
    toast.push({ title: 'Demo Environment Reset', body: '300 rooms & Room 1208 restored to baseline.', tone: 'success' });
    // Re-issue fresh session for current role so stayId stays valid
    if (user?.role) {
      await switchRole(user.role);
    }
    queryClient.invalidateQueries();
  }, [queryClient, user, switchRole, toast]);

  return (
    <AuthContext.Provider value={{ user, token, socketConnected, login, switchRole, logout, resetDemo }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
