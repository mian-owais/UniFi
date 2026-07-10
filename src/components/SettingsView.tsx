import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  User, 
  Moon, 
  Sun, 
  Key, 
  Database, 
  LogOut, 
  CheckCircle
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { 
    user, 
    updateUserProfile, 
    theme, 
    toggleTheme, 
    geminiApiKey, 
    setApiKey, 
    resetDataToDemo, 
    signOut 
  } = useApp();

  const [userName, setUserName] = useState(user?.name || '');
  const [userEmail, setUserEmail] = useState(user?.email || '');
  const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey);
  
  const [profileSaved, setProfileSaved] = useState(false);
  const [keySaved, setKeySaved] = useState(false);
  const [seedingComplete, setSeedingComplete] = useState(false);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: userName,
      email: userEmail
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApiKey(apiKeyInput.trim());
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2000);
  };

  const handleSeedTrigger = () => {
    resetDataToDemo();
    setSeedingComplete(true);
    setTimeout(() => setSeedingComplete(false), 2500);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      
      {/* View Title */}
      <div className="top-header" style={{ marginBottom: '32px' }}>
        <div>
          <h2 style={{ fontSize: '28px', color: 'var(--text-primary)', fontWeight: '800' }}>
            Settings & Configurations
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Customize your profiles, themes, API connectors, and developer controls.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* PROFILE CARD */}
        <div className="card">
          <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={18} color="var(--primary)" /> Student Identity
          </h3>
          
          <form onSubmit={handleProfileSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex-between">
              {profileSaved ? (
                <span className="badge badge-success" style={{ gap: '4px' }}>
                  <CheckCircle size={12} /> Changes Saved!
                </span>
              ) : <span></span>}
              <button type="submit" className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                Save Identity
              </button>
            </div>
          </form>
        </div>

        {/* THEME TOGGLE CARD */}
        <div className="card">
          <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            {theme === 'dark' ? <Moon size={18} color="var(--primary)" /> : <Sun size={18} color="var(--warning)" />} Visual Theme Mode
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
            Toggle between sleek midnight dark theme or high-contrast clean daylight theme.
          </p>
          
          <div className="switch-container" onClick={toggleTheme}>
            <div className={`switch-box ${theme === 'light' ? 'active' : ''}`}>
              <div className="switch-handle"></div>
            </div>
            <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>
              {theme === 'dark' ? 'Midnight Dark Mode Active' : 'Daylight Light Mode Active'}
            </span>
          </div>
        </div>

        {/* GEMINI KEY CARD */}
        <div className="card">
          <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Key size={18} color="var(--primary)" /> Official Gemini API Connection
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '20px' }}>
            Adding your <strong>Google Gemini API Key</strong> enables real cloud generative intelligence! 
            The AI Nutrition and Financial Coaches will run directly on the live <code>gemini-1.5-flash</code> model. 
            If empty, the app falls back to our local offline rule engine.
          </p>

          <form onSubmit={handleKeySubmit}>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label">Gemini API Key</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="AIzaSy..." 
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
              />
            </div>

            <div className="flex-between">
              {keySaved ? (
                <span className="badge badge-success" style={{ gap: '4px' }}>
                  <CheckCircle size={12} /> API Key Configured!
                </span>
              ) : (
                <a 
                  href="https://aistudio.google.com/" 
                  target="_blank" 
                  rel="noreferrer"
                  style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '600', textDecoration: 'none' }}
                >
                  Get free key from Google AI Studio →
                </a>
              )}
              <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
                Save API Connectors
              </button>
            </div>
          </form>
        </div>

        {/* DEVELOPER SEEDING & CONTROL CARD */}
        <div className="card" style={{ border: '1px dashed var(--danger)' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={18} color="var(--danger)" /> Developer Testing Controls
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '20px' }}>
            Quickly populate the database with realistic student data (roommate groups, transactions history ledger, yesterday's calorie log) for interactive demonstration.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" style={{ border: '1px solid var(--danger)', color: 'var(--danger)', gap: '6px' }} onClick={handleSeedTrigger}>
              <Database size={16} /> Seed/Reset Mock Demo Data
            </button>
            {seedingComplete && (
              <span className="badge badge-success" style={{ alignSelf: 'center', gap: '4px' }}>
                <CheckCircle size={12} /> Database Seeded Successfully!
              </span>
            )}
          </div>
        </div>

        {/* LOGOUT BUTTON */}
        <div style={{ marginTop: '16px', textAlign: 'center' }}>
          <button className="btn btn-secondary" style={{ gap: '8px', color: 'var(--danger)', borderColor: 'var(--border-color)' }} onClick={signOut}>
            <LogOut size={16} /> Terminate Secure Session (Sign Out)
          </button>
        </div>
      </div>
    </div>
  );
};
