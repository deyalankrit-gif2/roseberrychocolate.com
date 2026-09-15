'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import { 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  ArrowRight, 
  ShieldCheck, 
  Truck, 
  ArrowLeft, 
  Lock, 
  Star, 
  Headphones, 
  CheckCircle,
  CreditCard,
  Info,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { formatINR } from '@/lib/currency';
import { useUser } from '@/firebase';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useShopAuth } from '../layout';

export default function CartPage() {
  const { user, loading: authLoading } = useUser();
  const { requireAuth } = useShopAuth();
  const [cart, setCart] = useState<any[]>([]);
  const [isClient, setIsClient] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const cartHeaderImage = PlaceHolderImages.find(img => img.id === 'premium-cart-header');

  useEffect(() => {
    setIsClient(true);
    try {
      const savedRaw = localStorage.getItem('roseberry-cart');
      if (savedRaw && savedRaw.trim()) {
        const saved = JSON.parse(savedRaw);
        if (Array.isArray(saved)) {
          setCart(saved);
        }
      } else {
        setCart([]);
      }
    } catch (e) {
      console.error('Cart parse error:', e);
      setCart([]);
    }
  }, []);

  // Update authorization status based on auth state
  useEffect(() => {
    if (!authLoading && user && !user.isAnonymous) {
      setIsAuthorized(true);
    }
  }, [authLoading, user]);

  // Automatically trigger the authentication flow if visiting the cart unauthenticated
  useEffect(() => {
    if (isClient && !authLoading && (!user || user.isAnonymous) && !isAuthorized) {
      requireAuth(() => setIsAuthorized(true));
    }
  }, [isClient, authLoading, user, requireAuth, isAuthorized]);

  const updateQuantity = (id: string, delta: number) => {
    const updated = cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    });
    setCart(updated);
    localStorage.setItem('roseberry-cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('cart-updated'));
  };

  const removeItem = (id: string) => {
    const updated = cart.filter(item => item.id !== id);
    setCart(updated);
    localStorage.setItem('roseberry-cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('cart-updated'));
  };

  const financialSummary = useMemo(() => {
    if (cart.length === 0) return { 
      originalSubtotal: 0, 
      totalSavings: 0, 
      discountedSubtotal: 0, 
      promoDiscount: 0, 
      totalShipping: 0, 
      grandTotal: 0, 
      hasDistanceBased: false,
      gstBreakdown: [] as { rate: number; amount: number }[]
    };

    const originalSubtotal = cart.reduce((acc, item) => acc + (Number(item.price || 0) * item.quantity), 0);
    
    let discountedSubtotal = 0;
    const gstMap: Record<number, number> = {};

    cart.forEach(item => {
      const discount = Number(item.discountPercent || 0);
      const price = Number(item.price || 0);
      const effectivePrice = discount > 0 ? price * (1 - discount / 100) : price;
      const itemTotal = effectivePrice * item.quantity;
      discountedSubtotal += itemTotal;

      const rate = Number(item.gstRate || 18);
      const baseValue = itemTotal / (1 + rate / 100);
      const gstAmount = itemTotal - baseValue;
      
      gstMap[rate] = (gstMap[rate] || 0) + gstAmount;
    });

    const totalSavings = originalSubtotal - discountedSubtotal;
    
    const totalShipping = cart.reduce((acc, item) => {
      if (item.shippingMode === 'DistanceBased') return acc;
      return acc + (Number(item.shippingCost || 0) * item.quantity);
    }, 0);

    const hasDistanceBased = cart.some(item => item.shippingMode === 'DistanceBased');
    const promoDiscount = discountedSubtotal > 1000 ? 50 : 0;
    const grandTotal = discountedSubtotal - promoDiscount + totalShipping;

    const gstBreakdown = Object.entries(gstMap)
      .map(([rate, amount]) => ({ rate: Number(rate), amount }))
      .sort((a, b) => b.rate - a.rate);

    return {
      originalSubtotal,
      totalSavings,
      discountedSubtotal,
      promoDiscount,
      totalShipping,
      grandTotal,
      hasDistanceBased,
      gstBreakdown
    };
  }, [cart]);

  if (!isClient || authLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-stone-400 font-headline text-xl italic">Securing Your Selection...</p>
      </div>
    );
  }

  // Display access gateway if not authorized
  if (!isAuthorized) {
    return (
      <div className="flex flex-col items-center justify-center py-20 md:py-32 space-y-8 md:space-y-10 animate-in fade-in zoom-in duration-700 px-4 text-center">
        <div className="h-32 w-32 md:h-40 md:w-40 bg-stone-100 rounded-full flex items-center justify-center relative shadow-inner">
          <Lock className="h-12 w-12 md:h-16 md:w-16 text-primary animate-pulse" />
        </div>
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-headline text-stone-900">Sign in to view your cart</h2>
          <p className="text-stone-400 max-w-sm mx-auto text-base md:text-lg font-light leading-relaxed">
            To protect your artisanal selection and provide a personalized experience, please log in to your account.
          </p>
        </div>
        <Button 
          size="lg" 
          className="h-14 md:h-16 px-12 md:px-16 text-lg rounded-full shadow-xl shadow-primary/20 transition-all hover:scale-105 w-full sm:w-auto"
          onClick={() => requireAuth(() => setIsAuthorized(true))}
        >
          Sign In to Your Account
        </Button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 md:py-32 space-y-8 md:space-y-10 animate-in fade-in zoom-in duration-700 px-4">
        <div className="h-32 w-32 md:h-40 md:w-40 bg-stone-100 rounded-full flex items-center justify-center relative shadow-inner">
          <ShoppingBag className="h-12 w-12 md:h-16 md:w-16 text-stone-200" />
          <div className="absolute top-0 right-0 h-8 w-8 md:h-10 md:w-10 bg-white rounded-full flex items-center justify-center shadow-md animate-bounce">
            <span className="text-primary text-lg md:text-xl font-bold">?</span>
          </div>
        </div>
        <div className="text-center space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-headline text-stone-900">Your basket is waiting</h2>
          <p className="text-stone-400 max-w-sm mx-auto text-base md:text-lg font-light leading-relaxed">Indulge in our exquisite collection and discover your favorite flavor from our Kolkata workshop.</p>
        </div>
        <Button size="lg" className="h-14 md:h-16 px-12 md:px-16 text-lg rounded-full shadow-xl shadow-primary/20 transition-all hover:scale-105 w-full sm:w-auto" asChild>
          <Link href="/shop">Browse Collection</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-12 animate-in fade-in duration-1000 px-4 md:px-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-12 pt-8">
        <div className="flex flex-col md:flex-row items-center gap-8 text-center md:text-left">
           <div className="w-32 h-32 md:w-48 md:h-48 relative rounded-full overflow-hidden bg-rose-50 shadow-inner">
              <Image 
                src="/Roseberry Logo.jpeg" 
                alt={cartHeaderImage?.description || "Your Luxury Selection"} 
                fill 
                className="object-cover" 
                data-ai-hint={cartHeaderImage?.imageHint || "brand logo"}
              />
           </div>
           <div className="space-y-3">
              <h1 className="text-5xl md:text-6xl font-bold font-headline text-stone-900 tracking-tight">Your Cart</h1>
              <p className="text-stone-400 text-lg md:text-xl font-light max-w-md">Review your items and proceed to checkout for a taste of luxury.</p>
              
              {user?.email && (
                <p className="text-stone-500 text-lg md:text-xl font-medium italic">
                  Welcome, <span className="text-primary font-bold not-italic">{user.email}</span>, to your cart
                </p>
              )}

              <Badge className="bg-primary/10 text-primary border-none py-1.5 px-4 rounded-full text-xs font-bold mt-2">
                <ShoppingBag className="h-3.5 w-3.5 mr-2" />
                {cart.length} {cart.length === 1 ? 'Item' : 'Items'} in your cart
              </Badge>
           </div>
        </div>
        
        <div className="hidden lg:block w-96 h-80 relative">
          <Image 
            src="/ROSE cart.jpeg" 
            alt="Artisanal Cart" 
            fill 
            className="object-contain" 
            data-ai-hint="shopping cart chocolates"
          />
          <div className="absolute -bottom-4 right-10 bg-white shadow-2xl rounded-full p-4 animate-bounce">
             <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 xl:gap-20">
        <div className="lg:col-span-8 space-y-8">
          {cart.map((item) => {
            const hasDiscount = (Number(item.discountPercent) || 0) > 0;
            const effectivePrice = hasDiscount ? Number(item.price) * (1 - Number(item.discountPercent) / 100) : Number(item.price);
            
            return (
              <div key={item.id} className="group bg-white rounded-[2rem] p-6 md:p-8 flex flex-col sm:flex-row gap-8 shadow-sm hover:shadow-2xl transition-all duration-500 border border-stone-100">
                <div className="h-32 w-full sm:w-40 md:w-48 relative rounded-2xl overflow-hidden flex-shrink-0 bg-stone-50 border border-stone-100">
                  <Image src={item.imageUrls[0]} alt={item.name} fill className="object-cover transition-transform duration-700 group-hover:scale-110" />
                </div>
                <div className="flex-grow flex flex-col justify-between py-1">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-headline text-2xl md:text-3xl text-stone-900 group-hover:text-primary transition-colors leading-tight">{item.name}</h3>
                        {hasDiscount && <Badge className="bg-rose-600 text-white border-none text-[8px] font-black px-2 py-0.5">{item.discountPercent}% OFF</Badge>}
                      </div>
                      <div className="flex items-center gap-4 text-xs font-bold text-stone-400 uppercase tracking-widest">
                         <span>{item.flavor}</span>
                         <span className="h-1 w-1 rounded-full bg-stone-200"></span>
                         <span className="text-green-600">In Stock</span>
                      </div>
                      {item.hsnCode && <p className="text-[10px] text-stone-400 font-bold">HSN: {item.hsnCode}</p>}
                    </div>
                    <div className="flex flex-col items-end">
                      {hasDiscount && <span className="text-xs text-stone-400 line-through font-bold">{formatINR(item.price)}</span>}
                      <p className="font-bold text-2xl md:text-3xl text-stone-900 tabular-nums">{formatINR(effectivePrice)}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap justify-between items-center mt-8 gap-4">
                    <div className="flex items-center bg-stone-50 border border-stone-200 rounded-2xl p-1.5 shadow-inner">
                      <Button variant="ghost" size="icon" className="h-10 w-10 md:h-12 md:w-12 rounded-xl text-stone-400 hover:text-stone-900 transition-colors" onClick={() => updateQuantity(item.id, -1)}>
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-12 md:w-16 text-center text-lg font-bold text-stone-700 tabular-nums">{item.quantity}</span>
                      <Button variant="ghost" size="icon" className="h-10 w-10 md:h-12 md:w-12 rounded-xl text-stone-400 hover:text-stone-900 transition-colors" onClick={() => updateQuantity(item.id, 1)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button 
                      variant="ghost" 
                      className="bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-all h-12 w-12 md:h-14 md:w-14 p-0 rounded-2xl shadow-sm"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-6 w-6" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="pt-4">
            <Button variant="ghost" className="rounded-full px-8 h-14 font-bold text-primary bg-primary/5 hover:bg-primary/10 transition-all group" asChild>
              <Link href="/shop">
                <ArrowLeft className="mr-3 h-5 w-5 transition-transform group-hover:-translate-x-1" /> Continue Shopping
              </Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-4">
          <Card className="lg:sticky lg:top-36 border-none shadow-2xl bg-white overflow-hidden rounded-[2.5rem]">
            <CardContent className="p-10 space-y-8">
              <div className="space-y-6">
                  <div className="flex justify-between items-center text-stone-500 font-medium">
                    <span className="text-lg">Original Value</span>
                    <span className="text-stone-900 font-bold tabular-nums">{formatINR(financialSummary.originalSubtotal)}</span>
                  </div>
                  {financialSummary.totalSavings > 0 && (
                    <div className="flex justify-between items-center text-stone-500 font-medium animate-in slide-in-from-right-4 duration-500">
                      <span className="text-lg">Artisan Savings</span>
                      <span className="text-rose-500 font-bold tabular-nums">-{formatINR(financialSummary.totalSavings)}</span>
                    </div>
                  )}
                  
                  {financialSummary.gstBreakdown.map(tax => (
                    <div key={tax.rate} className="flex justify-between items-center text-stone-400 font-medium text-sm">
                      <span>GST ({tax.rate}%)</span>
                      <span className="tabular-nums">{formatINR(tax.amount)}</span>
                    </div>
                  ))}

                  <div className="flex justify-between items-center text-stone-500 font-medium">
                    <span className="text-lg">Shipping</span>
                    <div className="text-right">
                      {financialSummary.totalShipping > 0 ? (
                        <span className="text-stone-900 font-bold tabular-nums">{formatINR(financialSummary.totalShipping)}</span>
                      ) : (
                        <span className={cn(
                          "font-black uppercase text-xs tracking-widest px-3 py-1 rounded-full",
                          financialSummary.hasDistanceBased ? "bg-primary/10 text-primary" : "bg-green-50 text-green-600"
                        )}>
                          {financialSummary.hasDistanceBased ? 'Separate' : 'FREE'}
                        </span>
                      )}
                    </div>
                  </div>
                  {financialSummary.hasDistanceBased && (
                    <div className="bg-primary/5 border border-primary/10 p-3 rounded-xl flex gap-2 animate-in fade-in slide-in-from-top-2">
                      <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                      <p className="text-[10px] font-bold text-primary italic leading-tight">
                        Shipping for some items will depend on distance, weight and quantity, payable separately.
                      </p>
                    </div>
                  )}
                  {financialSummary.promoDiscount > 0 && (
                    <div className="flex justify-between items-center text-stone-500 font-medium">
                      <span className="text-lg">Special Offer</span>
                      <span className="text-rose-500 font-bold tabular-nums">-{formatINR(financialSummary.promoDiscount)}</span>
                    </div>
                  )}
              </div>
              <Separator className="bg-stone-100" />
              <div className="flex justify-between items-baseline">
                <span className="text-stone-900 font-headline text-3xl font-bold">Total</span>
                <span className="text-5xl font-bold text-primary tabular-nums tracking-tighter">{formatINR(financialSummary.grandTotal)}</span>
              </div>
              
              <div className="space-y-4">
                <Button className="w-full h-20 text-xl font-bold shadow-2xl shadow-primary/30 rounded-3xl transition-all hover:scale-[1.02] active:scale-[0.98] group bg-gradient-to-r from-primary to-rose-600 hover:from-primary/90 hover:to-rose-600/90 text-white" asChild>
                  <Link href="/shop/checkout">
                    <Lock className="mr-3 h-6 w-6" /> Proceed to Checkout <ArrowRight className="ml-3 h-6 w-6 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <div className="flex items-center justify-center gap-2 text-stone-400 text-xs font-bold uppercase tracking-widest">
                  <ShieldCheck className="h-4 w-4 text-primary" /> 100% Secure Checkout
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-12">
         {[
           { icon: ShieldCheck, title: "Secure Payment", desc: "100% Protected", color: "text-green-600", bg: "bg-green-50" },
           { icon: Truck, title: "Fast Delivery", desc: "Pan India", color: "text-purple-600", bg: "bg-purple-50" },
           { icon: Star, title: "Premium Quality", desc: "Finest Ingredients", color: "text-orange-600", bg: "bg-orange-50" },
           { icon: Headphones, title: "24/7 Support", desc: "We're here to help", color: "text-blue-600", bg: "bg-blue-50" },
         ].map((badge, i) => (
           <div key={i} className="flex items-center gap-4 bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm hover:shadow-md transition-all group">
              <div className={cn("h-14 w-14 rounded-full flex items-center justify-center transition-transform group-hover:scale-110", badge.bg, badge.color)}>
                 <badge.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-bold text-stone-900 group-hover:text-primary transition-colors">{badge.title}</p>
                <p className="text-stone-400 text-xs font-medium">{badge.desc}</p>
              </div>
           </div>
         ))}
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-8 py-10 border-t border-stone-100">
         <div className="flex gap-6 items-center opacity-40 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-700">
            <div className="flex flex-col items-center gap-1">
                <CreditCard className="h-8 w-8" />
                <span className="text-[8px] font-black uppercase tracking-tighter">VISA</span>
            </div>
            <div className="flex flex-col items-center gap-1">
                <CreditCard className="h-8 w-8" />
                <span className="text-[8px] font-black uppercase tracking-tighter">MCARD</span>
            </div>
            <div className="h-10 w-px bg-stone-200 hidden md:block" />
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">UPI • GPay • Paytm</div>
         </div>

         <div className="flex items-center gap-4 bg-stone-50 px-6 py-3 rounded-full border border-stone-100">
            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
               <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
               <p className="text-[10px] font-black uppercase tracking-widest text-stone-900">100% Secure</p>
               <p className="text-[8px] font-bold uppercase tracking-tighter text-stone-400">SSL Encrypted Transaction</p>
            </div>
         </div>
      </div>
    </div>
  );
}
