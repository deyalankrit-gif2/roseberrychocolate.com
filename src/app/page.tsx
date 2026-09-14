'use client';

import Link from 'next/link';
import Image from 'next/image';
import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowRight, 
  Sparkles, 
  Heart, 
  History, 
  Crown, 
  CheckCircle, 
  Truck,
  Loader2
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useCollection, useFirestore } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Product, Testimonial } from '@/lib/types';
import { InsideRoseberryPreview } from '@/components/inside-roseberry-preview';
import { TestimonialMarquee } from '@/components/testimonial-marquee';
import { DirectorMessage } from '@/components/director-message';
import { ChocolatierProfile } from '@/components/chocolatier-profile';
import { Footer } from '@/components/footer';
import { OccasionCard } from '@/components/occasion-card';
import { cn } from '@/lib/utils';
import { formatINR } from '@/lib/currency';
import { UserIndicator } from '@/components/user-indicator';

export default function LandingPage() {
  const firestore = useFirestore();
  const productsQuery = useMemo(() => (firestore ? collection(firestore, 'products') : null), [firestore]);
  const { data: products, loading: productsLoading } = useCollection<Product>(productsQuery);

  const testimonialsQuery = useMemo(() => (firestore ? query(collection(firestore, 'testimonials'), where('status', '==', 'approved')) : null), [firestore]);
  const { data: liveTestimonials } = useCollection<Testimonial>(testimonialsQuery);

  const sweetDelights = useMemo(() => {
    if (!products) return [];
    // Only display products specifically selected for the Sweet Delights section
    return products
      .filter(p => !p.isArchived && p.showOnSweetDelights)
      .slice(0, 6);
  }, [products]);

  const storyImage = PlaceHolderImages.find(img => img.id === 'raisa-story-book');
  const mainStoryImage = PlaceHolderImages.find(img => img.id === 'our-story-founder');

  return (
    <div className="min-h-screen font-body selection:bg-primary/20 relative overflow-x-hidden">
      {/* Custom Image Background */}
      <div className="fixed inset-0 -z-20">
        <Image 
          src="/rosebg.jpeg" 
          alt="Roseberry Artisan Background" 
          fill 
          className="object-cover" 
          priority 
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-stone-50/90 backdrop-blur-[2px] opacity-95"></div>
      </div>
      
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-[100] bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]"></div>
      
      <div className="fixed top-0 z-50 w-full pt-4 px-4 md:px-8 pointer-events-none">
        <header className="pointer-events-auto max-w-7xl mx-auto border bg-white/70 backdrop-blur-lg rounded-full pl-4 md:pl-6 pr-6 md:pr-10 h-16 md:h-20 flex items-center shadow-2xl transition-all duration-500">
          <div className="w-full flex items-center justify-between relative z-10 gap-4">
            {/* Left: Logo */}
            <div className="flex-1 flex justify-start items-center min-w-0">
              <Link href="/" className="hover:scale-105 transition-transform duration-500 block shrink-0">
                <Logo className="h-8 md:h-12 w-auto" />
              </Link>
            </div>

            {/* Center: Navigation */}
            <nav className="hidden lg:flex items-center justify-center gap-x-4 xl:gap-x-8 text-[10px] font-black uppercase tracking-[0.2em] text-stone-500 px-4 shrink-0">
              <Link href="/" className="relative group hover:text-amber-600 transition-colors duration-300 whitespace-nowrap">
                Home
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="#story" className="relative group hover:text-rose-700 transition-colors duration-300 whitespace-nowrap">
                Our Story
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="/inside-roseberry" className="relative group hover:text-amber-600 transition-colors duration-300 whitespace-nowrap">
                Inside Roseberry
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="/shop" className="relative group hover:text-rose-700 transition-colors duration-300 whitespace-nowrap">
                Collections
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="#reviews" className="relative group hover:text-amber-600 transition-colors duration-300 whitespace-nowrap">
                Reviews
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-600 transition-all duration-300 group-hover:w-full"></span>
              </Link>
              <Link href="#footer" className="relative group hover:text-rose-700 transition-colors duration-300 whitespace-nowrap">
                Contact
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-rose-700 transition-all duration-300 group-hover:w-full"></span>
              </Link>
            </nav>

            {/* Right: Actions */}
            <div className="flex-1 flex items-center justify-end gap-4 md:gap-6 min-w-0">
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

      <div className="h-20 md:h-24"></div>

      <div className="w-full py-1.5 md:py-2.5 text-center border-b border-stone-200/40 overflow-hidden relative">
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <h2 className="text-[5.5vw] sm:text-4xl md:text-6xl lg:text-7xl font-bold font-headline tracking-[0.12em] leading-tight
            bg-gradient-to-r from-[#3D1E16] via-[#D4AF37] via-[#800020] to-[#E5A9A9] 
            bg-clip-text text-transparent
            animate-in fade-in slide-in-from-bottom-6 duration-1000 fill-mode-forwards
            animate-shimmer-brand"
          >
            Roseberry Chocolate
          </h2>
          <div className="h-px w-32 bg-gradient-to-r from-transparent via-stone-300 to-transparent mx-auto mt-4 opacity-40 animate-in fade-in zoom-in duration-1000 delay-500"></div>
        </div>
      </div>

      <main className="relative z-10">
        <section className="relative min-h-[85vh] flex flex-col items-center justify-center overflow-hidden py-24 px-6">
          <div className="max-w-5xl mx-auto text-center space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-stone-100/50 border border-stone-200/50 text-stone-500 text-[10px] font-black uppercase tracking-[0.4em] mx-auto shadow-sm">
              <Sparkles className="h-3 w-3 text-amber-500" /> Since 2021 • Kolkata
            </div>
            
            <h1 className="text-2xl md:text-4xl font-bold font-headline text-stone-900 tracking-tight leading-[1.1]">
              Handmade with <span className="text-[#800020]">Love.</span><br />
              Crafted for Every <span className="italic font-serif text-primary">Celebration</span>.
            </h1>
            
            <p className="text-stone-500 text-lg md:text-xl font-light max-w-2xl mx-auto leading-relaxed px-4">
              Indulge in the finest single-origin chocolates, meticulously tempered in our Kolkata kitchen for the true connoisseur.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-8">
              <Button size="lg" className="h-16 px-12 text-lg rounded-2xl bg-amber-600 hover:bg-amber-700 text-white shadow-2xl shadow-amber-900/40 transition-all hover:scale-105" asChild>
                <Link href="/shop">Explore the Collection <ArrowRight className="ml-3 h-5 w-5" /></Link>
              </Button>
              <Button variant="outline" size="lg" className="h-16 px-12 text-lg rounded-2xl bg-stone-100/50 hover:bg-stone-200/50 text-stone-900 border-stone-200 transition-all" asChild>
                <Link href="#story">The Artisan Story</Link>
              </Button>
            </div>

            {storyImage && (
              <div className="pt-16 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-12 duration-1000 delay-300">
                <div className="rounded-[3rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.3)] border-[12px] border-white/80 hover:scale-[1.02] transition-transform duration-700 bg-white">
                  <Image 
                    src={storyImage.imageUrl} 
                    alt={storyImage.description}
                    width={1200}
                    height={900}
                    className="w-full h-auto block"
                    priority
                    data-ai-hint={storyImage.imageHint}
                  />
                </div>
                <p className="mt-8 text-[10px] font-black uppercase tracking-[0.6em] text-stone-400">The Legend of Raisa & Roseberry</p>
              </div>
            )}
          </div>

          {/* Occasion Message Component - Floating Right on Desktop, Bottom on Mobile */}
          <div className="hidden lg:block absolute right-12 top-[12%] -translate-y-1/2 z-30">
            <OccasionCard />
          </div>
          <div className="lg:hidden w-full max-w-sm mt-12 mx-auto">
            <OccasionCard />
          </div>
        </section>

        {/* Sweet Delights Section */}
        <section className="py-32 px-6">
          <div className="max-w-7xl mx-auto space-y-20">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              viewport={{ once: true }}
              className="flex flex-col md:flex-row items-end justify-between gap-8"
            >
              <div className="space-y-4">
                <Badge className="bg-amber-600/10 text-amber-700 border-none px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.3em]">Signature Range</Badge>
                <div className="overflow-visible py-2 px-2 md:px-4">
                  <h2 className="text-3xl sm:text-4xl md:text-6xl font-bold font-headline tracking-tight heading-sweet-delights">Sweet Delights</h2>
                </div>
              </div>
              <Button variant="ghost" className="text-stone-400 hover:text-primary font-bold uppercase tracking-widest text-xs" asChild>
                <Link href="/shop">View Complete Catalog <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </motion.div>

            {productsLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
              </div>
            ) : sweetDelights.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
                {sweetDelights.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: index * 0.1 }}
                    viewport={{ once: true }}
                  >
                    <Link href={`/shop/product/${product.id}`} className="group cursor-pointer block">
                      <div className="aspect-square relative rounded-[2.5rem] overflow-hidden bg-white artisan-card-premium">
                        <Image 
                          src={product.imageUrls?.[0] || 'https://picsum.photos/seed/rose-choc/600/800'} 
                          alt={product.name} 
                          fill 
                          className="object-cover transition-transform duration-1000 group-hover:scale-110" 
                          data-ai-hint={product.imageHint || "luxury chocolate"}
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                        <div className="absolute inset-0 bg-stone-900/10 group-hover:bg-stone-900/30 transition-colors duration-500"></div>
                        <div className="absolute bottom-10 left-10 right-10 text-white space-y-2">
                           <h3 className="text-3xl font-bold font-headline text-emboss-premium">{product.name}</h3>
                           <p className="text-sm font-light text-white/90 opacity-0 group-hover:opacity-100 transition-opacity translate-y-4 group-hover:translate-y-0 duration-500 text-emboss-premium line-clamp-2">
                             {product.flavor} — A masterpiece of artisan tempering and pure cacao excellence.
                           </p>
                           <p className="text-xl font-bold text-primary opacity-0 group-hover:opacity-100 transition-all duration-500 text-emboss-premium">
                             {formatINR(product.price)}{product.weight && ` • ${product.weight} g`}
                           </p>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 border-2 border-dashed rounded-[3rem] bg-white/50 border-stone-200">
                <p className="text-stone-400 font-headline text-xl italic">New additions to our collection are currently being tempered.</p>
                <Button variant="link" className="mt-4" asChild><Link href="/shop">Browse existing favorites</Link></Button>
              </div>
            )}
          </div>
        </section>

        <section id="story" className="py-32 px-6 bg-stone-600 text-white overflow-hidden relative rounded-[3rem] mx-4 md:mx-8 shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-600/10 blur-[120px] rounded-full -mr-48 -mt-48"></div>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-20 items-center relative z-10">
            <div className="lg:col-span-5 relative">
              <div className="aspect-[3/4] relative rounded-[3rem] overflow-hidden border-8 border-stone-600 shadow-2xl">
                <Image 
                  src={mainStoryImage?.imageUrl || 'https://picsum.photos/seed/raisa/600/800'} 
                  alt="Founder Raisa" 
                  fill 
                  className="object-cover" 
                  data-ai-hint="woman smiling"
                  sizes="(max-width: 768px) 100vw, 500px"
                />
              </div>
              <div className="absolute -bottom-8 -right-8 bg-amber-600 p-10 rounded-[2.5rem] shadow-2xl hidden md:block">
                 <History className="h-12 w-12 text-stone-950 mb-4" />
                 <p className="font-headline text-3xl text-stone-950 font-bold leading-none">Est. 2021</p>
                 <p className="text-stone-900 text-[10px] font-black uppercase tracking-widest mt-1">Kolkata, India</p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-10">
              <article className="space-y-8">
                <div className="space-y-4">
                  <Badge className="bg-amber-600/20 text-amber-400 border-none px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.3em]">The Visionary</Badge>
                  <h2 className="text-5xl md:text-7xl font-bold font-headline leading-tight">Our Story</h2>
                </div>
                
                <div className="space-y-6 text-stone-400 text-lg md:text-xl font-light leading-relaxed">
                  <p>
                    Raisa founded Roseberry Chocolate at the age of 10, transforming a lifelong passion into Kolkata's most beloved artisan studio. Her journey began not with a business plan, but with a simple bowl and a heart full of dreams.
                  </p>
                  <p className="border-l-4 border-amber-600/30 pl-8 italic">
                    "I believe that dreams have no age limit. Our chocolates are born from a desire to bring pure, handmade joy to every celebration, using only the finest ethical ingredients."
                  </p>
                  <p>
                    Every piece that leaves our kitchen is hand-tempered and personally inspected by Raisa, ensuring the "Handmade with Love" promise is never compromised. We are a family-led operation dedicated to preserving the slow, patient art of chocolate making.
                  </p>
                </div>
              </article>

              <div className="pt-8">
                <Button className="h-16 px-12 text-lg rounded-2xl bg-white text-stone-900 hover:bg-stone-100 transition-all shadow-xl shadow-white/5 group" asChild>
                  <Link href="/shop">Indulge Now <ArrowRight className="ml-3 h-5 w-5 group-hover:translate-x-1 transition-transform" /></Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <InsideRoseberryPreview />

        <DirectorMessage />
        
        <ChocolatierProfile />

        {/* Premium Animated Testimonial Section */}
        <section id="reviews" className="py-24 md:py-32 overflow-hidden bg-stone-50/50 backdrop-blur-sm relative">
           <div className="max-w-7xl mx-auto px-6 mb-16 text-center space-y-4 relative z-10">
              <Badge variant="outline" className="border-primary/20 text-primary px-6 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.4em] bg-white/50 backdrop-blur-sm shadow-sm">
                Patron Stories
              </Badge>
              <h2 className="text-4xl md:text-6xl font-bold font-headline text-stone-900 tracking-tight">Sweet Words from Our Customers</h2>
              <p className="text-stone-400 text-lg font-light italic">Moments of Happiness, Shared by You</p>
              
              <div className="pt-8">
                <Button asChild variant="outline" className="rounded-full h-12 px-8 border-primary/20 text-primary hover:bg-primary/5">
                    <Link href="/share-experience">Share Your Sweet Experience</Link>
                </Button>
              </div>
           </div>
           
           <TestimonialMarquee liveTestimonials={liveTestimonials || []} />
        </section>

        <section className="py-32 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
            {[
              { icon: Crown, title: "Artisan Quality", desc: "Meticulously hand-tempered by master chocolatiers." },
              { icon: Heart, title: "Ethical Sourcing", desc: "Supporting small-scale cacao farmers across the belt." },
              { icon: CheckCircle, title: "Pure Ingredients", desc: "No artificial preservatives. Just raw, vibrant flavor." },
            ].map((feat, i) => (
              <div key={i} className="text-center space-y-6 group p-10 rounded-[3rem] bg-white/40 border border-white/60 backdrop-blur-sm shadow-sm hover:shadow-xl duration-500">
                <div className="h-20 w-20 bg-stone-50/50 rounded-[2rem] flex items-center justify-center mx-auto text-amber-600 group-hover:scale-110 group-hover:bg-amber-600 group-hover:text-white transition-all duration-500 shadow-inner">
                  <feat.icon className="h-8 w-8" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-2xl font-bold font-headline text-stone-900">{feat.title}</h4>
                  <p className="text-stone-500 font-light leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
