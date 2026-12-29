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
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawItemIcon(ctx, item, size);
  }, [item, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
