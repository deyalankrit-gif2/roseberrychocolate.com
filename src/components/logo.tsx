import Image from 'next/image';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <div className={cn("relative aspect-square", className)}>
      <Image
        src="/Roseberry Logo2.png"
        alt="Roseberry Chocolate Logo"
        fill
        className="object-contain"
        priority
        sizes="(max-width: 768px) 100px, 150px"
      />
    </div>
  );
}
