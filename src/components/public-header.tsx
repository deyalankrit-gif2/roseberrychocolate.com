'use client';

import Link from 'next/link';
import { Logo } from '@/components/logo';
import { UserIndicator } from '@/components/user-indicator';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

/**
 * @fileOverview Reusable public website header with premium artisan styling.
 */
export function PublicHeader() {
  return (
    <div className="fixed top-0 z-50 w-full pt-4 px-4 md:px-8 pointer-events-none">
      <header className="pointer-events-auto max-w-7xl mx-auto border bg-white/70 backdrop-blur-lg rounded-full pl-1.5 md:pl-2.5 pr-6 md:pr-10 h-16 md:h-20 flex items-center shadow-2xl transition-all duration-500">
        <div className="w-full flex items-center justify-between relative z-10 gap-2 md:gap-4 lg:gap-8">
          {/* Left: Logo */}
          <div className="flex shrink-0 justify-start items-center min-w-0 mr-2 lg:mr-0">
            <Link href="/" className="hover:scale-105 transition-transform duration-500 block shrink-0">
              <Logo className="h-8 md:h-12 w-auto" />
            </Link>
          </div>

          {/* Center: Navigation */}
          <nav className="hidden lg:flex flex-1 items-center justify-center gap-x-2 xl:gap-x-6 text-[10px] font-black uppercase tracking-[0.2em] text-stone-500 px-4 min-w-0 whitespace-nowrap">
            <Link href="/" className="relative group hover:text-amber-600 transition-colors duration-300">
              Home
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
            </Link>
            <Link href="/#story" className="relative group hover:text-rose-700 transition-colors duration-300">
              Our Story
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
            </Link>
            <Link href="/inside-roseberry" className="relative group hover:text-amber-600 transition-colors duration-300">
              Inside Roseberry
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
            </Link>
            <Link href="/shop" className="relative group hover:text-rose-700 transition-colors duration-300">
              Collections
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
            </Link>
            <Link href="/#reviews" className="relative group hover:text-amber-600 transition-colors duration-300">
              Reviews
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
            </Link>
            <Link href="/#footer" className="relative group hover:text-rose-700 transition-colors duration-300">
              Contact
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="flex shrink-0 items-center justify-end gap-2 md:gap-4 ml-2 lg:ml-0">
            <UserIndicator />
            <Button 
              asChild 
              className="bg-[#3D1E16] hover:bg-[#4A251B] text-[#D4AF37] border border-[#D4AF37]/20 rounded-full h-10 md:h-12 px-6 md:px-8 font-black uppercase text-[10px] tracking-[0.2em] shadow-lg shadow-black/20 transition-all hover:scale-105 active:scale-95 group shrink-0"
            >
              <Link href="/shop">
                Shop Now <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </div>
      </header>
    </div>
  );
}
