"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPoint } from "@/lib/portfolio";
import type { EnrichedInvestment } from "@/lib/yield";
import { MS_PER_DAY } from "@/lib/yield";
import { cn } from "@/lib/format";

interface EarningsChartProps {
  series14d: ChartPoint[];
  series30d: ChartPoint[];
  investments: EnrichedInvestment[];
  serverNow: string;
}

interface LiveChartPoint {
  timestamp: number;
  estimatedYieldFcfa: number;
}

const LIVE_WINDOW_MS = 60 * 60 * 1000;
const LIVE_STEP_MS = 30 * 1000;
const MINUTE_MS = 60 * 1000;
const IRREGULAR_GROWTH_BUCKET_MS = LIVE_STEP_MS;
const MIN_LIVE_ZOOM_MINUTES = 1;
const MAX_LIVE_ZOOM_MINUTES = LIVE_WINDOW_MS / MINUTE_MS;

interface LiveChartView {
  windowMinutes: number;
  offsetMinutes: number;
}

interface PointerPosition {
  x: number;
  y: number;
}

type LiveChartPointerGesture =
  | {
      type: "pan";
      startX: number;
      startOffsetMinutes: number;
      windowMinutes: number;
      plotLeft: number;
      plotWidth: number;
    }
  | {
      type: "pinch";
      startDistance: number;
      startWindowMinutes: number;
      startOffsetMinutes: number;
      startRatio: number;
      plotLeft: number;
      plotWidth: number;
    };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function resizeLiveView(
  current: LiveChartView,
  nextWindowMinutes: number,
  anchorRatio: number
): LiveChartView {
  const windowMinutes = clamp(
    nextWindowMinutes,
    MIN_LIVE_ZOOM_MINUTES,
    MAX_LIVE_ZOOM_MINUTES
  );
  const offsetMinutes = clamp(
    current.offsetMinutes +
      (current.windowMinutes - windowMinutes) * (1 - anchorRatio),
    0,
    MAX_LIVE_ZOOM_MINUTES - windowMinutes
  );

  return { windowMinutes, offsetMinutes };
}

function getChartPlotBounds(container: HTMLDivElement) {
  const grid = container.querySelector<SVGGElement>(".recharts-cartesian-grid");
  const bounds = grid?.getBoundingClientRect();
  return bounds && bounds.width > 0 ? bounds : container.getBoundingClientRect();
}

function getLiveYAxisMax(points: LiveChartPoint[]) {
  const highestValue = points.reduce(
    (highest, point) => Math.max(highest, point.estimatedYieldFcfa),
    0
  );
  const targetMax = Math.max(1, highestValue);
  const roughStep = targetMax / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const stepMultiplier =
    normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10;
  const step = stepMultiplier * magnitude;

  return Math.ceil(targetMax / step) * step;
}

function formatFcfaTick(val: number) {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1).replace(".0", "")}M`;
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}k`;
  }
  return Number.isInteger(val) ? `${val}` : val.toFixed(2);
}

function formatFcfaCentimeTick(val: number) {
  return val
    .toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    .replace(/[\u202f\u00a0]/g, " ");
}

function formatFcfaTooltip(val: number) {
  return `${Math.round(val)
    .toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
    .replace(/[\u202f\u00a0]/g, " ")} FCFA`;
}

function formatFcfaEstimate(val: number) {
  return val
    .toLocaleString("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    .replace(/[\u202f\u00a0]/g, " ");
}

function formatTimeUtc(timestamp: number) {
  const date = new Date(timestamp);
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes()
  ).padStart(2, "0")}`;
}

function getEstimatedYieldCents(
  investments: EnrichedInvestment[],
  timestamp: number,
  periodStartMs: number
) {
  return investments.reduce((total, investment) => {
    if (
      investment.status !== "active" ||
      investment.remainingDays <= 0 ||
      investment.dailyPayoutCents <= 0
    ) {
      return total;
    }

    const lastClaimedMs = new Date(investment.lastClaimedAt).getTime();
    const investmentStartedMs = new Date(investment.startedAt).getTime();
    const cycleStartMs = Math.max(
      periodStartMs,
      investmentStartedMs,
      lastClaimedMs
    );
    const cycleEndMs =
      lastClaimedMs + investment.remainingDays * MS_PER_DAY;
    const elapsedMs = Math.max(
      0,
      Math.min(timestamp, cycleEndMs) - cycleStartMs
    );

    return total + (investment.dailyPayoutCents * elapsedMs) / MS_PER_DAY;
  }, 0);
}

function getIrregularGrowthMultiplier(timestamp: number) {
  let value = Math.floor(timestamp / IRREGULAR_GROWTH_BUCKET_MS) | 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  value ^= value >>> 16;
  return (value >>> 0) / 0xffffffff;
}

function buildLiveSeries(
  investments: EnrichedInvestment[],
  startMs: number,
  endMs: number
): LiveChartPoint[] {
  const timestamps = [startMs];
  const firstStepMs = Math.ceil(startMs / LIVE_STEP_MS) * LIVE_STEP_MS;

  for (let timestamp = firstStepMs; timestamp < endMs; timestamp += LIVE_STEP_MS) {
    if (timestamp > startMs) timestamps.push(timestamp);
  }

  if (endMs > startMs) timestamps.push(endMs);
  const finalEstimateCents = getEstimatedYieldCents(investments, endMs, startMs);
  const durationMs = Math.max(1, endMs - startMs);

  return timestamps.map((timestamp, index) => {
    const progress =
      timestamps.length <= 1
        ? 1
        : clamp((timestamp - startMs) / durationMs, 0, 1);
    const baselineCents = finalEstimateCents * progress;
    const volatilityEnvelope =
      timestamps.length <= 1 ? 0 : Math.sin(Math.PI * progress);
    const marketNoise = getIrregularGrowthMultiplier(timestamp) * 2 - 1;
    const marketWave =
      Math.sin(progress * Math.PI * 6) * 0.048 +
      Math.sin(progress * Math.PI * 14 + 0.9) * 0.026 +
      marketNoise * 0.018;
    const visualDeviationCents =
      finalEstimateCents * marketWave * volatilityEnvelope;
    const estimatedYieldFcfa =
      index === 0
        ? 0
        : index === timestamps.length - 1
          ? finalEstimateCents / 100
          : Math.max(0, (baselineCents + visualDeviationCents) / 100);

    return { timestamp, estimatedYieldFcfa };
  });
}

export function EarningsChart({
  series14d,
  series30d,
  investments,
  serverNow,
}: EarningsChartProps) {
  const hasActiveInvestments = investments.some(
    (investment) =>
      investment.status === "active" &&
      investment.remainingDays > 0 &&
      investment.dailyPayoutCents > 0
  );
  const has14dEarnings = series14d.some((point) => point.dailyYieldFcfa > 0);
  const has30dEarnings = series30d.some((point) => point.dailyYieldFcfa > 0);
  const [view, setView] = useState<"live" | "history">(() =>
    !hasActiveInvestments && (has14dEarnings || has30dEarnings)
      ? "history"
      : "live"
  );
  const [range, setRange] = useState<"14d" | "30d">(() =>
    !hasActiveInvestments && !has14dEarnings && has30dEarnings ? "30d" : "14d"
  );
  const [metric, setMetric] = useState<"cumulative" | "daily">("cumulative");
  const [liveView, setLiveView] = useState<LiveChartView>({
    windowMinutes: MAX_LIVE_ZOOM_MINUTES,
    offsetMinutes: 0,
  });
  const [nowMs, setNowMs] = useState(() => new Date(serverNow).getTime());
  const [isPanningChart, setIsPanningChart] = useState(false);
  const chartInteractionRef = useRef<HTMLDivElement>(null);
  const pointerPositionsRef = useRef(new Map<number, PointerPosition>());
  const pointerGestureRef = useRef<LiveChartPointerGesture | null>(null);
  const serverNowMs = new Date(serverNow).getTime();
  const liveNowMs = Math.max(serverNowMs, nowMs);
  const liveViewEndMs = liveNowMs - liveView.offsetMinutes * MINUTE_MS;
  const liveViewStartMs = liveViewEndMs - liveView.windowMinutes * MINUTE_MS;
  const maxLiveOffsetMinutes =
    MAX_LIVE_ZOOM_MINUTES - liveView.windowMinutes;
  const data = range === "14d" ? series14d : series30d;
  const totalInRange = data.reduce((sum, p) => sum + p.dailyYieldFcfa, 0);
  const activeInvestments = investments.filter(
    (investment) =>
      investment.status === "active" &&
      investment.remainingDays > 0 &&
      investment.dailyPayoutCents > 0
  );
  const liveSeries = useMemo(
    () => buildLiveSeries(investments, liveViewStartMs, liveViewEndMs),
    [investments, liveViewEndMs, liveViewStartMs]
  );
  const computedLiveYAxisMax = useMemo(
    () => getLiveYAxisMax(liveSeries),
    [liveSeries]
  );
  const [liveYAxisMax, setLiveYAxisMax] = useState(computedLiveYAxisMax);
  const previousLiveViewRef = useRef(liveView);
  const estimatedYieldFcfa =
    getEstimatedYieldCents(investments, liveViewEndMs, liveViewStartMs) / 100;

  const handleChartWheel = useCallback((event: WheelEvent) => {
    const container = chartInteractionRef.current;
    if (!container) return;

    const plotBounds = getChartPlotBounds(container);
    if (
      event.clientX < plotBounds.left ||
      event.clientX > plotBounds.right ||
      event.clientY < plotBounds.top ||
      event.clientY > plotBounds.bottom
    ) {
      return;
    }

    event.preventDefault();
    const anchorRatio = clamp(
      (event.clientX - plotBounds.left) / plotBounds.width,
      0,
      1
    );
    const zoomFactor = event.deltaY < 0 ? 0.8 : 1.25;
    setLiveView((current) =>
      resizeLiveView(
        current,
        current.windowMinutes * zoomFactor,
        anchorRatio
      )
    );
  }, []);

  useEffect(() => {
    const container = chartInteractionRef.current;
    if (!container || view !== "live" || activeInvestments.length === 0) {
      return;
    }

    container.addEventListener("wheel", handleChartWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleChartWheel);
  }, [activeInvestments.length, handleChartWheel, view]);

  const handleChartPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const container = chartInteractionRef.current;
    if (!container || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }

    const plotBounds = getChartPlotBounds(container);
    if (
      event.clientX < plotBounds.left ||
      event.clientX > plotBounds.right ||
      event.clientY < plotBounds.top ||
      event.clientY > plotBounds.bottom
    ) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    const pointers = pointerPositionsRef.current;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size === 1) {
      pointerGestureRef.current = {
        type: "pan",
        startX: event.clientX,
        startOffsetMinutes: liveView.offsetMinutes,
        windowMinutes: liveView.windowMinutes,
        plotLeft: plotBounds.left,
        plotWidth: plotBounds.width,
      };
      return;
    }

    const [first, second] = Array.from(pointers.values());
    const startDistance = Math.hypot(
      second.x - first.x,
      second.y - first.y
    );
    if (startDistance === 0) return;

    const startCenterX = (first.x + second.x) / 2;
    pointerGestureRef.current = {
      type: "pinch",
      startDistance,
      startWindowMinutes: liveView.windowMinutes,
      startOffsetMinutes: liveView.offsetMinutes,
      startRatio: clamp(
        (startCenterX - plotBounds.left) / plotBounds.width,
        0,
        1
      ),
      plotLeft: plotBounds.left,
      plotWidth: plotBounds.width,
    };
  };

  const handleChartPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const pointers = pointerPositionsRef.current;
    if (!pointers.has(event.pointerId)) return;

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = pointerGestureRef.current;
    if (!gesture) return;

    if (gesture.type === "pan" && pointers.size === 1) {
      const deltaX = event.clientX - gesture.startX;
      if (Math.abs(deltaX) < 2) return;

      setIsPanningChart(true);
      const offsetMinutes = clamp(
        gesture.startOffsetMinutes +
          (deltaX / gesture.plotWidth) * gesture.windowMinutes,
        0,
        MAX_LIVE_ZOOM_MINUTES - gesture.windowMinutes
      );
      setLiveView((current) => ({ ...current, offsetMinutes }));
      return;
    }

    if (gesture.type !== "pinch" || pointers.size < 2) return;

    const [first, second] = Array.from(pointers.values());
    const distance = Math.max(
      1,
      Math.hypot(second.x - first.x, second.y - first.y)
    );
    const centerX = (first.x + second.x) / 2;
    const currentRatio = clamp(
      (centerX - gesture.plotLeft) / gesture.plotWidth,
      0,
      1
    );
    const windowMinutes = clamp(
      gesture.startWindowMinutes * (gesture.startDistance / distance),
      MIN_LIVE_ZOOM_MINUTES,
      MAX_LIVE_ZOOM_MINUTES
    );
    const offsetMinutes = clamp(
      gesture.startOffsetMinutes +
        gesture.startWindowMinutes * (1 - gesture.startRatio) -
        windowMinutes * (1 - currentRatio),
      0,
      MAX_LIVE_ZOOM_MINUTES - windowMinutes
    );

    setIsPanningChart(true);
    setLiveView({ windowMinutes, offsetMinutes });
  };

  const handleChartPointerEnd = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const pointers = pointerPositionsRef.current;
    pointers.delete(event.pointerId);
    const remaining = Array.from(pointers.values());

    if (remaining.length === 0) {
      pointerGestureRef.current = null;
      setIsPanningChart(false);
      return;
    }

    const container = chartInteractionRef.current;
    if (!container) return;
    const plotBounds = getChartPlotBounds(container);
    if (remaining.length === 1) {
      pointerGestureRef.current = {
        type: "pan",
        startX: remaining[0].x,
        startOffsetMinutes: liveView.offsetMinutes,
        windowMinutes: liveView.windowMinutes,
        plotLeft: plotBounds.left,
        plotWidth: plotBounds.width,
      };
      return;
    }

    const [first, second] = remaining;
    const startDistance = Math.max(
      1,
      Math.hypot(second.x - first.x, second.y - first.y)
    );
    const centerX = (first.x + second.x) / 2;
    pointerGestureRef.current = {
      type: "pinch",
      startDistance,
      startWindowMinutes: liveView.windowMinutes,
      startOffsetMinutes: liveView.offsetMinutes,
      startRatio: clamp(
        (centerX - plotBounds.left) / plotBounds.width,
        0,
        1
      ),
      plotLeft: plotBounds.left,
      plotWidth: plotBounds.width,
    };
  };

  useEffect(() => {
    if (view !== "live" || activeInvestments.length === 0) return;

    const clockOffsetMs = serverNowMs - Date.now();
    const updateTime = () => setNowMs(Date.now() + clockOffsetMs);

    updateTime();
    const intervalId = window.setInterval(updateTime, 1000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") updateTime();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeInvestments.length, serverNowMs, view]);

  useEffect(() => {
    const previousView = previousLiveViewRef.current;
    const viewChanged =
      previousView.windowMinutes !== liveView.windowMinutes ||
      previousView.offsetMinutes !== liveView.offsetMinutes;

    setLiveYAxisMax((current) =>
      viewChanged ? computedLiveYAxisMax : Math.max(current, computedLiveYAxisMax)
    );
    previousLiveViewRef.current = liveView;
  }, [
    computedLiveYAxisMax,
    liveView,
  ]);

  return (
    <div className="flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            {view === "live"
              ? "Gains estimés en direct"
              : "Historique des gains quotidiens"}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {view === "live" ? (
              "Montant calculé depuis le début de la période affichée · heure UTC"
            ) : (
              <>
                Total encaissé sur la période :{" "}
                <span className="font-num font-semibold text-emerald-700">
                  +{formatFcfaTooltip(totalInRange)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setView("live")}
              aria-pressed={view === "live"}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                view === "live"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              En direct
            </button>
            <button
              type="button"
              onClick={() => setView("history")}
              aria-pressed={view === "history"}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                view === "history"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              Historique
            </button>
          </div>

          {view === "history" && (
            <>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMetric("cumulative")}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    metric === "cumulative"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  Cumulé
                </button>
                <button
                  type="button"
                  onClick={() => setMetric("daily")}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    metric === "daily"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  Par jour
                </button>
              </div>

              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setRange("14d")}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    range === "14d"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  14j
                </button>
                <button
                  type="button"
                  onClick={() => setRange("30d")}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    range === "30d"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  30j
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 w-full min-w-0 sm:mt-6">
        {view === "live" ? (
          activeInvestments.length === 0 ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Aucun investissement actif
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                La projection apparaîtra ici après l’activation d’un plan.
              </p>
            </div>
          ) : (
            <div className="w-full min-w-0">
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">
                    Gains estimés sur la période
                  </p>
                  <p className="font-num text-xl font-bold tracking-tight text-emerald-700">
                    +{formatFcfaEstimate(estimatedYieldFcfa)} FCFA
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  Estimation selon vos investissements
                </span>
              </div>
              <div className="mb-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 border-t-2 border-emerald-600" />
                  Gains estimés
                </span>
              </div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Contrôles du zoom"
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    aria-label="Zoomer"
                    onClick={() =>
                      setLiveView((current) =>
                        resizeLiveView(
                          current,
                          current.windowMinutes / 2,
                          1
                        )
                      )
                    }
                    disabled={liveView.windowMinutes <= MIN_LIVE_ZOOM_MINUTES}
                    className="h-8 w-8 rounded-l-lg text-base font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    aria-label="Dézoomer"
                    onClick={() =>
                      setLiveView((current) =>
                        resizeLiveView(
                          current,
                          current.windowMinutes * 2,
                          1
                        )
                      )
                    }
                    disabled={liveView.windowMinutes >= MAX_LIVE_ZOOM_MINUTES}
                    className="h-8 w-8 border-l border-slate-200 text-base font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label="Réinitialiser le zoom"
                    onClick={() =>
                      setLiveView({
                        windowMinutes: MAX_LIVE_ZOOM_MINUTES,
                        offsetMinutes: 0,
                      })
                    }
                    className="h-8 border-l border-slate-200 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
                  >
                    Tout voir
                  </button>
                </div>
                <span className="text-[11px] font-medium text-slate-600">
                  {liveView.windowMinutes} min
                </span>
                <span className="ml-auto text-[10px] tabular-nums text-slate-500">
                  {formatTimeUtc(liveViewStartMs)} –{" "}
                  {formatTimeUtc(liveViewEndMs)}
                </span>
              </div>
              <label className="mb-1 flex items-center gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Déplacer la période</span>
                <input
                  type="range"
                  min={0}
                  max={maxLiveOffsetMinutes}
                  step={0.25}
                  value={liveView.offsetMinutes}
                  onChange={(event) =>
                    setLiveView((current) => ({
                      ...current,
                      offsetMinutes: Number(event.target.value),
                    }))
                  }
                  disabled={maxLiveOffsetMinutes === 0}
                  aria-label="Déplacer la période affichée"
                  className="h-4 min-w-0 flex-1 cursor-ew-resize accent-emerald-600 disabled:cursor-not-allowed"
                />
              </label>
              <p className="mb-1 text-[10px] text-slate-400">
                Molette ou pincement pour zoomer · glisser pour déplacer
              </p>
              <div
                ref={chartInteractionRef}
                onPointerDown={handleChartPointerDown}
                onPointerMove={handleChartPointerMove}
                onPointerUp={handleChartPointerEnd}
                onPointerCancel={handleChartPointerEnd}
                className={cn(
                  "h-[220px] w-full min-w-0 touch-none select-none sm:h-[200px]",
                  isPanningChart ? "cursor-grabbing" : "cursor-grab"
                )}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={liveSeries}
                    margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="liveEarningsAreaFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#F28C18" stopOpacity={0.24} />
                        <stop offset="100%" stopColor="#F28C18" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2E8F0"
                    />
                    <XAxis
                      dataKey="timestamp"
                      type="number"
                      scale="time"
                      domain={[liveViewStartMs, liveViewEndMs]}
                      padding={{ right: 18 }}
                      axisLine={{ stroke: "#94A3B8", strokeWidth: 1 }}
                      tickLine={false}
                      tick={{ fill: "#64748B", fontSize: 11 }}
                      tickFormatter={formatTimeUtc}
                      minTickGap={24}
                    />
                    <YAxis
                      domain={[0, liveYAxisMax]}
                      width={88}
                      axisLine={{ stroke: "#94A3B8", strokeWidth: 1 }}
                      tickLine={false}
                      tick={{ fill: "#64748B", fontSize: 11 }}
                      tickFormatter={formatFcfaCentimeTick}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E2E8F0",
                        borderRadius: "12px",
                        boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                        fontSize: "12px",
                      }}
                      labelFormatter={(value) => formatTimeUtc(Number(value))}
                      formatter={(value) => [
                        `+${formatFcfaEstimate(Number(value ?? 0))} FCFA`,
                        "Gains estimés",
                      ]}
                      labelStyle={{
                        color: "#0F172A",
                        fontWeight: 600,
                        marginBottom: 4,
                      }}
                    />
                    <Area
                      type="linear"
                      dataKey="estimatedYieldFcfa"
                      name="Gains estimés"
                      stroke="#F28C18"
                      strokeWidth={2.25}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="url(#liveEarningsAreaFill)"
                      isAnimationActive={false}
                      activeDot={{
                        r: 5,
                        fill: "#059669",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                      dot={(props) => {
                        const { cx, cy, index } = props;
                        if (
                          index !== liveSeries.length - 1 ||
                          cx === undefined ||
                          cy === undefined
                        ) {
                          return null;
                        }

                        return (
                          <g transform={`translate(${cx}, ${cy})`}>
                            <title>Fin de l’estimation</title>
                            <circle
                              r={4}
                              fill="#059669"
                              stroke="#FFFFFF"
                              strokeWidth={2}
                            />
                          </g>
                        );
                      }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                La courbe commence à zéro et présente des variations haut/bas
                comme une cotation boursière. Il s’agit d’une projection
                stylisée : son montant final correspond à l’estimation calculée
                selon vos investissements actifs. Elle ne modifie ni votre solde
                ni vos retraits.
              </p>
            </div>
          )
        ) : totalInRange === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Aucun gain quotidien encaissé sur cette période
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Vos versements journaliers apparaîtront ici dès que vous réclamerez
              votre premier cycle de 24h.
            </p>
          </div>
        ) : (
          <div className="h-[300px] w-full min-w-0 sm:h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              {metric === "cumulative" ? (
                <AreaChart
                  data={data}
                  margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                >
                <defs>
                  <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  minTickGap={22}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  tickFormatter={formatFcfaTick}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    `+${formatFcfaTooltip(Number(value ?? 0))}`,
                    "Gains cumulés",
                  ]}
                  labelStyle={{ color: "#0F172A", fontWeight: 600, marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeYieldFcfa"
                  stroke="#059669"
                  strokeWidth={2.25}
                  fill="url(#emeraldAreaFill)"
                  activeDot={{ r: 5, fill: "#059669", stroke: "#FFFFFF", strokeWidth: 2 }}
                />
                </AreaChart>
              ) : (
                <BarChart
                  data={data}
                  margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  minTickGap={22}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  tickFormatter={formatFcfaTick}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    `+${formatFcfaTooltip(Number(value ?? 0))}`,
                    "Gain du jour",
                  ]}
                  labelStyle={{ color: "#0F172A", fontWeight: 600, marginBottom: 4 }}
                />
                <Bar
                  dataKey="dailyYieldFcfa"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
