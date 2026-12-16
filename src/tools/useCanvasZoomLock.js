// Click/Touch-to-Interact Zoom Lock for Math Canvases
// Prevents mouse-wheel from hijacking webpage scroll until the user explicitly taps/clicks the canvas.

import { useEffect, useRef, useState } from 'react';

export function useCanvasZoomLock(canvasRef, onWheelZoom) {
  const [active, setActive] = useState(false);
  const containerRef = useRef(null);
  const zoomCbRef = useRef(onWheelZoom);
  zoomCbRef.current = onWheelZoom;

  // Release lock when user clicks outside the canvas frame or presses Escape
  useEffect(() => {
    if (!active) return;
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setActive(false);
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') setActive(false);
    }
    window.addEventListener('pointerdown', handleOutside, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [active]);

  // Attach non-passive wheel listener ONLY while active so normal page scroll is completely unaffected
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    function handleWheel(e) {
      e.preventDefault();
      zoomCbRef.current(e);
    }
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [active, canvasRef]);

  return {
    active,
    activate: () => setActive(true),
    deactivate: () => setActive(false),
    toggle: () => setActive((v) => !v),
    containerRef,
  };
}
