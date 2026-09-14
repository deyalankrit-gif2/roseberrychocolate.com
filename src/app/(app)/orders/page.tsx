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
  CheckCircle2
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
import { collection, doc, updateDoc, arrayUnion, deleteDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { formatINR } from '@/lib/currency';
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';

export default function OrdersPage() {
  const firestore = useFirestore();
  const auth = useAuth();
  const ordersQuery = useMemo(() => (firestore ? collection(firestore, 'orders') : null), [firestore]);
  const productsQuery = useMemo(() => (firestore ? collection(firestore, 'products') : null), [firestore]);
  
  const { data: orders, loading: ordersLoading } = useCollection<Order>(ordersQuery);
  const { data: products } = useCollection<Product>(productsQuery);

  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [statusToUpdate, setStatusToUpdate] = useState<{ id: string, status: Order['deliveryStatus'] } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  
  // Deletion Security State
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);
  const [deleteStep, setDeleteStep] = useState<'none' | 'warning' | 'verification'>('none');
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

  const handleStartDeleteFlow = (order: Order) => {
    setOrderToDelete(order);
    setDeleteStep('warning');
  };

  const handleContinueToVerification = async () => {
    if (!auth) return;
    setIsVerifying(true);
    
    try {
      initRecaptcha();
      const verifier = recaptchaVerifierRef.current;
      if (!verifier) throw new Error('Recaptcha not initialized');
      
      const result = await signInWithPhoneNumber(auth, '+919830983392', verifier);
      setConfirmationResult(result);
      setDeleteStep('verification');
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

  const handleVerifyAndDestroy = async () => {
    if (!confirmationResult || !orderToDelete) return;
    setIsVerifying(true);

    try {
      await confirmationResult.confirm(otp);
      
      // Perform actual deletion
      if (!firestore) return;
      const orderRef = doc(firestore, 'orders', orderToDelete.id);
      
      await deleteDoc(orderRef);
      toast({ title: 'Order Destroyed', description: `Order ${orderToDelete.id} has been permanently removed.` });
      
      // Reset flow
      setDeleteStep('none');
      setOrderToDelete(null);
      setOtp('');
      setConfirmationResult(null);
    } catch (error) {
      toast({ variant: 'destructive', title: 'Verification Failed', description: 'The OTP entered is incorrect.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancelDelete = () => {
    setDeleteStep('none');
    setOrderToDelete(null);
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

    // Workflow Synchronization Logic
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
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'Order Rejected': return 'destructive';
      case 'Order On Hold': return 'secondary';
      case 'Order Confirmed': return 'default';
      case 'New Order': return 'outline';
      default: return 'outline';
    }
  };

  if (ordersLoading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin" /></div>;

  return (
    <>
      <div id="recaptcha-container"></div>

      {/* Security Deletion Workflow */}
      <Dialog open={deleteStep !== 'none'} onOpenChange={(open) => !open && handleCancelDelete()}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden">
          {deleteStep === 'warning' ? (
            <>
              <div className="bg-destructive/10 p-8 border-b border-destructive/20">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-headline flex items-center gap-3 text-destructive">
                    <AlertTriangle className="h-8 w-8" />
                    Permanent Deletion
                  </DialogTitle>
                  <DialogDescription className="text-stone-600 font-medium pt-2">
                    You are attempting to permanently remove order <strong className="text-stone-900">{orderToDelete?.id}</strong>. This record will be destroyed and cannot be recovered.
                  </DialogDescription>
                </DialogHeader>
              </div>
              <div className="p-10 flex gap-4">
                 <Button variant="ghost" onClick={handleCancelDelete} className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest">Abort</Button>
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
                    <Button variant="ghost" onClick={handleCancelDelete} className="flex-1 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest">Discard</Button>
                    <Button 
                      disabled={otp.length < 6 || isVerifying}
                      onClick={handleVerifyAndDestroy}
                      className="flex-2 px-10 h-12 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-xl shadow-primary/20" 
                    >
                      {isVerifying ? <Loader2 className="animate-spin h-4 w-4" /> : 'Authorize Deletion'}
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
          <div className="bg-muted/30 p-8 border-b">
             <DialogHeader>
                <DialogTitle className="text-2xl font-headline flex items-center gap-3">
                   <MessageSquare className="h-6 w-6 text-primary" />
                   Reason for {statusToUpdate?.status}
                </DialogTitle>
                <DialogDescription className="text-stone-500 font-medium">Please provide a mandatory reason for this status change.</DialogDescription>
             </DialogHeader>
          </div>
          <div className="p-8 space-y-6">
            <div className="space-y-4">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Notes / Reason</Label>
              <Textarea 
                placeholder={statusToUpdate?.status === 'Order On Hold' ? "Please enter a reason for putting this order on hold." : "Please enter a reason for rejecting this order."} 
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
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingOrder} onOpenChange={(open) => !open && setViewingOrder(null)}>
        {viewingOrder && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader><DialogTitle>Order Details</DialogTitle></DialogHeader>
            <div className="py-4 space-y-4">
                <div><h4 className="font-semibold">Customer</h4><p className="text-muted-foreground">{viewingOrder.customerName}</p></div>
                <div><h4 className="font-semibold">Products</h4>
                    <ul className="list-disc list-inside text-muted-foreground">
                        {viewingOrder.products.map(p => (<li key={p.productId}>{getProductName(p.productId)} x {p.quantity}</li>))}
                    </ul>
                </div>
                <Separator />
                <div className="flex justify-between items-center"><h4 className="font-semibold">Total Amount</h4><p className="font-semibold">{formatINR(viewingOrder.totalAmount)}</p></div>
                <div className="flex justify-between items-center"><h4 className="font-semibold">Current Workflow Status</h4><Badge variant={getStatusBadgeVariant(viewingOrder.deliveryStatus)}>{viewingOrder.deliveryStatus}</Badge></div>
                
                {viewingOrder.statusReason && (
                   <div className="bg-muted p-3 rounded-lg flex gap-3">
                      <MessageSquare className="h-4 w-4 shrink-0 mt-1 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Status Reason</p>
                        <p className="text-sm italic">{viewingOrder.statusReason}</p>
                      </div>
                   </div>
                )}
            </div>
            <DialogFooter><DialogClose asChild><Button type="button" variant="secondary">Close</Button></DialogClose></DialogFooter>
          </DialogContent>
        )}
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
      <Card>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Order ID</TableHead><TableHead>Customer</TableHead><TableHead>Date</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
            <TableBody>
              {orders?.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>{order.orderDate}</TableCell>
                  <TableCell>{formatINR(order.totalAmount)}</TableCell>
                  <TableCell><Badge variant={getStatusBadgeVariant(order.deliveryStatus)}>{order.deliveryStatus}</Badge></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 max-h-[350px] overflow-y-auto custom-scrollbar">
                        <DropdownMenuItem onClick={() => setViewingOrder(order)} className="text-green-600 focus:text-green-600 font-bold">1. View Order Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order Confirmed')}>2. Order Confirmed</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Sent for Production')}>3. Sent for Production</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Started')}>4. Production Started</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Ongoing')}>5. Production Ongoing</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Production Complete')}>6. Production Complete</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Packaging Complete')}>7. Packaging Complete</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Ready')}>8. Product Ready</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Ready for Dispatch')}>9. Product Ready for Dispatch</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Dispatched')}>10. Product Dispatched</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Product Delivered')}>11. Product Delivered</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Expected Arrival Date')}>12. Expected Arrival Date</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order On Hold')} className="text-amber-500 focus:text-amber-500 font-bold">13. Order On Hold</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleActionClick(order.id, 'Order Rejected')} className="text-destructive focus:text-destructive font-bold">14. Order Rejected</DropdownMenuItem>
                        <Separator className="my-1" />
                        <DropdownMenuItem onClick={() => handleStartDeleteFlow(order)} className="text-destructive">
                          <Trash2 className="h-4 w-4" /> 15. Delete Order
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {orders && orders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground italic">No orders found.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
