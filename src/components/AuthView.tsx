import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Wallet, ShieldAlert, LogIn, UserPlus } from 'lucide-react';

export const AuthView: React.FC = () => {
  const { signIn, signUp } = useApp();
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [verifySent, setVerifySent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || (!forgotMode && !password) || (isRegistering && !name)) {
      setError('Please fill in all required fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      if (forgotMode) {
        // Mock forgot password
        setVerifySent(true);
      } else if (isRegistering) {
        await signUp(email, name);
      } else {
        await signIn(email);
      }
    } catch (err) {
      setError('Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'Google' | 'Apple') => {
    setLoading(true);
    setError('');
    try {
      // Simulate login
      await signIn(`${provider.toLowerCase()}User@unifi.pk`, `${provider} Student`);
    } catch (err) {
      setError(`${provider} Authentication failed.`);
    } finally {
      setLoading(false);
    }
  };

  if (forgotMode) {
    return (
      <div className="auth-container">
        <div className="auth-card animate-scale-in">
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div className="avatar" style={{ margin: '0 auto 16px', width: '56px', height: '56px' }}>
              <Wallet size={28} />
            </div>
            <h2 style={{ fontSize: '28px', color: 'var(--text-primary)' }}>Reset Password</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '14px' }}>
              Enter your student email to receive verification code.
            </p>
          </div>

          {verifySent ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div className="badge badge-success" style={{ padding: '12px', fontSize: '14px', width: '100%', justifyContent: 'center', marginBottom: '24px' }}>
                Verification Link Dispatched!
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6', marginBottom: '24px' }}>
                We've sent a secure reset link to <strong>{email}</strong>. Please check your inbox or spam folder.
              </p>
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => { setForgotMode(false); setVerifySent(false); }}>
                Back to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="animate-fade-in">
              {error && (
                <div className="badge badge-danger" style={{ padding: '10px', fontSize: '13px', width: '100%', marginBottom: '16px', gap: '8px' }}>
                  <ShieldAlert size={16} /> {error}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Student Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="e.g. usman@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={loading}>
                {loading ? 'Sending Code...' : 'Send Verification'}
              </button>
              
              <button 
                type="button" 
                className="btn btn-secondary" 
                style={{ width: '100%', marginTop: '12px', border: 'none', background: 'transparent' }}
                onClick={() => setForgotMode(false)}
              >
                Cancel & Go Back
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card animate-scale-in">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div className="avatar" style={{ margin: '0 auto 16px', width: '60px', height: '60px', background: 'var(--primary-gradient)', boxShadow: '0 8px 24px rgba(99,102,241,0.3)' }}>
            <Wallet size={30} />
          </div>
          <h1 style={{ fontSize: '32px', fontWeight: '800', letterSpacing: '-0.03em', color: 'var(--text-primary)' }}>
            Uni<span style={{ background: 'var(--primary-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Fi</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '14px', fontWeight: '500' }}>
            Smart Cash Splitting & AI Diet Management
          </p>
        </div>

        {error && (
          <div className="badge badge-danger" style={{ padding: '10px 14px', fontSize: '13px', width: '100%', marginBottom: '20px', gap: '8px', borderRadius: 'var(--radius-md)' }}>
            <ShieldAlert size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="animate-fade-in">
          {isRegistering && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Usman Ali"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Student Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. usman@unifi.pk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div className="flex-between">
              <label className="form-label">Password</label>
              {!isRegistering && (
                <span 
                  style={{ fontSize: '12px', color: 'var(--primary)', cursor: 'pointer', fontWeight: '500' }}
                  onClick={() => setForgotMode(true)}
                >
                  Forgot Password?
                </span>
              )}
            </div>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '12px', gap: '8px' }} disabled={loading}>
            {isRegistering ? <UserPlus size={18} /> : <LogIn size={18} />}
            {loading ? 'Authenticating...' : isRegistering ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', margin: '24px 0', gap: '10px' }}>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>OR CONNECT WITH</span>
          <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <button className="btn btn-secondary" style={{ gap: '8px', fontSize: '13px' }} onClick={() => handleOAuth('Google')} disabled={loading}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955 2.192 15.34 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 10.793-4.537 10.793-10.983 0-.74-.08-1.302-.178-1.86H12.24z"/>
            </svg>
            Google
          </button>
          <button className="btn btn-secondary" style={{ gap: '8px', fontSize: '13px' }} onClick={() => handleOAuth('Apple')} disabled={loading}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.1.08 2.15-.52 2.81-1.33z"/>
            </svg>
            Apple
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '28px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {isRegistering ? 'Already have an account?' : 'New student user?'}
            <span 
              style={{ color: 'var(--primary)', cursor: 'pointer', marginLeft: '6px', fontWeight: '600' }}
              onClick={() => setIsRegistering(!isRegistering)}
            >
              {isRegistering ? 'Sign In' : 'Create an Account'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
