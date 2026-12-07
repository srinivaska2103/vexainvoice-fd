'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Sparkles, ArrowRight, X } from 'lucide-react';
import { PLAN_META } from '@/lib/entitlements';

export default function PlanUpgradeModal({
  isOpen,
  onClose,
  requiredPlan = 'STANDARD',
  featureName = 'This feature'
}) {
  const router = useRouter();

  if (!isOpen) return null;

  const isPremium = requiredPlan === 'PREMIUM';
  const meta = PLAN_META[requiredPlan] || PLAN_META.STANDARD;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 sm:p-7 shadow-2xl relative animate-in zoom-in-95 duration-150">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-3">
          <div className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
            isPremium
              ? 'bg-indigo-50 text-indigo-600 border border-indigo-200'
              : 'bg-blue-50 text-blue-600 border border-blue-200'
          }`}>
            {isPremium ? <Sparkles className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
          </div>

          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
            isPremium
              ? 'bg-indigo-100 text-indigo-700'
              : 'bg-blue-100 text-blue-700'
          }`}>
            {meta.name} • {meta.monthlyPrice}
          </span>

          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            {isPremium ? 'Upgrade to VEXA Premium' : 'Unlock More Business Features'}
          </h3>

          <p className="text-xs text-slate-600 leading-relaxed">
            {isPremium ? (
              <>
                <strong>{featureName}</strong> is available in <strong>VEXA Premium ({meta.monthlyPrice})</strong>. Access your customer portal, online shop, QR shopping, customer order management, and WhatsApp marketing.
              </>
            ) : (
              <>
                <strong>{featureName}</strong> is available in the <strong>VEXA Standard Plan ({meta.monthlyPrice})</strong>. Upgrade your plan to access advanced business management tools.
              </>
            )}
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push('/settings/subscription');
            }}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-black text-white transition flex items-center justify-center gap-2 cursor-pointer shadow-md ${
              isPremium
                ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
            }`}
          >
            <span>{isPremium ? 'Upgrade to Premium' : 'View Plans'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
