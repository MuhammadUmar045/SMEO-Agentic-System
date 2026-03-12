import React from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function DashboardLayout({
  activeNav,
  onNavigate,
  breadcrumbs,
  userName,
  userRole,
  onLogout,
  notificationsCount,
  onClearNotifications,
  onOmniSubmit,
  children,
}) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Sidebar
        activeId={activeNav}
        onNavigate={onNavigate}
        userRole={userRole}
        onLogout={onLogout}
      />

      <div className="pl-16 md:pl-64">
        <TopBar
          breadcrumbs={breadcrumbs}
          notificationsCount={notificationsCount}
          onClearNotifications={onClearNotifications}
          onOmniSubmit={onOmniSubmit}
        />

        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </div>
    </div>
  );
}
