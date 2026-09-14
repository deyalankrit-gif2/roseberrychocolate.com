
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  Loader2, 
  CreditCard, 
  Lock, 
  Sparkles, 
  MapPin, 
  ShieldCheck, 
  Phone, 
  Info, 
  Globe, 
  ChevronDown,
  Banknote,
  Landmark,
  Shield
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import Image from 'next/image';
import { useFirestore, useDoc } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { formatINR } from '@/lib/currency';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

// --- Artisan Payment Logos (Inline SVGs) ---

const UPILogo = () => (
  <svg viewBox="0 0 40 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-auto">
    <path d="M4.6 2.5L2.2 13.5H4.8L7.2 2.5H4.6Z" fill="#097939"/>
    <path d="M12.4 2.5L10.8 10.2L9.2 2.5H6.5L9.1 13.5H12.5L15.1 2.5H12.4Z" fill="#666666"/>
    <path d="M18.5 2.5L16.1 13.5H18.7L21.1 2.5H18.5Z" fill="#00a3e0"/>
    <path d="M37.5 13.5L34.5 10.5L31.5 13.5H37.5Z" fill="#666666"/>
  </svg>
);

const GPayLogo = () => (
  <svg viewBox="0 0 40 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-4 w-auto">
    <path d="M12.5 1.5h-11v13h11v-13z" fill="#fff"/>
    <path d="M6.5 10.5c0-.7-.1-1.4-.2-2h-3.3v1h1.9c-.1.6-.5 1.2-1.1 1.6v.7h1.7c1-.9 1-1.3 1-1.3z" fill="#4285F4"/>
    <path d="M3.5 13.5c1.4 0 2.5-.5 3.4-1.3l-1.7-.7c-.5.3-1.1.5-1.7.5-1.3 0-2.4-.9-2.8-2.1H.5v.7c.9 1.9 2.5 2.9 3 2.9z" fill="#34A853"/>
    <path d="M.7 9.9c-.1-.3-.2-.7-.2-1s.1-.7.2-1V7.2H.5v.7c-.4.8-.4 1.3-.4 2.1s0 1.3.4 2.1h.2z" fill="#FBBC05"/>
    <path d="M3.5 1.5c2 0 3.3.9 3.3.9L8.2.1c-.8-.8-2.3-1.6-4.7-1.6-2 0-3.8.8-4.7 2.5l.2.1C1.1 2.4 2.1 1.5 3.5 1.5z" fill="#EA4335"/>
  </svg>
);

const VisaLogo = () => (
  <svg viewBox="0 0 40 12" className="h-2.5 w-auto" fill="#1A1F71" xmlns="http://www.w3.org/2000/svg">
    <path d="M15.4 0.2l-2.4 11.6h2.9l2.4-11.6h-2.9zm10.7 0.2c-0.6-0.2-1.6-0.4-2.8-0.4-3.1 0-5.3 1.6-5.3 4 0 1.7 1.6 2.7 2.7 3.3 1.2 0.6 1.6 1 1.6 1.5 0 0.8-1 1.2-1.9 1.2-1.3 0-2-0.2-3.1-0.6l-0.4-0.2-0.4 2.8c0.8 0.4 2.3 0.7 3.8 0.7 3.3 0 5.4-1.6 5.4-4.1 0-1.4-0.8-2.4-2.7-3.3-1.1-0.6-1.8-1-1.8-1.6 0-0.6 0.6-1.1 1.8-1.1 1 0 1.8 0.2 2.4 0.4l0.3 0.1 0.4-2.7zm8.3 7.8l1.4-3.9 0.8 3.9h-2.2zm5.4-8h-2.2c-0.7 0-1.2 0.2-1.5 0.9l-5.2 12.5h3.1l0.6-1.7h3.8l0.4 1.7h2.7l-2.3-13.4h0.6-0.6zm-26.6 0l-3.1 8.5-0.3-1.6c-0.5-1.7-2.1-3.6-3.9-4.5l2.5 9.1h3.1l4.6-11.5h-2.9z" />
  </svg>
);

const checkoutSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  phone: z.string().min(10, 'Valid mobile number required'),
  email: z.string().email('Valid email is required'),
  address: z.string().min(5, 'Complete shipping address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  zip: z.string().min(6, 'Valid pincode required'),
  paymentMethod: z.enum(['online', 'cod']).default('online'),
});

const INDIAN_STATES = [
  "West Bengal", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
].sort();

const LogoBox = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-white border border-stone-100 rounded-lg px-2 py-1 flex items-center justify-center min-w-[50px] h-8 shadow-sm">
    {children}
  </div>
);

export default function CheckoutPage() {
  const [cart, setCart] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      state: 'West Bengal',
      zip: '',
      paymentMethod: 'online',
    },
  });

  const selectedState = form.watch('state');

  // Fetch Business/Seller State from settings
  const footerSettingsRef = useMemo(() => (firestore ? doc(firestore, 'settings', 'footer') : null), [firestore]);
  const { data: footerSettings } = useDoc<any>(footerSettingsRef as any);
  
  const sellerState = useMemo(() => footerSettings?.address?.state || "West Bengal", [footerSettings]);

  const normalizeState = (s: string) => (s || '').toLowerCase().split(',')[0].replace(/[^a-z0-9]/g, '').trim();

  const isIntraState = useMemo(() => {
    return normalizeState(selectedState) === normalizeState(sellerState);
  }, [selectedState, sellerState]);

  useEffect(() => {
    setIsClient(true);
    const savedRaw = localStorage.getItem('roseberry-cart');
    if (savedRaw && savedRaw.trim()) {
      try {
        const parsed = JSON.parse(savedRaw);
        if (Array.isArray(parsed)) setCart(parsed);
      } catch (e) {
        console.error('Checkout cart parse error:', e);
        setCart([]);
      }
    }
  }, []);

  const totals = useMemo(() => {
    const originalAmount = cart.reduce((acc, item) => acc + (Number(item.price || 0) * item.quantity), 0);
    
    let discountedSubtotal = 0;
    const gstMap: Record<number, number> = {};

    cart.forEach(item => {
      const discount = Number(item.discountPercent || 0);
      const price = Number(item.price || 0);
      const effectivePrice = discount > 0 ? price * (1 - discount / 100) : price;
      const itemTotal = effectivePrice * item.quantity;
      discountedSubtotal += itemTotal;

      const rate = Number(item.gstRate || 18);
      // Price is inclusive of GST: BaseValue = Total / (1 + Rate/100)
      const baseValue = itemTotal / (1 + rate / 100);
      const gstAmount = itemTotal - baseValue;
      
      gstMap[rate] = (gstMap[rate] || 0) + gstAmount;
    });

    const totalSavings = originalAmount - discountedSubtotal;
    
    const totalShipping = cart.reduce((acc, item) => {
      if (item.shippingMode === 'DistanceBased') return acc;
      return acc + (Number(item.shippingCost || 0) * item.quantity);
    }, 0);

    const hasDistanceBased = cart.some(item => item.shippingMode === 'DistanceBased');
    const totalAmount = discountedSubtotal + totalShipping;
    
    const totalGst = Object.values(gstMap).reduce((a, b) => a + b, 0);
    const baseAmount = discountedSubtotal - totalGst;

    const gstBreakdown = Object.entries(gstMap).map(([rate, amount]) => ({
      rate: Number(rate),
      amount: amount
    })).sort((a, b) => b.rate - a.rate);

    return {
      originalAmount,
      discountedSubtotal,
      totalAmount,
      totalSavings,
      totalShipping,
      baseAmount,
      totalGst,
      hasDistanceBased,
      gstBreakdown
    };
  }, [cart]);

  if (!isClient) return null;

  async function onSubmit(values: z.infer<typeof checkoutSchema>) {
    if (cart.length === 0) {
      toast({ variant: 'destructive', title: 'Basket Empty', description: 'Please add items before checkout.' });
      return;
    }
    
    if (!firestore || isLoading) return;

    setIsLoading(true);
    
    const orderId = `ORD-WEB-${Date.now().toString().slice(-4)}`;
    const isActuallyIntraState = normalizeState(values.state) === normalizeState(sellerState);

    // Precise GST Split calculation for storage
    const cgstTotal = isActuallyIntraState ? parseFloat((totals.totalGst / 2).toFixed(2)) : 0;
    const sgstTotal = isActuallyIntraState ? parseFloat((totals.totalGst - cgstTotal).toFixed(2)) : 0;
    const igstTotal = isActuallyIntraState ? 0 : totals.totalGst;

    const newOrder = {
      id: orderId,
      customerId: `WEB-${values.email.split('@')[0].toUpperCase()}`,
      customerName: values.name,
      customerPhone: values.phone,
      orderDate: new Date().toISOString().split('T')[0],
      totalAmount: totals.totalAmount,
      taxableAmount: totals.baseAmount,
      shippingAmount: totals.totalShipping,
      totalGstAmount: totals.totalGst,
      cgstAmount: cgstTotal,
      sgstAmount: sgstTotal,
      igstAmount: igstTotal,
      taxType: isActuallyIntraState ? 'INTRA' : 'INTER',
      sellerState: sellerState,
      customerState: values.state,
      hasDistanceBasedShipping: totals.hasDistanceBased,
      paymentMethod: values.paymentMethod,
      products: cart.map(item => ({ 
        productId: item.id, 
        quantity: item.quantity,
        appliedGstRate: item.gstRate || 18,
        appliedHsn: item.hsnCode || '1806'
      })),
      paymentStatus: values.paymentMethod === 'cod' ? 'Pending' : 'Paid',
      deliveryStatus: 'New Order',
      history: [{
        status: 'New Order',
        timestamp: new Date().toISOString(),
        adminName: 'System',
      }]
    };

    const orderRef = doc(firestore, 'orders', orderId);

    setDoc(orderRef, newOrder)
      .then(async () => {
        for (const item of cart) {
          const invQuery = query(
            collection(firestore, 'inventory'),
            where('category', '==', 'Finished Products'),
            where('name', '==', item.name)
          );
          
          try {
            const snapshot = await getDocs(invQuery);
            if (!snapshot.empty) {
              const invDoc = snapshot.docs[0];
              const currentStock = invDoc.data().stockLevel || 0;
              const newStock = Math.max(0, currentStock - item.quantity);
              
              let newStatus = 'In Stock';
              if (newStock === 0) newStatus = 'Out of Stock';
              else if (newStock <= 10) newStatus = 'Low Stock';

              updateDoc(invDoc.ref, { 
                stockLevel: newStock,
                status: newStatus
              });

              if (newStatus === 'Out of Stock') {
                const productRef = doc(firestore, 'products', item.id);
                updateDoc(productRef, { availabilityStatus: 'Out of Stock' });
              }
            }
          } catch (e) {
            console.error('Inventory sync error:', e);
          }
        }

        localStorage.removeItem('roseberry-cart');
        window.dispatchEvent(new Event('cart-updated'));
        setIsLoading(false);
        router.push('/shop/success');
      })
      .catch(async (error) => {
        setIsLoading(false);
        const permissionError = new FirestorePermissionError({
          path: orderRef.path,
          operation: 'create',
          requestResourceData: newOrder,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  }

  return (
    <div className="max-w-6xl mx-auto space-y-12 animate-in fade-in duration-1000">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-stone-200 pb-10">
        <div className="space-y-2">
            <h1 className="text-5xl font-bold font-headline text-stone-900 tracking-tight leading-tight">Checkout</h1>
            <p className="text-stone-400 font-light text-lg">Finalize your indulgence with our secure, artisanal service.</p>
        </div>
        <div className="flex items-center gap-4 bg-stone-100 px-6 py-3 rounded-full border border-stone-200 shadow-inner">
            <Lock className="h-4 w-4 text-primary" />
            <span className="text-[10px] text-stone-600 font-black uppercase tracking-[0.2em]">AES-256 Encrypted</span>
        </div>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-16 xl:gap-24">
          <div className="lg:col-span-7 space-y-12">
            <div className="space-y-8">
              <h2 className="text-2xl font-bold font-headline flex items-center gap-4 text-stone-800">
                <span className="bg-stone-900 text-white h-10 w-10 rounded-2xl flex items-center justify-center text-sm font-sans shadow-lg shadow-stone-900/20">01</span>
                Destination Details
              </h2>
              <Card className="border-stone-100 shadow-xl rounded-[2rem] bg-white overflow-hidden">
                <CardContent className="p-10 space-y-6">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Recipient Full Name</FormLabel>
                      <FormControl><Input placeholder="E.g., Priya Kumar" className="rounded-xl h-12 focus:ring-primary/20" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="phone" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Mobile Number</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-300" />
                          <Input placeholder="E.g., +91 9876543210" className="pl-10 rounded-xl h-12 focus:ring-primary/20" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Confirmation Email</FormLabel>
                      <FormControl><Input type="email" placeholder="priya@luxury.com" className="rounded-xl h-12 focus:ring-primary/20" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Delivery Address</FormLabel>
                        <MapPin className="h-3 w-3 text-stone-200" />
                      </div>
                      <FormControl><Textarea placeholder="Residence Name, Street, Landmark" className="rounded-xl min-h-[120px] focus:ring-primary/20 resize-none" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <FormField control={form.control} name="city" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">City</FormLabel>
                        <FormControl><Input placeholder="Bengaluru" className="rounded-xl h-12 focus:ring-primary/20" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="state" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">State</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 rounded-xl focus:ring-primary/20">
                              <SelectValue placeholder="Select State" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {INDIAN_STATES.map(state => <SelectItem key={state} value={state}>{state}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                     <FormField control={form.control} name="zip" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Pincode</FormLabel>
                        <FormControl><Input placeholder="560001" className="rounded-xl h-12 focus:ring-primary/20" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-8">
              <h2 className="text-2xl font-bold font-headline flex items-center gap-4 text-stone-800">
                <span className="bg-stone-900 text-white h-10 w-10 rounded-2xl flex items-center justify-center text-sm font-sans shadow-lg shadow-stone-900/20">02</span>
                Payment Instrument
              </h2>
              
              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem className="space-y-6">
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="space-y-6"
                      >
                        {/* Secure Online Payment Card */}
                        <div 
                          className={cn(
                            "rounded-[2.5rem] border-2 transition-all duration-300 p-8 md:p-10 cursor-pointer shadow-sm group",
                            field.value === 'online' ? "bg-stone-50/50 border-primary shadow-xl" : "bg-white border-stone-100"
                          )}
                          onClick={() => field.onChange('online')}
                        >
                          <div className="flex items-start gap-6">
                            <div className="pt-1.5">
                              <RadioGroupItem value="online" id="online" />
                            </div>
                            <div className="flex-1 space-y-1.5">
                              <div className="flex items-center gap-3">
                                <ShieldCheck className={cn("h-7 w-7 transition-colors", field.value === 'online' ? "text-primary" : "text-stone-300")} />
                                <Label htmlFor="online" className="text-2xl font-bold font-headline text-stone-900 cursor-pointer leading-none">Secure Online Payment</Label>
                              </div>
                              <p className="text-sm text-stone-500 font-light italic">Your payment is 100% secure and encrypted.</p>
                              
                              <div className="flex flex-wrap gap-2 pt-4">
                                <LogoBox><UPILogo /></LogoBox>
                                <LogoBox><GPayLogo /></LogoBox>
                                <LogoBox><VisaLogo /></LogoBox>
                                <div className="bg-white border border-stone-100 rounded-lg px-2 py-1 flex items-center justify-center min-w-[50px] h-8 shadow-sm">
                                  <span className="text-[10px] font-black text-stone-900">PhonePe</span>
                                </div>
                                <div className="bg-white border border-stone-100 rounded-lg px-2 py-1 flex items-center justify-center min-w-[50px] h-8 shadow-sm">
                                  <span className="text-[10px] font-black text-[#00baf2]">Paytm</span>
                                </div>
                              </div>
                              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-400 mt-4">UPI  |  Credit & Debit Cards  |  Net Banking  |  Wallets  |  and more</p>
                            </div>
                          </div>
                        </div>

                        {/* Cash on Delivery Card */}
                        <div 
                          className={cn(
                            "rounded-[2.5rem] border-2 transition-all duration-300 p-8 md:p-10 cursor-pointer shadow-sm group",
                            field.value === 'cod' ? "bg-stone-50/50 border-primary shadow-xl" : "bg-white border-stone-100"
                          )}
                          onClick={() => field.onChange('cod')}
                        >
                          <div className="flex items-start gap-6">
                            <div className="pt-1.5">
                              <RadioGroupItem value="cod" id="cod" />
                            </div>
                            <div className="flex-1 space-y-1.5">
                              <div className="flex items-center gap-3">
                                <Banknote className={cn("h-7 w-7 transition-colors", field.value === 'cod' ? "text-primary" : "text-stone-300")} />
                                <Label htmlFor="cod" className="text-2xl font-bold font-headline text-stone-900 cursor-pointer leading-none">Cash on Delivery (COD)</Label>
                              </div>
                              <p className="text-sm text-stone-500 font-light italic">Pay in cash at the time of delivery.</p>
                            </div>
                          </div>
                        </div>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-8">
             <Card className="bg-stone-900 text-stone-50 border-none shadow-[0_40px_80px_-20px_rgba(28,25,23,0.5)] rounded-[2.5rem] sticky top-28 overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -mr-32 -mt-32"></div>
               <CardHeader className="p-10 pb-4 relative z-10">
                 <CardTitle className="font-headline text-stone-100 text-3xl">Final Review</CardTitle>
                 <p className="text-stone-500 text-xs font-bold uppercase tracking-widest mt-2 flex items-center gap-2">
                   <Sparkles className="h-3 w-3 text-primary" /> Artisanal Packaging Included
                 </p>
               </CardHeader>
               <CardContent className="p-10 pt-4 space-y-8 relative z-10">
                  <div className="max-h-[250px] overflow-y-auto space-y-5 pr-4 scrollbar-thin scrollbar-thumb-white/10">
                    {cart.map((item) => {
                      const effectiveItemPrice = (Number(item.discountPercent) || 0) > 0 ? Number(item.price) * (1 - Number(item.discountPercent) / 100) : Number(item.price);
                      return (
                        <div key={item.id} className="flex justify-between items-center group">
                          <div className="flex items-center gap-4">
                              <div className="h-12 w-12 relative rounded-xl overflow-hidden flex-shrink-0 bg-white/5 border border-white/10 group-hover:border-primary/50 transition-colors">
                                  <Image src={item.imageUrls?.[0] || 'https://picsum.photos/seed/default/400/300'} alt="" fill className="object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="space-y-0.5">
                                  <p className="text-sm font-bold text-stone-200 group-hover:text-primary transition-colors">{item.name}</p>
                                  <p className="text-[9px] text-stone-500 font-bold uppercase tracking-tighter">Qty: {item.quantity}</p>
                              </div>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="font-bold text-stone-100 tabular-nums">{formatINR(effectiveItemPrice * item.quantity)}</span>
                            <span className="text-[7px] text-stone-500 font-bold uppercase">HSN: {item.hsnCode || '1806'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <Separator className="bg-white/5" />
                  <div className="space-y-3">
                    <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>Order Total (MRP)</span>
                        <span className="text-stone-300 tabular-nums">{formatINR(totals.originalAmount)}</span>
                    </div>
                    {totals.totalSavings > 0 && (
                      <div className="flex justify-between text-rose-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>Total Discount</span>
                        <span className="tabular-nums">-{formatINR(totals.totalSavings)}</span>
                      </div>
                    )}
                    <div className="pt-2 flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>Base Amount (Tax Excl)</span>
                        <span className="text-stone-300 tabular-nums">{formatINR(totals.baseAmount)}</span>
                    </div>
                    
                    {/* Multi-rate Dynamic GST Groups */}
                    {totals.gstBreakdown.map((group) => (
                      <div key={group.rate} className="space-y-2">
                        {isIntraState ? (
                          <>
                            <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                                <span>CGST ({group.rate / 2}%)</span>
                                <span className="text-stone-300 tabular-nums">{formatINR(group.amount / 2)}</span>
                            </div>
                            <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                                <span>SGST ({group.rate / 2}%)</span>
                                <span className="text-stone-300 tabular-nums">{formatINR(group.amount / 2)}</span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                              <span>IGST ({group.rate}%)</span>
                              <span className="text-stone-300 tabular-nums">{formatINR(group.amount)}</span>
                          </div>
                        )}
                      </div>
                    ))}

                    <div className="pt-2 flex flex-col space-y-2">
                        <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                            <span>SHIPPING COST</span>
                            {totals.totalShipping > 0 ? (
                              <span className="text-stone-300 tabular-nums">{formatINR(totals.totalShipping)}</span>
                            ) : (
                              <span className={cn(
                                "font-black uppercase text-[10px] tracking-widest px-2 py-0.5 rounded-full",
                                totals.hasDistanceBased ? "bg-primary/20 text-primary" : "text-primary"
                              )}>
                                {totals.hasDistanceBased ? 'SEPARATE' : 'FREE'}
                              </span>
                            )}
                        </div>
                        {totals.hasDistanceBased && (
                          <p className="text-[10px] text-primary/80 font-medium italic leading-relaxed animate-in fade-in slide-in-from-top-1">
                            Shipping cost will depend on distance, weight and quantity. Which will have to be paid separately by the customer.
                          </p>
                        )}
                    </div>
                  </div>
                  <Separator className="bg-white/5" />
                  <div className="flex justify-between items-baseline pt-2">
                    <span className="text-stone-400 font-headline text-xl italic">Total Payable</span>
                    <span className="text-5xl font-bold text-primary tracking-tighter tabular-nums">{formatINR(totals.totalAmount)}</span>
                  </div>
                  <Button type="submit" disabled={isLoading || cart.length === 0} className="w-full h-24 text-2xl font-bold shadow-2xl shadow-primary/40 rounded-2xl mt-10 bg-primary hover:bg-primary/90 text-stone-950 transition-all hover:scale-[1.02] active:scale-[0.98]">
                    {isLoading ? (
                        <div className="flex items-center gap-4">
                            <Loader2 className="animate-spin h-7 w-7" />
                            <span className="tracking-tight italic font-headline">Processing Indulgence...</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-4">
                            <ShieldCheck className="h-7 w-7" />
                            <span>Complete Purchase</span>
                        </div>
                    )}
                  </Button>
               </CardContent>
             </Card>
          </div>
        </form>
      </Form>
    </div>
  );
}
