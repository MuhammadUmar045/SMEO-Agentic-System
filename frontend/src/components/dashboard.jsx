import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './dashboard.css';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState('dashboard');
  const [business, setBusiness] = useState(null);
  const [businessName, setBusinessName] = useState('');
  const [businessIndustry, setBusinessIndustry] = useState('');
  const [businessCountry, setBusinessCountry] = useState('');
  const [businessError, setBusinessError] = useState('');
  const [businessLoading, setBusinessLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(() => localStorage.getItem('access_token'));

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
      // Clean up URL (remove token from query/hash)
      navigate('/dashboard', { replace: true });
    }
  }, [location.search, location.hash, navigate, token]);

  useEffect(() => {
    const stateMessage = location.state?.message;
    const storedMessage = localStorage.getItem('dashboard_notice');

    if (stateMessage) {
      setNotice(stateMessage);
      localStorage.setItem('dashboard_notice', stateMessage);
    } else if (storedMessage) {
      setNotice(storedMessage);
    }

    if (!token) {
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      try {
        const res = await fetch('http://localhost:8000/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) throw new Error('Failed to fetch user info');
        const data = await res.json();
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
  }, [navigate, location.state, token]);

  useEffect(() => {
    if (!token) return;

    const fetchBusiness = async () => {
      try {
        const res = await fetch('http://localhost:8000/business/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) return;
        const data = await res.json();
        setBusiness(data?.business || null);
      } catch {
        // ignore
      }
    };

    fetchBusiness();
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    navigate('/');
  };

  const goToSignIn = () => {
    navigate('/signin');
  };

  const registerBusiness = () => {
    setActiveSection('service');
    const msg = 'Complete your business profile to unlock services.';
    setNotice(msg);
    localStorage.setItem('dashboard_notice', msg);
  };

  const submitBusiness = async (e) => {
    e.preventDefault();
    setBusinessError('');

    if (!token) {
      setBusinessError('Please sign in first.');
      return;
    }

    setBusinessLoading(true);
    try {
      const res = await fetch('http://localhost:8000/business/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: businessName,
          industry: businessIndustry || null,
          country: businessCountry || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Failed to register business');

      setBusiness(data.business || { name: businessName, industry: businessIndustry, country: businessCountry });
      const msg = data.message || 'Business registered successfully';
      setNotice(msg);
      localStorage.setItem('dashboard_notice', msg);
    } catch (err) {
      setBusinessError(err.message);
    } finally {
      setBusinessLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <p>Loading...</p>
      </div>
    );
  }

  const verificationBadge = user?.is_verified ? (
    <span className="dashboard-badge dashboard-badge--ok">Verified</span>
  ) : (
    <span className="dashboard-badge dashboard-badge--warn">Not Verified</span>
  );

  const sectionTitle =
    activeSection === 'dashboard'
      ? 'Dashboard'
      : activeSection === 'service'
        ? 'Service'
        : activeSection === 'ai'
          ? 'AI Assistant'
          : 'Profile';

  return (
    <div className="dashboard-container">
      <div className="dashboard-shell">
        <aside className="dashboard-sidebar">
          <div className="dashboard-sidebarTop">
            <div className="dashboard-sidebarBrand">
              <div className="dashboard-sidebarLogo" aria-hidden="true">
                SME
              </div>
              <div className="dashboard-sidebarTitle">SME System</div>
            </div>

            <nav className="dashboard-nav">
              <button
                className={
                  activeSection === 'dashboard'
                    ? 'dashboard-navBtn dashboard-navBtn--active'
                    : 'dashboard-navBtn'
                }
                onClick={() => setActiveSection('dashboard')}
                type="button"
              >
                Dashboard
              </button>
              <button
                className={
                  activeSection === 'service'
                    ? 'dashboard-navBtn dashboard-navBtn--active'
                    : 'dashboard-navBtn'
                }
                onClick={() => setActiveSection('service')}
                type="button"
              >
                Service
              </button>
              <button
                className={
                  activeSection === 'ai'
                    ? 'dashboard-navBtn dashboard-navBtn--active'
                    : 'dashboard-navBtn'
                }
                onClick={() => setActiveSection('ai')}
                type="button"
              >
                AI Assistant
              </button>
              <button
                className={
                  activeSection === 'profile'
                    ? 'dashboard-navBtn dashboard-navBtn--active'
                    : 'dashboard-navBtn'
                }
                onClick={() => setActiveSection('profile')}
                type="button"
              >
                Profile
              </button>
            </nav>
          </div>

          <div className="dashboard-sidebarBottom">
            {user ? (
              <div className="dashboard-sidebarUser">
                <div className="dashboard-sidebarUserRow">
                  <div className="dashboard-avatar" aria-hidden="true">
                    {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="dashboard-sidebarUserMeta">
                    <div className="dashboard-sidebarUserName">{user.name}</div>
                    <div className="dashboard-sidebarUserEmail">{user.email}</div>
                  </div>
                </div>
                <div className="dashboard-profileBadges">
                  {verificationBadge}
                  {user.auth_provider && (
                    <span className="dashboard-badge">{user.auth_provider}</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="dashboard-sidebarUser">
                <div className="dashboard-sidebarUserName">Guest</div>
                <div className="dashboard-sidebarUserEmail">Sign in to continue</div>
              </div>
            )}
          </div>
        </aside>

        <main className="dashboard-main">
          <header className="dashboard-topbar">
            <div className="dashboard-title">
              <h1>{sectionTitle}</h1>
              {user && activeSection === 'dashboard' && (
                <div className="dashboard-subtitle">Welcome back, {user.name}</div>
              )}
            </div>

            <div className="dashboard-topbarActions">
              <button
                className="dashboard-primaryBtn"
                type="button"
                onClick={registerBusiness}
              >
                Register your business
              </button>
              {token ? (
                <button onClick={handleLogout} className="logout-btn">
                  Logout
                </button>
              ) : (
                <button onClick={goToSignIn} className="logout-btn">
                  Sign In
                </button>
              )}
            </div>
          </header>

          {notice && (
            <div className="dashboard-content">
              <div className="dashboard-notice">{notice}</div>
            </div>
          )}

          {!token && activeSection === 'dashboard' && (
            <div className="dashboard-content">
              <div className="user-card">
                <h2>Account Setup</h2>
                <div className="user-info">
                  <p>
                    {notice ||
                      'Please verify your email (if required), then sign in to access your full dashboard.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {user && activeSection === 'dashboard' && (
            <div className="dashboard-content">
              <div className="dashboard-sectionHeader">
                <h2>Subscription</h2>
                <div className="dashboard-sectionSub">
                  Choose the plan that fits your business.
                </div>
              </div>

              <div className="dashboard-plans">
                <div className="dashboard-planCard">
                  <div className="dashboard-planTop">
                    <div className="dashboard-planName">Basic</div>
                    <div className="dashboard-planTag">Starter</div>
                  </div>
                  <div className="dashboard-planBody">
                    <div className="dashboard-planLine">Core dashboard access</div>
                    <div className="dashboard-planLine">Email support</div>
                    <div className="dashboard-planLine">Limited AI assistance</div>
                  </div>
                </div>

                <div className="dashboard-planCard dashboard-planCard--featured">
                  <div className="dashboard-planTop">
                    <div className="dashboard-planName">Standard</div>
                    <div className="dashboard-planTag">Recommended</div>
                  </div>
                  <div className="dashboard-planBody">
                    <div className="dashboard-planLine">All Basic features</div>
                    <div className="dashboard-planLine">Business tools access</div>
                    <div className="dashboard-planLine">Priority support</div>
                  </div>
                </div>

                <div className="dashboard-planCard">
                  <div className="dashboard-planTop">
                    <div className="dashboard-planName">Premium</div>
                    <div className="dashboard-planTag">Advanced</div>
                  </div>
                  <div className="dashboard-planBody">
                    <div className="dashboard-planLine">All Standard features</div>
                    <div className="dashboard-planLine">Full AI assistant access</div>
                    <div className="dashboard-planLine">Dedicated onboarding</div>
                  </div>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="user-card">
                  <div className="dashboard-profileHeader">
                    <div className="dashboard-avatar" aria-hidden="true">
                      {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="dashboard-profileMeta">
                      <h2 className="dashboard-profileTitle">User Profile</h2>
                      <div className="dashboard-profileBadges">
                        {verificationBadge}
                        {user.auth_provider && (
                          <span className="dashboard-badge">{user.auth_provider}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="user-info">
                    <p>
                      <strong>Name:</strong> {user.name}
                    </p>
                    <p>
                      <strong>Email:</strong> {user.email}
                    </p>
                  </div>
                </div>

                <div className="stat-card">
                  <h3>Quick Stats</h3>
                  <div className="stat-item">
                    <span className="stat-label">Account Status</span>
                    <span className="stat-value">Active</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Verification</span>
                    <span className="stat-value">
                      {user.is_verified ? 'Complete' : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="actions-section">
                <h3>Quick Actions</h3>
                <div className="action-buttons">
                  <button className="action-btn">View Inventory</button>
                  <button className="action-btn">Financial Report</button>
                  <button className="action-btn">Communications</button>
                  <button className="action-btn">Settings</button>
                </div>
              </div>
            </div>
          )}

          {activeSection !== 'dashboard' && (
            <div className="dashboard-content">
              <div className="user-card">
                <h2>{sectionTitle}</h2>
                <div className="user-info">
                  {activeSection === 'service' ? (
                    <>
                      {business ? (
                        <>
                          <p><strong>Business:</strong> {business.name}</p>
                          {business.industry && <p><strong>Industry:</strong> {business.industry}</p>}
                          {business.country && <p><strong>Country:</strong> {business.country}</p>}
                        </>
                      ) : (
                        <form onSubmit={submitBusiness} className="dashboard-form">
                          <label className="dashboard-label">
                            Business name
                            <input
                              className="dashboard-input"
                              value={businessName}
                              onChange={(e) => setBusinessName(e.target.value)}
                              required
                            />
                          </label>

                          <label className="dashboard-label">
                            Industry (optional)
                            <input
                              className="dashboard-input"
                              value={businessIndustry}
                              onChange={(e) => setBusinessIndustry(e.target.value)}
                            />
                          </label>

                          <label className="dashboard-label">
                            Country (optional)
                            <input
                              className="dashboard-input"
                              value={businessCountry}
                              onChange={(e) => setBusinessCountry(e.target.value)}
                            />
                          </label>

                          {businessError && <div className="dashboard-error">{businessError}</div>}

                          <button className="dashboard-primaryBtn" type="submit" disabled={businessLoading}>
                            {businessLoading ? 'Registering…' : 'Register business'}
                          </button>
                        </form>
                      )}
                    </>
                  ) : (
                    <p>This section will be connected next.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
