import { useCallback, useEffect, useRef, useState } from 'react';
import { CampusHUD } from './components/CampusHUD';
import {
  CampusSceneManager,
  LabelProjection,
} from './three/CampusSceneManager';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<CampusSceneManager | null>(null);
  const labelElementRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;

  const handleProjectLabels = useCallback((projections: LabelProjection[]) => {
    for (let i = 0; i < projections.length; i++) {
      const p = projections[i];
      const el = labelElementRefs.current[p.id];
      if (!el) continue;

      if (!p.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        el.style.transform = 'translate3d(-9999px, -9999px, 0)';
      } else {
        const isSelected = selectedIdRef.current === p.id;
        const scale = isSelected ? 1.08 : p.distance > 110 ? 0.88 : 1.0;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale})`;
      }
    }
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const manager = new CampusSceneManager(mount, {
      onSelectBuilding: (id) => {
        setSelectedId(id);
      },
      onProjectLabels: handleProjectLabels,
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    managerRef.current = manager;

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, [handleProjectLabels]);

  useEffect(() => {
    managerRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    if (!autoCycle) return;
    let last = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.2);
      last = now;
      setTimeOfDay((prev) => (prev + dt * 0.9) % 24);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafId);
  }, [autoCycle]);

  const handleSelectBuilding = useCallback((id: string) => {
    setSelectedId(id);
    managerRef.current?.focusBuilding(id);
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedId(null);
    managerRef.current?.resetOverview();
  }, []);

  const handleChangeTime = useCallback((hours: number) => {
    setAutoCycle(false);
    setTimeOfDay(hours);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <h2 className="font-display text-lg font-bold">
              กำลังกู้คืนการแสดงผล 3 มิติ
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              กราฟิก WebGL ถูกพักชั่วคราว กรุณารอสักครู่หรือโหลดหน้าเว็บใหม่อีกครั้ง
            </p>
          </div>
        </div>
      )}

      <CampusHUD
        selectedId={selectedId}
        onSelectBuilding={handleSelectBuilding}
        onResetOverview={handleResetOverview}
        timeOfDay={timeOfDay}
        onChangeTime={handleChangeTime}
        autoCycle={autoCycle}
        onToggleAutoCycle={() => setAutoCycle((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        labelElementRefs={labelElementRefs}
      />
    </main>
  );
}
