import React, { useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  ListTree,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  BuildingCategory,
  CAMPUS_BUILDINGS,
  CampusBuilding,
  CATEGORY_FILTERS,
  SCHOOL_FULL_NAME,
} from '../data/campusBuildings';

interface CampusHUDProps {
  selectedId: string | null;
  onSelectBuilding: (id: string) => void;
  onResetOverview: () => void;
  timeOfDay: number;
  onChangeTime: (hours: number) => void;
  autoCycle: boolean;
  onToggleAutoCycle: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  labelElementRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}

function formatTimeTh(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} น.`;
}

function getTimePhaseTh(hours: number): { label: string; isNight: boolean } {
  if (hours >= 5.5 && hours < 9.5) return { label: 'ยามเช้า', isNight: false };
  if (hours >= 9.5 && hours < 16.5) return { label: 'กลางวัน', isNight: false };
  if (hours >= 16.5 && hours < 19.2) return { label: 'ยามเย็น', isNight: false };
  return { label: 'กลางคืน (เปิดไฟอาคาร)', isNight: true };
}

export const CampusHUD: React.FC<CampusHUDProps> = ({
  selectedId,
  onSelectBuilding,
  onResetOverview,
  timeOfDay,
  onChangeTime,
  autoCycle,
  onToggleAutoCycle,
  showLabels,
  onToggleLabels,
  labelElementRefs,
}) => {
  const [menuOpen, setMenuOpen] = useState(true);
  const [activeCategory, setActiveCategory] = useState<BuildingCategory>('all');

  const phase = getTimePhaseTh(timeOfDay);
  const isNightUI = phase.isNight;

  const filteredBuildings = useMemo(() => {
    if (activeCategory === 'all') return CAMPUS_BUILDINGS;
    return CAMPUS_BUILDINGS.filter((b) => b.category === activeCategory);
  }, [activeCategory]);

  const selectedBuilding: CampusBuilding | null = useMemo(
    () => CAMPUS_BUILDINGS.find((b) => b.id === selectedId) ?? null,
    [selectedId],
  );

  const stepBuilding = (dir: -1 | 1) => {
    if (!selectedId) {
      onSelectBuilding(CAMPUS_BUILDINGS[0].id);
      return;
    }
    const idx = CAMPUS_BUILDINGS.findIndex((b) => b.id === selectedId);
    const nextIdx =
      (idx + dir + CAMPUS_BUILDINGS.length) % CAMPUS_BUILDINGS.length;
    onSelectBuilding(CAMPUS_BUILDINGS[nextIdx].id);
  };

  const panelSurface = isNightUI
    ? 'bg-slate-900/94 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/95 text-slate-800 border-slate-200/90 shadow-lg';

  const mutedText = isNightUI ? 'text-slate-400' : 'text-slate-500';
  const dividerBorder = isNightUI ? 'border-slate-700/70' : 'border-slate-200/80';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Floating 3D-Projected Thai Building Labels */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
          showLabels ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden={!showLabels}
      >
        {CAMPUS_BUILDINGS.map((b) => {
          const isSelected = selectedId === b.id;
          return (
            <button
              key={b.id}
              ref={(el) => {
                labelElementRefs.current[b.id] = el;
              }}
              type="button"
              onClick={() => onSelectBuilding(b.id)}
              style={{
                transform: 'translate3d(-9999px, -9999px, 0)',
              }}
              className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shadow-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                isSelected
                  ? 'z-30 border-amber-400 bg-amber-500 text-slate-950 shadow-lg'
                  : isNightUI
                    ? 'z-20 border-slate-600/90 bg-slate-900/92 text-slate-100 hover:border-sky-400 hover:bg-slate-800'
                    : 'z-20 border-slate-200 bg-white/95 text-slate-800 hover:border-sky-500 hover:bg-sky-50'
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{
                  backgroundColor: isSelected ? '#0f172a' : b.accentColor,
                }}
              />
              <span>{b.shortNameTh}</span>
            </button>
          );
        })}
      </div>

      {/* Top Header Bar */}
      <header className="pointer-events-none absolute top-3 right-4 left-4 z-30 flex items-center justify-between gap-4">
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-3.5 py-2 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold tracking-tight text-white shadow-sm">
            SA·VRU
          </div>
          <div className="min-w-0">
            <h1 className="font-display truncate text-sm font-bold tracking-tight sm:text-base">
              {SCHOOL_FULL_NAME}
            </h1>
            <p className={`truncate text-xs ${mutedText}`}>
              แผนผังโรงเรียน 3 มิติ · คลิกที่อาคารหรือป้ายชื่อเพื่อเข้าชม
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleLabels}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${panelSurface} hover:border-sky-500`}
            title="ซ่อนหรือแสดงป้ายชื่ออาคาร"
          >
            {showLabels ? (
              <Eye className="h-4 w-4 text-sky-500" />
            ) : (
              <EyeOff className="h-4 w-4 text-slate-400" />
            )}
            <span className="hidden sm:inline">
              {showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetOverview}
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-md transition-colors hover:bg-sky-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ภาพรวมโรงเรียน</span>
          </button>
        </div>
      </header>

      {/* Left Menu: Building Directory (เมนูด้านซ้าย) */}
      <aside className="pointer-events-none absolute top-20 left-4 z-30 flex max-h-[calc(100vh-7.5rem)] items-start gap-2">
        {menuOpen ? (
          <div
            className={`pointer-events-auto flex max-h-[calc(100vh-8rem)] w-64 flex-col rounded-2xl border sm:w-72 ${panelSurface}`}
          >
            <div
              className={`flex items-center justify-between border-b px-3.5 py-2.5 ${dividerBorder}`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-sky-500" />
                <span className="font-display text-sm font-bold">
                  รายชื่ออาคาร ({filteredBuildings.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg p-1 transition-colors ${
                  isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
                aria-label="พับเมนูด้านซ้าย"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div
              className={`flex flex-wrap gap-1 border-b px-2.5 py-2 ${dividerBorder}`}
            >
              {CATEGORY_FILTERS.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : isNightUI
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat.labelTh}
                  </button>
                );
              })}
            </div>

            {/* Building List */}
            <div className="campus-scroll flex-1 space-y-1 overflow-y-auto p-2">
              {filteredBuildings.map((b, index) => {
                const active = selectedId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBuilding(b.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'bg-sky-600 text-white shadow-sm'
                        : isNightUI
                          ? 'hover:bg-slate-800/90'
                          : 'hover:bg-sky-50'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white tabular-nums"
                      style={{
                        backgroundColor: active ? '#0284c7' : b.accentColor,
                      }}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">
                        {b.shortNameTh}
                      </div>
                      <div
                        className={`truncate text-[11px] ${
                          active ? 'text-sky-100' : mutedText
                        }`}
                      >
                        {b.zoneTh}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors hover:border-sky-500 ${panelSurface}`}
          >
            <ListTree className="h-4 w-4 text-sky-500" />
            <span>รายชื่ออาคาร</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </aside>

      {/* Right Panel: Day / Night Time Slider (แถบปรับเวลา กลางวัน/กลางคืน ด้านขวา) */}
      <aside className="pointer-events-none absolute top-20 right-4 z-30">
        <div
          className={`pointer-events-auto w-56 rounded-2xl border p-3.5 sm:w-64 ${panelSurface}`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {phase.isNight ? (
                <Moon className="h-4 w-4 text-amber-400" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              <span className="font-display text-xs font-bold">
                เวลา กลางวัน / กลางคืน
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleAutoCycle}
              className={`rounded-lg p-1.5 transition-colors ${
                autoCycle
                  ? 'bg-sky-600 text-white'
                  : isNightUI
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              title={autoCycle ? 'หยุดเวลาอัตโนมัติ' : 'เล่นเวลาอัตโนมัติ'}
            >
              {autoCycle ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="mb-2 flex items-baseline justify-between">
            <span className="font-display text-lg font-bold tabular-nums">
              {formatTimeTh(timeOfDay)}
            </span>
            <span className={`text-[11px] font-medium ${mutedText}`}>
              {phase.label}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={24}
            step={0.1}
            value={timeOfDay}
            onChange={(e) => onChangeTime(parseFloat(e.target.value))}
            className="time-slider mb-3 w-full"
            aria-label="ปรับเวลากลางวันและกลางคืน"
          />

          <div className="grid grid-cols-4 gap-1">
            {[
              { label: 'เช้า', hour: 7.5, icon: Sunrise },
              { label: 'กลางวัน', hour: 12.0, icon: Sun },
              { label: 'เย็น', hour: 17.7, icon: Sunset },
              { label: 'กลางคืน', hour: 21.0, icon: Moon },
            ].map((preset) => {
              const Icon = preset.icon;
              const isNear = Math.abs(timeOfDay - preset.hour) < 1.2;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeTime(preset.hour)}
                  className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                    isNear
                      ? 'bg-sky-600 text-white'
                      : isNightUI
                        ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Bottom Selected Building Info Card */}
      {selectedBuilding && (
        <div className="pointer-events-none absolute right-4 bottom-4 left-4 z-30 flex justify-center">
          <div
            className={`pointer-events-auto w-full max-w-xl rounded-2xl border p-4 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`mb-1 flex flex-wrap items-center gap-1.5 text-xs ${mutedText}`}>
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: selectedBuilding.accentColor }}
                  />
                  <span>{selectedBuilding.categoryLabelTh}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedBuilding.zoneTh}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedBuilding.floorsTh}</span>
                </div>
                <h2 className="font-display text-base font-bold sm:text-lg">
                  {selectedBuilding.nameTh}
                </h2>
              </div>

              <button
                type="button"
                onClick={onResetOverview}
                className={`rounded-lg p-1.5 transition-colors ${
                  isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
                aria-label="ปิดรายละเอียดอาคาร"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${mutedText}`}>
              {selectedBuilding.descriptionTh}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepBuilding(-1)}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${dividerBorder} ${
                    isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>ก่อนหน้า</span>
                </button>
                <button
                  type="button"
                  onClick={() => stepBuilding(1)}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${dividerBorder} ${
                    isNightUI ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <span>ถัดไป</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onResetOverview}
                className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>กลับมุมมองภาพรวม</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom-Right Control Hint when no card covers bottom */}
      {!selectedBuilding && (
        <div className="pointer-events-none absolute right-4 bottom-3 z-20 hidden sm:block">
          <div
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium ${panelSurface}`}
          >
            ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนมุมมอง
          </div>
        </div>
      )}
    </div>
  );
};
