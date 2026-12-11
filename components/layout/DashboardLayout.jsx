'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ShoppingCart, Boxes, Users, Menu, AlertTriangle, CreditCard, ShieldCheck } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuthStore } from '@/store/useAuthStore';
import { getRoleDashboard } from '@/lib/permissions';

export function DashboardLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const business = useAuthStore((state) => state.business);
  const user = useAuthStore((state) => state.user);
  const role = user?.role;

  // Evaluate if subscription access is restricted
  const isSubRestricted = business?.subscription_status === 'EXPIRED' ||
                          business?.subscription_status === 'CANCELLED' ||
                          (business?.subscription_status === 'PENDING' && business?.license_status !== 'ACTIVE');

  // Allowed pages during restricted state (only Subscription & Billing is open)
  const isSettingsOrBilling = pathname?.includes('/settings/subscription') || pathname?.endsWith('/settings') || pathname?.endsWith('/settings/');

  const homeHref = getRoleDashboard(role, user?.custom_role?.slug);

  const mobileTabs = [
    { name: 'Home', href: homeHref, icon: LayoutDashboard },
    { name: 'Sale', href: '/sales/quick', icon: ShoppingCart },
    { name: 'Stock', href: '/stock', icon: Boxes },
    { name: 'Customers', href: '/crm/customers', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex pb-24 lg:pb-0">
      {/* Sidebar Navigation (Left on desktop | Bottom Sheet Drawer on mobile) */}
      <React.Suspense fallback={<aside className="hidden lg:block w-[288px] m-3 rounded-3xl bg-white h-[calc(100vh-1.5rem)] shadow-xl" />}>
        <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
      </React.Suspense>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 lg:pl-[304px]">
        <Header setIsMobileOpen={setIsMobileOpen} />
        
        {/* If subscription is restricted and user is attempting to navigate to restricted module */}
        {isSubRestricted && !isSettingsOrBilling ? (
          <main className="flex-1 p-4 sm:p-8 w-full mx-auto max-w-4xl flex items-center justify-center">
            <div className="bg-white rounded-2xl border border-amber-200/80 shadow-xl p-8 sm:p-10 text-center max-w-lg w-full">
              <div className="w-16 h-16 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-center mx-auto mb-6 text-amber-600 shadow-sm">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-2">
                Subscription Required
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Full access to sales, invoicing, inventory, CRM, and financial reports requires an active company subscription to <span className="font-bold text-slate-800">VEXA Basic</span>.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 text-left mb-6">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Plan</span>
                  <span className="text-xs font-extrabold text-blue-600 uppercase">Monthly Renewal</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-base font-extrabold text-slate-900">VEXA Basic</span>
                  <span className="text-2xl font-black text-slate-900">₹199<span className="text-xs font-semibold text-slate-500">/mo</span></span>
                </div>
              </div>

              <Link
                href="/settings/subscription"
                className="w-full inline-flex items-center justify-center px-6 py-3.5 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 transition-all cursor-pointer"
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Subscribe Now — ₹199/month
              </Link>
            </div>
          </main>
        ) : (
          <main className="flex-1 p-3 sm:p-5 lg:p-6 w-full mx-auto max-w-[1600px] overflow-x-hidden pb-24 lg:pb-6">
            {children}
          </main>
        )}
      </div>

      {/* Floating Bottom Mobile Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-3 left-3 right-3 sm:left-6 sm:right-6 max-w-md mx-auto z-40 bg-white border border-slate-200/90 rounded-[24px] px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around lg:hidden shadow-lg shadow-slate-900/5"
      >
        {mobileTabs.map((tab) => {
          const isActive = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.name}
              href={tab.href}
              className={`mobile-nav-item flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors duration-200 ${
                isActive ? 'text-blue-600 font-bold' : 'text-slate-400 hover:text-slate-700 font-medium'
              }`}
            >
              <div className={`p-1.5 rounded-xl transition-colors duration-200 ${isActive ? 'bg-blue-600 text-white' : ''}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{tab.name}</span>
            </Link>
          );
        })}

        {/* Menu bar button */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className={`mobile-nav-item flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors duration-200 cursor-pointer ${
            isMobileOpen ? 'text-blue-600 font-bold' : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          <div className={`p-1.5 rounded-xl transition-colors duration-200 ${isMobileOpen ? 'bg-blue-600 text-white' : ''}`}>
            <Menu className="w-4 h-4" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight">Menu</span>
        </button>
      </nav>
    </div>
  );
}

export default DashboardLayout;


