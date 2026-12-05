import { useState, useEffect } from 'react';
import api from '../services/api';
import { AuthContext } from './context';
import { PLANS, getPlan } from '../data/plans';

function getStoredUser() {
  try {
    const storedUser = localStorage.getItem('user');
    return storedUser ? JSON.parse(storedUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [subscription, setSubscription] = useState(null);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.token) {
      fetchSubscription();
      fetchUsage();
    } else {
      setLoading(false);
    }
  }, [user?.token]);

  const fetchSubscription = async () => {
    try {
      const { data } = await api.get('/subscription/me');
      setSubscription(data);
      // Merge plan/status info into stored user for UI (plan badge, etc.)
      const updated = {
        ...user,
        plan: data.planId,
        subscriptionStatus: data.status,
        requestedPlan: data.planId,
        planName: data.planName,
      };
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
    } catch (err) {
      console.log('No subscription data yet', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsage = async () => {
    try {
      const { data } = await api.get('/subscription/usage');
      setUsage(data);
    } catch (err) {
      console.log('No usage data yet', err);
    }
  };

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);
      return data;
    } catch (error) {
      throw error.response?.data?.message || 'Login failed';
    }
  };

  const register = async (name, email, password) => {
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);
      return data;
    } catch (error) {
      throw error.response?.data?.message || 'Registration failed';
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setSubscription(null);
    setUsage(null);
  };

  const updatePlan = async (plan) => {
    try {
      const { data } = await api.put('/auth/plan', { plan });
      const updatedUser = {
        ...user,
        plan: data.plan || user.plan,
        subscriptionStatus: data.status,
        requestedPlan: data.requestedPlan,
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      // Refresh subscription record
      await fetchSubscription();
      return data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to update plan';
    }
  };

  const requestPlanChange = async (planId) => {
    try {
      const { data } = await api.post('/subscription/request', { planId });
      await fetchSubscription();
      await fetchUsage();
      return data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to request plan change';
    }
  };

  const cancelSubscription = async () => {
    try {
      const { data } = await api.post('/subscription/cancel');
      await fetchSubscription();
      await fetchUsage();
      return data;
    } catch (error) {
      throw error.response?.data?.message || 'Failed to cancel subscription';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        subscription,
        usage,
        loading,
        login,
        register,
        logout,
        updatePlan,
        requestPlanChange,
        cancelSubscription,
        refetchSubscription: fetchSubscription,
        refetchUsage: fetchUsage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
