import { Package } from 'lucide-react';
import { useState } from 'react';
import { productImageSrc } from '../lib/pdv';
import { cn } from './ui/utils';

export function ProductThumb({ imageUrl, className = '' }: { imageUrl?: string; className?: string }) {
  const src = productImageSrc(imageUrl);
  const [broken, setBroken] = useState(false);
  return (
    <div className={cn('grid shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-800', className)}>
      {src && !broken ? <img src={src} alt="" onError={() => setBroken(true)} className="h-full w-full object-cover" /> : <Package className="h-1/2 w-1/2 text-slate-600" />}
    </div>
  );
}
