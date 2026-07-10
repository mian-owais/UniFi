import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Flame, 
  Activity, 
  PieChart 
} from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const { budgetConfig, foodLogs, transactions } = useApp();
  const [activeSubTab, setActiveSubTab] = useState<'money' | 'health'>('money');

  const categories = budgetConfig.categories;
  const totalSpent = categories.reduce((sum, c) => sum + c.spent, 0);

  // Financial Income vs Expense
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const fixedExpenses = budgetConfig.fixedExpenses;
  const totalExpenses = totalSpent + fixedExpenses;

  // Custom SVG Donut slice definitions
  const radius = 40;
  const circumference = 2 * Math.PI * radius; // ~251.3
  
  let accumulatedPercent = 0;
  const donutColors = [
    '#6366f1', // Indigo
    '#f59e0b', // Amber
    '#10b981', // Emerald
    '#f43f5e', // Rose
    '#0ea5e9', // Sky
    '#8b5cf6', // Violet
    '#64748b'  // Slate
  ];

  const donutSegments = categories.map((cat, idx) => {
    const percent = totalSpent > 0 ? cat.spent / totalSpent : 0;
    const strokeLength = circumference * percent;
    const strokeOffset = circumference - strokeLength + (circumference * accumulatedPercent);
    accumulatedPercent += percent;
    
    return {
      ...cat,
      percent,
      color: donutColors[idx % donutColors.length],
      strokeLength,
      strokeOffset
    };
  });

  // Health Mock Data for 7 days calories
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // Extract real calorie logs for past days or use dummy values centered on targets
  const getCalorieHistory = () => {
    const history = [1850, 2100, 1920, 2400, 1780, 1950, 0];
    // Yesterday and today get real values
    const today = new Date().toLocaleDateString('en-US');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-US');
    
    const todayVal = foodLogs.filter(f => f.date === today).reduce((sum, f) => sum + f.calories, 0);
    const yesterdayVal = foodLogs.filter(f => f.date === yesterday).reduce((sum, f) => sum + f.calories, 0);
    
    history[5] = yesterdayVal || 1950;
    history[6] = todayVal || 1400; // Today

    return history;
  };

  const getProteinHistory = () => {
    const history = [120, 145, 110, 160, 130, 140, 0];
    const today = new Date().toLocaleDateString('en-US');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-US');
    
    const todayVal = foodLogs.filter(f => f.date === today).reduce((sum, f) => sum + f.protein, 0);
    const yesterdayVal = foodLogs.filter(f => f.date === yesterday).reduce((sum, f) => sum + f.protein, 0);
    
    history[5] = yesterdayVal || 135;
    history[6] = todayVal || 90;

    return history;
  };

  const caloriesHistory = getCalorieHistory();
  const proteinHistory = getProteinHistory();
  
  const calorieTarget = 2000;
  const proteinTarget = 150;

  return (
    <div className="animate-fade-in">
      {/* Sub Tabs */}
      <div className="tab-header">
        <button 
          className={`tab-btn ${activeSubTab === 'money' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('money')}
        >
          Money Analytics
        </button>
        <button 
          className={`tab-btn ${activeSubTab === 'health' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('health')}
        >
          Health Analytics
        </button>
      </div>

      {activeSubTab === 'money' ? (
        /* MONEY ANALYTICS PANEL */
        <div className="grid-main">
          {/* Left Block: Pie Chart & Category Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ fontSize: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <PieChart size={18} color="var(--primary)" /> Category Expense Breakdown
              </h3>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '40px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {/* SVG Donut Chart */}
                <div style={{ position: 'relative', width: '180px', height: '180px' }}>
                  <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
                    <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--bg-surface-elevated)" strokeWidth="12" />
                    {totalSpent > 0 ? (
                      donutSegments.map((segment) => (
                        <circle
                          key={segment.id}
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="none"
                          stroke={segment.color}
                          strokeWidth="12"
                          strokeDasharray={circumference}
                          strokeDashoffset={segment.strokeOffset}
                          strokeLinecap="round"
                        />
                      ))
                    ) : (
                      <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--border-color)" strokeWidth="12" />
                    )}
                  </svg>
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    pointerEvents: 'none'
                  }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: '600' }}>TOTAL SPENT</span>
                    <span style={{ fontSize: '16px', fontWeight: '800', fontFamily: 'var(--font-title)' }}>Rs. {totalSpent.toLocaleString()}</span>
                  </div>
                </div>

                {/* Color Legend Labels */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minWidth: '180px' }}>
                  {donutSegments.map(seg => (
                    <div key={seg.id} className="flex-between" style={{ fontSize: '13px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: seg.color, display: 'inline-block' }}></span>
                        {seg.name}
                      </span>
                      <span style={{ fontWeight: '700' }}>
                        Rs. {seg.spent.toLocaleString()} ({Math.round(seg.percent * 100)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Cash Flow Ledger */}
            <div className="card">
              <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Income vs Expenses Bar Chart</h3>
              <div style={{ height: '220px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '48px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)' }}>
                {/* Income Bar */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--success)' }}>Rs. {totalIncome.toLocaleString()}</span>
                  <div style={{ 
                    width: '60px', 
                    height: '140px', 
                    backgroundColor: 'var(--success-glow)', 
                    border: '1.5px solid var(--success)', 
                    borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%', background: 'var(--success-gradient)' }} />
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '600' }}>Income stream</span>
                </div>

                {/* Expense Bar */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--danger)' }}>Rs. {totalExpenses.toLocaleString()}</span>
                  <div style={{ 
                    width: '60px', 
                    height: `${Math.min(140, (totalExpenses / (totalIncome || 1)) * 140)}px`, 
                    backgroundColor: 'var(--danger-glow)', 
                    border: '1.5px solid var(--danger)', 
                    borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%', background: 'var(--danger-gradient)' }} />
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '600' }}>Outgoings</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Block: Savings target tracker */}
          <div className="card">
            <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Savings Target diagnostics</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
              Your default target savings buffer is set to **Rs. {budgetConfig.fixedSavingsGoal.toLocaleString()}** monthly.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <div className="flex-between" style={{ fontSize: '13px', marginBottom: '8px' }}>
                  <span>Fixed Savings Target:</span>
                  <span style={{ fontWeight: '700' }}>Rs. {budgetConfig.fixedSavingsGoal.toLocaleString()}</span>
                </div>
                <div className="progress-bar-container" style={{ height: '8px' }}>
                  <div className="progress-bar-fill" style={{ width: '100%', backgroundColor: 'var(--primary)' }}></div>
                </div>
              </div>

              <div>
                <div className="flex-between" style={{ fontSize: '13px', marginBottom: '8px' }}>
                  <span>Actual Savings Remaining:</span>
                  <span style={{ fontWeight: '700', color: totalIncome - totalExpenses >= budgetConfig.fixedSavingsGoal ? 'var(--success)' : 'var(--warning)' }}>
                    Rs. {Math.max(0, totalIncome - totalExpenses).toLocaleString()}
                  </span>
                </div>
                <div className="progress-bar-container" style={{ height: '8px' }}>
                  <div 
                    className="progress-bar-fill" 
                    style={{ 
                      width: `${Math.min(100, (Math.max(0, totalIncome - totalExpenses) / (budgetConfig.fixedSavingsGoal || 1)) * 100)}%`, 
                      background: totalIncome - totalExpenses >= budgetConfig.fixedSavingsGoal ? 'var(--success-gradient)' : 'var(--warning-gradient)'
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* HEALTH ANALYTICS PANEL */
        <div className="grid-main">
          {/* Left Block: 7 Days Calorie History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div className="card">
              <h3 style={{ fontSize: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Flame size={18} color="var(--danger)" fill="var(--danger)" /> 7-Day Calorie Consumed Pacing
              </h3>

              <div style={{ height: '220px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
                {/* Horizontal Target Line representation */}
                <div style={{
                  position: 'absolute',
                  left: '20px',
                  right: '20px',
                  bottom: '120px', // Target 2000 kcal matches ~60% height
                  borderTop: '2px dashed var(--danger)',
                  opacity: 0.5,
                  zIndex: 2,
                  pointerEvents: 'none'
                }}>
                  <span style={{ position: 'absolute', top: '-16px', right: '4px', fontSize: '9px', fontWeight: '700', color: 'var(--danger)', background: 'var(--bg-surface)', padding: '0 4px', borderRadius: '2px' }}>
                    TARGET: {calorieTarget} kcal
                  </span>
                </div>

                {caloriesHistory.map((cal, idx) => {
                  const percentHeight = Math.min(100, (cal / 3000) * 100); // Max bound scale is 3000 kcal
                  return (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1, zIndex: 5 }}>
                      <span style={{ fontSize: '10px', fontWeight: '700', color: cal > calorieTarget ? 'var(--danger)' : 'var(--text-primary)' }}>
                        {cal > 0 ? cal : '-'}
                      </span>
                      <div style={{ 
                        width: '28px', 
                        height: `${Math.max(10, (percentHeight / 100) * 140)}px`, 
                        background: cal > calorieTarget ? 'var(--danger-gradient)' : 'var(--primary-gradient)', 
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0'
                      }} />
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                        {weekdays[idx]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Protein Targets Tracking */}
            <div className="card">
              <h3 style={{ fontSize: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} color="var(--success)" /> Protein intake tracking (7 Days)
              </h3>

              <div style={{ height: '220px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
                {/* Horizontal Protein Target Line */}
                <div style={{
                  position: 'absolute',
                  left: '20px',
                  right: '20px',
                  bottom: '130px', // Target 150g matches height
                  borderTop: '2px dashed var(--success)',
                  opacity: 0.5,
                  zIndex: 2,
                  pointerEvents: 'none'
                }}>
                  <span style={{ position: 'absolute', top: '-16px', right: '4px', fontSize: '9px', fontWeight: '700', color: 'var(--success)', background: 'var(--bg-surface)', padding: '0 4px', borderRadius: '2px' }}>
                    TARGET: {proteinTarget}g
                  </span>
                </div>

                {proteinHistory.map((prot, idx) => {
                  const percentHeight = Math.min(100, (prot / 200) * 100); // scale 200g
                  return (
                    <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1, zIndex: 5 }}>
                      <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {prot > 0 ? `${prot}g` : '-'}
                      </span>
                      <div style={{ 
                        width: '28px', 
                        height: `${Math.max(10, (percentHeight / 100) * 140)}px`, 
                        background: 'var(--success-gradient)', 
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0'
                      }} />
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>
                        {weekdays[idx]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Block: Goal Completion Progress */}
          <div className="card">
            <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Diet consistency</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '24px' }}>
              Consistency is key. Daily records matching target thresholds.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <div className="flex-between" style={{ fontSize: '13px', marginBottom: '6px' }}>
                  <span>Weekly Goal Completion %:</span>
                  <span style={{ fontWeight: '700' }}>71%</span>
                </div>
                <div className="progress-bar-container" style={{ height: '8px' }}>
                  <div className="progress-bar-fill" style={{ width: '71%', background: 'var(--primary-gradient)' }}></div>
                </div>
              </div>

              <div>
                <div className="flex-between" style={{ fontSize: '13px', marginBottom: '6px' }}>
                  <span>Water Target Achievement (Avg):</span>
                  <span style={{ fontWeight: '700' }}>85%</span>
                </div>
                <div className="progress-bar-container" style={{ height: '8px' }}>
                  <div className="progress-bar-fill" style={{ width: '85%', background: 'var(--info)' }}></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
