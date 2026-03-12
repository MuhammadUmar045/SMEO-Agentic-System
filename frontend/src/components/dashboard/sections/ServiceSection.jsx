import React from 'react';
import Reveal from '../ui/Reveal';
import RippleButton from '../ui/RippleButton';
import Skeleton from '../ui/Skeleton';

export default function ServiceSection({
  business,
  businessName,
  setBusinessName,
  businessIndustry,
  setBusinessIndustry,
  businessCountry,
  setBusinessCountry,
  businessError,
  submitBusiness,
  businessLoading,
  uiLoading,
}) {
  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-lg font-semibold text-text">Service</div>
          <div className="mt-1 text-sm text-muted">Complete your business profile to unlock services.</div>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading ? (
          <Skeleton className="h-[220px]" />
        ) : (
          <div className="glass-card rounded-2xl border border-border/40 bg-surface/10 p-5 shadow-xl backdrop-blur-xl">
            {business ? (
              <div className="space-y-2 text-sm text-text">
                <div>
                  <span className="font-semibold">Business:</span> {business.name}
                </div>
                {business.industry ? (
                  <div>
                    <span className="font-semibold">Industry:</span> {business.industry}
                  </div>
                ) : null}
                {business.country ? (
                  <div>
                    <span className="font-semibold">Country:</span> {business.country}
                  </div>
                ) : null}
              </div>
            ) : (
              <form onSubmit={submitBusiness} className="space-y-4">
                <label className="block">
                  <div className="text-sm font-semibold text-text">Business name</div>
                  <input
                    className="mt-2 w-full rounded-xl border border-border/40 bg-surface/10 px-4 py-3 text-sm text-text outline-none transition-all duration-300 ease-in-out placeholder:text-muted focus:border-primary2/50"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                  />
                </label>

                <label className="block">
                  <div className="text-sm font-semibold text-text">Industry (optional)</div>
                  <input
                    className="mt-2 w-full rounded-xl border border-border/40 bg-surface/10 px-4 py-3 text-sm text-text outline-none transition-all duration-300 ease-in-out placeholder:text-muted focus:border-primary2/50"
                    value={businessIndustry}
                    onChange={(e) => setBusinessIndustry(e.target.value)}
                  />
                </label>

                <label className="block">
                  <div className="text-sm font-semibold text-text">Country (optional)</div>
                  <input
                    className="mt-2 w-full rounded-xl border border-border/40 bg-surface/10 px-4 py-3 text-sm text-text outline-none transition-all duration-300 ease-in-out placeholder:text-muted focus:border-primary2/50"
                    value={businessCountry}
                    onChange={(e) => setBusinessCountry(e.target.value)}
                  />
                </label>

                {businessError ? (
                  <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-text">
                    {businessError}
                  </div>
                ) : null}

                <RippleButton
                  className="w-full rounded-xl bg-primary/20 px-4 py-3 text-sm font-semibold text-text hover:bg-primary/25 border border-primary/30"
                  type="submit"
                  disabled={businessLoading}
                >
                  {businessLoading ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-border/50 border-t-primary2" />
                      Registering…
                    </span>
                  ) : (
                    'Register business'
                  )}
                </RippleButton>
              </form>
            )}
          </div>
        )}
      </Reveal>
    </div>
  );
}
