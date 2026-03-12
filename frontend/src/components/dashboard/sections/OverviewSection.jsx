import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, TrendingUp, Boxes, CreditCard } from 'lucide-react';
import { Switch } from '@headlessui/react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import RippleButton from '../ui/RippleButton';
import AnimatedNumber from '../ui/AnimatedNumber';
import { apiGet } from '../../../lib/api';

function PricingToggle({ yearly, setYearly }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/40 bg-surface/10 px-3 py-2 backdrop-blur-xl">
      <div className="text-sm font-semibold text-text">Billing</div>
      <div className="flex items-center gap-2">
        <span className={`text-xs font-medium ${yearly ? 'text-muted' : 'text-text'}`}>Monthly</span>
        <Switch
          checked={yearly}
          onChange={setYearly}
          className={
            `relative inline-flex h-6 w-11 items-center rounded-full border border-border/40 transition-all duration-300 ease-in-out focus-visible:outline-none ${
              yearly ? 'bg-primary/20' : 'bg-surface/10'
            }`
          }
        >
          <span className="sr-only">Toggle yearly billing</span>
          <span
            className={
              `inline-block h-5 w-5 transform rounded-full bg-surface/60 shadow transition-all duration-300 ease-in-out ${
                yearly ? 'translate-x-5' : 'translate-x-1'
              }`
            }
          />
        </Switch>
        <span className={`text-xs font-medium ${yearly ? 'text-text' : 'text-muted'}`}>Yearly</span>
      </div>
    </div>
  );
}

const planConfig = [
  {
    id: 'basic',
    name: 'Basic',
    tag: 'Starter',
    recommended: false,
    premium: false,
    features: ['Core dashboard access', 'Email support', 'Limited AI assistance'],
    priceMonthly: 19,
    priceYearly: 190,
  },
  {
    id: 'standard',
    name: 'Standard',
    tag: 'Recommended',
    recommended: true,
    premium: false,
    features: ['All Basic features', 'Business tools access', 'Priority support'],
    priceMonthly: 49,
    priceYearly: 490,
  },
  {
    id: 'premium',
    name: 'Premium',
    tag: 'Advanced',
    recommended: false,
    premium: true,
    features: ['All Standard features', 'Full AI assistant access', 'Dedicated onboarding'],
    priceMonthly: 99,
    priceYearly: 990,
  },
];

function FeatureLine({ children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeInOut', delay }}
      className="flex items-start gap-2 text-sm text-muted"
    >
      <motion.span
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: 'easeInOut', delay: delay + 0.05 }}
        className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary2"
        aria-hidden="true"
      >
        <Check className="h-3.5 w-3.5" />
      </motion.span>
      <span className="leading-6">{children}</span>
    </motion.div>
  );
}

export default function OverviewSection({ user, notice, onSelectPlan, selectingPlan, uiLoading, currentPlan }) {
  const [yearly, setYearly] = useState(false);
  const [financeData, setFinanceData] = useState(null);
  const [plannerStats, setPlannerStats] = useState(null);

  useEffect(() => {
    apiGet('/finance/summary').then(setFinanceData).catch(() => {});
    apiGet('/planner/stats').then(setPlannerStats).catch(() => {});
  }, []);

  const quickStats = useMemo(() => {
    const isVerified = Boolean(user?.is_verified);
    const automationRuns = plannerStats?.total_runs ?? 1280;
    const inventoryCount = financeData?.inventory_count ?? 342;
    const invoiceCount = financeData?.invoice_count ?? 74;
    const mrr = financeData?.mrr ?? (yearly ? 1680 : 420);

    return [
      {
        label: 'MRR',
        value: mrr,
        icon: TrendingUp,
        sub: yearly ? 'Yearly billing view' : 'Monthly billing view',
      },
      {
        label: 'Automation Runs',
        value: automationRuns,
        icon: Sparkles,
        sub: isVerified ? 'Verified account' : 'Verify to unlock more',
      },
      {
        label: 'Inventory Items',
        value: inventoryCount,
        icon: Boxes,
        sub: 'Tracked in real time',
      },
      {
        label: 'Invoices',
        value: invoiceCount,
        icon: CreditCard,
        sub: 'Last 30 days',
      },
    ];
  }, [user?.is_verified, yearly, financeData, plannerStats]);

  return (
    <div className="space-y-6">
      {notice ? (
        <Reveal>
          <div className="glass-card rounded-2xl border border-border/40 bg-surface/10 p-4 text-sm text-text shadow-xl backdrop-blur-xl">
            {notice}
          </div>
        </Reveal>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Reveal>
          <div>
            <div className="text-lg font-semibold text-text">Subscription</div>
            <div className="mt-1 text-sm text-muted">Choose the plan that fits your business.</div>
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <PricingToggle yearly={yearly} setYearly={setYearly} />
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {planConfig.map((plan, idx) => {
          const price = yearly ? plan.priceYearly : plan.priceMonthly;
          const suffix = yearly ? '/yr' : '/mo';
          const isLoading = selectingPlan === plan.id;
          const isCurrentPlan = currentPlan === plan.id;

          const cardInner = (
            <div className="glass-card relative h-full rounded-2xl border border-border/40 bg-surface/10 p-5 shadow-xl backdrop-blur-xl">
              {plan.recommended ? (
                <div className="absolute -top-3 right-4 rounded-full border border-border/40 bg-surface/20 px-3 py-1 text-xs font-semibold text-text shadow">
                  Recommended
                </div>
              ) : null}
              {isCurrentPlan ? (
                <div className="absolute -top-3 left-4 rounded-full border border-success/40 bg-success/15 px-3 py-1 text-xs font-semibold text-success shadow">
                  Current Plan
                </div>
              ) : null}

              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-semibold text-text">{plan.name}</div>
                  <div className="mt-1 text-xs font-medium text-muted">{plan.tag}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-semibold text-text">
                    ${price}
                    <span className="text-sm font-medium text-muted">{suffix}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <AnimatePresence initial={false}>
                  {plan.features.map((feat, i) => (
                    <FeatureLine key={feat} delay={0.05 * i}>
                      {feat}
                    </FeatureLine>
                  ))}
                </AnimatePresence>
              </div>

              <div className="mt-5">
                <RippleButton
                  type="button"
                  disabled={isLoading || isCurrentPlan}
                  onClick={() => onSelectPlan(plan.id)}
                  className={
                    `w-full rounded-xl px-4 py-3 text-sm font-semibold text-text shadow-sm transition-all duration-300 ease-in-out hover:shadow-lg ${
                      plan.recommended
                        ? 'bg-primary/20 hover:bg-primary/25 border border-primary/30'
                        : plan.premium
                          ? 'bg-surface/10 hover:bg-surface/15 border border-border/40'
                          : 'bg-surface/10 hover:bg-surface/15 border border-border/40'
                    }`
                  }
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-border/50 border-t-primary2" />
                        Selecting…
                      </span>
                    ) : isCurrentPlan ? (
                      <span className="inline-flex items-center gap-2">
                        <Check className="h-4 w-4 text-success" />
                        Active
                      </span>
                    ) : (
                      'Select Plan'
                    )}
                  </span>
                </RippleButton>
              </div>
            </div>
          );

          const wrapperClass = plan.premium
            ? 'premium-border rounded-2xl p-[1px]'
            : plan.recommended
              ? 'rounded-2xl p-[1px] bg-[radial-gradient(circle_at_30%_20%,rgba(var(--primary2)/0.35),transparent_60%)]'
              : '';

          return (
            <Reveal key={plan.id} delay={0.04 * idx}>
              {uiLoading ? (
                <Skeleton className="h-[240px]" />
              ) : (
                <motion.div
                  className={wrapperClass}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  {cardInner}
                </motion.div>
              )}
            </Reveal>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {quickStats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <Reveal key={stat.label} delay={0.03 * idx}>
              {uiLoading ? (
                <Skeleton className="h-[110px]" />
              ) : (
                <div className="glass-card rounded-2xl border border-border/40 bg-surface/10 p-4 shadow-xl backdrop-blur-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-muted">{stat.label}</div>
                      <div className="mt-2 text-2xl font-semibold text-text">
                        <AnimatedNumber value={stat.value} />
                      </div>
                      <div className="mt-1 text-xs text-muted">{stat.sub}</div>
                    </div>
                    <div className="rounded-xl border border-border/40 bg-surface/10 p-2 text-primary2">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="h-2 w-full rounded-full bg-surface/10">
                      <motion.div
                        className="h-2 rounded-full bg-primary/30"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, 30 + idx * 18)}%` }}
                        transition={{ duration: 0.8, ease: 'easeInOut' }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </Reveal>
          );
        })}
      </div>

      <Reveal>
        <div className="glass-card rounded-2xl border border-border/40 bg-surface/10 p-5 shadow-xl backdrop-blur-xl">
          <div className="text-sm font-semibold text-text">Quick Actions</div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {['View Inventory', 'Financial Report', 'Communications', 'Settings'].map((label) => (
              <RippleButton
                key={label}
                type="button"
                className="rounded-xl border border-border/40 bg-surface/10 px-4 py-3 text-sm font-semibold text-text hover:bg-surface/15"
              >
                {label}
              </RippleButton>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
