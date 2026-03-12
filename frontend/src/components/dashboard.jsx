import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import RippleButton from './dashboard/ui/RippleButton';
import ToastHost from './dashboard/ui/ToastHost';
import Skeleton from './dashboard/ui/Skeleton';

import DashboardLayout from './dashboard/layout/DashboardLayout';
import Home from './dashboard/sections/Home';

import FinanceSection from './dashboard/sections/FinanceSection';
import InventorySection from './dashboard/sections/InventorySection';
import CommsSection from './dashboard/sections/CommsSection';
import AdminSection from './dashboard/sections/AdminSection';
import AiSection from './dashboard/sections/AiSection';
import PlannerWidget from './dashboard/sections/PlannerWidget';
import OverviewSection from './dashboard/sections/OverviewSection';
import SettingsSection from './dashboard/sections/SettingsSection';
import useTheme from '../lib/useTheme';
import { apiGet, apiPost } from '../lib/api';

function SectionPlaceholder({ title, subtitle }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <div className="text-lg font-semibold text-text">{title}</div>
      <div className="mt-1 text-sm text-muted">{subtitle}</div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-bg/40 p-4 transition-all duration-300 hover:scale-[1.02]">
          <div className="text-sm font-semibold text-text">Agent Stream</div>
          <div className="mt-2 text-sm text-muted">Waiting for FastAPI integration…</div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface/10">
            <div className="h-full w-1/2 animate-shimmer bg-[linear-gradient(90deg,transparent,rgba(var(--primary2)/0.35),transparent)]" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-bg/40 p-4 transition-all duration-300 hover:scale-[1.02]">
          <div className="text-sm font-semibold text-text">Next Actions</div>
          <ul className="mt-2 space-y-2 text-sm text-muted">
            <li>• Connect endpoints: status, approvals, notifications</li>
            <li>• Enable real-time updates (SSE/WebSockets)</li>
            <li>• Add audit log + admin controls</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('home');
  const [uiLoading, setUiLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState(3);
  const [latestAi, setLatestAi] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [selectingPlan, setSelectingPlan] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(() => localStorage.getItem('access_token'));
  const { theme, resolvedTheme, setTheme } = useTheme();

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const next = { id, variant: toast.variant || 'info', title: toast.title, message: toast.message };
    setToasts((t) => [next, ...t].slice(0, 4));
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  useEffect(() => {
    // Support redirects that include the token in the URL (e.g. Google OAuth)
    if (token) return;

    const searchParams = new URLSearchParams(location.search);
    let urlToken = searchParams.get('access_token') || searchParams.get('token');

    if (!urlToken && location.hash) {
      const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
      urlToken = hashParams.get('access_token') || hashParams.get('token');
    }

    if (urlToken) {
      localStorage.setItem('access_token', urlToken);
      setToken(urlToken);
      navigate('/dashboard', { replace: true });
    }
  }, [location.hash, location.search, navigate, token]);

  useEffect(() => {
    setUiLoading(true);
    const t = window.setTimeout(() => setUiLoading(false), 320);
    return () => window.clearTimeout(t);
  }, [activeSection]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      try {
        const data = await apiGet('/auth/me');
        setUser(data);
      } catch (err) {
        console.error(err);
        localStorage.removeItem('access_token');
        navigate('/signin');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate, token]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('access_token');
    pushToast({ variant: 'success', title: 'Signed out', message: 'You have been logged out.' });
    navigate('/');
  }, [navigate, pushToast]);

  const handleSelectPlan = useCallback(async (planId) => {
    setSelectingPlan(planId);
    try {
      await apiPost('/business/plan', { plan: planId });
      setCurrentPlan(planId);
      pushToast({ variant: 'success', title: 'Plan updated', message: `Switched to ${planId} plan.` });
    } catch (err) {
      pushToast({ variant: 'warning', title: 'Plan update failed', message: err.message });
    } finally {
      setSelectingPlan(null);
    }
  }, [pushToast]);

  const goToSignIn = useCallback(() => {
    navigate('/signin');
  }, [navigate]);

  const breadcrumbs = useMemo(() => {
    if (activeSection === 'home') return ['Home', 'Overview'];
    if (activeSection === 'finance') return ['Home', 'Finance Intelligence'];
    if (activeSection === 'inventory') return ['Home', 'Inventory Optimization'];
    if (activeSection === 'comms') return ['Home', 'Customer Comms'];
    if (activeSection === 'ai') return ['Home', 'AI Assistant'];
    if (activeSection === 'planner') return ['Home', 'Planner'];
    if (activeSection === 'overview') return ['Home', 'Subscription'];
    if (activeSection === 'settings') return ['Home', 'Settings'];
    return ['Home', 'Admin Monitor'];
  }, [activeSection]);

  const displayName = user?.name || 'Muhammad Umar Farooq';
  const userRole = user?.role || 'owner';

  useEffect(() => {
    if (activeSection === 'admin' && userRole !== 'admin') {
      setActiveSection('home');
    }
  }, [activeSection, userRole]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <Skeleton className="h-[420px]" />
        </div>
      </div>
    );
  }

  const pageKey = `${activeSection}_${token ? 'auth' : 'guest'}`;

  return (
    <DashboardLayout
      activeNav={activeSection}
      onNavigate={setActiveSection}
      breadcrumbs={breadcrumbs}
      userName={displayName}
      userRole={userRole}
      onLogout={handleLogout}
      notificationsCount={notifications}
      onClearNotifications={() => {
        setNotifications(0);
        pushToast({ variant: 'info', title: 'Notifications cleared', message: 'You are all caught up.' });
      }}
      onOmniSubmit={(prompt) => {
        if (!token) {
          pushToast({ variant: 'info', title: 'Sign in required', message: 'Please sign in to use the Planner.' });
          goToSignIn();
          return;
        }

        apiPost('/planner/query', { prompt })
          .then((res) => {
            setLatestAi(res);
            pushToast({ variant: 'success', title: 'Planner response', message: 'Analysis is ready.' });
            if (Array.isArray(res?.suggested_actions) && res.suggested_actions.length > 0) {
              pushToast({ variant: 'info', title: 'Approval queued', message: 'Check Pending Human Approvals.' });
            }
          })
          .catch((e) => {
            pushToast({ variant: 'warning', title: 'Planner failed', message: e?.message || 'Request failed' });
          });
      }}
    >
      <ToastHost toasts={toasts} onDismiss={dismissToast} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pageKey}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          {!token && activeSection !== 'home' ? (
            <div className="rounded-xl border border-border/40 bg-surface/10 p-5 shadow-sm">
              <div className="text-lg font-semibold text-text">Sign in required</div>
              <div className="mt-2 text-sm text-muted">
                Connect your account to access this module.
              </div>
              <div className="mt-4">
                <RippleButton
                  type="button"
                  onClick={goToSignIn}
                  className="rounded-xl bg-primary/20 px-4 py-2.5 text-sm font-semibold text-text hover:bg-primary/25 border border-primary/30"
                >
                  Sign In
                </RippleButton>
              </div>
            </div>
          ) : null}

          {activeSection === 'home' ? <Home onToast={pushToast} token={token} latestAi={latestAi} /> : null}
          {activeSection === 'ai' ? <AiSection uiLoading={uiLoading} /> : null}
          {activeSection === 'planner' ? <PlannerWidget /> : null}
          {activeSection === 'finance' ? <FinanceSection uiLoading={uiLoading} /> : null}
          {activeSection === 'inventory' ? <InventorySection uiLoading={uiLoading} /> : null}
          {activeSection === 'comms' ? <CommsSection uiLoading={uiLoading} onToast={pushToast} /> : null}
          {activeSection === 'admin' ? <AdminSection uiLoading={uiLoading} /> : null}
          {activeSection === 'overview' ? (
            <OverviewSection
              user={user}
              uiLoading={uiLoading}
              onSelectPlan={handleSelectPlan}
              selectingPlan={selectingPlan}
              currentPlan={currentPlan}
            />
          ) : null}
          {activeSection === 'settings' ? (
            <SettingsSection
              theme={theme}
              setTheme={setTheme}
              resolvedTheme={resolvedTheme}
              user={user}
              token={token}
              uiLoading={uiLoading}
              onUserUpdated={(nextUser) => setUser(nextUser)}
              pushToast={pushToast}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>
    </DashboardLayout>
  );
}
