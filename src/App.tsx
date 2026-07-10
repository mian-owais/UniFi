import { useState } from 'react';
import { useApp } from './context/AppContext';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { SplitwiseView } from './components/SplitwiseView';
import { NutritionView } from './components/NutritionView';
import { BudgetView } from './components/BudgetView';
import { FinancialCoachView } from './components/FinancialCoachView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';

import { 
  LayoutDashboard, 
  Users, 
  Utensils, 
  Wallet, 
  MessageSquare, 
  BarChart2, 
  Settings as SettingsIcon,
  Menu,
  X,
  Bell,
  LogOut,
  Sparkles
} from 'lucide-react';

function App() {
  const { user, notifications, markNotificationAsRead, signOut } = useApp();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  // If user is not authenticated, show AuthView
  if (!user) {
    return <AuthView />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'splitwise', label: 'Split Expenses', icon: <Users size={18} /> },
    { id: 'nutrition', label: 'Diet Coach', icon: <Utensils size={18} /> },
    { id: 'budget', label: 'Budget Planner', icon: <Wallet size={18} /> },
    { id: 'coach', label: 'Finance Coach', icon: <MessageSquare size={18} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart2 size={18} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={18} /> },
  ];

  const unreadNotifs = notifications.filter(n => !n.read);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    setShowNotifMenu(false);
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView setActiveTab={handleTabChange} />;
      case 'splitwise':
        return <SplitwiseView />;
      case 'nutrition':
        return <NutritionView />;
      case 'budget':
        return <BudgetView />;
      case 'coach':
        return <FinancialCoachView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView setActiveTab={handleTabChange} />;
    }
  };

  return (
    <div className="app-container">
      
      {/* SIDEBAR NAVIGATION (Desktop & Mobile Drawer) */}
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        {/* Sidebar Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="avatar" style={{ width: '36px', height: '36px', background: 'var(--primary-gradient)', boxShadow: 'var(--shadow-glow)' }}>
              <Wallet size={18} />
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: '800', letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
              Uni<span style={{ background: 'var(--primary-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Fi</span>
            </h1>
          </div>
          {/* Mobile Close Button */}
          <button 
            className="btn-icon" 
            style={{ display: 'none', border: 'none', background: 'transparent' }} 
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Items */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {navItems.map(item => (
            <button
              key={item.id}
              className="btn btn-secondary"
              style={{
                justifyContent: 'flex-start',
                padding: '12px 16px',
                border: 'none',
                background: activeTab === item.id ? 'var(--primary-gradient)' : 'transparent',
                color: activeTab === item.id ? '#ffffff' : 'var(--text-secondary)',
                boxShadow: activeTab === item.id ? 'var(--shadow-glow)' : 'none'
              }}
              onClick={() => handleTabChange(item.id)}
            >
              {item.icon}
              <span style={{ fontSize: '14px', fontWeight: '600' }}>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div className="avatar" style={{ width: '32px', height: '32px', background: 'var(--success-gradient)' }}>
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user.name}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                {user.email}
              </div>
            </div>
          </div>
          <button 
            className="btn btn-secondary" 
            style={{ width: '100%', padding: '10px', fontSize: '13px', border: 'none', color: 'var(--danger)', gap: '6px' }}
            onClick={signOut}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER BAR */}
      <div 
        style={{ 
          display: 'none', 
          position: 'fixed', 
          top: 0, left: 0, right: 0, 
          height: 'calc(60px + env(safe-area-inset-top, 0px))', 
          paddingTop: 'env(safe-area-inset-top, 0px)',
          backgroundColor: 'var(--bg-surface-glass)', 
          backdropFilter: 'blur(12px)', 
          borderBottom: '1px solid var(--border-color)', 
          zIndex: 90, 
          paddingLeft: '16px',
          paddingRight: '16px',
          alignItems: 'center', 
          justifyContent: 'space-between' 
        }}
        id="mobile-header-el"
      >
        <button className="btn-icon" onClick={() => setMobileMenuOpen(true)}>
          <Menu size={20} />
        </button>
        <h1 style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.03em' }}>
          Uni<span style={{ background: 'var(--primary-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Fi</span>
        </h1>
        <div style={{ position: 'relative' }}>
          <button className="btn-icon" onClick={() => setShowNotifMenu(!showNotifMenu)}>
            <Bell size={18} />
            {unreadNotifs.length > 0 && <span className="notification-badge" />}
          </button>
        </div>
      </div>

      {/* MAIN CONTENT DISPLAY */}
      <main className="main-content">
        
        {/* DESKTOP HEADER ACTION BAR */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px', alignItems: 'center', gap: '20px' }} id="desktop-header-actions">
          
          {/* Quick AI Tag */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--primary)', fontWeight: '700', padding: '6px 12px', background: 'var(--primary-glow)', borderRadius: '30px' }}>
            <Sparkles size={12} /> AI ASSISTANT ONLINE
          </div>

          {/* Notification Indicator Bell */}
          <div style={{ position: 'relative' }}>
            <button className="btn-icon" onClick={() => setShowNotifMenu(!showNotifMenu)}>
              <Bell size={18} />
              {unreadNotifs.length > 0 && <span className="notification-badge" />}
            </button>

            {/* NOTIFICATIONS DROPDOWN PANEL */}
            {showNotifMenu && (
              <div 
                className="glass-panel animate-scale-in" 
                style={{ 
                  position: 'absolute', 
                  top: '48px', 
                  right: 0, 
                  width: '320px', 
                  maxHeight: '400px', 
                  overflowY: 'auto', 
                  zIndex: 200,
                  padding: '16px'
                }}
              >
                <div className="flex-between" style={{ paddingBottom: '10px', borderBottom: '1px solid var(--border-color)', marginBottom: '12px' }}>
                  <span style={{ fontWeight: '700', fontSize: '14px' }}>Latest Alerts</span>
                  <span style={{ fontSize: '11px', color: 'var(--primary)', cursor: 'pointer' }} onClick={() => setShowNotifMenu(false)}>Close</span>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>No notifications.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {notifications.slice(0, 4).map(notif => (
                      <div 
                        key={notif.id} 
                        style={{ padding: '8px', borderRadius: 'var(--radius-sm)', borderBottom: '1px solid var(--border-color)', opacity: notif.read ? 0.6 : 1, cursor: 'pointer' }}
                        onClick={() => {
                          markNotificationAsRead(notif.id);
                          setShowNotifMenu(false);
                        }}
                      >
                        <div className="flex-between" style={{ fontWeight: '600', fontSize: '12px', color: 'var(--text-primary)' }}>
                          <span>{notif.title}</span>
                          <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{notif.date}</span>
                        </div>
                        <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: '1.4' }}>{notif.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Active Child Tab Route View */}
        <div style={{ marginTop: '16px' }}>
          {renderActiveView()}
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="bottom-nav">
        {navItems.slice(0, 5).map(item => (
          <button
            key={item.id}
            style={{
              background: 'none',
              border: 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: activeTab === item.id ? 'var(--primary)' : 'var(--text-secondary)',
              gap: '4px',
              cursor: 'pointer'
            }}
            onClick={() => handleTabChange(item.id)}
          >
            {item.icon}
            <span style={{ fontSize: '10px', fontWeight: '600' }}>{item.label.split(' ')[0]}</span>
          </button>
        ))}
        {/* Settings button on mobile navigation */}
        <button
          style={{
            background: 'none',
            border: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: activeTab === 'settings' ? 'var(--primary)' : 'var(--text-secondary)',
            gap: '4px',
            cursor: 'pointer'
          }}
          onClick={() => handleTabChange('settings')}
        >
          <SettingsIcon size={18} />
          <span style={{ fontSize: '10px', fontWeight: '600' }}>Settings</span>
        </button>
      </nav>

      <style>{`
        @media (max-width: 768px) {
          #mobile-header-el {
            display: flex !important;
          }
          #desktop-header-actions {
            display: none !important;
          }
          .main-content {
            margin-top: calc(60px + env(safe-area-inset-top, 0px)) !important;
          }
          .sidebar {
            display: flex !important;
          }
          .sidebar button[style*="display: none"] {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  );
}

export default App;
