import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  TrendingUp, 
  Shuffle, 
  Sliders
} from 'lucide-react';

export const BudgetView: React.FC = () => {
  const { 
    budgetConfig, 
    updateBudgetConfig, 
    addPersonalTransaction
  } = useApp();

  // Settings configs
  const [allowance, setAllowance] = useState(budgetConfig.monthlyAllowance);
  const [savingsGoal, setSavingsGoal] = useState(budgetConfig.fixedSavingsGoal);
  const [fixedExpenses, setFixedExpenses] = useState(budgetConfig.fixedExpenses);

  // Category values map state
  const [catAllocations, setCatAllocations] = useState<{ [id: string]: number }>(
    budgetConfig.categories.reduce((acc, cat) => ({ ...acc, [cat.id]: cat.allocated }), {})
  );

  // Custom simulation input
  const [simDesc, setSimDesc] = useState('');
  const [simAmount, setSimAmount] = useState('');
  const [simCat, setSimCat] = useState('Fast food');

  // Calculations
  const totalCategoryAllocated = Object.values(catAllocations).reduce((sum, val) => sum + val, 0);
  const totalAccounted = totalCategoryAllocated + savingsGoal + fixedExpenses;
  const budgetBalanceFeedback = allowance - totalAccounted;

  const totalSpent = budgetConfig.categories.reduce((sum, c) => sum + c.spent, 0);
  const remainingTotal = Math.max(0, allowance - fixedExpenses - totalSpent - savingsGoal);

  // Time calculations
  const dateObj = new Date();
  const daysInMonth = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
  const currentDay = dateObj.getDate();
  const daysLeft = Math.max(1, daysInMonth - currentDay);
  const weeksLeft = Math.max(1, Math.ceil(daysLeft / 7));

  // Gauges
  const dailyRemaining = Math.max(0, Math.round(remainingTotal / daysLeft));
  const weeklyRemaining = Math.max(0, Math.round(remainingTotal / weeksLeft));

  const handleCategoryAllocChange = (id: string, value: number) => {
    setCatAllocations(prev => ({
      ...prev,
      [id]: isNaN(value) ? 0 : value
    }));
  };

  const handleSaveBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Remap categories
    const updatedCats = budgetConfig.categories.map(cat => ({
      ...cat,
      allocated: catAllocations[cat.id] || 0
    }));

    updateBudgetConfig({
      monthlyAllowance: allowance,
      fixedSavingsGoal: savingsGoal,
      fixedExpenses,
      categories: updatedCats
    });
  };

  // Unexpected expenditure trigger handler
  const handleTriggerSimulatedExpense = (desc: string, amount: number, catName: string) => {
    addPersonalTransaction({
      amount,
      description: desc,
      category: catName,
      type: 'expense'
    });
    // Trigger local state updates to slide counters
    setCatAllocations(prev => {
      // Find category id
      const catObj = budgetConfig.categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
      if (catObj) {
        // Refresh values after adaptive changes
        setTimeout(() => {
          const freshBudget = JSON.parse(localStorage.getItem('unifi_budget') || '{}');
          if (freshBudget.categories) {
            const remapped = freshBudget.categories.reduce((acc: any, c: any) => ({ ...acc, [c.id]: c.allocated }), {});
            setCatAllocations(remapped);
          }
        }, 300);
      }
      return prev;
    });
  };

  const handleCustomSimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simDesc || !simAmount) return;
    const amt = parseFloat(simAmount);
    if (isNaN(amt) || amt <= 0) return;

    handleTriggerSimulatedExpense(
      `Simulator: ${simDesc}`,
      amt,
      simCat
    );

    setSimDesc('');
    setSimAmount('');
  };

  return (
    <div className="animate-fade-in">
      <div className="grid-main">
        {/* LEFT COLUMN: BUDGET SETTINGS & CATEGORIES */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Main settings form */}
          <div className="card">
            <h3 style={{ fontSize: '20px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sliders size={20} color="var(--primary)" /> Smart Budget Allocator
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Divide your monthly allowance into savings vaults, fixed costs, and envelope categories.
            </p>

            <form onSubmit={handleSaveBudgetSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                <div className="form-group">
                  <label className="form-label">Allowance (Rs.)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={allowance} 
                    onChange={(e) => setAllowance(Number(e.target.value))} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Savings Target</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={savingsGoal} 
                    onChange={(e) => setSavingsGoal(Number(e.target.value))} 
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fixed Costs</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={fixedExpenses} 
                    onChange={(e) => setFixedExpenses(Number(e.target.value))} 
                  />
                </div>
              </div>

              {/* Dynamic Categories allocation lists */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                <h4 style={{ fontSize: '14px', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                  Envelope Categories:
                </h4>
                
                {budgetConfig.categories.map(cat => (
                  <div key={cat.id} className="flex-between" style={{ gap: '20px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '500', minWidth: '100px' }}>{cat.name}</span>
                    <input 
                      type="range" 
                      min="0" 
                      max="10000" 
                      step="100"
                      style={{ flex: 1, accentColor: 'var(--primary)' }}
                      value={catAllocations[cat.id] ?? cat.allocated}
                      onChange={(e) => handleCategoryAllocChange(cat.id, Number(e.target.value))}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', width: '100px' }}>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Rs.</span>
                      <input 
                        type="number" 
                        className="form-input" 
                        style={{ padding: '4px 8px', fontSize: '13px', textAlign: 'right' }}
                        value={catAllocations[cat.id] ?? cat.allocated}
                        onChange={(e) => handleCategoryAllocChange(cat.id, Number(e.target.value))}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Calculations validation feedback */}
              <div 
                className="badge" 
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  fontSize: '13px', 
                  justifyContent: 'center', 
                  marginBottom: '20px',
                  backgroundColor: budgetBalanceFeedback < 0 ? 'rgba(244,63,94,0.1)' : 'rgba(16,185,129,0.1)',
                  color: budgetBalanceFeedback < 0 ? 'var(--danger)' : 'var(--success)'
                }}
              >
                {budgetBalanceFeedback === 0 ? (
                  "Perfect allocation! Every rupee is accounted for."
                ) : budgetBalanceFeedback > 0 ? (
                  `Unallocated pocket money remaining: Rs. ${budgetBalanceFeedback.toLocaleString()}`
                ) : (
                  `Overallocated by: Rs. ${Math.abs(budgetBalanceFeedback).toLocaleString()}! Please reduce settings.`
                )}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={budgetBalanceFeedback < 0}>
                Save Pocket Configurations
              </button>
            </form>
          </div>

          {/* Remaining Limits Info */}
          <div className="grid-2">
            <div className="card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div className="avatar" style={{ background: 'var(--info-glow)', color: 'var(--info)' }}>
                <TrendingUp size={18} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>DAILY QUOTA LEFT</span>
                <h4 style={{ fontSize: '20px', fontWeight: '800', marginTop: '4px' }}>Rs. {dailyRemaining.toLocaleString()} <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>/ day</span></h4>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div className="avatar" style={{ background: 'var(--primary-glow)', color: 'var(--primary)' }}>
                <Shuffle size={18} />
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>WEEKLY QUOTA LEFT</span>
                <h4 style={{ fontSize: '20px', fontWeight: '800', marginTop: '4px' }}>Rs. {weeklyRemaining.toLocaleString()} <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>/ week</span></h4>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ADAPTIVE SIMULATOR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Envelope Status Tracker */}
          <div className="card">
            <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Envelopes Remaining</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {budgetConfig.categories.map(cat => {
                const ratio = Math.min(100, Math.round((cat.spent / (cat.allocated || 1)) * 100));
                const remaining = Math.max(0, cat.allocated - cat.spent);
                
                return (
                  <div key={cat.id}>
                    <div className="flex-between" style={{ fontSize: '13px', marginBottom: '6px' }}>
                      <span style={{ fontWeight: '600' }}>{cat.name}</span>
                      <span style={{ color: remaining === 0 ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        {remaining === 0 ? 'Blown' : `Rs. ${remaining.toLocaleString()} left`} ({ratio}%)
                      </span>
                    </div>
                    <div className="progress-bar-container" style={{ height: '6px' }}>
                      <div 
                        className="progress-bar-fill" 
                        style={{ 
                          width: `${ratio}%`, 
                          background: ratio >= 100 ? 'var(--danger-gradient)' : ratio >= 80 ? 'var(--warning-gradient)' : 'var(--primary-gradient)'
                        }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Adaptive Budgeting Playground */}
          <div className="card" style={{ border: '1px dashed var(--primary)' }}>
            <div className="flex-between" style={{ marginBottom: '8px' }}>
              <h3 style={{ fontSize: '18px' }}>Adaptive Overspend Simulator</h3>
              <span className="badge badge-success">PLAYGROUND</span>
            </div>
            
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5', marginBottom: '20px' }}>
              UniFi shields your monthly savings target (Rs. {savingsGoal.toLocaleString()}). Simulate an unexpected student expense and observe how the budget envelopes dynamically reshape!
            </p>

            {/* Quick Simulate Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              <button 
                className="btn btn-secondary" 
                style={{ justifyContent: 'flex-start', padding: '10px 14px', fontSize: '12px', gap: '10px' }}
                onClick={() => handleTriggerSimulatedExpense("Cafeteria treat with classmates", 2500, "Cafeteria")}
              >
                ⚠️ Cafeteria splurge (+ Rs. 2,500)
              </button>

              <button 
                className="btn btn-secondary" 
                style={{ justifyContent: 'flex-start', padding: '10px 14px', fontSize: '12px', gap: '10px' }}
                onClick={() => handleTriggerSimulatedExpense("Metro card lost - taxi rides", 1500, "Transport")}
              >
                ⚠️ Transport emergency (+ Rs. 1,500)
              </button>

              <button 
                className="btn btn-secondary" 
                style={{ justifyContent: 'flex-start', padding: '10px 14px', fontSize: '12px', gap: '10px' }}
                onClick={() => handleTriggerSimulatedExpense("Impulse shopping run", 2000, "Shopping")}
              >
                ⚠️ Shopping impulse (+ Rs. 2,000)
              </button>
            </div>

            {/* Custom simulation inputs */}
            <form onSubmit={handleCustomSimSubmit} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <h4 style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Custom splurges:</h4>
              
              <div className="form-group">
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Birthday dinner party, Textbook print" 
                  value={simDesc}
                  onChange={(e) => setSimDesc(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <input 
                  type="number" 
                  className="form-input" 
                  placeholder="Amount (Rs.)" 
                  value={simAmount}
                  onChange={(e) => setSimAmount(e.target.value)}
                  required
                />
                
                <select 
                  className="form-select" 
                  value={simCat}
                  onChange={(e) => setSimCat(e.target.value)}
                >
                  <option value="Mess">Mess</option>
                  <option value="Cafeteria">Cafeteria</option>
                  <option value="Fast food">Fast food</option>
                  <option value="Transport">Transport</option>
                  <option value="Shopping">Shopping</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', gap: '6px', fontSize: '13px' }}>
                <Shuffle size={14} /> Simulate Splash Out
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
