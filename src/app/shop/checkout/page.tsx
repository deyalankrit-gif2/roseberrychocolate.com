'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CreditCard, Lock, Sparkles, MapPin, ShieldCheck, Phone, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';
import Image from 'next/image';
import { useFirestore } from '@/firebase';
import { collection, doc, setDoc, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { formatINR } from '@/lib/currency';
import { cn } from '@/lib/utils';

const checkoutSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  phone: z.string().min(10, 'Valid mobile number required'),
  email: z.string().email('Valid email is required'),
  address: z.string().min(5, 'Complete shipping address is required'),
  city: z.string().min(2, 'City is required'),
  zip: z.string().min(6, 'Valid pincode required'),
  cardNumber: z.string().min(16, 'Card number must be 16 digits').max(16),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Expiry must be MM/YY'),
  cvv: z.string().min(3, 'Required').max(3),
});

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
      zip: '',
      cardNumber: '',
      expiry: '',
      cvv: '',
    },
  });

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
    
    const discountedSubtotal = cart.reduce((acc, item) => {
      const discount = Number(item.discountPercent || 0);
      const price = Number(item.price || 0);
      const effectivePrice = discount > 0 ? price * (1 - discount / 100) : price;
      return acc + (effectivePrice * item.quantity);
    }, 0);

    const totalSavings = originalAmount - discountedSubtotal;
    
    const totalShipping = cart.reduce((acc, item) => {
      if (item.shippingMode === 'DistanceBased') return acc;
      return acc + (Number(item.shippingCost || 0) * item.quantity);
    }, 0);

    const hasDistanceBased = cart.some(item => item.shippingMode === 'DistanceBased');
    const totalAmount = discountedSubtotal + totalShipping;
    
    // Assuming price is inclusive of 18% GST
    const baseAmount = totalAmount / 1.18;
    const totalGst = totalAmount - baseAmount;
    const cgst = totalGst / 2;
    const sgst = totalGst / 2;

    return {
      originalAmount,
      discountedSubtotal,
      totalAmount,
      totalSavings,
      totalShipping,
      baseAmount,
      cgst,
      sgst,
      totalGst,
      hasDistanceBased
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
    const newOrder = {
      id: orderId,
      customerId: `WEB-${values.email.split('@')[0].toUpperCase()}`,
      customerName: values.name,
      customerPhone: values.phone,
      orderDate: new Date().toISOString().split('T')[0],
      totalAmount: totals.totalAmount,
      shippingAmount: totals.totalShipping,
      hasDistanceBasedShipping: totals.hasDistanceBased,
      products: cart.map(item => ({ productId: item.id, quantity: item.quantity })),
      paymentStatus: 'Paid',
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
                <span className="bg-primary text-white h-10 w-10 rounded-2xl flex items-center justify-center text-sm font-sans shadow-lg shadow-primary/20">01</span>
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
                  <div className="grid grid-cols-2 gap-6">
                     <FormField control={form.control} name="city" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">City</FormLabel>
                        <FormControl><Input placeholder="Bengaluru" className="rounded-xl h-12 focus:ring-primary/20" {...field} /></FormControl>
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
              <Card className="border-stone-100 shadow-xl rounded-[2rem] bg-white overflow-hidden">
                <div className="bg-stone-50 p-6 border-b border-stone-100 flex justify-between items-center">
                    <div className="flex items-center gap-3 text-sm font-bold text-stone-700">
                        <CreditCard className="h-5 w-5 text-stone-400" /> Card Payment
                    </div>
                    <div className="flex gap-2 opacity-30 grayscale hover:grayscale-0 transition-all duration-500 cursor-default">
                        <div className="bg-blue-600 text-[7px] text-white font-black p-1.5 rounded uppercase tracking-tighter">VISA</div>
                        <div className="bg-orange-600 text-[7px] text-white font-black p-1.5 rounded uppercase tracking-tighter">MASTER</div>
                    </div>
                </div>
                <CardContent className="p-10 space-y-6">
                   <FormField control={form.control} name="cardNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Card Number</FormLabel>
                      <FormControl><Input placeholder="•••• •••• •••• ••••" className="rounded-xl h-12 text-center tracking-[0.4em] font-mono text-lg focus:ring-primary/20" maxLength={16} {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-6">
                     <FormField control={form.control} name="expiry" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Expiry Date</FormLabel>
                        <FormControl><Input placeholder="MM / YY" className="rounded-xl h-12 text-center focus:ring-primary/20" maxLength={5} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                     <FormField control={form.control} name="cvv" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-stone-400 uppercase text-[9px] tracking-[0.3em] font-black">Security Code</FormLabel>
                        <FormControl><Input type="password" placeholder="•••" className="rounded-xl h-12 text-center focus:ring-primary/20" maxLength={3} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </CardContent>
              </Card>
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
                            {(Number(item.discountPercent) || 0) > 0 && <span className="text-[8px] font-black text-rose-500 uppercase tracking-widest">{item.discountPercent}% PROMO applied</span>}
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
                    <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>CGST (9%)</span>
                        <span className="text-stone-300 tabular-nums">{formatINR(totals.cgst)}</span>
                    </div>
                    <div className="flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>SGST (9%)</span>
                        <span className="text-stone-300 tabular-nums">{formatINR(totals.sgst)}</span>
                    </div>
                    <div className="pt-2 flex justify-between text-stone-500 text-[10px] font-black uppercase tracking-[0.2em]">
                        <span>Artisan Shipping</span>
                        {totals.totalShipping > 0 ? (
                          <span className="text-stone-300 tabular-nums">{formatINR(totals.totalShipping)}</span>
                        ) : (
                          <span className={cn(
                            "font-black uppercase text-[10px] tracking-widest px-2 py-0.5 rounded-full",
                            totals.hasDistanceBased ? "bg-primary/20 text-primary" : "text-primary"
                          )}>
                            {totals.hasDistanceBased ? 'Separate' : 'FREE'}
                          </span>
                        )}
                    </div>
                    {totals.hasDistanceBased && (
                      <div className="bg-white/5 border border-white/10 p-3 rounded-xl flex gap-2 animate-in fade-in slide-in-from-top-2">
                        <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        <p className="text-[10px] font-bold text-stone-400 italic leading-tight">
                          Shipping cost will depend on distance, weight and quantity. Which will have to be paid separately by the customer.
                        </p>
                      </div>
                    )}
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
                  <div className="flex flex-col items-center gap-6 text-center pt-8">
                    <p className="text-[10px] text-stone-500 text-center uppercase tracking-[0.3em] font-bold leading-relaxed max-w-[280px]">
                        By completing this purchase, you agree to our terms of artisan craftsmanship & luxury service.
                    </p>
                    <div className="flex items-center gap-3 opacity-20 hover:opacity-50 transition-opacity">
                      <ShieldCheck className="h-4 w-4 text-white" />
                      <span className="text-[8px] font-black tracking-widest text-white uppercase">PCI-DSS Compliant Infrastructure</span>
                    </div>
                  </div>
               </CardContent>
             </Card>
          </div>
        </form>
      </Form>
    </div>
  );
}
