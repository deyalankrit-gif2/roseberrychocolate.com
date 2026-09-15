'use client';

import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Instagram,
  Facebook,
  MessageCircle,
  CreditCard,
  ShieldCheck,
  Globe,
  CheckCircle,
  QrCode,
  ArrowRight,
  ExternalLink,
  Heart,
  ChevronDown,
  ChevronUp,
  Building,
  Search,
  Youtube,
  Twitter,
  Linkedin,
  Link as LinkIcon
} from 'lucide-react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Logo } from '@/components/logo';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';


function PremiumBackground() {
  const [mounted, setMounted] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div className="absolute inset-0 bg-[#f1e5d1]" />
      <div className="absolute inset-0 opacity-[0.05] bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]" />

      {mounted && !shouldReduceMotion && (
        <>
          <div className="absolute top-[-30%] left-[-30%] w-[1200px] h-[1200px] bg-cyan-400/20 rounded-full blur-[180px] animate-drifting-glow" />
          <div className="absolute top-[10%] left-[10%] w-[1000px] h-[1000px] bg-fuchsia-400/15 rounded-full blur-[200px] animate-drifting-glow-reverse" />
          <div className="absolute top-[-25%] right-[-30%] w-[1100px] h-[1100px] bg-emerald-400/20 rounded-full blur-[180px] animate-drifting-glow" />
          <div className="absolute bottom-[-30%] left-[30%] w-[800px] h-[800px] bg-rose-400/10 rounded-full blur-[150px] animate-drifting-glow-reverse" />
        </>
      )}

      <motion.svg
        initial={false}
        animate={mounted && !shouldReduceMotion ? { y: [0, -20, 0], scaleY: [1, 1.08, 1] } : {}}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-0 left-0 w-full h-auto opacity-[0.04] text-stone-900"
        viewBox="0 0 1440 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0,192L48,197.3C96,203,192,213,288,192C384,171,480,117,576,122.7C672,128,768,192,864,229.3C960,267,1056,277,1152,256C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          fill="currentColor"
        />
      </motion.svg>
    </div>
  );
}


function FloatingBubbles() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const bubbles = useMemo(() => {
    if (!mounted) return [];

    return Array.from({ length: 70 }).map((_, i) => {
      const duration = 18 + Math.random() * 22;
      const delay = -(Math.random() * duration);

      return {
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100, 
        size: 3 + Math.random() * 7, 
        opacity: 0.42 + Math.random() * 0.28,
        drift: (Math.random() - 0.5) * 70,
        color: [
          '#22d3ee', 
          '#38bdf8', 
          '#fb7185', 
          '#c084fc', 
          '#34d399', 
          '#fbbf24'  
        ][Math.floor(Math.random() * 6)],
        duration,
        delay
      };
    });
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 5
      }}
    >
      {bubbles.map((b) => (
        <span
          key={b.id}
          style={{
            position: 'absolute',
            bottom: '-12px',
            left: `${b.left}%`,
            width: `${b.size}px`,
            height: `${b.size}px`,
            borderRadius: '9999px',
            background: b.color,
            boxShadow: '0 0 8px rgba(255,255,255,0.55)',
            opacity: 0,
            willChange: 'transform, opacity',
            animationName: 'roseberryBubbleFloat',
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite',
            animationFillMode: 'both',
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            ...({
              '--bubble-opacity': b.opacity,
              '--bubble-drift': `${b.drift}px`
            } as React.CSSProperties)
          }}
        />
      ))}

      <style>{`
        @keyframes roseberryBubbleFloat {
          0% {
            transform: translate3d(0, 0, 0);
            opacity: 0;
          }
          8% {
            opacity: var(--bubble-opacity);
          }
          50% {
            transform: translate3d(var(--bubble-drift), -50vh, 0);
            opacity: var(--bubble-opacity);
          }
          85% {
            opacity: calc(var(--bubble-opacity) * 0.65);
          }
          100% {
            transform: translate3d(calc(var(--bubble-drift) * -0.5), -105vh, 0);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

const panelVariants = (delay: number) => ({
  animate: {
    y: [0, -8, 0],
    transition: {
      duration: 8,
      repeat: Infinity,
      ease: "easeInOut",
      delay
    }
  }
});


export function Footer() {
  const firestore = useFirestore();

  const settingsRef = useMemo(
    () => (
      firestore
        ? doc(firestore, 'settings', 'footer')
        : null
    ),
    [firestore]
  );

  const { data: footerData, loading } = useDoc<any>(settingsRef as any);

  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [remainingTime, setRemainingTime] = useState(480000);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);


  const collapse = useCallback(() => {
    setIsAboutExpanded(false);
    setRemainingTime(480000);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = null;
  }, []);


  const handleToggle = () => {
    if (isAboutExpanded) {
      collapse();
    } else {
      setRemainingTime(8000);
      setIsAboutExpanded(true);
    }
  };


  const handleMouseEnter = () => {
    if (isAboutExpanded) {
      setIsHovered(true);

      if (timerRef.current) {
        clearTimeout(timerRef.current);

        const elapsed = Date.now() - startTimeRef.current;

        setRemainingTime((prev) =>
          Math.max(0, prev - elapsed)
        );
      }
    }
  };


  const handleMouseLeave = () => {
    if (isAboutExpanded) {
      setIsHovered(false);
    }
  };


  useEffect(() => {
    if (
      isAboutExpanded &&
      !isHovered &&
      remainingTime > 0
    ) {
      startTimeRef.current = Date.now();

      timerRef.current = setTimeout(() => {
        collapse();
      }, remainingTime);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [
    isAboutExpanded,
    isHovered,
    remainingTime,
    collapse
  ]);


  const socialConfig: Record<string, any> = {
    instagram: {
      icon: Instagram,
      color: 'text-fuchsia-600',
      aura: 'rgba(217, 70, 239, 0.5)',
      hoverBg: 'bg-fuchsia-50'
    },

    facebook: {
      icon: Facebook,
      color: 'text-cyan-600',
      aura: 'rgba(6, 182, 212, 0.5)',
      hoverBg: 'bg-cyan-50'
    },

    whatsapp: {
      icon: MessageCircle,
      color: 'text-emerald-600',
      aura: 'rgba(16, 185, 129, 0.5)',
      hoverBg: 'bg-emerald-50'
    },

    youtube: {
      icon: Youtube,
      color: 'text-rose-600',
      aura: 'rgba(225, 29, 72, 0.5)',
      hoverBg: 'bg-rose-50'
    },

    twitter: {
      icon: Twitter,
      color: 'text-sky-500',
      aura: 'rgba(14, 165, 233, 0.5)',
      hoverBg: 'bg-sky-50'
    },

    linkedin: {
      icon: Linkedin,
      color: 'text-blue-700',
      aura: 'rgba(29, 78, 216, 0.5)',
      hoverBg: 'bg-blue-50'
    },

    generic: {
      icon: LinkIcon,
      color: 'text-stone-600',
      aura: 'rgba(0,0,0,0.1)',
      hoverBg: 'bg-stone-50'
    }
  };


  const activeSocials = useMemo(() => {
    const social = footerData?.social || {};
    const dynamicFields = social.socialFields || [];


    const legacyFields = [
      {
        key: 'instagram',
        label: 'INSTAGRAM'
      },
      {
        key: 'facebook',
        label: 'FACEBOOK'
      },
      {
        key: 'youtube',
        label: 'YOUTUBE'
      },
      {
        key: 'twitter',
        label: 'TWITTER'
      },
      {
        key: 'linkedin',
        label: 'LINKEDIN'
      },
      {
        key: 'whatsapp',
        label: 'WHATSAPP'
      }
    ]
      .filter(
        f =>
          social[f.key] &&
          typeof social[f.key] === 'string' &&
          social[f.key].trim().length > 0
      )
      .map(
        f => ({
          id: f.key,
          label: f.label,
          value: social[f.key]
        })
      );


    const combined = [...dynamicFields];

    legacyFields.forEach(l => {
      if (
        !combined.some(
          c =>
            c.label.toLowerCase() ===
            l.label.toLowerCase()
        )
      ) {
        combined.push(l);
      }
    });


    return combined.map(field => {
      const label = field.label.toLowerCase();

      let configKey = 'generic';

      if (label.includes('instagram')) {
        configKey = 'instagram';
      } else if (label.includes('facebook')) {
        configKey = 'facebook';
      } else if (label.includes('whatsapp')) {
        configKey = 'whatsapp';
      } else if (label.includes('youtube')) {
        configKey = 'youtube';
      } else if (
        label.includes('twitter') ||
        label === 'x'
      ) {
        configKey = 'twitter';
      } else if (label.includes('linkedin')) {
        configKey = 'linkedin';
      }

      return {
        ...field,
        config: socialConfig[configKey]
      };
    });
  }, [footerData]);


  if (loading) return null;


  const {
    brand = {},
    address = {},
    contact = {},
    legal = {},
    bank = {},
    maps = {},
    visibility = {}
  } = footerData || {};


  const showBankDetails =
    visibility?.showBankDetails === true;

  const showMap =
    visibility?.showMap === true;

  const regulatoryFields =
    legal?.regulatoryFields || [];


  return (
    <footer
      id="footer"
      className="relative text-stone-900 pt-32 overflow-hidden border-t border-stone-200"
    >

      <PremiumBackground />

      <FloatingBubbles />


      <div className="container max-w-7xl mx-auto px-6 relative z-10">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 mb-12 items-start">


          <motion.div
            variants={panelVariants(0.1)}
            animate="animate"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="group space-y-8 bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(229,169,169,0.35)] relative z-10 h-fit self-start border border-stone-100"
          >

            <div className="space-y-6">

              <Link
                href="/"
                className="inline-block transition-transform duration-500 hover:scale-105"
              >
                <Logo className="h-12 w-auto" />
              </Link>


              <div className="space-y-4">

                <motion.div
                  initial={false}
                  animate={{
                    height:
                      isAboutExpanded
                        ? 'auto'
                        : '4.5rem'
                  }}
                  transition={{
                    duration: 0.4,
                    ease: "easeInOut"
                  }}
                  className="overflow-hidden"
                >

                  <p
                    className={cn(
                      "text-[#3D1E16] text-[15px] leading-relaxed font-bold italic",
                      !isAboutExpanded &&
                      "line-clamp-4"
                    )}
                  >
                    {
                      brand.description ||
                      "Every piece is a story of artisanal excellence, meticulously hand-tempered in our Kolkata studio using ethical, single-origin cacao."
                    }
                  </p>

                </motion.div>


                <button
                  onClick={handleToggle}
                  className="text-[10px] font-black uppercase tracking-[0.2em] text-primary hover:text-rose-700 transition-colors flex items-center gap-1 group/view"
                >

                  {
                    isAboutExpanded
                      ? "VIEW LESS"
                      : "VIEW MORE"
                  }

                  {
                    isAboutExpanded ? (
                      <ChevronUp className="h-3 w-3 transition-transform group-hover/view:-translate-y-0.5" />
                    ) : (
                      <ChevronDown className="h-3 w-3 transition-transform group-hover/view:translate-y-0.5" />
                    )
                  }

                </button>

              </div>


              <div className="pt-2 flex items-center gap-3">

                <div className="h-px flex-1 bg-primary/20" />

                <p className="text-stone-600 text-[11px] font-black uppercase tracking-[0.4em] whitespace-nowrap">
                  {
                    brand.tagline ||
                    "Handmade with Love."
                  }
                </p>

              </div>

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.2)}
            animate="animate"
            className="grid grid-cols-2 gap-8 bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(168,85,247,0.25)] z-10 h-fit self-start border border-stone-100"
          >

            <div className="space-y-10">

              <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-fuchsia-700">
                Discovery
              </h4>

              <ul className="space-y-5">

                {[
                  {
                    text: 'Our Story',
                    url: '/#story'
                  },
                  {
                    text: 'Collections',
                    url: '/shop'
                  },
                  {
                    text: 'Artisan Journey',
                    url: '/shop/my-orders'
                  },
                  {
                    text: 'Our Facilities',
                    url: '/inside-roseberry'
                  }
                ].map((link) => (

                  <li key={link.text}>

                    <Link
                      href={link.url}
                      className="text-stone-900 text-[15px] hover:text-fuchsia-600 transition-all duration-300 font-bold tracking-wide footer-navigation-link"
                    >
                      {link.text}
                    </Link>

                  </li>

                ))}

              </ul>

            </div>


            <div className="space-y-10">

              <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-fuchsia-700">
                Assistance
              </h4>

              <ul className="space-y-5">

                {[
                  {
                    text: 'Privacy Policy',
                    url: '#'
                  },
                  {
                    text: 'Terms of Service',
                    url: '#'
                  },
                  {
                    text: 'Shipping Policy',
                    url: '#'
                  },
                  {
                    text: 'Return Policy',
                    url: '#'
                  }
                ].map((link) => (

                  <li key={link.text}>

                    <Link
                      href={link.url}
                      className="text-stone-900 text-[15px] hover:text-fuchsia-600 transition-all duration-300 font-bold tracking-wide footer-navigation-link"
                    >
                      {link.text}
                    </Link>

                  </li>

                ))}

              </ul>

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.3)}
            animate="animate"
            className="space-y-6 bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(16,185,129,0.3)] z-10 h-fit self-start border border-stone-100"
          >

            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-emerald-700 flex items-center gap-3">
              <MapPin className="h-3.5 w-3.5" />
              Headquarters
            </h4>

            <div className="space-y-3">

              <p className="text-[16px] text-stone-900 font-black leading-tight">
                {
                  address.businessName ||
                  "Roseberry Chocolate LLP"
                }
              </p>

              <p className="text-[15px] text-stone-900 font-bold leading-relaxed tracking-wide">

                {
                  address.line1 ||
                  "Aashiyana Bhaban, 1A, Roypara-Hatiara Rd"
                }

                <br />

                {
                  address.city ||
                  "Newtown, Kolkata"
                },

                {" "}

                {
                  address.state ||
                  "West Bengal"
                }

                {" "}

                {
                  address.zip ||
                  "700157"
                }

              </p>

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.4)}
            animate="animate"
            className="bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(245,158,11,0.3)] space-y-8 z-10 h-fit self-start border border-stone-100"
          >

            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-cyan-700 flex items-center gap-3">
              <CreditCard className="h-3.5 w-3.5" />
              Financial Facilitation
            </h4>


            <div className="space-y-4">

              {bank.accountName && (
                <div className="flex flex-col">

                  <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                    Account Holder
                  </span>

                  <span className="text-[14px] text-stone-900 font-bold">
                    {bank.accountName}
                  </span>

                </div>
              )}


              {bank.bankName && (
                <div className="flex flex-col">

                  <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                    Bank
                  </span>

                  <span className="text-[14px] text-stone-900 font-bold">
                    {bank.bankName}
                  </span>

                </div>
              )}


              {bank.accountNumber && (
                <div className="flex flex-col">

                  <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                    Account Number
                  </span>

                  <span className="text-[14px] text-stone-900 font-bold font-mono tracking-tight">
                    {bank.accountNumber}
                  </span>

                </div>
              )}


              {bank.ifsc && (
                <div className="flex flex-col">

                  <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                    IFSC Code
                  </span>

                  <span className="text-[14px] text-stone-900 font-bold uppercase">
                    {bank.ifsc}
                  </span>

                </div>
              )}


              {bank.upiId && (
                <div className="flex flex-col pt-2 border-t border-stone-200/50">

                  <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                    UPI ID
                  </span>

                  <span className="text-[14px] text-primary font-bold">
                    {bank.upiId}
                  </span>

                </div>
              )}

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.5)}
            animate="animate"
            className="space-y-6 bg-white rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(14,165,233,0.3)] overflow-hidden z-10 h-fit self-start border border-stone-100"
          >

            <div className="flex flex-col">

              <div className="h-[220px] w-full border-b border-white/20 relative group/map">

                {showMap && maps.embedUrl && (
                  <iframe
                    src={maps.embedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    className="grayscale-[20%] hover:grayscale-0 transition-all duration-700"
                  />
                )}


                {showMap && maps.mapUrl && (
                  <a
                    href={maps.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-4 right-4 bg-white/90 backdrop-blur-xl px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-stone-900 shadow-2xl opacity-0 group-hover/map:opacity-100 transition-all duration-300 hover:bg-white hover:scale-105 active:scale-95 flex items-center gap-2 border border-white/50 z-30 pointer-events-auto"
                  >

                    Open in Maps

                    <ExternalLink className="h-3 w-3" />

                  </a>
                )}

              </div>


              <div className="p-6 space-y-4 bg-white/60">

                <div className="flex items-start gap-3">

                  <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">

                    <MapPin className="h-4 w-4" />

                  </div>


                  <div className="space-y-0.5">

                    <p className="text-[9px] font-black uppercase tracking-widest text-primary">
                      Artisan Studio Location
                    </p>

                    <p className="text-xs text-stone-900 font-bold leading-tight tracking-tight line-clamp-2">

                      {
                        address.line1 ||
                        "Aashiyana Bhaban, 1A, Roypara-Hatiara Rd"
                      },

                      {" "}

                      {
                        address.city ||
                        "Newtown, Kolkata"
                      }

                    </p>

                  </div>

                </div>

              </div>

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.6)}
            animate="animate"
            className="space-y-6 bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(6,182,212,0.3)] z-10 h-fit self-start border border-stone-100"
          >

            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-emerald-700 flex items-center gap-3">
              <Phone className="h-3.5 w-3.5" />
              Communication
            </h4>


            <div className="space-y-4">

              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="flex items-center gap-4 group/contact"
                >

                  <div className="h-9 w-9 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-600 transition-all shadow-sm">
                    <Phone className="h-4 w-4" />
                  </div>


                  <div className="flex flex-col">

                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                      PRIMARY HOTLINE
                    </span>

                    <span className="text-[14px] text-stone-900 font-bold tracking-wide">
                      {contact.phone}
                    </span>

                  </div>

                </a>
              )}


              {contact.whatsapp && (
                <a
                  href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 group/contact"
                >

                  <div className="h-9 w-9 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-600 transition-all shadow-sm">
                    <MessageCircle className="h-4 w-4" />
                  </div>


                  <div className="flex flex-col">

                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                      WHATSAPP BUSINESS
                    </span>

                    <span className="text-[14px] text-stone-900 font-bold tracking-wide">
                      {contact.whatsapp}
                    </span>

                  </div>

                </a>
              )}


              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center gap-4 group/contact"
                >

                  <div className="h-9 w-9 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-600 transition-all shadow-sm">
                    <Mail className="h-4 w-4" />
                  </div>


                  <div className="flex flex-col">

                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                      OFFICIAL EMAIL
                    </span>

                    <span className="text-[14px] text-stone-900 font-bold break-all leading-tight">
                      {contact.email}
                    </span>

                  </div>

                </a>
              )}

              {contact.supportEmail && (
                <a
                  href={`mailto:${contact.supportEmail}`}
                  className="flex items-center gap-4 group/contact"
                >

                  <div className="h-9 w-9 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-600 transition-all shadow-sm">
                    <Mail className="h-4 w-4" />
                  </div>


                  <div className="flex flex-col">

                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                      CUSTOMER CARE EMAIL
                    </span>

                    <span className="text-[14px] text-stone-900 font-bold break-all leading-tight">
                      {contact.supportEmail}
                    </span>

                  </div>

                </a>
              )}

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.7)}
            animate="animate"
            className="space-y-6 bg-white/70 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(59,130,246,0.3)] z-10 h-fit self-start border border-stone-100"
          >

            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-stone-500">
              Business & Legal
            </h4>


            <div className="space-y-4">

              {regulatoryFields.map((field: any) => (

                <div
                  key={field.id}
                  className="flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-500"
                >

                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />

                  <div className="flex flex-col">

                    <span className="text-[8px] font-black uppercase tracking-widest text-stone-400">
                      {field.label}
                    </span>

                    <span className="text-[14px] text-stone-900 font-bold uppercase">
                      {field.value}
                    </span>

                  </div>

                </div>

              ))}

            </div>

          </motion.div>


          <motion.div
            variants={panelVariants(0.8)}
            animate="animate"
            className="bg-white p-8 rounded-[2.5rem] border-2 border-stone-100 shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_35px_rgba(100,116,139,0.3)] space-y-4 z-10 h-fit self-start"
          >

            <div className="flex items-center gap-2">

              <QrCode className="h-4 w-4 text-primary" />

              <span className="text-[10px] font-black uppercase tracking-widest">
                Scan to Pay
              </span>

            </div>


            {bank.qrCodeUrl ? (

              <div className="aspect-square relative w-full bg-white rounded-2xl overflow-hidden border border-stone-50 shadow-inner">

                <Image
                  src={bank.qrCodeUrl}
                  alt="Payment QR"
                  fill
                  className="object-contain p-4"
                />

              </div>

            ) : (

              <div className="aspect-square w-full bg-stone-50 rounded-2xl flex items-center justify-center border border-dashed border-stone-200">

                <QrCode className="h-10 w-10 text-stone-200" />

              </div>

            )}

          </motion.div>


          <motion.div
            variants={panelVariants(0.9)}
            animate="animate"
            className="col-span-full group space-y-6 bg-white p-10 rounded-[2.5rem] shadow-xl transition-all duration-400 ease-out hover:shadow-[0_0_45px_rgba(244,63,94,0.25)] relative z-10 border border-stone-100"
          >

            <div className="flex flex-col md:flex-row items-center justify-between gap-8">

              <div className="space-y-1 text-center md:text-left">

                <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-stone-500">
                  Patron Communities
                </h4>

                <p className="text-xs text-stone-400 font-medium italic">
                  Join our artisanal circle for exclusive reveals.
                </p>

              </div>


              <div className="flex flex-wrap gap-5 justify-center">

                {activeSocials.map(
                  ({ id, value, config }) => (

                    <motion.a
                      key={id}
                      href={value}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{
                        scale: 1.15,
                        y: -4
                      }}
                      whileTap={{
                        scale: 0.95
                      }}
                      className="h-14 w-14 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center transition-all duration-500 shadow-sm relative group/soc overflow-hidden"
                    >

                      <div
                        className={cn(
                          "absolute inset-0 opacity-0 group-hover/soc:opacity-100 transition-opacity duration-500",
                          config.hoverBg
                        )}
                      />

                      <config.icon
                        className={cn(
                          "h-6 w-6 transition-all duration-500 relative z-10 text-stone-500",
                          config.color
                        )}
                      />

                    </motion.a>

                  )
                )}

              </div>


              <div className="hidden lg:flex items-center gap-4 bg-rose-500/5 rounded-2xl px-6 py-4 border border-rose-500/10">

                <div className="h-10 w-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-600 shadow-inner">

                  <Heart className="h-5 w-5 fill-current" />

                </div>


                <div className="space-y-0.5">

                  <p className="text-[10px] font-black uppercase tracking-widest text-rose-700 leading-none">
                    Artisan Commitment
                  </p>

                  <p className="text-[12px] font-bold text-rose-900/60 leading-tight">
                    Handmade with Love
                  </p>

                </div>

              </div>

            </div>

          </motion.div>

        </div>


        <Separator className="bg-stone-200/50 mb-12" />


        <div className="flex flex-col md:flex-row justify-between items-center gap-10 text-center md:text-left pb-16 relative z-10">

          <p className="text-stone-600 text-[12px] font-black uppercase tracking-[0.3em]">

            © {new Date().getFullYear()}{' '}

            {
              address.businessName ||
              "Roseberry Chocolate"
            }

            . Crafted with patience in Kolkata.

          </p>


          <div className="flex items-center gap-4 opacity-40 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-700">

            <CreditCard className="h-6 w-6" />

            <div className="h-4 w-px bg-stone-300" />

            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-stone-400">
              Secure Payments
            </span>

          </div>

        </div>

      </div>

    </footer>
  );
}
