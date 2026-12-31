import React, { useEffect, useRef } from 'react';
import { drawItemIcon } from '../../rpg/itemIcons';
import { ItemInstance } from '../../rpg/types';

interface Props {
  item: Pick<ItemInstance, 'kind' | 'slot' | 'shape' | 'color' | 'rarity' | 'fruitId' | 'upgradeLevel' | 'templateId'>;
  size?: number;
  className?: string;
}

export const ItemIconCanvas: React.FC<Props> = ({ item, size = 34, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  // Render at 2x internal resolution (min 64px) so 32x32 pixel designs stay razor sharp at any slot size.
  const renderPx = Math.max(64, Math.round(size * 2));

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawItemIcon(ctx, item, renderPx);
  }, [item, renderPx]);

  return (
    <canvas
      ref={ref}
      width={renderPx}
      height={renderPx}
      className={className}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
};
