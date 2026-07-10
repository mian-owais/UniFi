import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  DollarSign, 
  Flame, 
  TrendingUp, 
  Droplet,
  ChevronRight
} from 'lucide-react';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ setActiveTab }) => {
  const { 
    user, 
    transactions, 
    foodLogs, 
    notifications, 
    budgetConfig, 
    markNotificationAsRead
  } = useApp();

  // Financial calculations
  const totalAllowance = budgetConfig.monthlyAllowance;
  const spentTotal = budgetConfig.categories.reduce((sum, c) => sum + c.spent, 0);
  const savingsGoal = budgetConfig.fixedSavingsGoal;
  const remainingAllowance = Math.max(0, totalAllowance - budgetConfig.fixedExpenses - spentTotal - savingsGoal);
  const savingsPct = Math.min(100, Math.round(((totalAllowance - spentTotal) / (totalAllowance || 1)) * 100));

  // Health calculations
  const todayStr = new Date().toLocaleDateString('en-US');
  const todayFood = foodLogs.filter(log => log.date === todayStr);
  const caloriesConsumed = todayFood.reduce((sum, f) => sum + f.calories, 0);
  const proteinConsumed = todayFood.reduce((sum, f) => sum + f.protein, 0);
  const calorieTarget = user?.dailyCalorieTarget || 2000;
  const proteinTarget = user?.dailyProteinTarget || 150;
  const waterTarget = user?.dailyWaterTarget || 3000;
  
  // Calculate water logged today
  const waterLogged = todayFood.filter(f => f.mealName.toLowerCase().includes('water')).length * 250; 
  const waterPct = Math.min(100, Math.round((waterLogged / (waterTarget || 1)) * 100));

  const caloriePct = Math.min(100, Math.round((caloriesConsumed / calorieTarget) * 100));
  const calorieStrokeOffset = 282.6 - (282.6 * caloriePct) / 100;

  // AI Recommendation engine based on real state
  const getAIRecommendation = () => {
    const highestSpentCat = [...budgetConfig.categories].sort((a, b) => b.spent - a.spent)[0];
    const targetMetCal = caloriesConsumed >= calorieTarget * 0.95 && caloriesConsumed <= calorieTarget * 1.05;

    if (spentTotal > totalAllowance - savingsGoal) {
      return {
        title: "CRITICAL FINANCE PLAN",
        text: "You have exceeded your safe spending limits! Focus on eating hostel mess meals, skip café snacks, and hold shopping budgets to secure your savings vault.",
        type: 'danger'
      };
    }
    
    if (highestSpentCat && highestSpentCat.spent > highestSpentCat.allocated * 0.85) {
      return {
        title: "ADAPTIVE BUDGET WARNING",
        text: `Your ${highestSpentCat.name} envelope is almost depleted. Try cutting back there. UniFi has dynamically allocated buffer space from other items.`,
        type: 'warning'
      };
    }

    if (caloriesConsumed > calorieTarget) {
      return {
        title: "CALORIC INTAKE WARNING",
        text: `You are ${caloriesConsumed - calorieTarget} kcal over your daily target limit. Focus on lean protein (boiled eggs, tikka) and restrict carb sources like white rice for the rest of today.`,
        type: 'health'
      };
    }

    if (targetMetCal) {
      return {
        title: "EXCELLENT SHAPE!",
        text: "You hit your calorie target perfectly today! Ensure you drink enough water and lock in a good night of sleep to optimize metabolism.",
        type: 'success'
      };
    }

    return {
      title: "DAILY BUDGET PULL",
      text: `Looking good, ${user?.name || 'Student'}! You have Rs. ${remainingAllowance.toLocaleString()} of unallocated pocket money. Hitting a Rs. ${savingsGoal.toLocaleString()} savings target is fully achievable this month.`,
      type: 'info'
    };
  };

  const aiRec = getAIRecommendation();

  return (
    <div className="animate-fade-in">
      {/* Top Header */}
      <div className="top-header">
        <div>
          <h2 style={{ fontSize: '28px', color: 'var(--text-primary)', fontWeight: '800' }}>
            Welcome Back, {user?.name || 'Ahmad'}!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Here is your financial status and health tracker for today.
          </p>
        </div>
        <div className="header-meta">
          <div className="avatar" onClick={() => setActiveTab('settings')} style={{ cursor: 'pointer' }}>
            {(user?.name || 'A').charAt(0).toUpperCase()}
          </div>
        </div>
      </div>

      {/* Dynamic AI Recommendation Card */}
      <div 
        className={`card animate-pulse-glow`} 
        style={{ 
          marginBottom: '32px', 
          borderLeft: `4px solid ${
            aiRec.type === 'danger' ? 'var(--danger)' : 
            aiRec.type === 'warning' ? 'var(--warning)' :
            aiRec.type === 'success' ? 'var(--success)' : 'var(--primary)'
          }`,
          background: 'var(--bg-surface-elevated)'
        }}
      >
        <div className="flex-between" style={{ marginBottom: '8px' }}>
          <span 
            className="badge" 
            style={{ 
              backgroundColor: 
                aiRec.type === 'danger' ? 'rgba(244,63,94,0.1)' : 
                aiRec.type === 'warning' ? 'rgba(245,158,11,0.1)' :
                aiRec.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(99,102,241,0.1)',
              color: 
                aiRec.type === 'danger' ? 'var(--danger)' : 
                aiRec.type === 'warning' ? 'var(--warning)' :
                aiRec.type === 'success' ? 'var(--success)' : 'var(--primary)'
            }}
          >
            {aiRec.title}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>POWERED BY UNIFI AI</span>
        </div>
        <p style={{ fontSize: '14px', color: 'var(--text-primary)', lineHeight: '1.6', fontWeight: '500' }}>
          {aiRec.text}
        </p>
      </div>

      {/* Main Grid: Left side metrics, right side notifications */}
      <div className="grid-main">
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Financial Highlights */}
          <div>
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)' }}>Financial Overview</h3>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setActiveTab('budget')}>
                Budget Plans <ChevronRight size={14} />
              </button>
            </div>
            
            <div className="grid-2">
              <div className="card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div className="avatar" style={{ background: 'var(--primary-glow)', color: 'var(--primary)' }}>
                  <DollarSign size={20} />
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Safe Spending Balance</span>
                  <h4 style={{ fontSize: '22px', fontWeight: '800', marginTop: '4px' }}>Rs. {remainingAllowance.toLocaleString()}</h4>
                </div>
              </div>
              
              <div className="card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div className="avatar" style={{ background: 'var(--success-glow)', color: 'var(--success)' }}>
                  <TrendingUp size={20} />
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Savings Goal Progress</span>
                  <h4 style={{ fontSize: '22px', fontWeight: '800', marginTop: '4px' }}>{savingsPct}% achieved</h4>
                  <div className="progress-bar-container" style={{ marginTop: '8px', height: '4px' }}>
                    <div className="progress-bar-fill" style={{ width: `${savingsPct}%`, background: 'var(--success-gradient)' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Health & Diet Highlights */}
          <div>
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)' }}>Health & Diet Coaching</h3>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setActiveTab('nutrition')}>
                Diet Coach <ChevronRight size={14} />
              </button>
            </div>

            <div className="grid-2">
              {/* Circular Calorie Progress */}
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                <div className="ring-container">
                  <svg className="ring-svg">
                    <circle className="ring-bg" cx="60" cy="60" r="45" />
                    <circle 
                      className="ring-fill" 
                      cx="60" 
                      cy="60" 
                      r="45" 
                      stroke="var(--primary)" 
                      strokeDasharray="282.6"
                      strokeDashoffset={calorieStrokeOffset}
                    />
                  </svg>
                  <div className="ring-text">
                    <span style={{ fontSize: '18px', fontWeight: '800' }}>{caloriesConsumed}</span>
                    <span style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: '600' }}>/ {calorieTarget} kcal</span>
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>Today's Calorie Burn</span>
                  <h4 style={{ fontSize: '18px', fontWeight: '800', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Flame size={18} color="var(--danger)" fill="var(--danger)" />
                    {caloriePct}% target
                  </h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px', lineHeight: '1.4' }}>
                    {caloriesConsumed > calorieTarget ? 'Limit exceeded for today.' : `${calorieTarget - caloriesConsumed} kcal remaining.`}
                  </p>
                </div>
              </div>

              {/* Macros & Water Summary */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Water Intake */}
                <div>
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '500' }}>
                      <Droplet size={14} color="var(--info)" fill="var(--info)" /> Water Intake
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>{waterLogged} / {waterTarget} ml</span>
                  </div>
                  <div className="progress-bar-container" style={{ height: '6px' }}>
                    <div className="progress-bar-fill" style={{ width: `${waterPct}%`, background: 'var(--info)' }}></div>
                  </div>
                </div>

                {/* Protein Intake */}
                <div>
                  <div className="flex-between" style={{ marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '500' }}>🍗 Protein Intake</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>{proteinConsumed} / {proteinTarget} g</span>
                  </div>
                  <div className="progress-bar-container" style={{ height: '6px' }}>
                    <div className="progress-bar-fill" style={{ width: `${Math.min(100, (proteinConsumed / (proteinTarget || 1)) * 100)}%`, background: 'var(--success)' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Ledger Transactions */}
          <div>
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)' }}>Recent Activity Ledger</h3>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setActiveTab('splitwise')}>
                Split Expenses <ChevronRight size={14} />
              </button>
            </div>
            
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-container">
                <table className="unifi-table">
                  <thead>
                    <tr>
                      <th>Details</th>
                      <th>Category</th>
                      <th>Status/Type</th>
                      <th style={{ textAlign: 'right' }}>Sum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.slice(0, 4).map(tx => (
                      <tr key={tx.id}>
                        <td>
                          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{tx.description}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{tx.date} • {tx.time}</div>
                        </td>
                        <td>
                          <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>
                            {tx.category}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${tx.type === 'income' ? 'badge-success' : 'badge-danger'}`}>
                            {tx.type === 'income' ? 'Received' : 'Paid Out'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '700', color: tx.type === 'income' ? 'var(--success)' : 'var(--text-primary)' }}>
                          {tx.type === 'income' ? '+' : '-'} Rs. {tx.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: In-App Smart Notifications */}
        <div>
          <div className="flex-between" style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)' }}>Notification Board</h3>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>
              {notifications.filter(n => !n.read).length} UNREAD
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {notifications.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                No active notifications or alerts.
              </div>
            ) : (
              notifications.slice(0, 5).map(notif => (
                <div 
                  key={notif.id} 
                  className="card animate-scale-in" 
                  style={{ 
                    padding: '16px', 
                    opacity: notif.read ? 0.65 : 1,
                    borderLeft: `3px solid ${
                      notif.type === 'budget' ? 'var(--warning)' : 
                      notif.type === 'payment' ? 'var(--danger)' :
                      notif.type === 'health' ? 'var(--success)' : 'var(--info)'
                    }`,
                    cursor: 'pointer'
                  }}
                  onClick={() => markNotificationAsRead(notif.id)}
                >
                  <div className="flex-between" style={{ marginBottom: '4px' }}>
                    <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--text-primary)' }}>
                      {notif.title}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: '600' }}>
                      {notif.date}
                    </span>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    {notif.message}
                  </p>
                  {!notif.read && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                      <span style={{ fontSize: '10px', color: 'var(--primary)', fontWeight: '700' }}>Mark read</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
