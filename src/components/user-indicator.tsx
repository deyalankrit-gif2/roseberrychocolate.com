'use client';

import React, { useMemo, useState } from 'react';
import { User, LogOut, Mail, Phone, ShieldCheck } from 'lucide-react';
import { useUser, useFirestore, useDoc, useAuth } from '@/firebase';
import { doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

/**
 * @fileOverview A premium user status indicator for the web portal.
 * Displays Name, Status and Mobile Number for authenticated patrons.
 * Includes a hover-activated information panel with logout action.
 */
export function UserIndicator() {
  const { user, loading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  
  // Reference to the customer document to get name, phone number and login count
  const customerRef = useMemo(() => {
    if (!user || user.isAnonymous || !firestore) return null;
    return doc(firestore, 'customers', user.uid);
  }, [user, firestore]);
  
  const { data: customer } = useDoc<any>(customerRef as any);

  // Return null if loading or if the user is not signed in (anonymous is treated as guest)
  if (loading || !user || user.isAnonymous) return null;

  const displayName = customer?.name || user.displayName || user.email?.split('@')[0] || 'Artisan Patron';
  const displayEmail = customer?.email || user.email || 'No Email Registered';

  // Use the mobile number from the authenticated user or the profile document
  const mobileNumber = user.phoneNumber || customer?.phoneNumber || customer?.phone || 'No Mobile Number';
  
  // Login status logic based on login history
  const loginCount = customer?.loginCount || 1;
  const isRegular = loginCount > 1;
  const statusLabel = isRegular ? "REGULAR" : "NEW USER";
  const statusColor = isRegular ? "text-amber-500" : "text-green-600";

  const handleLogout = () => {
    if (auth) {
      auth.signOut();
    }
  };

  return (
    <div 
      className="relative"
      onMouseEnter={() => setIsPanelOpen(true)}
      onMouseLeave={() => setIsPanelOpen(false)}
    >
      {/* The existing Login Information Button UI */}
      <div className="hidden sm:flex items-center gap-3 px-4 py-2 rounded-full bg-white/40 backdrop-blur-md border border-stone-200 shadow-sm transition-all duration-300 hover:bg-white hover:shadow-md cursor-pointer relative z-20">
        {/* User Icon Circle */}
        <div className="h-8 w-8 rounded-full bg-[#3D1E16]/10 flex items-center justify-center text-[#3D1E16] shadow-inner border border-[#3D1E16]/5">
          <User className="h-4 w-4" />
        </div>
        
        {/* Text Info Stack */}
        <div className="flex flex-col items-start leading-none overflow-hidden text-left">
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-black uppercase tracking-tight text-[#3D1E16] truncate max-w-[120px]">
              {displayName}
            </p>
          </div>
          <p className="text-[8px] font-bold text-stone-400 uppercase tracking-widest mt-1 truncate max-w-[180px]">
            <span className={cn(statusColor)}>{statusLabel}</span>
            <span className="mx-1">•</span>
            {mobileNumber}
          </p>
        </div>
      </div>

      {/* Hover Information Panel */}
      {isPanelOpen && (
        <>
          {/* Transparent bridge to prevent closure when moving mouse between button and panel */}
          <div className="absolute top-full left-0 w-full h-2 z-30" />
          
          <div className="absolute top-[calc(100%+8px)] right-0 w-64 bg-white rounded-[2rem] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.2)] border border-stone-100 overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-300 z-40">
            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                   <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                      <User className="h-4.5 w-4.5" />
                   </div>
                   <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-widest text-stone-400">Account Identity</p>
                      <p className="text-sm font-bold text-stone-900 leading-tight">{displayName}</p>
                   </div>
                </div>

                <div className="flex items-center gap-3">
                   <div className="h-9 w-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                      <ShieldCheck className="h-4.5 w-4.5" />
                   </div>
                   <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-widest text-stone-400">Patron Status</p>
                      <Badge variant="outline" className={cn("text-[8px] font-black uppercase border-none p-0 h-auto tracking-widest", statusColor)}>
                        {statusLabel} Member
                      </Badge>
                   </div>
                </div>
              </div>

              <Separator className="bg-stone-100" />

              <div className="space-y-3">
                 <div className="flex items-center gap-3 group/item">
                    <Phone className="h-3.5 w-3.5 text-stone-300 group-hover/item:text-primary transition-colors" />
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">Mobile Number</span>
                      <span className="text-[11px] font-bold text-stone-600">{mobileNumber}</span>
                    </div>
                 </div>
                 <div className="flex items-center gap-3 group/item">
                    <Mail className="h-3.5 w-3.5 text-stone-300 group-hover/item:text-primary transition-colors" />
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">Email Address</span>
                      <span className="text-[11px] font-bold text-stone-600 break-all">{displayEmail}</span>
                    </div>
                 </div>
              </div>

              <Button 
                variant="ghost" 
                onClick={handleLogout}
                className="w-full h-10 rounded-lg bg-stone-50 hover:bg-rose-50 hover:text-rose-600 text-stone-400 font-black uppercase text-[9px] tracking-[0.2em] transition-all group/logout"
              >
                <LogOut className="mr-2 h-3.5 w-3.5 transition-transform group-hover/logout:translate-x-1" />
                LOG OUT
              </Button>
            </div>
            
            <div className="bg-stone-50 p-3 text-center border-t border-stone-100">
               <p className="text-[6px] font-black uppercase tracking-[0.4em] text-stone-300">Secure Artisan Session</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
