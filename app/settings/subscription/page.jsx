'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import { subscriptionService } from '@/services/subscriptionService';
import { useAuthStore } from '@/store/useAuthStore';
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  IndianRupee,
  Clock,
  ShieldCheck,
  Building2,
  RefreshCw,
  XCircle,
  HelpCircle,
  Calendar,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  AlertCircle,
  QrCode,
  Lock,
  Check,
  Store,
  Crown,
  ShoppingBag,
  Headphones,
  Zap,
  BarChart3,
  Layers,
  FileText,
  Boxes,
  Minus,
  MessageSquare,
  Send,
  Phone,
  Mail,
  User,
  X
} from 'lucide-react';

function SubscriptionBillingContent() {
  const user = useAuthStore((state) => state.user);
  const business = useAuthStore((state) => state.business);
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [statusData, setStatusData] = useState(null);
  const [history, setHistory] = useState([]);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [activeSubAlertModal, setActiveSubAlertModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [billingCycle, setBillingCycle] = useState('MONTHLY'); // 'MONTHLY' | 'ANNUAL'
  const updateBusiness = useAuthStore((state) => state.updateBusiness);

  // Contact Sales Modal State
  const [showContactSalesModal, setShowContactSalesModal] = useState(false);
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [enquiryError, setEnquiryError] = useState(null);
  const [enquiryForm, setEnquiryForm] = useState({
    contact_name: '',
    business_name: '',
    email: '',
    mobile: '',
    business_type: '',
    interested_plan: 'Lifetime – ₹19,999',
    preferred_time: '',
    message: ''
  });

  const openContactSales = () => {
    setEnquirySubmitted(false);
    setEnquiryError(null);
    setEnquiryForm({
      contact_name: user?.name || business?.owner_name || '',
      business_name: business?.business_name || '',
      email: user?.email || business?.email || '',
      mobile: user?.phone || business?.phone || '',
      business_type: business?.business_type || '',
      interested_plan: 'Lifetime – ₹19,999',
      preferred_time: 'Morning (10:00 AM - 1:00 PM)',
      message: 'Hello VEXA Sales Team, I am interested in purchasing the Lifetime Plan (₹19,999) with first-year free domain & server hosting. Please contact me with further onboarding steps.'
    });
    setShowContactSalesModal(true);
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!enquiryForm.contact_name?.trim()) return setEnquiryError('Please enter contact person name.');
    if (!enquiryForm.business_name?.trim()) return setEnquiryError('Please enter business or company name.');
    if (!enquiryForm.email?.trim()) return setEnquiryError('Please enter a valid email address.');
    if (!enquiryForm.mobile?.trim()) return setEnquiryError('Please enter mobile contact number.');
    if (!enquiryForm.message?.trim()) return setEnquiryError('Please enter your enquiry requirements or message.');

    setEnquirySubmitting(true);
    setEnquiryError(null);
    try {
      const res = await subscriptionService.submitSalesEnquiry({
        ...enquiryForm,
        current_plan: statusData?.subscription?.subscription_plans?.plan_name
          ? `${statusData.subscription.subscription_plans.plan_name} (${statusData.subscription.status})`
          : (business?.subscription_status === 'TRIAL' ? '7-Day Free Trial' : 'Starter')
      });
      setEnquirySubmitted(true);
      setFeedbackMessage({
        type: 'success',
        text: 'Your Lifetime Plan enquiry has been received! Our enterprise sales team will reach out to you shortly.'
      });
    } catch (err) {
      setEnquiryError(err.message || 'Failed to submit enquiry. Please try again.');
    } finally {
      setEnquirySubmitting(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [statusRes, historyRes] = await Promise.all([
        subscriptionService.getCompanyStatus(),
        subscriptionService.getPaymentHistory()
      ]);

      const sData = statusRes?.data || statusRes || null;
      if (sData) {
        setStatusData(sData);
        // Automatically sync latest subscription status & tier into AuthStore & localStorage
        if (sData.company) {
          updateBusiness({
            subscription_status: sData.company.subscription_status,
            license_status: sData.company.license_status,
            self_shopping_status: sData.company.self_shopping_status,
            subscription_tier: sData.access?.tier || sData.access_policy?.access_tier || 'BASIC',
            subscription_allowed: sData.access?.allowed ?? sData.access_policy?.can_access_application ?? true
          });
        }
      }

      const hData = historyRes?.data || historyRes || [];
      const historyList = Array.isArray(hData) ? hData : (hData?.history || []);
      setHistory(historyList);
    } catch (err) {
      console.error('Error loading subscription data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Check if return redirect occurred from Razorpay or previous session callback
  useEffect(() => {
    const rzpSubId = searchParams.get('subscription_id') || searchParams.get('razorpay_subscription_id');
    const rzpOrderId = searchParams.get('order_id') || searchParams.get('razorpay_order_id');
    const rzpPaymentId = searchParams.get('razorpay_payment_id');
    const rzpSignature = searchParams.get('razorpay_signature');
    const shouldVerifyMonthly = searchParams.get('verify') === 'true';
    const shouldVerifyLifetime = searchParams.get('verify_lifetime') === 'true';

    const verifyReturnSession = async () => {
      if (rzpOrderId && shouldVerifyLifetime) {
        setProcessing(true);
        setFeedbackMessage({ type: 'info', text: 'Authoritatively verifying Lifetime Plan payment with Razorpay...' });
        try {
          const res = await subscriptionService.verifyLifetime({
            order_id: rzpOrderId,
            razorpay_payment_id: rzpPaymentId,
            razorpay_signature: rzpSignature
          });
          setFeedbackMessage({
            type: 'success',
            text: res?.message || 'Lifetime Plan unlocked! You have permanent access to all core billing modules and Custom Online Shop Store.'
          });
        } catch (err) {
          setFeedbackMessage({
            type: 'warning',
            text: err.response?.data?.message || err.message || 'Payment verification pending. If money was debited, it will activate shortly via webhook.'
          });
        } finally {
          setProcessing(false);
          await loadData();
        }
      } else if (rzpSubId && shouldVerifyMonthly) {
        setProcessing(true);
        setFeedbackMessage({ type: 'info', text: 'Verifying subscription mandate authorization with Razorpay...' });
        try {
          const res = await subscriptionService.verifySubscription({
            subscription_id: rzpSubId,
            razorpay_payment_id: rzpPaymentId,
            razorpay_signature: rzpSignature
          });
          setFeedbackMessage({
            type: 'success',
            text: 'Subscription authorization verified via Razorpay! Your monthly access is now active.'
          });
        } catch (err) {
          setFeedbackMessage({
            type: 'warning',
            text: err.message || 'Authorization is pending or in progress with bank. Status will update automatically.'
          });
        } finally {
          setProcessing(false);
          await loadData();
        }
      } else {
        loadData();
      }
    };

    verifyReturnSession();
  }, [searchParams]);

  // Helper to dynamically load Razorpay Checkout JS SDK
  const loadRazorpaySdk = () => {
    return new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        return resolve(window.Razorpay);
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => reject(new Error('Failed to load Razorpay Payment Checkout SDK'));
      document.body.appendChild(script);
    });
  };

  // Initiate Razorpay Subscription Mandate Flow (Basic, Standard, Premium — Monthly or Annual)
  const handleSubscribeMonthly = async (planType = 'BASIC') => {
    if (processing) return;

    // Prevent duplicate purchase if an active paid subscription already exists
    if (
      statusData?.access?.allowed &&
      ['BASIC', 'STANDARD', 'PREMIUM', 'LIFETIME'].includes(statusData?.access?.tier)
    ) {
      setActiveSubAlertModal(true);
      return;
    }

    setProcessing(true);
    setFeedbackMessage(null);
    try {
      const upper = String(planType).toUpperCase();
      const isAnnual = upper.includes('ANNUAL');
      let planLabel = isAnnual ? 'VEXA Basic (₹1,999/year)' : 'VEXA Basic (₹199/month)';
      if (upper.includes('STANDARD')) {
        planLabel = isAnnual ? 'VEXA Standard (₹3,999/year)' : 'VEXA Standard (₹399/month)';
      } else if (upper.includes('PREMIUM') || upper.includes('GROWTH')) {
        planLabel = isAnnual ? 'VEXA Premium (₹6,999/year)' : 'VEXA Premium (₹699/month)';
      }
      const res = await subscriptionService.subscribe(upper);
      const payload = res?.data || res;
      const subscriptionId = payload.subscription_id;
      const keyId = payload.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!subscriptionId) {
        throw new Error('Razorpay subscription session was not generated.');
      }

      setFeedbackMessage({ type: 'info', text: `Opening Razorpay recurring subscription checkout for ${planLabel}...` });
      const RazorpayConstructor = await loadRazorpaySdk();

      const options = {
        key: keyId,
        subscription_id: subscriptionId,
        name: 'VEXA Invoice',
        description: `${planLabel} - Recurring Subscription`,
        handler: async function (response) {
          setProcessing(true);
          setFeedbackMessage({ type: 'info', text: 'Verifying subscription mandate with Razorpay...' });
          try {
            const verifyRes = await subscriptionService.verifySubscription({
              subscription_id: subscriptionId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            setFeedbackMessage({
              type: 'success',
              text: verifyRes?.message || `${planLabel} activated successfully via Razorpay!`
            });
          } catch (err) {
            setFeedbackMessage({
              type: 'warning',
              text: err.response?.data?.message || err.message || 'Payment received. Subscription authorization status will synchronize automatically.'
            });
          } finally {
            setProcessing(false);
            await loadData();
          }
        },
        prefill: {
          name: payload.customer?.name || business?.name || '',
          email: payload.customer?.email || business?.email || '',
          contact: payload.customer?.contact || business?.phone || ''
        },
        theme: {
          color: upper.includes('PREMIUM') ? '#4f46e5' : '#2563eb'
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          }
        }
      };

      const rzpInstance = new RazorpayConstructor(options);
      rzpInstance.open();
    } catch (err) {
      if (err.response?.status === 409 || err.response?.data?.code === 'ACTIVE_SUBSCRIPTION_EXISTS' || err.response?.data?.code === 'LIFETIME_ALREADY_ACTIVE') {
        setActiveSubAlertModal(true);
        setProcessing(false);
        return;
      }
      const msg = err.response?.data?.message || err.message || 'Failed to initiate Razorpay subscription mandate';
      setFeedbackMessage({
        type: 'error',
        text: msg
      });
      setProcessing(false);
    }
  };

  // Initiate Lifetime Purchase Flow (₹59,999 Flat One-Time)
  const handlePurchaseLifetime = async () => {
    if (processing) return;
    setProcessing(true);
    setFeedbackMessage(null);
    try {
      const res = await subscriptionService.purchaseLifetime();
      const payload = res?.data || res;
      const orderId = payload.order_id;
      const keyId = payload.key_id || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!orderId) {
        throw new Error('Razorpay order was not generated.');
      }

      setFeedbackMessage({ type: 'info', text: 'Launching Razorpay checkout for ₹19,999 Lifetime Plan...' });
      const RazorpayConstructor = await loadRazorpaySdk();

      const options = {
        key: keyId,
        amount: payload.amount_in_paise || (19999 * 100),
        currency: 'INR',
        name: 'VEXA Invoice',
        description: 'VEXA Invoice Lifetime Plan (Permanent Access & Custom Online Store)',
        order_id: orderId,
        handler: async function (response) {
          setProcessing(true);
          setFeedbackMessage({ type: 'info', text: 'Authoritatively verifying Lifetime Plan payment with Razorpay...' });
          try {
            const verifyRes = await subscriptionService.verifyLifetime({
              order_id: orderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            setFeedbackMessage({
              type: 'success',
              text: verifyRes?.message || 'Lifetime Plan unlocked! Permanent access to all modules and Custom Online Shop Store granted.'
            });
          } catch (err) {
            setFeedbackMessage({
              type: 'warning',
              text: err.response?.data?.message || err.message || 'Payment received. Lifetime entitlement verification is finalizing.'
            });
          } finally {
            setProcessing(false);
            await loadData();
          }
        },
        prefill: {
          name: payload.customer?.name || business?.name || '',
          email: payload.customer?.email || business?.email || '',
          contact: payload.customer?.contact || business?.phone || ''
        },
        theme: {
          color: '#7c3aed'
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          }
        }
      };

      const rzpInstance = new RazorpayConstructor(options);
      rzpInstance.open();
    } catch (err) {
      setFeedbackMessage({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to initiate lifetime plan checkout'
      });
      setProcessing(false);
    }
  };

  // Reconcile / Re-verify with Secured Payment Gateway
  const handleVerifyNow = async () => {
    if (processing) return;
    setProcessing(true);
    setFeedbackMessage({ type: 'info', text: 'Connecting to Secured Payment Gateway to reconcile current status...' });
    try {
      const subId = statusData?.subscription?.provider_subscription_id;
      const res = await subscriptionService.verifySubscription(subId);
      setFeedbackMessage({
        type: 'success',
        text: 'Payment gateway status successfully synchronized!'
      });
      await loadData();
    } catch (err) {
      setFeedbackMessage({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Verification check failed'
      });
    } finally {
      setProcessing(false);
    }
  };

  // Cancel Monthly Subscription
  const handleCancelSubscription = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const res = await subscriptionService.cancelSubscription(cancelReason);
      setShowCancelModal(false);
      setCancelReason('');
      setFeedbackMessage({
        type: 'success',
        text: res.message || 'Monthly subscription cancellation confirmed. Core access remains active until your current period ends. Lifetime entitlements remain completely unaffected.'
      });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to process cancellation');
    } finally {
      setProcessing(false);
    }
  };

  const subscription = statusData?.subscription;
  const access = statusData?.access || {};
  const selfShopping = statusData?.selfShopping || {};
  const isRazorpayConfigured = statusData?.razorpayConfigured !== false && statusData?.cashfreeConfigured !== false;
  const isLifetimeActive = selfShopping.isLifetime === true || selfShopping.status === 'LIFETIME_ACTIVE' || access.isLifetime === true;

  // Filter payment history to show relevant subscription & lifetime payments
  const relevantHistory = history.filter(
    (tx) => tx.payment_type === 'MONTHLY_SUBSCRIPTION' || tx.payment_type === 'ONE_TIME_LICENSE' || tx.subscription_id || (tx.provider === 'RAZORPAY') || (tx.provider === 'CASHFREE')
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };



  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-7xl mx-auto pb-16">
        
        {/* Breadcrumb & Modern Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-xs">
          <div>
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
              <span>Settings</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-blue-600">Subscription & Billing</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Choose Your VEXA Invoice Plan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Run your business today. Grow your online store tomorrow.
            </p>
          </div>

          {/* Current Billing Status Indicator Badge */}
          <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 p-2.5 px-4 rounded-xl shrink-0">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Status:</span>
            {isLifetimeActive ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                <Crown className="w-3.5 h-3.5 mr-1 text-blue-600" /> LIFETIME ACTIVE
              </span>
            ) : subscription?.status === 'ACTIVE' ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> MONTHLY ACTIVE
              </span>
            ) : subscription?.status === 'TRIALING' ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                <Clock className="w-3.5 h-3.5 mr-1 text-blue-600" /> TRIAL ACTIVE
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-200 text-slate-700">
                {subscription?.status || 'PENDING'}
              </span>
            )}

            {subscription && (
              <button
                type="button"
                onClick={handleVerifyNow}
                disabled={processing}
                title="Reconcile with Gateway"
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 transition cursor-pointer disabled:opacity-50 ml-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${processing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Feedback Alert Banner */}
        {feedbackMessage && (
          <div
            className={`p-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between border ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : feedbackMessage.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : feedbackMessage.type === 'warning'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-blue-50 text-blue-800 border-blue-200'
            }`}
          >
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{feedbackMessage.text}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-bold underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Payment Gateway Credentials Missing Notice */}
        {!isRazorpayConfigured && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-800">
              <p className="font-extrabold text-sm text-amber-900">Razorpay Credentials Not Configured</p>
              <p className="mt-1">
                Your payment gateway credentials have not yet been specified in the backend environment. Configure <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">RAZORPAY_KEY_ID</code> and <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">RAZORPAY_KEY_SECRET</code> to enable automated checkout.
              </p>
            </div>
          </div>
        )}

        {/* Grace Period Warning Notice */}
        {access.gracePeriodActive && (
          <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-4 sm:p-5 flex items-start space-x-3">
            <AlertTriangle className="w-6 h-6 text-orange-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-extrabold text-orange-950">Grace Period Active ({access.daysRemaining} days remaining)</h3>
              <p className="text-xs text-orange-800 mt-1">
                Your monthly renewal payment was past due or declined. Full core access remains enabled during this grace period. Please retry renewal before it expires.
              </p>
            </div>
          </div>
        )}

        {isLifetimeActive ? (
          /* LIFETIME-ONLY SUBSCRIBER VIEW */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl border-2 border-blue-600 p-6 sm:p-8 shadow-xl ring-4 ring-blue-500/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-slate-900 text-white text-[10px] font-black px-4 py-1.5 rounded-bl-2xl tracking-wider uppercase">
                CURRENT PLAN • LIFETIME ACTIVE
              </div>

              <div className="flex items-center space-x-2 text-blue-700 font-extrabold text-xs uppercase tracking-wider">
                <Crown className="w-5 h-5 text-blue-600" />
                <span>VEXA LIFETIME</span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-600 text-white">CURRENT PLAN</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">LIFETIME ACTIVE</span>
              </div>

              <h2 className="text-2xl font-black text-slate-900 mt-4 tracking-tight">
                Your Lifetime Software Access Is Active!
              </h2>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                You have permanent software entitlement to VEXA Invoice with zero recurring software subscription fees.
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 font-medium bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                {[
                  'Lifetime Software Entitlement',
                  'All Basic Features',
                  'All Standard Features',
                  'All Premium Features',
                  'Future Eligible Software Updates',
                  'Lifetime Support as per published terms'
                ].map((feat) => (
                  <div key={feat} className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-blue-50/70 p-4 rounded-2xl border border-blue-100 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Purchase Date</span>
                  <span className="font-bold text-slate-900">
                    {formatDate(statusData?.lifetime_license?.activated_at || statusData?.lifetime_license?.created_at || subscription?.created_at)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Payment Ref</span>
                  <span className="font-mono font-bold text-slate-900 truncate block">
                    {statusData?.lifetime_license?.payment_reference || relevantHistory?.[0]?.provider_payment_id || 'VERIFIED'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Amount</span>
                  <span className="font-black text-slate-900">
                    ₹{Number(statusData?.lifetime_license?.amount || relevantHistory?.[0]?.amount || 19999).toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Entitlement</span>
                  <span className="font-black text-emerald-700">LIFETIME ACTIVE</span>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 leading-relaxed">
                <strong>Important:</strong> Domain and server hosting are separate services and are not automatically free forever. They are billed separately according to published Lifetime plan terms.
              </div>
            </div>
          </div>
        ) : (
        <>
        {/* BILLING CYCLE TOGGLE (MONTHLY / ANNUAL) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900">Choose Your VEXA Invoice Plan</h2>
              {(statusData?.paymentTestMode === true) && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300">
                  TEST MODE
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Affordable plans built for Indian small businesses, retailers, textile & garment shops, and wholesalers.
            </p>
          </div>
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                billingCycle === 'MONTHLY'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('ANNUAL')}
              className={`px-4 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center space-x-1.5 ${
                billingCycle === 'ANNUAL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Annual</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                billingCycle === 'ANNUAL'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-100 text-emerald-700'
              }`}>
                Save ~17%
              </span>
            </button>
          </div>
        </div>

        {/* 4 PRICING PACKAGE CARDS (BASIC, STANDARD, PREMIUM & LIFETIME) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">

          {/* PACKAGE 1: BASIC */}
          <div className={`bg-white rounded-3xl p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
            access?.allowed && access?.tier === 'BASIC'
              ? 'opacity-100 border-2 border-blue-600 shadow-lg ring-2 ring-blue-500/20'
              : access?.allowed
              ? 'opacity-60 hover:opacity-90 border border-slate-200 shadow-sm'
              : 'border border-slate-200 shadow-sm hover:shadow-md'
          }`}>
            <div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100">
                  Basic Plan
                </span>
                {access?.allowed && access?.tier === 'BASIC' ? (
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-600 text-white">CURRENT PLAN</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">ACTIVE</span>
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">
                    STARTER
                  </span>
                )}
              </div>

              <h3 className="text-xl font-black text-slate-900 mt-4 tracking-tight">VEXA Basic</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Small shops and businesses starting digital billing.
              </p>

              <div className="mt-4 p-3.5 rounded-2xl bg-slate-100 border border-slate-200">
                <div className="flex items-baseline space-x-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">
                    ₹{billingCycle === 'ANNUAL'
                      ? Number(statusData?.plans?.basic?.annual_price ?? 1999).toLocaleString('en-IN')
                      : Number(statusData?.plans?.basic?.monthly_price ?? 199).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-slate-600">
                    {billingCycle === 'ANNUAL' ? '/ year' : '/ month'}
                  </span>
                </div>
                {billingCycle === 'ANNUAL' ? (
                  <p className="text-[11px] text-emerald-700 font-bold mt-1">
                    Save ₹389/yr vs monthly (₹2,388/yr)
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Or ₹1,999/year billed annually.
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 block">
                  Basic Inclusions
                </span>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                  {[
                    'GST Billing & Invoices',
                    'Sales and POS Billing',
                    'Products, Variants & Categories',
                    'Basic Inventory Management',
                    'Customer & Supplier Directory',
                    'Basic Sales & Purchase Reports',
                    'Barcode Support',
                    'Single User Access'
                  ].map((feat) => (
                    <li key={feat} className="flex items-start space-x-2">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              {isLifetimeActive ? (
                <div className="py-2.5 px-4 rounded-xl bg-slate-50 text-slate-500 text-xs font-bold text-center">
                  Included in Lifetime
                </div>
              ) : access?.allowed && access?.tier === 'BASIC' ? (
                <div className="py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>CURRENT PLAN • ACTIVE</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubscribeMonthly(billingCycle === 'ANNUAL' ? 'BASIC_ANNUAL' : 'BASIC')}
                  disabled={processing}
                  className="w-full py-2 px-3 rounded-xl text-[11px] font-black text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <span>Start Basic Plan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* PACKAGE 2: STANDARD (MOST POPULAR) */}
          <div className={`bg-white rounded-3xl p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
            access?.allowed && access?.tier === 'STANDARD'
              ? 'opacity-100 border-2 border-blue-600 shadow-lg ring-2 ring-blue-500/20'
              : access?.allowed
              ? 'opacity-60 hover:opacity-90 border border-slate-200 shadow-sm'
              : 'border-2 border-blue-600 shadow-md hover:shadow-lg'
          }`}>
            <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-black px-3 py-1 rounded-bl-xl tracking-wider uppercase">
              {access?.allowed && access?.tier === 'STANDARD' ? 'CURRENT PLAN • ACTIVE' : 'MOST POPULAR'}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-blue-700 uppercase tracking-wider bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100">
                  Standard Plan
                </span>
              </div>

              <h3 className="text-xl font-black text-slate-900 mt-4 tracking-tight">VEXA Standard</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Growing retail and wholesale businesses.
              </p>

              <div className="mt-4 p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                <div className="flex items-baseline space-x-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">
                    ₹{billingCycle === 'ANNUAL'
                      ? Number(statusData?.plans?.standard?.annual_price ?? 3999).toLocaleString('en-IN')
                      : Number(statusData?.plans?.standard?.monthly_price ?? 399).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-blue-700">
                    {billingCycle === 'ANNUAL' ? '/ year' : '/ month'}
                  </span>
                </div>
                {billingCycle === 'ANNUAL' ? (
                  <p className="text-[11px] text-emerald-700 font-bold mt-1">
                    Save ₹789/yr vs monthly (₹4,788/yr)
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Or ₹3,999/year billed annually.
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 block">
                  Everything in Basic, Plus:
                </span>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                  {[
                    'Advanced POS & GST Invoicing',
                    'Complete Inventory & Stock Management',
                    'Barcode & Automatic SKU Generation',
                    'Customer Intelligence & CRM',
                    'Customer & Supplier Payments & Ledgers',
                    'Purchase Orders & Stock Inward',
                    'Sales & Purchase Returns',
                    'Quotations & Estimates',
                    'Expense Management & Advanced Reports',
                    'Employee Roles & Permissions',
                    'WhatsApp Utility Notifications'
                  ].map((feat) => (
                    <li key={feat} className="flex items-start space-x-2">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              {isLifetimeActive ? (
                <div className="py-2.5 px-4 rounded-xl bg-slate-50 text-slate-500 text-xs font-bold text-center">
                  Included in Lifetime
                </div>
              ) : access?.allowed && access?.tier === 'STANDARD' ? (
                <div className="py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>CURRENT PLAN • ACTIVE</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubscribeMonthly(billingCycle === 'ANNUAL' ? 'STANDARD_ANNUAL' : 'STANDARD')}
                  disabled={processing}
                  className="w-full py-2 px-3 rounded-xl text-[11px] font-black text-white bg-blue-600 hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <span>Start Standard Plan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* PACKAGE 3: PREMIUM */}
          <div className={`bg-white rounded-3xl p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
            access?.allowed && access?.tier === 'PREMIUM'
              ? 'opacity-100 border-2 border-indigo-600 shadow-lg ring-2 ring-indigo-500/20'
              : access?.allowed
              ? 'opacity-60 hover:opacity-90 border border-slate-200 shadow-sm'
              : 'border border-indigo-200/80 shadow-sm hover:shadow-md'
          }`}>
            <div>
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-[11px] font-extrabold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                  Premium Plan
                </span>
                {access?.allowed && access?.tier === 'PREMIUM' ? (
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-600 text-white">CURRENT PLAN</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">ACTIVE</span>
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700">
                    ONLINE STORE
                  </span>
                )}
              </div>

              <h3 className="text-xl font-black text-slate-900 mt-4 tracking-tight">VEXA Premium</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Businesses that need online customer engagement.
              </p>

              <div className="mt-4 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200">
                <div className="flex items-baseline space-x-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">
                    ₹{billingCycle === 'ANNUAL'
                      ? Number(statusData?.plans?.premium?.annual_price ?? 6999).toLocaleString('en-IN')
                      : Number(statusData?.plans?.premium?.monthly_price ?? 699).toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold text-indigo-700">
                    {billingCycle === 'ANNUAL' ? '/ year' : '/ month'}
                  </span>
                </div>
                {billingCycle === 'ANNUAL' ? (
                  <p className="text-[11px] text-emerald-700 font-bold mt-1">
                    Save ₹1,389/yr vs monthly (₹8,388/yr)
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1 font-medium">
                    Or ₹6,999/year billed annually.
                  </p>
                )}
              </div>

              <div className="mt-5 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
                  Everything in Standard, Plus:
                </span>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                  {[
                    'Customer Self-Service Portal',
                    'Customer Registration & Secure Login',
                    'Customer Profile & Account Management',
                    'Invoice History & PDF Downloads',
                    'Payment History & Receipts',
                    'Customer Ledger & Outstanding Dues',
                    'Online Shop Storefront & QR Shopping',
                    'Customer Order Submission & Management',
                    'WhatsApp Marketing Campaign Access (Prepaid Wallet / Pay & Use)'
                  ].map((feat) => (
                    <li key={feat} className="flex items-start space-x-2">
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              {isLifetimeActive ? (
                <div className="py-2.5 px-4 rounded-xl bg-slate-50 text-slate-500 text-xs font-bold text-center">
                  Included in Lifetime
                </div>
              ) : access?.allowed && access?.tier === 'PREMIUM' ? (
                <div className="py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>CURRENT PLAN • ACTIVE</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubscribeMonthly(billingCycle === 'ANNUAL' ? 'PREMIUM_ANNUAL' : 'PREMIUM')}
                  disabled={processing}
                  className="w-full py-2 px-3 rounded-xl text-[11px] font-black text-white bg-indigo-600 hover:bg-indigo-700 transition cursor-pointer shadow-md shadow-indigo-600/20 flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <span>Start Premium Plan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* PACKAGE 4: LIFETIME (BEST VALUE — LIFETIME) */}
          <div className={`bg-white rounded-3xl p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
            isLifetimeActive
              ? 'opacity-100 border-2 border-slate-900 shadow-lg ring-2 ring-slate-900/20'
              : access?.allowed
              ? 'opacity-60 hover:opacity-90 border border-slate-200 shadow-sm'
              : 'border border-slate-300 shadow-md hover:shadow-lg'
          }`}>
            <div className="absolute top-0 right-0 bg-slate-900 text-white text-[10px] font-black px-3 py-1 rounded-bl-xl tracking-wider uppercase">
              {isLifetimeActive ? 'CURRENT PLAN • LIFETIME ACTIVE' : 'BEST VALUE — LIFETIME'}
            </div>

            <div>
              <div className="flex items-center space-x-1.5 text-blue-700 font-extrabold text-xs uppercase tracking-wider">
                <Crown className="w-4 h-4 text-blue-600" />
                <span>Lifetime Ownership</span>
              </div>

              <h3 className="text-xl font-black text-slate-900 mt-4 tracking-tight">VEXA Lifetime</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Businesses looking for long-term software ownership.
              </p>

              <div className="mt-4 p-3.5 rounded-2xl bg-slate-100 border border-slate-200">
                <div className="flex items-baseline space-x-1.5">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">₹19,999</span>
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">One-Time</span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium mt-1">
                  Lifetime software licence. Zero monthly software fees.
                </p>
              </div>

              <div className="mt-5 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 block">
                  Everything in Premium, Plus:
                </span>
                <ul className="space-y-1.5 text-xs text-slate-700 font-medium">
                  {[
                    'Lifetime Software Entitlement',
                    'Future eligible software updates',
                    'Custom Business Domain Setup (Billed Separately)',
                    'Server Hosting Setup (Billed Separately)',
                    'Initial Domain & Hosting Setup Assistance',
                    'Lifetime Support per published terms'
                  ].map((feat) => (
                    <li key={feat} className="flex items-start space-x-2">
                      <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[10.5px] text-amber-900 leading-relaxed">
                  <strong>Important:</strong> Server hosting and custom domain are not included for free and are billed separately based on your selected server and domain pricing. Lifetime refers to the software licence only.
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              {isLifetimeActive ? (
                <div className="py-2.5 px-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-black flex items-center justify-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  <span>Lifetime Active — No Renewal</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={openContactSales}
                  disabled={processing}
                  className="w-full py-2 px-3 rounded-xl text-[11px] font-black text-white bg-slate-900 hover:bg-slate-800 transition cursor-pointer shadow-md flex items-center justify-center space-x-1.5 disabled:opacity-50"
                >
                  <Phone className="w-4 h-4" />
                  <span>Contact Sales</span>
                </button>
              )}
            </div>
          </div>

        </div>
        </>
        )}

        {/* PAYMENT & INVOICING HISTORY TABLE */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Payment & Invoicing History</h3>
              <p className="text-xs text-slate-500 mt-0.5">Authoritative transaction records for monthly subscriptions and lifetime purchases</p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
              {relevantHistory.length} Record{relevantHistory.length === 1 ? '' : 's'}
            </span>
          </div>

          {relevantHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2 border border-slate-200">
                <IndianRupee className="w-5 h-5 text-slate-400" />
              </div>
              No previous payment transactions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Plan / Product</th>
                    <th className="py-3 px-3">Reference / Order</th>
                    <th className="py-3 px-3">Provider</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {relevantHistory.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3 text-slate-700 font-semibold whitespace-nowrap">
                        {formatDate(tx.paid_at || tx.verified_at || tx.received_at || tx.created_at || tx.createdAt || tx.date || tx.payment_date || tx.updated_at)}
                      </td>
                      <td className="py-3 px-3 text-slate-900 font-bold whitespace-nowrap">
                        {tx.payment_type === 'ONE_TIME_LICENSE' ? (
                          <span className="text-blue-700 font-extrabold">VEXA Lifetime</span>
                        ) : (
                          <span>
                            {(() => {
                              const amt = Number(tx.amount || 0);
                              if (amt === 699 || amt === 6999 || amt === 3) return 'VEXA Premium';
                              if (amt === 399 || amt === 3999 || amt === 2) return 'VEXA Standard';
                              if (amt === 199 || amt === 1999 || amt === 1) return 'VEXA Basic';
                              return tx.plan_name || 'VEXA Subscription';
                            })()}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-900 font-bold whitespace-nowrap">
                        {tx.provider_order_id || tx.provider_payment_id || tx.reference_number || tx.id.slice(0, 8)}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap font-semibold">
                        {tx.provider || 'RAZORPAY'}
                      </td>
                      <td className="py-3 px-3 font-extrabold text-slate-900 whitespace-nowrap">
                        ₹{Number(tx.amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {tx.status === 'VERIFIED' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                            SUCCESS
                          </span>
                        ) : tx.status === 'FAILED' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                            FAILED
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                            {tx.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Contact Sales Enquiry Modal */}
        {showContactSalesModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 sm:p-7 space-y-5 overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">Contact Sales — Lifetime Plan</h3>
                    <p className="text-xs text-slate-500">Dedicated onboarding, custom domain & lifetime software entitlement</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowContactSalesModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {enquirySubmitted ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="text-base font-black text-slate-900">Enquiry Received Successfully!</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                      Thank you for your interest in VEXA Invoice Lifetime Plan. Our sales team has been notified and will contact you via email or phone within 2 business hours.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowContactSalesModal(false)}
                    className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition cursor-pointer shadow-sm"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-4">
                  {enquiryError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>{enquiryError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Contact Person Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={enquiryForm.contact_name}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, contact_name: e.target.value })}
                        placeholder="Your full name"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Business / Company Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={enquiryForm.business_name}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, business_name: e.target.value })}
                        placeholder="Business name"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={enquiryForm.email}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, email: e.target.value })}
                        placeholder="you@company.com"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={enquiryForm.mobile}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, mobile: e.target.value })}
                        placeholder="10-digit mobile number"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Interested Plan
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={enquiryForm.interested_plan}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-blue-700 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Business Type / Industry
                      </label>
                      <input
                        type="text"
                        value={enquiryForm.business_type}
                        onChange={(e) => setEnquiryForm({ ...enquiryForm, business_type: e.target.value })}
                        placeholder="e.g. Retail, Garments, Wholesale"
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Preferred Contact Time (Optional)
                    </label>
                    <input
                      type="text"
                      value={enquiryForm.preferred_time}
                      onChange={(e) => setEnquiryForm({ ...enquiryForm, preferred_time: e.target.value })}
                      placeholder="e.g. Tomorrow 11:00 AM, Evening, or anytime"
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Message / Requirements <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows="3"
                      required
                      value={enquiryForm.message}
                      onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                      placeholder="Please mention any custom requirements, branches, or onboarding assistance needed..."
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowContactSalesModal(false)}
                      disabled={enquirySubmitting}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={enquirySubmitting}
                      className="px-5 py-2.5 rounded-xl text-xs font-black text-white bg-blue-600 hover:bg-blue-700 transition cursor-pointer shadow-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{enquirySubmitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Monthly Cancellation Confirmation Modal */}
        {showCancelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center space-x-3 text-rose-600">
                <div className="p-2 bg-rose-50 rounded-xl border border-rose-100">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Cancel Monthly Subscription?</h3>
                  <p className="text-xs text-slate-500">Please review policy before confirming</p>
                </div>
              </div>

              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200/80 text-xs text-amber-900 space-y-2">
                <p className="font-extrabold">Effective Cancellation Terms:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Your core software access remains active until the end of the paid period: <strong>{formatDate(subscription?.current_period_end)}</strong>.</li>
                  <li>Future automated monthly charges will be stopped on your Razorpay subscription mandate.</li>
                  <li><strong>Lifetime Plan Protection:</strong> If you purchased the ₹59,999 Lifetime Plan, that entitlement remains permanently active and is NOT affected by monthly subscription cancellation.</li>
                  <li>All your invoice, inventory, and historical product data is safely preserved.</li>
                </ul>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Reason for cancellation (optional):
                </label>
                <textarea
                  rows="3"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Tell us why you are cancelling..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  disabled={processing}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                >
                  Keep Subscription
                </button>
                <button
                  type="button"
                  onClick={handleCancelSubscription}
                  disabled={processing}
                  className="px-4 py-2.5 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {processing ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ACTIVE SUBSCRIPTION ALERT MODAL */}
        {activeSubAlertModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 sm:p-7 shadow-2xl relative animate-in zoom-in-95 duration-150">
              <button
                type="button"
                onClick={() => setActiveSubAlertModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center space-y-2.5">
                <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-emerald-50 text-emerald-600 border border-emerald-200">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800">
                  Subscription Status: ACTIVE
                </span>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                  Your {access?.tier ? `VEXA ${access.tier}` : 'Subscription'} Plan Is Active!
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  You are currently subscribed to <strong>{subscription?.subscription_plans?.plan_name || `VEXA ${access?.tier || 'Plan'}`}</strong>. Please continue using your current plan until it expires.
                </p>
              </div>

              <div className="mt-5 bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Current Plan</span>
                  <span className="font-black text-slate-900">
                    {subscription?.subscription_plans?.plan_name || `VEXA ${access?.tier || ''}`}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Start Date</span>
                  <span className="font-bold text-slate-800">
                    {formatDate(subscription?.current_period_start || subscription?.created_at)}
                  </span>
                </div>
                {!(isLifetimeActive || access?.tier === 'LIFETIME' || (subscription?.subscription_plans?.plan_name || '').toUpperCase().includes('LIFETIME')) && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold">
                      Expiry / Next Renewal
                    </span>
                    <span className="font-bold text-slate-800">
                      {formatDate(subscription?.current_period_end)}
                    </span>
                  </div>
                )}
                {!isLifetimeActive && access?.daysRemaining !== undefined && access?.daysRemaining !== null && (
                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-2">
                    <span className="text-slate-500 font-semibold">Remaining Days</span>
                    <span className="font-black text-emerald-700">
                      {access.daysRemaining} days remaining
                    </span>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 text-center mt-4 leading-relaxed">
                You can renew or change your subscription after your current plan expires.
              </p>

              <button
                type="button"
                onClick={() => setActiveSubAlertModal(false)}
                className="mt-5 w-full py-3 px-4 rounded-xl text-xs font-black text-white bg-slate-900 hover:bg-slate-800 transition cursor-pointer shadow-md"
              >
                Okay, Got It
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function SubscriptionBillingPage() {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <Suspense fallback={
        <DashboardLayout>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center max-w-6xl mx-auto">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-600">Loading subscription details...</p>
          </div>
        </DashboardLayout>
      }>
        <SubscriptionBillingContent />
      </Suspense>
    </ProtectedRoute>
  );
}
