import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch, apiGet, apiPost } from '../../../lib/api';

const FALLBACK_ACTIVITIES = [
  { id: 'f1', text: 'Finance Agent: Analyzing Q4 expense reports…', status: 'running' },
  { id: 'f2', text: 'Inventory Agent: Auditing low-stock SKUs…', status: 'running' },
  { id: 'f3', text: 'Comms Agent: Drafting customer follow-ups…', status: 'running' },
  { id: 'f4', text: 'Planner: Prioritizing tasks by business impact…', status: 'running' },
];

const FALLBACK_STATS = [
  { label: 'Finance', value: 38, colorClass: 'text-primary2', dotClass: 'bg-primary2' },
  { label: 'Inventory', value: 34, colorClass: 'text-primary', dotClass: 'bg-primary' },
  { label: 'Comms', value: 28, colorClass: 'text-success', dotClass: 'bg-success' },
];

function NodeGraph({ segments }) {
  const radius = 46;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((acc, s) => acc + (s.value || 0), 0) || 1;
  let offsetAcc = 0;
  const arcs = segments.map((s) => {
    const pct = (s.value || 0) / total;
    const dash = pct * circumference;
    const dashOffset = -offsetAcc;
    offsetAcc += dash;
    return { ...s, dashArray: `${dash} ${circumference - dash}`, dashOffset };
  });

  return (
    <div className="mx-auto flex h-48 w-full max-w-sm flex-col items-center justify-center">
      <div className="relative">
        <svg className="h-32 w-32" viewBox="0 0 120 120" role="img" aria-label="Orchestration mix pie chart">
          <circle cx="60" cy="60" r={radius} fill="none" className="stroke-border/35" strokeWidth={strokeWidth} />
          <g transform="rotate(-90 60 60)">
            {arcs.map((a) => (
              <circle
                key={a.label}
                cx="60" cy="60" r={radius}
                fill="none" stroke="currentColor"
                className={`${a.colorClass} drop-shadow-sm`}
                strokeWidth={strokeWidth}
                strokeDasharray={a.dashArray}
                strokeDashoffset={a.dashOffset}
                strokeLinecap="round"
              />
            ))}
          </g>
          <circle cx="60" cy="60" r={radius - strokeWidth} className="fill-surface/10" />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-sm font-semibold text-text">Planner</div>
          <div className="mt-0.5 text-xs text-muted">Orchestrator</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-xs text-muted">
            <span className={`h-2 w-2 rounded-full ${s.dotClass}`} aria-hidden="true" />
            <span className="text-text">{s.label}</span>
            <span className="text-muted">{s.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GoalsList({ goals, onAdd, onRemove, saving }) {
  const [newGoal, setNewGoal] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const trimmed = newGoal.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewGoal('');
  };

  return (
    <div className="rounded-xl border border-border/30 bg-surface/5 p-4">
      <div className="text-sm font-semibold text-text">Goals</div>
      <ul className="mt-3 space-y-2">
        <AnimatePresence initial={false}>
          {goals.map((goal) => (
            <motion.li
              key={goal}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2 }}
              className="group flex items-start gap-2 text-sm"
            >
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary2" aria-hidden="true" />
              <span className="flex-1 leading-6 text-text">{goal}</span>
              <button
                type="button"
                onClick={() => onRemove(goal)}
                className="mt-1 hidden text-muted group-hover:block hover:text-danger"
                aria-label={`Remove goal: ${goal}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {goals.length === 0 && (
          <li className="text-xs text-muted">No goals set. Add one below.</li>
        )}
      </ul>

      <form onSubmit={submit} className="mt-3 flex gap-2">
        <input
          value={newGoal}
          onChange={(e) => setNewGoal(e.target.value)}
          placeholder="Add a new goal…"
          className="min-w-0 flex-1 rounded-xl border border-border/40 bg-surface/10 px-3 py-2 text-xs text-text placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
        <button
          type="submit"
          disabled={!newGoal.trim() || saving}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary2 transition hover:bg-primary/25 disabled:opacity-40"
          aria-label="Add goal"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
        </button>
      </form>
    </div>
  );
}

export default function PlannerWidget() {
  const [activities, setActivities] = useState(FALLBACK_ACTIVITIES);
  const [segments, setSegments] = useState(FALLBACK_STATS);
  const [goals, setGoals] = useState([
    'Increase Q4 Profit by 15%',
    'Reduce Inventory Stockouts',
    'Improve Cash Flow Forecasting',
    'Increase Repeat Customers',
  ]);
  const [savingGoals, setSavingGoals] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const pollRef = useRef(null);

  const fetchActivities = useCallback(async () => {
    try {
      const data = await apiGet('/planner/activities');
      if (Array.isArray(data?.activities) && data.activities.length > 0) {
        setActivities(data.activities.slice(0, 8));
      }
    } catch {
      // fall back to existing local list — no override
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiGet('/planner/stats');
      if (Array.isArray(data?.segments) && data.segments.length > 0) {
        setSegments(data.segments);
      }
    } catch {
      // keep fallback
    }
  }, []);

  const fetchGoals = useCallback(async () => {
    try {
      const data = await apiGet('/planner/goals');
      if (Array.isArray(data?.goals) && data.goals.length > 0) {
        setGoals(data.goals);
      }
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    fetchActivities();
    fetchStats();
    fetchGoals();

    pollRef.current = window.setInterval(fetchActivities, 10_000);
    return () => window.clearInterval(pollRef.current);
  }, [fetchActivities, fetchStats, fetchGoals]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchActivities();
    setRefreshing(false);
  };

  const persistGoals = useCallback(async (updated) => {
    setSavingGoals(true);
    try {
      await apiPost('/planner/goals', { goals: updated });
    } catch {
      // best-effort
    } finally {
      setSavingGoals(false);
    }
  }, []);

  const addGoal = (text) => {
    const updated = [...goals, text];
    setGoals(updated);
    persistGoals(updated);
  };

  const removeGoal = (text) => {
    const updated = goals.filter((g) => g !== text);
    setGoals(updated);
    persistGoals(updated);
  };

  return (
    <section className="rounded-xl border border-border/40 bg-surface/10 p-5 shadow-sm">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-lg font-semibold text-text">The Planner Orchestrator</div>
          <div className="mt-1 text-sm text-muted">Live coordination of Finance, Inventory, and Comms workflows.</div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-xl border border-border/40 bg-surface/10 px-3 py-2 text-xs font-medium text-muted transition hover:bg-surface/20 hover:text-text disabled:opacity-50"
          aria-label="Refresh activity"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <GoalsList goals={goals} onAdd={addGoal} onRemove={removeGoal} saving={savingGoals} />

        <div className="rounded-xl border border-border/30 bg-surface/5 p-4">
          <div className="text-sm font-semibold text-text">Orchestration Graph</div>
          <div className="mt-3">
            <NodeGraph segments={segments} />
          </div>
        </div>

        <div className="rounded-xl border border-border/30 bg-surface/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-text">Live Activity</div>
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <span className="relative inline-flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success/60 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              Live
            </div>
          </div>

          <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {activities.map((a) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="flex items-center gap-2 rounded-lg border border-border/30 bg-surface/10 px-3 py-2"
                >
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary2" aria-hidden="true" />
                  <div className="min-w-0 truncate text-sm text-muted">{a.text}</div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

