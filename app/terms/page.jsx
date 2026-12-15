'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#111827] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">Terms of Service</h1>
            <p className="text-xs text-[#64748B] mt-1">VEXA Invoice by Vexa Tech</p>
          </div>
          <Link
            href="/signup"
            className="inline-flex items-center text-xs font-semibold text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Sign Up
          </Link>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">1. Acceptance of Terms</h2>
            <p>
              By creating an account or using VEXA Invoice, you agree to comply with these Terms of Service and all applicable Indian GST, billing, and business regulations.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">2. Subscriptions & Billing</h2>
            <p>
              Paid features are unlocked upon verified subscription payment. Subscription fees are billed according to the selected plan (Monthly, Annual, or Lifetime software licence). Server hosting and custom domains are separate services and billed independently unless explicitly stated.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">3. Account Security</h2>
            <p>
              You are responsible for maintaining the confidentiality of your login credentials, OTPs, and employee role permissions configured within your business account.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">4. Contact</h2>
            <p>
              For support or billing inquiries, contact{' '}
              <a href="mailto:vexatech.connect@gmail.com" className="text-[#2563EB] font-semibold hover:underline">
                vexatech.connect@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
