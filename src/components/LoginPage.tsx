import { useEffect, useRef, useState } from 'react';
import { CollegeLogo } from './CollegeLogo';
import { Icon } from './Icon';

interface Props {
  onLogin: (userId: string, password: string, remember: boolean) => string | null;
}

export function LoginPage({ onLogin }: Props) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [fails, setFails] = useState(0);
  const [lockSecs, setLockSecs] = useState(0);
  const userRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('elsa:v1:rememberUser');
      if (savedUser) { setUserId(savedUser); setRemember(true); }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (lockSecs <= 0) return;
    const t = setInterval(() => setLockSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [lockSecs]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSecs > 0 || status === 'loading') return;
    setStatus('loading');
    setError('');
    requestAnimationFrame(() => {
      const err = onLogin(userId.trim(), password, remember);
      if (err) {
        setStatus('idle');
        const nextFails = fails + 1;
        setFails(nextFails);
        if (nextFails >= 5) { setLockSecs(30); setFails(0); }
        setError(err);
        setShake(true);
        setTimeout(() => setShake(false), 380);
        userRef.current?.focus();
      } else {
        setStatus('success');
      }
    });
  };

  const quickFill = (u: string, p: string) => {
    setUserId(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="login-wrap">
      <section className={`glass-card login-form-card login-card-only ${shake ? 'shake' : ''}`} aria-label="Sign in">
        <div className="login-head mb-2">
          <CollegeLogo size={54} />
          <div>
            <p className="eyebrow">St. Joseph’s College (Autonomous)</p>
            <div className="elsa-title">ELSA</div>
            <p className="elsa-sub">Emergency Leave Staff Allocation</p>
          </div>
        </div>

        <form onSubmit={submit} noValidate>
          <div className="input-group">
            <label className="field" htmlFor="login-uid">User ID</label>
            <div className="input-wrap">
              <span className="input-lead"><Icon name="user" size={17} /></span>
              <input
                ref={userRef}
                id="login-uid"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter Admin / HOD / Staff / Rep User ID"
                autoComplete="username"
                aria-describedby={error ? 'login-err' : undefined}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label className="field" htmlFor="login-pwd">Password</label>
            <div className="input-wrap">
              <span className="input-lead"><Icon name="lock" size={17} /></span>
              <input
                id="login-pwd"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
                placeholder="Enter password"
                autoComplete="current-password"
                aria-describedby={error ? 'login-err' : undefined}
                required
              />
              <button
                type="button"
                className="eye-btn"
                aria-pressed={showPwd}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                onClick={() => setShowPwd((v) => !v)}
              >
                <Icon name={showPwd ? 'eye-off' : 'eye'} size={18} />
              </button>
            </div>
          </div>

          {capsOn && (
            <p className="badge badge-yellow mt-1">
              <Icon name="alert-triangle" size={14} /> Caps Lock is on
            </p>
          )}

          <div className="switch-row">
            <label className="switch-label" htmlFor="remember-switch">
              <input
                id="remember-switch"
                type="checkbox"
                className="switch-input"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span className="switch-track" aria-hidden="true" />
              <span>Remember User ID</span>
            </label>
          </div>

          {error && (
            <p id="login-err" className="badge badge-red mt-2" role="alert" aria-live="assertive">
              <Icon name="alert-triangle" size={15} /> {error}
            </p>
          )}

          {lockSecs > 0 && (
            <p className="badge badge-yellow mt-2" aria-live="polite">
              <Icon name="clock" size={15} /> Too many failed attempts. Try again in {lockSecs}s
            </p>
          )}

          <button type="submit" className="btn btn-full mt-2" disabled={lockSecs > 0 || status === 'loading'}>
            {status === 'loading' && <><span className="spinner" aria-hidden="true" /> Signing in...</>}
            {status === 'success' && <><Icon name="check-circle" size={18} className="check-draw" /> Verified!</>}
            {status === 'idle' && <>Sign In to ELSA <Icon name="chevron-right" size={17} /></>}
          </button>
        </form>

        <div className="quick-access">
          <p className="muted" style={{ fontSize: '0.78rem', marginBottom: 8 }}>
            Demo Credentials (one-click fill):
          </p>
          <div className="row-flex">
            <button type="button" className="pill-btn" onClick={() => quickFill('admin', '123')}>Admin (admin / 123)</button>
            <button type="button" className="pill-btn" onClick={() => quickFill('hod_cs', '123')}>CS HOD (hod_cs / 123)</button>
            <button type="button" className="pill-btn" onClick={() => quickFill('sr', '123')}>Staff (sr / 123)</button>
            <button type="button" className="pill-btn" onClick={() => quickFill('rep_csb', '123')}>Student Rep (rep_csb / 123)</button>
          </div>
        </div>

        <p className="login-footer">CODEVERSE’26 | Beyond Information</p>
      </section>
    </div>
  );
}
