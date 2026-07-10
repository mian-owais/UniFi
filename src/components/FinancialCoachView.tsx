import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { queryAICoach } from '../services/aiService';
import { 
  MessageSquare, 
  HelpCircle, 
  Zap 
} from 'lucide-react';

export const FinancialCoachView: React.FC = () => {
  const { 
    user, 
    transactions, 
    budgetConfig, 
    financialChat, 
    addChatMsg, 
    geminiApiKey 
  } = useApp();

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Suggested Prompts
  const suggestedPrompts = [
    { label: "Can I afford to eat outside today?", text: "Can I afford to eat outside today?" },
    { label: "How much money can I spend this week?", text: "How much money can I spend this week?" },
    { label: "Why did I overspend this month?", text: "Why did I overspend this month?" },
    { label: "How can I save Rs. 10,000 before semester break?", text: "How can I save Rs. 10,000 before semester break?" },
    { label: "What's my biggest expense category?", text: "What's my biggest expense category?" }
  ];

  // Financial calculations
  const totalAllowance = budgetConfig.monthlyAllowance;
  const spentTotal = budgetConfig.categories.reduce((sum, c) => sum + c.spent, 0);
  const savingsGoal = budgetConfig.fixedSavingsGoal;
  const remainingAllowance = Math.max(0, totalAllowance - budgetConfig.fixedExpenses - spentTotal - savingsGoal);

  const handleSendChat = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    addChatMsg('financial', 'user', textToSend);
    setChatInput('');
    setChatLoading(true);

    // Scroll to bottom
    setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const response = await queryAICoach('financial', textToSend, user, {
        budget: budgetConfig,
        transactions,
        apiKey: geminiApiKey
      });
      addChatMsg('financial', 'ai', response);
    } catch (err) {
      addChatMsg('financial', 'ai', "Sorry, I am having trouble compiling your finance reports. Check your settings.");
    } finally {
      setChatLoading(false);
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendChat(chatInput);
  };

  return (
    <div className="animate-fade-in">
      <div className="grid-main">
        {/* LEFT COLUMN: ACTIVE CHAT CONTAINER */}
        <div className="chat-container" style={{ height: '580px' }}>
          <div className="chat-header">
            <div className="avatar" style={{ background: 'var(--primary-gradient)' }}>
              <MessageSquare size={16} />
            </div>
            <div>
              <h4 style={{ fontSize: '15px', color: 'var(--text-primary)' }}>AI Financial Coach</h4>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Online • Connected to your budget cards</span>
            </div>
          </div>

          <div className="chat-messages">
            {financialChat.map(msg => (
              <div 
                key={msg.id} 
                className={`message-bubble ${msg.sender === 'user' ? 'message-user' : 'message-ai'}`}
                style={{ whiteSpace: 'pre-line' }}
              >
                {msg.text}
                <div style={{ fontSize: '9px', textAlign: 'right', marginTop: '4px', opacity: 0.7 }}>
                  {msg.timestamp}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="message-bubble message-ai" style={{ display: 'flex', gap: '4px', padding: '12px' }}>
                <span className="dot" style={{ animation: 'bounce 0.6s infinite' }}>•</span>
                <span className="dot" style={{ animation: 'bounce 0.6s infinite 0.2s' }}>•</span>
                <span className="dot" style={{ animation: 'bounce 0.6s infinite 0.4s' }}>•</span>
              </div>
            )}
            
            <div ref={chatBottomRef} />
          </div>

          <form onSubmit={handleFormSubmit} className="chat-input-area">
            <input 
              type="text" 
              className="form-input" 
              placeholder="Ask a financial query (e.g. 'Can I spend Rs 2000?')" 
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={chatLoading}
            />
            <button type="submit" className="btn btn-primary" disabled={chatLoading}>
              Ask
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: COACH SHORTCUTS & STATS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Cash Metrics overview */}
          <div className="card">
            <h3 style={{ fontSize: '16px', marginBottom: '14px' }}>Coach Context Data</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Remaining Allowance:</span>
                <span style={{ fontWeight: '700' }}>Rs. {remainingAllowance.toLocaleString()}</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Savings Target:</span>
                <span style={{ fontWeight: '700', color: 'var(--success)' }}>Rs. {savingsGoal.toLocaleString()}</span>
              </div>
              <div className="flex-between" style={{ fontSize: '13px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Fixed Outgoings:</span>
                <span style={{ fontWeight: '700' }}>Rs. {budgetConfig.fixedExpenses.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Quick Questions board */}
          <div className="card">
            <h3 style={{ fontSize: '16px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <HelpCircle size={16} color="var(--primary)" /> Frequently Asked
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Tap any prompt below to query the financial advisor instantly:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {suggestedPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  className="btn btn-secondary"
                  style={{ 
                    justifyContent: 'flex-start', 
                    padding: '10px 14px', 
                    fontSize: '12px', 
                    whiteSpace: 'normal', 
                    textAlign: 'left',
                    lineHeight: '1.4',
                    gap: '8px'
                  }}
                  onClick={() => handleSendChat(prompt.text)}
                  disabled={chatLoading}
                >
                  <Zap size={12} color="var(--primary)" style={{ flexShrink: 0 }} />
                  {prompt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
