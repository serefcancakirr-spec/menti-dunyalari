/**
 * Oyun Aşaması 14: the bench of "Arşimet İlkesi" (drawn by LabScene with kind="arch"). The hanging stand of mission 5
 * (`HangStand` in LabBuoy.tsx) with, per experiment, an overflow can and its cup on a scale (taşan su, altın taç), the
 * big 200 cm³ block (formülü bul) or the liquid's force on the top and bottom face as arrows (basınç farkı).
 */

import { archBuoyancy, archWeight, archWeightIn, BODIES, displaced, faceForces, type ArchSetup } from '../game/lab-arch';
import { HangStand, type Hang } from './LabBuoy';
import type { Slot } from './LabScene';

type Arch = Slot & { setup: ArchSetup };
export const isArch = (s: Slot): s is Arch => 'arch' in s.setup;

function hangOf(slot: Arch): Hang {
  const s = slot.setup;
  const b = BODIES[s.body];
  const overflow = s.arch === 'tasma' || s.arch === 'tac';
  return {
    x: slot.x,
    placed: slot.placed,
    label: slot.label,
    air: archWeight(s.body),
    inLiquid: archWeightIn(s),
    size: b.size,
    color: b.color,
    name: b.tag,
    crown: s.body === 'tac',
    fluid: s.fluid,
    part: s.part,
    depth: s.depth,
    overflow: overflow ? { cm3: displaced(s), newton: archBuoyancy(s) } : undefined,
    faces: s.arch === 'fark' ? faceForces(s) : undefined,
  };
}

export function ArchBench({ slots }: { slots: Slot[] }) {
  const stands = slots.filter(isArch);
  if (stands.length === 0) return null;
  return (
    <>
      {stands.map((s) => (
        <HangStand key={s.key} h={hangOf(s)} />
      ))}
    </>
  );
}
