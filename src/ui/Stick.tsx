import { useRef, useState } from 'react';
import { knobOffset, stickVector } from '../game/joystick';
import { input } from '../game/runtime';

const RADIUS = 56;

/** Steering stick for the left thumb. Works with touch, pen and mouse (pointer events). */
export function Stick() {
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = (clientX: number, clientY: number) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    const v = stickVector(dx, dy, RADIUS);
    input.stickX = v.x;
    input.stickY = v.y;
    setKnob(knobOffset(dx, dy, RADIUS));
  };
  const end = () => {
    pointer.current = null;
    input.stickX = 0;
    input.stickY = 0;
    setKnob({ x: 0, y: 0 });
  };

  return (
    <div
      ref={base}
      className="stick"
      data-testid="stick"
      aria-label="Yön kolu"
      role="application"
      onPointerDown={(e) => {
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) move(e.clientX, e.clientY);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div className="stick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

export function BoostButton() {
  const [on, setOn] = useState(false);
  const set = (v: boolean) => {
    input.boostTouch = v;
    setOn(v);
  };
  return (
    <button
      type="button"
      className={`boost${on ? ' is-on' : ''}`}
      data-testid="button-boost"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      Hızlan
    </button>
  );
}
