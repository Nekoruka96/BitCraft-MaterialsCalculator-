import { useEffect, useState } from 'react';
import {
  Box,
  Droplets,
  FlaskConical,
  Hammer,
  Mountain,
  Package,
  Sparkles,
  Sprout,
  Trees,
} from 'lucide-react';
import type { GameItem } from '../types/gameData';
import { getTierStyle } from '../utils/tierStyles';
import { resolveIconUrl } from '../utils/translations';

interface ItemIconProps {
  item: GameItem;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

function getCategoryIcon(category?: string, className = 'w-5 h-5') {
  const cat = (category ?? '').toLowerCase();
  if (cat.includes('seed') || cat.includes('plant') || cat.includes('crop') || cat.includes('berry') || cat.includes('flower')) {
    return <Sprout className={className} />;
  }
  if (cat.includes('wood') || cat.includes('log') || cat.includes('plank') || cat.includes('tree') || cat.includes('trunk')) {
    return <Trees className={className} />;
  }
  if (cat.includes('alchemy') || cat.includes('potion') || cat.includes('resin') || cat.includes('elixir') || cat.includes('polish')) {
    return <FlaskConical className={className} />;
  }
  if (cat.includes('glass') || cat.includes('vial') || cat.includes('gem') || cat.includes('crystal')) {
    return <Sparkles className={className} />;
  }
  if (cat.includes('mineral') || cat.includes('sand') || cat.includes('ore') || cat.includes('stone') || cat.includes('rock') || cat.includes('brick')) {
    return <Mountain className={className} />;
  }
  if (cat.includes('sap') || cat.includes('oil') || cat.includes('water') || cat.includes('pitch')) {
    return <Droplets className={className} />;
  }
  if (cat.includes('furniture') || cat.includes('crate') || cat.includes('chest') || cat.includes('package')) {
    return <Box className={className} />;
  }
  if (cat.includes('structure') || cat.includes('tool') || cat.includes('weapon') || cat.includes('armor')) {
    return <Hammer className={className} />;
  }
  return <Package className={className} />;
}

export function ItemIcon({ item, size = 'md' }: ItemIconProps) {
  const tierStyle = getTierStyle(item.tier);
  const iconUrl = resolveIconUrl(item.iconAsset);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [iconUrl]);

  const boxClass =
    size === 'xs'
      ? 'w-9 h-9 rounded-lg'
      : size === 'sm'
        ? 'w-10 h-10 rounded-xl'
        : size === 'lg'
          ? 'w-14 h-14 rounded-xl'
          : 'w-12 h-12 rounded-xl';
  const iconClass =
    size === 'xs'
      ? 'w-4 h-4'
      : size === 'sm'
        ? 'w-5 h-5'
        : size === 'lg'
          ? 'w-7 h-7'
          : 'w-6 h-6';

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center border ${boxClass} ${tierStyle.iconBg} ${tierStyle.iconText} overflow-hidden`}
    >
      {iconUrl && !imgFailed ? (
        <img
          src={iconUrl}
          alt={item.enName}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-0.5"
          onError={() => setImgFailed(true)}
        />
      ) : (
        getCategoryIcon(item.category, iconClass)
      )}
    </div>
  );
}
