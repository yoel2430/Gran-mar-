import React from 'react';
import { ISLAND_DEFS } from '../game/data';
import { IslandId, RemotePlayer } from '../game/types';

interface Props {
  playerPos: { x: number; z: number; angle: number };
  shipPos: { x: number; z: number; visible: boolean };
  remotePlayers: RemotePlayer[];
  onFastSail?: (islandId: IslandId) => void;
}

export const Minimap: React.FC<Props> = ({ playerPos, shipPos, remotePlayers, onFastSail }) => {
  const size = 148;
  const toMap = (x: number, z: number) => ({
    mx: ((x + 250) / 500) * size,
    my: ((z + 110) / 340) * size,
  });

  const me = toMap(playerPos.x, playerPos.z);
  const sh = toMap(shipPos.x, shipPos.z);

  return (
    <div className="rounded-lg border border-[#d4a24c]/35 bg-[#0e1b29]/90 p-2 w-[164px]">
      <div className="flex items-center justify-between text-[10px] text-[#d4a24c] font-semibold mb-1.5">
        <span>Archipiélago</span>
        <span className="font-mono-num text-[#cbd5e1]">
          {Math.round(playerPos.x)}, {Math.round(playerPos.z)}
        </span>
      </div>
      <div className="relative rounded overflow-hidden bg-[#0a3d62] border border-white/10" style={{ width: size, height: size }}>
        {/* Islands */}
        {ISLAND_DEFS.map((isl) => {
          const pos = toMap(isl.centerX, isl.centerZ);
          const r = (isl.radius / 500) * size;
          const color = isl.theme === 'villa' ? '#4f9d50' : isl.theme === 'arena' ? '#d4a15e' : '#8d99a8';
          return (
            <button
              type="button"
              key={isl.id}
              onClick={() => onFastSail?.(isl.id)}
              title={`Navegar a ${isl.name}`}
              className="absolute rounded-full border border-[#f5efe1]/50 cursor-pointer hover:brightness-110 transition-all"
              style={{
                left: pos.mx - r,
                top: pos.my - r,
                width: r * 2,
                height: r * 2,
                backgroundColor: color,
              }}
            />
          );
        })}

        {/* Remote players */}
        {remotePlayers.map((rp) => {
          const pt = toMap(rp.x, rp.z);
          return (
            <span
              key={rp.id}
              className="absolute w-2 h-2 rounded-full bg-[#38bdf8] border border-white"
              style={{ left: pt.mx - 4, top: pt.my - 4 }}
              title={rp.name}
            />
          );
        })}

        {/* Ship dot */}
        {shipPos.visible && (
          <span
            className="absolute w-2.5 h-2.5 rounded-sm bg-[#fbbf24] border border-[#0f172a]"
            style={{ left: sh.mx - 5, top: sh.my - 5 }}
            title="Tu barco"
          />
        )}

        {/* Player marker */}
        <span
          className="absolute w-2.5 h-2.5 rounded-full bg-[#ef4444] border-2 border-white"
          style={{ left: me.mx - 5, top: me.my - 5 }}
          title="Tú"
        />
      </div>
    </div>
  );
};
