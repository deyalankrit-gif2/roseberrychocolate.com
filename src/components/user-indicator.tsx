'use client';

import React, { useMemo } from 'react';
import { User } from 'lucide-react';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';

/**
 * @fileOverview A premium user status indicator for the web portal.
 * Displays Name, Email, and Artisan Role for authenticated patrons.
 * Logic: First login -> "NEW USER" (Green), Subsequent -> "REGULAR" (Gold).
 */
export function UserIndicator() {
  const { user, loading } = useUser();
  const firestore = useFirestore();
  
  // Reference to the customer document to get name and type
  const customerRef = useMemo(() => {
    if (!user || user.isAnonymous || !firestore) return null;
    return doc(firestore, 'customers', user.uid);
  }, [user, firestore]);
  
  const { data: customer } = useDoc<any>(customerRef as any);

  // Return null if loading or if the user is not signed in (anonymous is treated as guest)
  if (loading || !user || user.isAnonymous) return null;

  const displayName = customer?.name || user.displayName || user.email?.split('@')[0] || 'Artisan Patron';
  const displayRole = customer?.customerType || 'Customer';

  // Mutually exclusive logic: Exactly one label is determined.
  // First successful login (registration) sets loginCount to 1.
  // Subsequent logins increment it to 2+.
  const loginCount = customer?.loginCount || 0;
  const isNew = loginCount === 1; 
  
  const userStatus = isNew ? 'NEW USER' : 'REGULAR';
  const statusColor = isNew ? 'text-green-600' : 'text-[#D4AF37]';

  return (
    <div className="hidden sm:flex items-center gap-3 px-4 py-2 rounded-full bg-white/40 backdrop-blur-md border border-stone-200 shadow-sm animate-in slide-in-from-right-2 duration-700">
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
          {/* Mutually exclusive rendering ensured by userStatus variable */}
          <span className={cn("text-[7px] font-black uppercase tracking-tighter shrink-0", statusColor)}>
            {userStatus}
          </span>
        </div>
        <p className="text-[8px] font-bold text-stone-400 uppercase tracking-widest mt-1 truncate max-w-[120px]">
          {displayRole} • {user.email}
        </p>
      </div>
    </div>
  );
}
