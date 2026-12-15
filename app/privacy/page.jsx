'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#111827] py-10 px-4 sm:px-6 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-6 sm:p-10 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">Privacy Policy</h1>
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
            <h2 className="text-base font-bold text-[#111827]">1. Information We Collect</h2>
            <p>
              We collect business details (business name, GSTIN, address), account credentials (name, email, phone number), and billing/inventory records you enter into VEXA Invoice.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">2. How We Use Your Data</h2>
            <p>
              Your data is used strictly to provide invoicing, inventory management, customer/supplier ledgers, payment processing, and requested WhatsApp or email notifications. We do not sell your business or customer data to third parties.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">3. Data Isolation & Security</h2>
            <p>
              Each business account is strictly isolated. Passwords are securely hashed, and payments are processed through Razorpay without storing raw card details on our servers.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-bold text-[#111827]">4. Contact</h2>
            <p>
              For privacy questions or data requests, contact{' '}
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
