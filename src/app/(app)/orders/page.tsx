'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  MoreHorizontal, 
  Loader2, 
  MessageSquare, 
  Trash2, 
  ShieldAlert, 
  ShieldCheck, 
  Smartphone,
  AlertTriangle,
  X,
  CheckCircle2,
  Eye,
  FileText,
  Calendar
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import type { Order, Product, OrderHistoryItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useCollection, useFirestore, useAuth } from '@/firebase';
import { collection, doc, updateDoc, arrayUnion, deleteDoc, deleteField } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { formatINR } from '@/lib/currency';
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function OrdersPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const ordersQuery = useMemo(() => (firestore ? collection(firestore, 'orders') : null), [firestore]);
  const productsQuery = useMemo(() => (firestore ? collection(firestore, 'products') : null), [firestore]);
  
  const { data: orders, loading: ordersLoading } = useCollection<Order>(ordersQuery);
  const { data: products } = useCollection<Product>(productsQuery);

  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [viewingNote, setViewingNote] = useState<Order | null>(null);
  const [statusToUpdate, setStatusToUpdate] = useState<{ id: string, status: Order['deliveryStatus'] } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  
  // Unified Security Operation State
  const [securityOp, setSecurityOp] = useState<{ type: 'order' | 'note', target: Order } | null>(null);
  const [securityStep, setSecurityStep] = useState<'none' | 'warning' | 'verification'>('none');
  
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  const { toast } = useToast();

  const getProductName = (productId: string) => {
    return products?.find(p => p.id === productId)?.name || 'Unknown Product';
  };

  const initRecaptcha = () => {
    if (!auth || recaptchaVerifierRef.current) return;
    try {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: () => {}
      });
    } catch (e) {
      console.error('Recaptcha init failed', e);
    }
  };

  const handleStartSecurityFlow = (target: Order, type: 'order' | 'note') => {
    setSecurityOp({ type, target });
    setSecurityStep('warning');
  };

  const handleContinueToVerification = async () => {
    if (!auth || !securityOp) return;
    setIsVerifying(true);
    
    try {
      initRecaptcha();
      const verifier = recaptchaVerifierRef.current;
      if (!verifier) throw new Error('Recaptcha not initialized');
      
      const result = await signInWithPhoneNumber(auth, '+919830983392', verifier);
      setConfirmationResult(result);
      setSecurityStep('verification');
      toast({ title: 'Verification Sent', description: 'OTP has been sent to +91 98309 83392.' });
    } catch (error: any) {
      console.error(error);
      toast({ 
        variant: 'destructive', 
        title: 'Security Interruption', 
        description: error.message || 'Failed to send verification code. Please try again.' 
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerifyAndExecute = async () => {
    if (!confirmationResult || !securityOp || !firestore) return;
    setIsVerifying(true);

    try {
      await confirmationResult.confirm(otp);
      
      const orderRef = doc(firestore, 'orders', securityOp.target.id);
      
      if (securityOp.type === 'order') {
        await deleteDoc(orderRef);
        toast({ title: 'Order Destroyed', description: `Order ${securityOp.target.id} has been permanently removed.` });
      } else {
        await updateDoc(orderRef, { statusReason: deleteField() });
        toast({ title: 'Note Removed', description: `Status note for ${securityOp.target.id} has been cleared.` });
        if (viewingNote?.id === securityOp.target.id) setViewingNote(null);
        if (viewingOrder?.id === securityOp.target.id) setViewingOrder({ ...viewingOrder, statusReason: undefined });
      }
      
      // Reset flow
      setSecurityStep('none');
      setSecurityOp(null);
      setOtp('');
      setConfirmationResult(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Verification Failed', description: 'The OTP entered is incorrect.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancelSecurity = () => {
    setSecurityStep('none');
    setSecurityOp(null);
    setOtp('');
    setConfirmationResult(null);
  };

  const handleCleanupOrders = async () => {
    if (!orders || orders.length <= 1 || !firestore) return;
    
    setIsCleaningUp(true);
    const ordersToDelete = orders.slice(1);
    
    try {
      const deletePromises = ordersToDelete.map(order => 
        deleteDoc(doc(firestore, 'orders', order.id))
          .catch(async (serverError) => {
             const permissionError = new FirestorePermissionError({
               path: doc(firestore, 'orders', order.id).path,
               operation: 'delete',
             });
             errorEmitter.emit('permission-error', permissionError);
          })
      );

      await Promise.all(deletePromises);
      toast({ title: 'Cleanup Complete', description: `${ordersToDelete.length} orders removed. Topmost record preserved.` });
    } catch (e) {
      console.error('Cleanup failed', e);
    } finally {
      setIsCleaningUp(false);
    }
  };

  const handleUpdateStatus = (orderId: string, status: Order['deliveryStatus'], reason?: string) => {
    if (!firestore) return;
    const orderRef = doc(firestore, 'orders', orderId);
    
    let adminName = 'Admin';
    try {
      const storedRaw = localStorage.getItem('user');
      if (storedRaw && storedRaw.trim()) {
        const parsed = JSON.parse(storedRaw);
        adminName = parsed?.name || 'Admin';
      }
    } catch (e) {}
    
    const historyItem: OrderHistoryItem = {
      status,
      timestamp: new Date().toISOString(),
      adminName: adminName,
    };

    if (reason) {
      historyItem.reason = reason;
    }

    const updateData: any = { 
      deliveryStatus: status,
      history: arrayUnion(historyItem)
    };

    if (reason) {
      updateData.statusReason = reason;
    }

    // Workflow Synchronization Logic for Track My Order mappings
    if (status === 'Product Ready' || status === 'Ready for Dispatch' || status === 'Product Ready for Dispatch') {
      updateData.shippingStatus = 'Ready for Dispatch';
    } else if (status === 'Product Dispatched') {
      updateData.shippingStatus = 'Dispatched';
    } else if (status === 'Product Delivered') {
      updateData.shippingStatus = 'Delivered';
    } else if (status === 'Order On Hold') {
      updateData.shippingStatus = 'On Hold';
    } else if (status === 'Order Rejected') {
      updateData.shippingStatus = 'Cancelled';
    }

    updateDoc(orderRef, updateData)
      .then(() => {
        toast({ title: 'Order Updated', description: `Order ${orderId} is now ${status}.` });
        setStatusToUpdate(null);
        setStatusReason('');
      })
      .catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: orderRef.path,
          operation: 'update',
          requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleActionClick = (orderId: string, status: Order['deliveryStatus']) => {
    if (status === 'Order On Hold' || status === 'Order Rejected') {
      setStatusToUpdate({ id: orderId, status });
    } else {
      handleUpdateStatus(orderId, status);
      // Trigger Shiprocket redirect if "Product Ready for Dispatch" is selected
      if (status === 'Product Ready for Dispatch') {
        window.open('https://www.shiprocket.in/', '_blank');
      }
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    if (status.includes('Rejected')) return 'destructive';
    if (status.includes('Hold')) return 'secondary';
    if (status.includes('Confirmed')) return 'default';
    if (status.includes('New Order')) return 'outline';
    return 'outline';
  };

  if (ordersLoading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;

  return (
    <>
      <div id="recaptcha-container"></div>

      {/* Unified Security Workflow Dialog */}
      <Dialog open={securityStep !== 'none'} onOpenChange={(open) => !open && handleCancelSecurity()}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
          {securityStep === 'warning' ? (
            <>
              <div className="bg-destructive/10 p-8 border-b border-destructive/20">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-headline flex items-center gap-3 text-destructive">
                    <AlertTriangle className="h-8 w-8" />
                    {securityOp?.type === 'order' ? 'Permanent Deletion' : 'Protected Note Removal'}
                  </DialogTitle>
                  <DialogDescription className="text-stone-600 font-medium pt-2 leading-relaxed">
                    {securityOp?.type === 'order' 
                      ? `You are attempting to permanently remove order ${securityOp.target.id}. This record will be destroyed and cannot be recovered.` 
                      : `You are attempting to remove a protected status reason for order ${securityOp?.target.id}. This action requires administrative verification.`}
                  </DialogDescription>
                </DialogHeader>
              </div>
              <div className="p-10 flex gap-4">
                 <Button variant="ghost" onClick={handleCancelSecurity} className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest">Abort</Button>
                 <Button 
                  variant="destructive" 
                  className="flex-2 px-10 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-destructive/20" 
                  onClick={handleContinueToVerification}
                  disabled={isVerifying}
                 >
                   {isVerifying ? <Loader2 className="animate-spin h-4 w-4" /> : 'Continue'}
                 </Button>
              </div>
            </>
          ) : (
            <>
              <div className="bg-stone-900 p-8 border-b border-white/5 text-white">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-headline flex items-center gap-3">
                    <ShieldCheck className="h-8 w-8 text-primary" />
                    Security Verification
                  </DialogTitle>
                  <DialogDescription className="text-stone-400 font-medium pt-2">
                    A verification code has been sent to the authorized administrative line: <strong>+91 98309 83392</strong>.
                  </DialogDescription>
                </DialogHeader>
              </div>
              <div className="p-10 space-y-8">
                 <div className="space-y-4">
                    <Label className="text-[10px] font-black uppercase tracking-[0.3em] text-stone-400 ml-1">Authentication OTP</Label>
                    <div className="relative">
                      <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-300" />
                      <Input 
                        placeholder="000000" 
                        className="h-14 rounded-2xl text-center text-2xl tracking-[0.5em] font-black border-2 border-stone-100 focus:border-primary/40 focus:ring-primary/10" 
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                      />
                    </div>
                 </div>
                 <div className="flex gap-4">
                    <Button variant="ghost" onClick={handleCancelSecurity} className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest">Discard</Button>
                    <Button 
                      disabled={otp.length < 6 || isVerifying}
                      onClick={handleVerifyAndExecute}
                      className="flex-2 px-10 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20" 
                    >
                      {isVerifying ? <Loader2 className="animate-spin h-4 w-4" /> : (securityOp?.type === 'order' ? 'Authorize Deletion' : 'Confirm Removal')}
                    </Button>
                 </div>
              </div>
              <div className="p-4 bg-stone-50 text-center border-t">
                <p className="text-[7px] font-black uppercase tracking-[0.5em] text-stone-300">Certified Artisan Security Protocol</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Mandatory Reason Dialog */}
      <Dialog open={!!statusToUpdate} onOpenChange={(open) => { if (!open) { setStatusToUpdate(null); setStatusReason(''); } }}>
        <DialogContent className="sm:max-w-md rounded-[2rem] border-none shadow-2xl p-0 overflow-hidden">
          {statusToUpdate && (
            <>
              <div className="bg-muted/30 p-8 border-b">
                 <DialogHeader>
                    <DialogTitle className="text-2xl font-headline flex items-center gap-3">
                       <MessageSquare className="h-6 w-6 text-primary" />
                       Reason for {statusToUpdate.status}
                    </DialogTitle>
                    <DialogDescription className="text-stone-500 font-medium">Please provide a mandatory reason for this status change.</DialogDescription>
                 </DialogHeader>
              </div>
              <div className="p-8 space-y-6">
                <div className="space-y-4">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Notes / Reason</Label>
                  <Textarea 
                    placeholder={statusToUpdate.status === 'Order On Hold' ? "Please enter a reason for putting this order on hold." : "Please enter a reason for rejecting this order."} 
                    className="rounded-xl min-h-[120px] border-2 focus:ring-primary/20"
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                  />
                  {!statusReason.trim() && <p className="text-[10px] text-destructive font-black uppercase tracking-widest animate-pulse">Entry Required before save</p>}
                </div>
                <div className="flex gap-4 pt-2">
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest" onClick={() => { setStatusToUpdate(null); setStatusReason(''); }}>Cancel</Button>
                    <Button 
                      disabled={!statusReason.trim()} 
                      onClick={() => statusToUpdate && handleUpdateStatus(statusToUpdate.id, statusToUpdate.status, statusReason)}
                      className="flex-2 px-10 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20"
                    >
                      Confirm & Update
                    </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* View Note Dialog */}
      <Dialog open={!!viewingNote} onOpenChange={(open) => !open && setViewingNote(null)}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] p-0 overflow-hidden border-none shadow-2xl">
          {viewingNote && (
            <>
              <div className="bg-stone-900 text-white p-8">
                <DialogHeader>
                    <div className="flex items-center gap-3 text-primary mb-2">
                        <MessageSquare className="h-6 w-6" />
                        <span className="text-[10px] font-black uppercase tracking-[0.4em]">Internal Logistics Log</span>
                    </div>
                    <DialogTitle className="text-3xl font-headline">Status Note</DialogTitle>
                    <DialogDescription className="text-stone-400">Attached context for {viewingNote.id.replace('ORD', 'INV')}</DialogDescription>
                </DialogHeader>
              </div>
              <div className="p-10 space-y-8">
                <div className="bg-muted/30 p-8 rounded-[2rem] border-2 border-dashed relative">
                    <p className="text-lg text-stone-700 italic leading-relaxed">"{viewingNote.statusReason}"</p>
                    <div className="absolute -bottom-3 right-8">
                        <Badge variant="outline" className={cn("rounded-full border-2", getStatusBadgeVariant(viewingNote.deliveryStatus))}>
                            {viewingNote.deliveryStatus}
                        </Badge>
                    </div>
                </div>
                <div className="flex gap-4 pt-2">
                    <Button variant="ghost" onClick={() => setViewingNote(null)} className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest">Close</Button>
                    <Button 
                      variant="destructive" 
                      className="flex-2 px-8 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-lg"
                      onClick={() => handleStartSecurityFlow(viewingNote, 'note')}
                    >
                        <ShieldAlert className="mr-2 h-4 w-4" /> Secure Remove
                    </Button>
                </div>
              </div>
              <div className="p-4 bg-stone-50 text-center border-t">
                <p className="text-[7px] font-black uppercase tracking-[0.5em] text-stone-300">Protected Administrative Record</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingOrder} onOpenChange={(open) => !open && setViewingOrder(null)}>
        <DialogContent className="sm:max-w-md rounded-[2rem]">
          {viewingOrder && (
            <>
              <DialogHeader><DialogTitle className="text-2xl font-headline">Order Details</DialogTitle></DialogHeader>
              <div className="py-4 space-y-6">
                  <div className="space-y-1">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Customer</h4>
                      <p className="font-bold">{viewingOrder.customerName}</p>
                  </div>
                  <div className="space-y-2">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Artisan Products</h4>
                      <ul className="list-disc list-inside text-sm text-stone-600 space-y-1">
                          {viewingOrder.products.map(p => (<li key={p.productId}>{getProductName(p.productId)} <span className="text-stone-400 font-bold ml-1">x {p.quantity}</span></li>))}
                      </ul>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center"><h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Total Investment</h4><p className="text-lg font-black text-primary tabular-nums">{formatINR(viewingOrder.totalAmount)}</p></div>
                  <div className="flex justify-between items-center"><h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Lifecycle Stage</h4><Badge variant={getStatusBadgeVariant(viewingOrder.deliveryStatus)} className="rounded-full px-3">{viewingOrder.deliveryStatus}</Badge></div>
                  
                  {viewingOrder.statusReason && (
                    <div className="bg-muted p-5 rounded-2xl border-2 border-dashed flex flex-col gap-4">
                        <div className="flex items-start gap-3">
                          <MessageSquare className="h-4 w-4 shrink-0 mt-1 text-primary" />
                          <div className="flex-1">
                              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Status Note</p>
                              <p className="text-sm italic text-stone-700 leading-relaxed">"{viewingOrder.statusReason}"</p>
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="self-end text-[8px] font-black uppercase tracking-widest text-stone-400 hover:text-destructive h-7"
                          onClick={() => handleStartSecurityFlow(viewingOrder, 'note')}
                        >
                          <Trash2 className="h-3 w-3 mr-1.5" /> Remove Note
                        </Button>
                    </div>
                  )}
              </div>
              <DialogFooter><DialogClose asChild><Button type="button" variant="secondary" className="rounded-xl w-full">Close Portal</Button></DialogClose></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    
      <PageHeader 
        title="Orders" 
        actions={
          orders && orders.length > 1 && (
            <Button 
              variant="destructive" 
              onClick={handleCleanupOrders} 
              disabled={isCleaningUp}
              className="rounded-xl h-10 px-6 font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-destructive/10"
            >
              {isCleaningUp ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <ShieldAlert className="h-4 w-4 mr-2" />}
              Artisan Cleanup
            </Button>
          )
        }
      />
      <Card className="rounded-[2rem] overflow-hidden border-none shadow-xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow className="bg-muted/10"><TableHead className="p-6 uppercase text-[10px] font-black tracking-widest">Order Identity</TableHead><TableHead className="p-6 uppercase text-[10px] font-black tracking-widest">Customer</TableHead><TableHead className="p-6 uppercase text-[10px] font-black tracking-widest">Date</TableHead><TableHead className="p-6 uppercase text-[10px] font-black tracking-widest">Total</TableHead><TableHead className="p-6 uppercase text-[10px] font-black tracking-widest">Status</TableHead><TableHead className="p-6 text-right"><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
            <TableBody>
              {orders?.map((order) => (
                <TableRow key={order.id} className="group hover:bg-muted/5 transition-colors">
                  <TableCell className="p-6 font-mono text-xs font-bold text-primary">{order.id}</TableCell>
                  <TableCell className="p-6 font-medium">{order.customerName}</TableCell>
                  <TableCell className="p-6 text-xs text-stone-500">{order.orderDate}</TableCell>
                  <TableCell className="p-6 font-bold">{formatINR(order.totalAmount)}</TableCell>
                  <TableCell className="p-6"><Badge variant={getStatusBadgeVariant(order.deliveryStatus)} className="rounded-full px-3">{order.deliveryStatus}</Badge></TableCell>
                  <TableCell className="p-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0 rounded-xl"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-72 rounded-xl border-2 shadow-2xl">
                        <ScrollArea className="h-[400px]">
                          <DropdownMenuItem onClick={() => setViewingOrder(order)} className="text-green-600 focus:text-green-600 font-bold">1. View Order Details</DropdownMenuItem>
                          {order.statusReason && (
                            <DropdownMenuItem onClick={() => setViewingNote(order)} className="text-orange-500 focus:text-orange-500 font-bold">View Status Note</DropdownMenuItem>
                          )}
                          <Separator className="my-1" />
                          
                          {/* 15 Sequential Status Actions */}
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order Confirmed')} className={cn("transition-all", order.deliveryStatus === 'Order Confirmed' && "bg-primary/10 animate-pulse font-bold")}>2. Order Confirmed</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Sent for Production')} className={cn("transition-all", order.deliveryStatus === 'Sent for Production' && "bg-primary/10 animate-pulse font-bold")}>3. Sent for Production</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Started')} className={cn("transition-all", order.deliveryStatus === 'Production Started' && "bg-primary/10 animate-pulse font-bold")}>4. Production Started</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Ongoing')} className={cn("transition-all", order.deliveryStatus === 'Production Ongoing' && "bg-primary/10 animate-pulse font-bold")}>5. Production Ongoing</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Complete')} className={cn("transition-all", order.deliveryStatus === 'Production Complete' && "bg-primary/10 animate-pulse font-bold")}>6. Production Complete</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Packaging Complete')} className={cn("transition-all", order.deliveryStatus === 'Packaging Complete' && "bg-primary/10 animate-pulse font-bold")}>7. Packaging Complete</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Ready')} className={cn("transition-all", order.deliveryStatus === 'Product Ready' && "bg-primary/10 animate-pulse font-bold")}>8. Product Ready</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Ready for Dispatch')} className={cn("transition-all", order.deliveryStatus === 'Product Ready for Dispatch' && "bg-primary/10 animate-pulse font-bold")}>9. Product Ready for Dispatch</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Dispatched')} className={cn("transition-all", order.deliveryStatus === 'Product Dispatched' && "bg-primary/10 animate-pulse font-bold")}>10. Product Dispatched</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Delivered')} className={cn("transition-all", order.deliveryStatus === 'Product Delivered' && "bg-primary/10 animate-pulse font-bold")}>11. Product Delivered</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Expected Arrival Date')} className={cn("transition-all", order.deliveryStatus === 'Expected Arrival Date' && "bg-primary/10 animate-pulse font-bold")}>12. Expected Arrival Date</DropdownMenuItem>
                          
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order On Hold')} className={cn("text-yellow-600 focus:text-yellow-600 font-bold", order.deliveryStatus === 'Order On Hold' && "bg-yellow-500/10 animate-pulse font-black")}>13. Order On Hold</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order Rejected')} className={cn("text-red-600 focus:text-red-600 font-bold", order.deliveryStatus === 'Order Rejected' && "bg-red-600/10 animate-pulse font-black")}>14. Order Rejected</DropdownMenuItem>
                          
                          <Separator className="my-1" />
                          <DropdownMenuItem onClick={() => handleStartSecurityFlow(order, 'order')} className="text-destructive">
                            <Trash2 className="h-4 w-4" /> 15. Delete Order
                          </DropdownMenuItem>
                        </ScrollArea>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {orders && orders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-64 text-center text-muted-foreground italic">
                     <div className="flex flex-col items-center gap-2 opacity-30">
                        <FileText className="h-10 w-10" />
                        <p className="font-headline text-lg">The order log is silent.</p>
                     </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}