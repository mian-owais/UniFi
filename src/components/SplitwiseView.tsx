import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Group } from '../types';
import { 
  Users, 
  PlusCircle, 
  Calendar, 
  Send, 
  CheckCircle,
  X,
  CreditCard
} from 'lucide-react';

export const SplitwiseView: React.FC = () => {
  const { 
    groups, 
    createGroup, 
    joinGroupWithCode,
    addExpenseToGroup, 
    settleMemberDebt, 
    sendReminder, 
    getSimplifiedDebts 
  } = useApp();

  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  
  // Modals visibility
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);

  // Create Group Form
  const [newGroupName, setNewGroupName] = useState('');
  const [memberInputs, setMemberInputs] = useState<string[]>(['', '']);

  // Join Group Form
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  // Add Expense Form
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Food');
  const [payerId, setPayerId] = useState('me');
  const [splitType, setSplitType] = useState<'equal' | 'custom' | 'percentage'>('equal');
  const [customSplits, setCustomSplits] = useState<{ [memberId: string]: string }>({});
  const [percentageSplits, setPercentageSplits] = useState<{ [memberId: string]: string }>({});
  const [expenseError, setExpenseError] = useState('');

  // Settle Debt Form details
  const [selectedSettlement, setSelectedSettlement] = useState<{
    debtorId: string;
    debtorName: string;
    creditorId: string;
    creditorName: string;
    amount: number;
  } | null>(null);

  // Create Group Handlers
  const handleAddMemberInput = () => {
    setMemberInputs([...memberInputs, '']);
  };

  const handleMemberInputChange = (index: number, value: string) => {
    const updated = [...memberInputs];
    updated[index] = value;
    setMemberInputs(updated);
  };

  const handleRemoveMemberInput = (index: number) => {
    const updated = memberInputs.filter((_, i) => i !== index);
    setMemberInputs(updated);
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName) return;
    const cleanMembers = memberInputs.filter(m => m.trim() !== '');
    createGroup(newGroupName, cleanMembers);
    setShowCreateGroup(false);
    setNewGroupName('');
    setMemberInputs(['', '']);
  };

  const handleJoinGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinError('');
    const success = await joinGroupWithCode(joinCode.trim());
    if (success) {
      setShowJoinGroup(false);
      setJoinCode('');
      setTimeout(() => {
        const freshGroups = JSON.parse(localStorage.getItem('unifi_groups') || '[]');
        const joined = freshGroups.find((g: any) => g.inviteCode === joinCode.trim().toUpperCase());
        if (joined) {
          setActiveGroup(joined);
        }
      }, 200);
    } else {
      setJoinError('Invalid Group Invite Code. Please verify code.');
    }
  };

  // Record Expense Handlers
  const handleOpenAddExpense = () => {
    if (!activeGroup) return;
    setExpenseDesc('');
    setExpenseAmount('');
    setPayerId('me');
    setSplitType('equal');
    setExpenseError('');
    
    // Pre-populate split configurations
    const defaults: { [memberId: string]: string } = {};
    activeGroup.members.forEach(m => {
      defaults[m.id] = '';
    });
    setCustomSplits(defaults);
    setPercentageSplits(defaults);
    
    setShowAddExpense(true);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !expenseDesc || !expenseAmount) return;
    
    const amountVal = parseFloat(expenseAmount);
    if (isNaN(amountVal) || amountVal <= 0) {
      setExpenseError('Please enter a valid expense amount.');
      return;
    }

    const membersCount = activeGroup.members.length;
    let finalSplits: { memberId: string; amount: number; percentage?: number }[] = [];

    if (splitType === 'equal') {
      const splitShare = amountVal / membersCount;
      finalSplits = activeGroup.members.map(m => ({
        memberId: m.id,
        amount: Math.round(splitShare * 100) / 100
      }));
    } else if (splitType === 'custom') {
      let customSum = 0;
      for (const m of activeGroup.members) {
        const val = parseFloat(customSplits[m.id] || '0');
        if (isNaN(val) || val < 0) {
          setExpenseError('All custom split amounts must be positive numbers.');
          return;
        }
        customSum += val;
        finalSplits.push({ memberId: m.id, amount: val });
      }

      if (Math.abs(customSum - amountVal) > 1) {
        setExpenseError(`Total custom splits (Rs. ${customSum}) must equal the total bill (Rs. ${amountVal}).`);
        return;
      }
    } else if (splitType === 'percentage') {
      let pctSum = 0;
      for (const m of activeGroup.members) {
        const val = parseFloat(percentageSplits[m.id] || '0');
        if (isNaN(val) || val < 0) {
          setExpenseError('All percentage weights must be positive numbers.');
          return;
        }
        pctSum += val;
        finalSplits.push({
          memberId: m.id,
          amount: Math.round(((val / 100) * amountVal) * 100) / 100,
          percentage: val
        });
      }

      if (Math.abs(pctSum - 100) > 0.1) {
        setExpenseError(`Total percentage weights (${pctSum}%) must sum to exactly 100%.`);
        return;
      }
    }

    // Call context dispatch
    addExpenseToGroup(activeGroup.id, {
      amount: amountVal,
      description: expenseDesc,
      payerId,
      splitType,
      splits: finalSplits,
      category: expenseCategory,
      groupName: activeGroup.name
    });

    // Refresh activeGroup view state to match new list
    const updatedGroup = groups.find(g => g.id === activeGroup.id);
    if (updatedGroup) setActiveGroup(updatedGroup);

    setShowAddExpense(false);
  };

  const handleSettleConfirm = () => {
    if (!activeGroup || !selectedSettlement) return;
    settleMemberDebt(
      activeGroup.id,
      selectedSettlement.debtorId,
      selectedSettlement.creditorId,
      selectedSettlement.amount
    );
    setShowSettleModal(false);
    setSelectedSettlement(null);
  };

  return (
    <div className="animate-fade-in">
      {/* View Header */}
      <div className="top-header" style={{ marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '28px', color: 'var(--text-primary)', fontWeight: '800' }}>
            {activeGroup ? activeGroup.name : 'Group Expense Sharing'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            {activeGroup ? (
              <span>
                Manage shared bills. Share Code: <strong style={{ color: 'var(--primary)', letterSpacing: '1px' }}>{activeGroup.inviteCode}</strong>
              </span>
            ) : (
              'Split bills with roommates, hostel friends, and project groups.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {activeGroup ? (
            <button className="btn btn-secondary" onClick={() => setActiveGroup(null)}>
              Back to Groups List
            </button>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => { setJoinCode(''); setJoinError(''); setShowJoinGroup(true); }}>
                Join Group
              </button>
              <button className="btn btn-primary" style={{ gap: '8px' }} onClick={() => setShowCreateGroup(true)}>
                <PlusCircle size={18} /> New Group
              </button>
            </>
          )}
        </div>
      </div>

      {!activeGroup ? (
        /* GROUPS LIST VIEW */
        <div className="grid-3">
          {groups.map(group => {
            const debts = getSimplifiedDebts(group.id);
            const userOwesDebts = debts.filter(d => d.debtorId === 'me');
            const userOwedDebts = debts.filter(d => d.creditorId === 'me');

            const totalUserOwes = userOwesDebts.reduce((sum, d) => sum + d.amount, 0);
            const totalUserOwed = userOwedDebts.reduce((sum, d) => sum + d.amount, 0);

            return (
              <div 
                key={group.id} 
                className="card" 
                style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'between', height: '100%' }}
                onClick={() => setActiveGroup(group)}
              >
                <div style={{ flex: 1 }}>
                  <div className="flex-between" style={{ marginBottom: '12px' }}>
                    <div className="avatar" style={{ background: 'var(--primary-glow)', color: 'var(--primary)' }}>
                      <Users size={18} />
                    </div>
                    <span className="badge badge-info">{group.members.length} members</span>
                  </div>
                  <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', fontWeight: '700' }}>{group.name}</h3>
                  
                  {/* Summary of expense counts */}
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    {group.expenses.length} expenses logged.
                  </p>
                </div>

                <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  {totalUserOwes > 0 && (
                    <div className="flex-between" style={{ fontSize: '13px', color: 'var(--danger)', marginBottom: '4px' }}>
                      <span>You owe overall:</span>
                      <span style={{ fontWeight: '700' }}>Rs. {totalUserOwes.toLocaleString()}</span>
                    </div>
                  )}
                  {totalUserOwed > 0 && (
                    <div className="flex-between" style={{ fontSize: '13px', color: 'var(--success)', marginBottom: '4px' }}>
                      <span>You are owed:</span>
                      <span style={{ fontWeight: '700' }}>Rs. {totalUserOwed.toLocaleString()}</span>
                    </div>
                  )}
                  {totalUserOwes === 0 && totalUserOwed === 0 && (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      No active balances in this group
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* SINGLE GROUP ACTIVE VIEW */
        <div className="grid-main">
          {/* LEFT PANEL: Expense History & Add Expense */}
          <div>
            <div className="flex-between" style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)' }}>Expense Log Ledger</h3>
              <button className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px', gap: '6px' }} onClick={handleOpenAddExpense}>
                <PlusCircle size={16} /> Add Group Bill
              </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {activeGroup.expenses.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No group expenses recorded yet. Use "Add Group Bill" to begin!
                </div>
              ) : (
                <div className="table-container">
                  <table className="unifi-table">
                    <thead>
                      <tr>
                        <th>Expense Details</th>
                        <th>Payer</th>
                        <th>Split Type</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeGroup.expenses.map(exp => {
                        const payerName = activeGroup.members.find(m => m.id === exp.payerId)?.name || 'Someone';
                        return (
                          <tr key={exp.id}>
                            <td>
                              <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{exp.description}</div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={12} /> {exp.date} • {exp.time}
                              </div>
                            </td>
                            <td>
                              <span style={{ fontWeight: '500' }}>
                                {exp.payerId === 'me' ? 'You' : payerName}
                              </span>
                            </td>
                            <td>
                              <span className="badge badge-info" style={{ textTransform: 'capitalize' }}>
                                {exp.splitType} Split
                              </span>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--text-primary)' }}>
                              Rs. {exp.amount.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Balances Simplifier & Settle Board */}
          <div>
            <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-title)', marginBottom: '16px' }}>Simplified Balances</h3>
            
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {getSimplifiedDebts(activeGroup.id).length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)' }}>
                  <CheckCircle size={32} color="var(--success)" style={{ margin: '0 auto 12px' }} />
                  Everything settled up.
                </div>
              ) : (
                getSimplifiedDebts(activeGroup.id).map((debt, idx) => {
                  const debtorIsUser = debt.debtorId === 'me';
                  const creditorIsUser = debt.creditorId === 'me';

                  return (
                    <div 
                      key={idx} 
                      style={{ 
                        padding: '14px', 
                        backgroundColor: 'var(--bg-surface-elevated)', 
                        borderRadius: 'var(--radius-md)', 
                        border: '1px solid var(--border-color)' 
                      }}
                    >
                      <div style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: '500', lineHeight: '1.5' }}>
                        <strong>{debtorIsUser ? 'You' : debt.debtorName}</strong> owe(s) <strong>{creditorIsUser ? 'you' : debt.creditorName}</strong>
                        <div style={{ fontSize: '18px', fontWeight: '800', color: debtorIsUser ? 'var(--danger)' : 'var(--success)', marginTop: '4px' }}>
                          Rs. {debt.amount.toLocaleString()}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        {debtorIsUser && (
                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '11px', flex: 1 }}
                            onClick={() => {
                              setSelectedSettlement(debt);
                              setShowSettleModal(true);
                            }}
                          >
                            Pay back Rs. {debt.amount.toLocaleString()}
                          </button>
                        )}
                        {creditorIsUser && (
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '6px 12px', fontSize: '11px', flex: 1, gap: '4px' }}
                            onClick={() => sendReminder(debt.debtorName, debt.creditorName, debt.amount)}
                          >
                            <Send size={10} /> Send Reminder
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE GROUP */}
      {showCreateGroup && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }}>Create Sharing Group</h3>
              <button className="modal-close" onClick={() => setShowCreateGroup(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleCreateGroupSubmit}>
              <div className="form-group">
                <label className="form-label">Group Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Roommates 304, Project Group" 
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Group Members (Friends)</label>
                {memberInputs.map((val, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder={`Member ${idx + 1} Name`}
                      value={val}
                      onChange={(e) => handleMemberInputChange(idx, e.target.value)}
                      required={idx < 2} // At least 2 members besides user
                    />
                    {memberInputs.length > 2 && (
                      <button 
                        type="button" 
                        className="btn btn-danger" 
                        style={{ padding: '10px' }}
                        onClick={() => handleRemoveMemberInput(idx)}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
                
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  style={{ width: '100%', padding: '8px', fontSize: '12px', marginTop: '4px' }}
                  onClick={handleAddMemberInput}
                >
                  + Add Member
                </button>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                Create Group
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD EXPENSE */}
      {showAddExpense && activeGroup && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '550px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }}>Add Group Expense</h3>
              <button className="modal-close" onClick={() => setShowAddExpense(false)}>
                <X size={20} />
              </button>
            </div>

            {expenseError && (
              <div className="badge badge-danger" style={{ padding: '8px 12px', fontSize: '12px', width: '100%', marginBottom: '16px', gap: '6px' }}>
                <CheckCircle size={14} style={{ transform: 'rotate(180deg)' }} /> {expenseError}
              </div>
            )}

            <form onSubmit={handleAddExpenseSubmit}>
              <div className="form-group">
                <label className="form-label">Bill Description</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. SAVOUR DINNER, Hostel Internet" 
                  value={expenseDesc}
                  onChange={(e) => setExpenseDesc(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Total Amount (Rs.)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="2500" 
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select 
                    className="form-select" 
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value)}
                  >
                    <option value="Food">Food & Mess</option>
                    <option value="Services">Services (Net, Bill)</option>
                    <option value="Transport">Transport / Pool</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Miscellaneous">Miscellaneous</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Who Paid?</label>
                  <select 
                    className="form-select" 
                    value={payerId}
                    onChange={(e) => setPayerId(e.target.value)}
                  >
                    {activeGroup.members.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.id === 'me' ? 'You' : m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Split Method</label>
                  <select 
                    className="form-select" 
                    value={splitType}
                    onChange={(e) => setSplitType(e.target.value as any)}
                  >
                    <option value="equal">Split Equally</option>
                    <option value="custom">Custom Splits</option>
                    <option value="percentage">Percentage splits</option>
                  </select>
                </div>
              </div>

              {/* DYNAMIC SPLIT SPLITTERS FORM */}
              {splitType !== 'equal' && (
                <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                  <label className="form-label" style={{ marginBottom: '12px', display: 'block' }}>
                    Configure {splitType === 'custom' ? 'Custom Amounts (Rs.)' : 'Percentages (%)'}
                  </label>
                  
                  {activeGroup.members.map(member => (
                    <div key={member.id} className="flex-between" style={{ marginBottom: '10px', gap: '12px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '500' }}>{member.id === 'me' ? 'You' : member.name}</span>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '120px' }}>
                        {splitType === 'custom' ? (
                          <>
                            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Rs.</span>
                            <input
                              type="number"
                              className="form-input"
                              style={{ padding: '6px 10px', textAlign: 'right' }}
                              placeholder="0"
                              value={customSplits[member.id] || ''}
                              onChange={(e) => setCustomSplits({
                                ...customSplits,
                                [member.id]: e.target.value
                              })}
                            />
                          </>
                        ) : (
                          <>
                            <input
                              type="number"
                              className="form-input"
                              style={{ padding: '6px 10px', textAlign: 'right' }}
                              placeholder="0"
                              value={percentageSplits[member.id] || ''}
                              onChange={(e) => setPercentageSplits({
                                ...percentageSplits,
                                [member.id]: e.target.value
                              })}
                            />
                            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>%</span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '24px' }}>
                Add Expense
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SETTLE DEBT CONFIRMATION */}
      {showSettleModal && selectedSettlement && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }}>Record Settle Bill</h3>
              <button className="modal-close" onClick={() => { setShowSettleModal(false); setSelectedSettlement(null); }}>
                <X size={20} />
              </button>
            </div>

            <div className="avatar" style={{ margin: '0 auto 16px', width: '50px', height: '50px', background: 'var(--success-glow)', color: 'var(--success)' }}>
              <CreditCard size={24} />
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', marginBottom: '24px' }}>
              Confirm settlement of <strong>Rs. {selectedSettlement.amount.toLocaleString()}</strong> to <strong>{selectedSettlement.creditorName}</strong>?
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <button className="btn btn-secondary" onClick={() => { setShowSettleModal(false); setSelectedSettlement(null); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSettleConfirm}>
                Yes, Settle Up
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: JOIN GROUP BY CODE */}
      {showJoinGroup && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '20px' }}>Join Share Group</h3>
              <button className="modal-close" onClick={() => setShowJoinGroup(false)}>
                <X size={20} />
              </button>
            </div>

            {joinError && (
              <div className="badge badge-danger" style={{ padding: '8px 12px', fontSize: '12px', width: '100%', marginBottom: '16px', gap: '6px' }}>
                <X size={14} /> {joinError}
              </div>
            )}

            <form onSubmit={handleJoinGroupSubmit}>
              <div className="form-group">
                <label className="form-label">Group Invite Code</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. UF-R204" 
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  style={{ textTransform: 'uppercase', letterSpacing: '1px', textAlign: 'center', fontSize: '18px', fontWeight: 'bold' }}
                  required
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Ask a group member for their 6-character code (e.g. UF-R204).
                </span>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                Join Group
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
