'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Check
} from 'lucide-react';
import { authService } from '@/services/authService';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const BUSINESS_TYPES = [
  { id: 'RETAIL', label: 'Retail' },
  { id: 'WHOLESALE', label: 'Wholesale' },
  { id: 'GARMENT_TEXTILE', label: 'Garments & Textiles' },
  { id: 'OTHER', label: 'Other' }
];

const STEPS = [
  { id: 1, label: 'Business Details' },
  { id: 2, label: 'Account Details' },
  { id: 3, label: 'Verification' }
];

export default function SignupPage() {
  const router = useRouter();
  const { logout } = useAuth();

  const [step, setStep] = useState(1);
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState('GARMENT_TEXTILE');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [regId, setRegId] = useState('');
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Clear any existing session when visiting /signup
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasToken = sessionStorage.getItem('vexa_token') || localStorage.getItem('vexa_token');
      if (hasToken) {
        sessionStorage.removeItem('vexa_token');
        sessionStorage.removeItem('vexa_user');
        sessionStorage.removeItem('vexa_business');
        localStorage.removeItem('vexa_token');
        localStorage.removeItem('vexa_user');
        localStorage.removeItem('vexa_business');
        logout({ redirect: false });
      }
    }
  }, [logout]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const buildPayload = () => ({
    business_name: businessName.trim(),
    admin_name: ownerName.trim(),
    owner_name: ownerName.trim(),
    business_type: businessType,
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password
  });

  const handleStep1Continue = (e) => {
    e.preventDefault();
    setApiError('');
    if (businessName.trim().length < 2) {
      setApiError('Business name must be at least 2 characters.');
      return;
    }
    if (ownerName.trim().length < 2) {
      setApiError('Business owner name must be at least 2 characters.');
      return;
    }
    setStep(2);
  };

  const handleStep2Continue = async (e) => {
    e.preventDefault();
    setApiError('');
    const emailTrimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setApiError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 10) {
      setApiError('Mobile number must be at least 10 digits.');
      return;
    }
    if (password.length < 6) {
      setApiError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setApiError('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setApiError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = buildPayload();
      const res = await authService.sendOtp(payload.email, payload.admin_name, payload);
      if (res.success || res.data) {
        const newRegId = res.data?.id || res.id || '';
        setRegId(newRegId);
        if (typeof window !== 'undefined') {
          if (newRegId) sessionStorage.setItem('vexa_pending_signup_id', newRegId);
          sessionStorage.setItem('vexa_pending_signup_email', payload.email);
          sessionStorage.setItem('vexa_pending_signup_name', payload.admin_name);
          sessionStorage.setItem('vexa_pending_signup_payload', JSON.stringify(payload));
        }
        setResendCooldown(60);
        setStep(3);
      }
    } catch (err) {
      setApiError(err?.response?.data?.message || err.message || 'Failed to send verification OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading) return;
    setApiError('');
    setIsLoading(true);
    try {
      const payload = buildPayload();
      const res = await authService.sendOtp(payload.email, payload.admin_name, payload);
      const newRegId = res.data?.id || res.id || regId;
      setRegId(newRegId);
      setResendCooldown(60);
    } catch (err) {
      setApiError(err?.response?.data?.message || err.message || 'Failed to resend OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyAndCreate = async (e) => {
    e.preventDefault();
    setApiError('');
    if (otp.trim().length !== 6) {
      setApiError('Please enter the 6-digit verification code.');
      return;
    }
    setIsLoading(true);
    try {
      const payload = buildPayload();
      const res = await authService.verifyOtp({
        id: regId || undefined,
        email: payload.email,
        otp: otp.trim(),
        registrationData: payload
      });
      const data = res?.data || res;
      if (data?.token && typeof window !== 'undefined') {
        localStorage.setItem('vexa_token', data.token);
        if (data.user) localStorage.setItem('vexa_user', JSON.stringify(data.user));
        if (data.business) localStorage.setItem('vexa_business', JSON.stringify(data.business));
      }
      setIsSuccess(true);
      setTimeout(() => {
        router.push('/company/admin/settings/subscription');
      }, 1200);
    } catch (err) {
      setApiError(err?.response?.data?.message || err.message || 'Invalid or expired OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 flex flex-col justify-center items-center py-10 px-4 sm:px-6 font-sans">
      <div className="w-full max-w-md">
        <div className="bg-white py-8 px-6 sm:px-8 rounded-2xl border border-slate-200/80 shadow-sm">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-3">
              <img
                src="/logo.png"
                alt="VEXA Invoice"
                onError={(e) => {
                  if (e.currentTarget.src !== window.location.origin + '/vexa-logo.png') {
                    e.currentTarget.src = '/vexa-logo.png';
                  }
                }}
                className="h-12 w-auto object-contain rounded-xl"
              />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Create Your Business Account
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Get started with VEXA Invoice in 3 simple steps
            </p>
          </div>

          {/* 3-Step Progress Indicator */}
          <div className="flex items-center justify-between mb-6 px-1">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id || isSuccess;
              const isCurrent = step === s.id && !isSuccess;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center text-center">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        isCompleted
                          ? 'bg-emerald-500 text-white'
                          : isCurrent
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.id}
                    </div>
                    <span
                      className={`text-[10px] font-semibold mt-1 ${
                        isCurrent ? 'text-[#2563EB]' : isCompleted ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 -mt-4 ${step > s.id ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {apiError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {isSuccess ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900">Account Created!</h2>
              <p className="text-xs text-slate-500">Redirecting to your dashboard...</p>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleStep1Continue} className="space-y-4">
              <Input
                label="Business Name *"
                placeholder="Enter your business name"
                icon={Building}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
              <Input
                label="Business Owner Name *"
                placeholder="Enter owner full name"
                icon={User}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                required
              />
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Business Type *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {BUSINESS_TYPES.map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setBusinessType(type.id)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
                        businessType === type.id
                          ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                type="submit"
                className="w-full h-11 bg-[#2563EB] hover:bg-blue-700 text-white font-bold rounded-xl mt-2"
              >
                Continue <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </form>
          ) : step === 2 ? (
            <form onSubmit={handleStep2Continue} className="space-y-4">
              <Input
                label="Email Address *"
                type="email"
                placeholder="owner@yourcompany.com"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Mobile Number *"
                type="tel"
                placeholder="10-digit mobile number"
                icon={Phone}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <div className="relative">
                <Input
                  label="Password *"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  icon={Lock}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="relative">
                <Input
                  label="Confirm Password *"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  icon={Lock}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-8 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>
                  I agree to the{' '}
                  <a
                    href="https://vexainvoice.vexatech.in/terms-of-service"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] font-semibold hover:underline"
                  >
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a
                    href="https://vexainvoice.vexatech.in/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#2563EB] font-semibold hover:underline"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setApiError('');
                    setStep(1);
                  }}
                  className="w-1/3 h-11 rounded-xl font-semibold"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="submit"
                  isLoading={isLoading}
                  className="w-2/3 h-11 bg-[#2563EB] hover:bg-blue-700 text-white font-bold rounded-xl"
                >
                  Continue <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyAndCreate} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                We sent a 6-digit verification code to{' '}
                <span className="font-bold text-slate-900">{email.trim().toLowerCase()}</span>
              </div>
              <Input
                label="Verification Code (OTP) *"
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="text-center tracking-[0.35em] font-bold text-base"
                required
              />
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || isLoading}
                  className="font-semibold text-[#2563EB] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setApiError('');
                    setStep(2);
                  }}
                  className="w-1/3 h-11 rounded-xl font-semibold"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Back
                </Button>
                <Button
                  type="submit"
                  isLoading={isLoading}
                  className="w-2/3 h-11 bg-[#2563EB] hover:bg-blue-700 text-white font-bold rounded-xl"
                >
                  Verify & Create Account
                </Button>
              </div>
            </form>
          )}

          <p className="text-center text-xs text-slate-500 mt-6">
            Existing account?{' '}
            <Link href="/login" className="text-[#2563EB] font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
