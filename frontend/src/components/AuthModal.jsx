import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import {
  auth,
  googleProvider,
  isFirebaseAuthConfigured,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from '../firebase';

function GoogleOfficialIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export default function AuthModal({ onClose, onAuthSuccess }) {
  const [method, setMethod] = useState('email');
  const [emailMode, setEmailMode] = useState('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [phoneInput, setPhoneInput] = useState('+91');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const recaptchaRef = useRef(null);
  const recaptchaContainerId = 'firebase-recaptcha-container';

  const clearRecaptcha = () => {
    if (recaptchaRef.current) {
      recaptchaRef.current.clear();
      recaptchaRef.current = null;
    }
  };

  useEffect(() => () => clearRecaptcha(), []);

  const handleEmailAuth = async (event) => {
    event.preventDefault();
    if (!isFirebaseAuthConfigured || !auth) {
      setError('Firebase Web App settings are missing from frontend/.env.');
      return;
    }
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      if (emailMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        onAuthSuccess(`Account created! Welcome, ${fullName.trim() || email.trim()}!`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthSuccess(`Welcome back, ${cred.user.displayName || cred.user.email}!`);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Email authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      setError('Enter your email address first to receive a password reset link.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseAuthConfigured || !auth || !googleProvider) {
      setError('Firebase Web App settings are missing from frontend/.env.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      onAuthSuccess(`Welcome, ${result.user.displayName || 'User'}!`);
      onClose();
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (event) => {
    event.preventDefault();
    if (!isFirebaseAuthConfigured || !auth) {
      setError('Firebase Web App settings are missing from frontend/.env.');
      return;
    }
    const formattedPhone = phoneInput.trim().replace(/\s+/g, '');
    if (!/^\+\d{10,15}$/.test(formattedPhone)) {
      setError('Enter a phone number with country code, e.g. +919876543210.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, recaptchaContainerId, {
          size: 'normal',
        });
      }
      const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaRef.current);
      setConfirmationResult(result);
      setOtpSent(true);
    } catch (err) {
      setError(err.message || 'Could not send OTP (requires Firebase Blaze plan).');
      clearRecaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if (!confirmationResult) {
      setError('Request a verification code first.');
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit verification code.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const result = await confirmationResult.confirm(otpCode.trim());
      onAuthSuccess(`Phone verified! Welcome, ${result.user.phoneNumber}.`);
      onClose();
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="auth-modal-title">Sign in to NextRole</h2>
            <p className="modal-subtitle">
              Apply in one click, save jobs across devices, or enroll your company.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          {error && (
            <div className="form-error">
              <AlertCircle size={15} className="inline-icon" /> {error}
            </div>
          )}
          {infoMsg && (
            <div className="otp-sent-note">
              <ShieldCheck size={16} /> <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-google btn-block"
            onClick={handleGoogleSignIn}
            disabled={loading || !isFirebaseAuthConfigured}
          >
            {loading ? <Loader2 size={16} className="spin" /> : <GoogleOfficialIcon />}
            <span>Continue with Google</span>
          </button>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={method === 'email'}
              className={`auth-tab ${method === 'email' ? 'active' : ''}`}
              onClick={() => {
                setMethod('email');
                setError('');
              }}
            >
              <Mail size={14} /> Email &amp; Password
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={method === 'phone'}
              className={`auth-tab ${method === 'phone' ? 'active' : ''}`}
              onClick={() => {
                setMethod('phone');
                setError('');
              }}
            >
              <Phone size={14} /> Phone OTP (Optional)
            </button>
          </div>

          {method === 'email' && (
            <form onSubmit={handleEmailAuth} className="auth-phone-form">
              {emailMode === 'signup' && (
                <label className="form-field">
                  <span>Full Name / Company Contact</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sujal Patil"
                  />
                </label>
              )}
              <label className="form-field">
                <span>Email Address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </label>
              <label className="form-field">
                <span>Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </label>
              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading || !isFirebaseAuthConfigured}
              >
                {loading ? <Loader2 size={16} className="spin" /> : <Mail size={15} />}
                <span>{emailMode === 'signup' ? 'Create Free Account' : 'Sign In with Email'}</span>
              </button>

              <div className="auth-email-links">
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setEmailMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setError('');
                    setInfoMsg('');
                  }}
                >
                  {emailMode === 'signin'
                    ? 'New here? Create an account'
                    : 'Already have an account? Sign in'}
                </button>
                {emailMode === 'signin' && (
                  <button
                    type="button"
                    className="text-btn"
                    onClick={handlePasswordReset}
                    disabled={loading}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            </form>
          )}

          {method === 'phone' && (
            <div className="auth-panel">
              <div className="info-banner compact">
                <Phone size={15} />
                <span>Phone SMS OTP is optional and requires Firebase Blaze billing enabled.</span>
              </div>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="auth-phone-form">
                  <label className="form-field">
                    <span>Mobile Number (with country code)</span>
                    <input
                      type="tel"
                      required
                      value={phoneInput}
                      onChange={(event) => setPhoneInput(event.target.value)}
                      placeholder="+919876543210"
                    />
                  </label>
                  {isFirebaseAuthConfigured && (
                    <div id={recaptchaContainerId} className="recaptcha-box" />
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={loading || !isFirebaseAuthConfigured}
                  >
                    {loading ? <Loader2 size={16} className="spin" /> : <Phone size={15} />}
                    <span>{loading ? 'Sending OTP...' : 'Send Verification Code'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="auth-phone-form">
                  <div className="otp-sent-note">
                    <ShieldCheck size={16} />
                    <span>
                      Code sent to <strong>{phoneInput}</strong>
                    </span>
                  </div>
                  <label className="form-field">
                    <span>6-Digit Verification Code</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(event) => setOtpCode(event.target.value)}
                      placeholder="Enter 6-digit OTP"
                    />
                  </label>
                  <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                    {loading ? <Loader2 size={16} className="spin" /> : <ShieldCheck size={16} />}
                    <span>{loading ? 'Verifying...' : 'Verify & Sign In'}</span>
                  </button>
                  <button
                    type="button"
                    className="text-btn auth-change-num"
                    onClick={() => {
                      clearRecaptcha();
                      setOtpSent(false);
                      setOtpCode('');
                      setConfirmationResult(null);
                      setError('');
                    }}
                  >
                    Change phone number
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
