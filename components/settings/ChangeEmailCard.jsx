'use client';

import React, { useState, useEffect } from 'react';
import { Mail, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import apiClient from '@/lib/axios';
import { useAuthStore } from '@/store/useAuthStore';

export default function ChangeEmailCard({ currentEmail: initialEmail, onEmailUpdated }) {
  const updateUser = useAuthStore((state) => state.updateUser);
  const [currentEmail, setCurrentEmail] = useState(initialEmail || '');
  const [step, setStep] = useState(0); // 0: Idle, 1: Verify Current OTP, 2: Enter New Email, 3: Verify New OTP, 4: Completed
  const [currentOtp, setCurrentOtp] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [newOtp, setNewOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [updatedEmail, setUpdatedEmail] = useState('');

  useEffect(() => {
    if (initialEmail) setCurrentEmail(initialEmail);
  }, [initialEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const resetFlow = () => {
    setStep(0);
    setCurrentOtp('');
    setNewEmail('');
    setConfirmEmail('');
    setNewOtp('');
    setError('');
  };

  const handleSendCurrentOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/auth/email-change/send-current-otp');
      setStep(1);
      setCooldown(45);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCurrentOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!currentOtp.trim() || currentOtp.trim().length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      await apiClient.post('/auth/email-change/verify-current-otp', { otp: currentOtp.trim() });
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendNewOtp = async (e) => {
    e.preventDefault();
    setError('');
    const normNew = newEmail.trim().toLowerCase();
    const normConfirm = confirmEmail.trim().toLowerCase();
    if (!normNew || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normNew)) {
      setError('Please enter a valid new email address.');
      return;
    }
    if (normNew !== normConfirm) {
      setError('New email address and confirmation do not match.');
      return;
    }
    if (normNew === String(currentEmail).toLowerCase()) {
      setError('New email address cannot be the same as your current email.');
      return;
    }
    setLoading(true);
    try {
      await apiClient.post('/auth/email-change/send-new-otp', {
        new_email: normNew,
        confirm_email: normConfirm
      });
      setStep(3);
      setCooldown(45);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send OTP to new email.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyNewOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!newOtp.trim() || newOtp.trim().length < 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/email-change/verify-new-otp', { otp: newOtp.trim() });
      const finalEmail = res?.data?.email || res?.email || newEmail.trim().toLowerCase();
      setUpdatedEmail(finalEmail);
      setCurrentEmail(finalEmail);
      updateUser({ email: finalEmail });
      if (onEmailUpdated) onEmailUpdated(finalEmail);
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
          <Mail className="w-4 h-4 text-indigo-600" />
          <span>Change Email Address</span>
        </h2>

        {step > 0 && step < 4 && (
          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            {[
              { n: 1, label: 'Verify Current' },
              { n: 2, label: 'New Email' },
              { n: 3, label: 'Verify New' }
            ].map((s) => (
              <span
                key={s.n}
                className={`px-2 py-0.5 rounded-full ${
                  step === s.n
                    ? 'bg-indigo-600 text-white'
                    : step > s.n
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {s.n}. {s.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 0: Current Email + Send Verification OTP */}
      {step === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 max-w-md">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Current Registered Email
            </label>
            <input
              type="email"
              readOnly
              value={currentEmail}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 font-medium cursor-not-allowed"
            />
          </div>
          <Button
            type="button"
            onClick={handleSendCurrentOtp}
            isLoading={loading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 mr-1.5" />
            Send Verification OTP
          </Button>
        </div>
      )}

      {/* STEP 1: Verify Current Email OTP */}
      {step === 1 && (
        <form onSubmit={handleVerifyCurrentOtp} className="space-y-4 max-w-md">
          <p className="text-xs text-slate-600">
            Enter the 6-digit verification code sent to <strong>{currentEmail}</strong>.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              6-Digit Verification Code *
            </label>
            <input
              type="text"
              maxLength={6}
              required
              placeholder="••••••"
              value={currentOtp}
              onChange={(e) => setCurrentOtp(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-center tracking-[0.4em] text-base font-black focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" isLoading={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
              Verify OTP
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={handleSendCurrentOtp}
              className="px-3 py-2 text-xs font-bold text-indigo-600 hover:underline disabled:text-slate-400 cursor-pointer"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
            <button
              type="button"
              onClick={resetFlow}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: Enter New Email Address */}
      {step === 2 && (
        <form onSubmit={handleSendNewOtp} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                New Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="new.email@example.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="Re-enter new email"
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" isLoading={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
              Continue
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
            <button
              type="button"
              onClick={resetFlow}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Verify New Email OTP */}
      {step === 3 && (
        <form onSubmit={handleVerifyNewOtp} className="space-y-4 max-w-md">
          <p className="text-xs text-slate-600">
            Enter the verification code sent to your new email address: <strong>{newEmail}</strong>.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              6-Digit Verification Code *
            </label>
            <input
              type="text"
              maxLength={6}
              required
              placeholder="••••••"
              value={newOtp}
              onChange={(e) => setNewOtp(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-center tracking-[0.4em] text-base font-black focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" isLoading={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
              Verify New Email
              <CheckCircle2 className="w-3.5 h-3.5 ml-1.5" />
            </Button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={handleSendNewOtp}
              className="px-3 py-2 text-xs font-bold text-indigo-600 hover:underline disabled:text-slate-400 cursor-pointer"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
            <button
              type="button"
              onClick={() => { setStep(2); setNewOtp(''); setError(''); }}
              className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </form>
      )}

      {/* STEP 4: Completed */}
      {step === 4 && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
          <div className="flex items-center space-x-2 text-emerald-800 font-black text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Email Address Updated Successfully!</span>
          </div>
          <p className="text-xs text-emerald-800">
            Your account email has been changed to: <strong>{updatedEmail}</strong>. You can now use your new email address for future account communications.
          </p>
          <button
            type="button"
            onClick={resetFlow}
            className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
