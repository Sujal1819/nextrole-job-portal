import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Phone, ShieldCheck, X } from 'lucide-react';
import {
  auth,
  googleProvider,
  isFirebaseAuthConfigured,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
} from '../firebase';

export default function AuthModal({ onClose, onAuthSuccess }) {
  const [method, setMethod] = useState('google');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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
      setError(err.message || 'Could not send the verification code.');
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
      setError(err.message || 'Invalid verification code. Please try again.');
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
              Build your profile, apply in one click, or enroll your company.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="auth-body">
          {!isFirebaseAuthConfigured && (
            <div className="form-error">
              <AlertCircle size={15} className="inline-icon" />
              Firebase Web App settings are missing from <code>frontend/.env</code>.
            </div>
          )}
          {error && (
            <div className="form-error">
              <AlertCircle size={15} className="inline-icon" /> {error}
            </div>
          )}

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={method === 'google'}
              className={`auth-tab ${method === 'google' ? 'active' : ''}`}
              onClick={() => {
                setMethod('google');
                setError('');
              }}
            >
              Google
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
              <Phone size={14} /> Phone OTP
            </button>
          </div>

          {method === 'google' && (
            <div className="auth-panel">
              <button
                type="button"
                className="btn btn-google btn-block"
                onClick={handleGoogleSignIn}
                disabled={loading || !isFirebaseAuthConfigured}
              >
                {loading ? <Loader2 size={16} className="spin" /> : <span aria-hidden="true">G</span>}
                <span>Continue with Google</span>
              </button>
            </div>
          )}

          {method === 'phone' && (
            <div className="auth-panel">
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
