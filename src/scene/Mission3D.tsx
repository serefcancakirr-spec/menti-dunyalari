/**
 * Oyun Aşaması 4 in the 3D scene: the ring that marks the cell to scan, and the scan itself
 * (filled while "Tara" is held near the target; plasma can be scanned anywhere).
 */

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, type Mesh, type MeshBasicMaterial } from 'three';
import { SCAN_RANGE, scanProgress, type TargetKind } from '../game/mission';
import { input, runtime } from '../game/runtime';

const RING_SIZE: Record<TargetKind, number> = { red: 0.72, white: 1.2, platelet: 0.42, plasma: 0 };

export function TargetMarker() {
  const ring = useRef<Mesh>(null);
  const mat = useRef<MeshBasicMaterial>(null);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const m = ring.current;
    if (!m) return;
    const t = runtime.target;
    const show = t.active && t.kind !== null && t.kind === runtime.want && runtime.want !== 'plasma';
    m.visible = show;
    if (!show || !t.kind) return;
    m.position.set(t.x, t.y, t.z);
    m.quaternion.copy(camera.quaternion);
    const near = t.dist <= SCAN_RANGE;
    const s = RING_SIZE[t.kind] * (1 + 0.08 * Math.sin(runtime.time * 6)) * (1 + 0.25 * runtime.scan);
    m.scale.setScalar(s);
    if (mat.current) {
      mat.current.color.set(near ? '#b9fffb' : '#5be0dc');
      mat.current.opacity = near ? 0.95 : 0.7;
    }
  });
  return (
    <mesh ref={ring} visible={false} renderOrder={10} frustumCulled={false}>
      <torusGeometry args={[1, 0.06, 8, 48]} />
      <meshBasicMaterial ref={mat} color="#5be0dc" transparent opacity={0.7} depthTest={false} depthWrite={false} fog={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** Fills the scan while "Tara" is held; tells the app when a scan is finished. */
export function ScanDriver({ onScanned }: { onScanned: (kind: TargetKind) => void }) {
  useFrame((_, delta) => {
    const want = runtime.want;
    const t = runtime.target;
    const ready = !!want && (want === 'plasma' || (t.active && t.kind === want && t.dist <= SCAN_RANGE));
    runtime.scanReady = ready && !runtime.paused;
    if (!want || runtime.paused) {
      if (!want) runtime.scan = 0;
      return;
    }
    const holding = input.scanTouch || input.scanKey;
    runtime.scan = scanProgress(runtime.scan, holding && ready, delta);
    if (runtime.scan >= 1) {
      runtime.scan = 0;
      onScanned(want);
    }
  });
  return null;
}
