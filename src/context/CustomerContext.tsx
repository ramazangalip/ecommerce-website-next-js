'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CustomerSessionUser } from '@/lib/customer-auth';

interface CustomerContextValue {
  customer: CustomerSessionUser | null;
  loading: boolean;
  refreshCustomer: () => Promise<void>;
  logout: () => Promise<void>;
}

const CustomerContext = createContext<CustomerContextValue | null>(null);

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<CustomerSessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { customer: CustomerSessionUser | null };
        setCustomer(data.customer ?? null);
      } else {
        setCustomer(null);
      }
    } catch {
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCustomer();
  }, [refreshCustomer]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCustomer(null);
  };

  return (
    <CustomerContext.Provider value={{ customer, loading, refreshCustomer, logout }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer(): CustomerContextValue {
  const ctx = useContext(CustomerContext);
  if (!ctx) {
    throw new Error('useCustomer must be used within CustomerProvider');
  }
  return ctx;
}
