import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes as RouterRoutes } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import HomeCliente from '../pages/HomeCliente';
import AdminLoginPage from '../pages/AdminLoginPage';
import AdminPanel from '../pages/AdminPanel';
import DeliveryPanel from '../pages/DeliveryPanel';
import DeliveryLoginPage from '../pages/DeliveryLoginPage';
import PedidoTrackingPage from '../pages/PedidoTrackingPage';

function ProtectedDeliveryRoute() {
  const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('delivery_auth_token'));
  return hasToken ? <DeliveryPanel /> : <Navigate to="/delivery/login" replace />;
}

function ProtectedAdminRoute() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (mounted) {
        setIsAuthenticated(Boolean(data.session));
      }
    };

    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setIsAuthenticated(Boolean(session));
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (isAuthenticated === null) {
    return null;
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/admin/login" replace />;
}

export default function AppRoutes() {
  return (
    <RouterRoutes>
      <Route path="/" element={<HomeCliente />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminPanel />} />
      </Route>
      <Route path="/delivery/login" element={<DeliveryLoginPage />} />
      <Route path="/delivery" element={<ProtectedDeliveryRoute />} />
      <Route path="/pedido/:id" element={<PedidoTrackingPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </RouterRoutes>
  );
}