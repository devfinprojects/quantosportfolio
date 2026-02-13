import { useEffect, useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { SectorRotationEngine, type SectorScore, type RotationSnapshot } from '../services/sectorRotation';
import { TelegramService } from '../services/telegram';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ScatterChart, Scatter, ZAxis, Legend } from 'recharts';
import { ArrowUpRight, ArrowDownRight, BarChart3, Send, RefreshCw, Layers, Zap, Target, Activity, ChevronDown, ChevronUp } from 'lucide-react';

const TIMEFRAMES = ['1D', '1W', '1M', '3M', '6M', '1Y'];
const MARKETS = ['US', 'India', 'All'] as const;

function PhaseQuadrant({ scores }: { scores: SectorScore[] }) {
  const data = scores.map(s => ({
    x: s.relativeStrength,
    y: s.momentum,
    z: s.compositeStrength,
    name: s.sector,
    phase: s.phase,
    fill: s.phaseColor,
  }));

  return (
    <div className="metric-card rounded-xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-1 flex items-center gap-2">
        <Target className="w-4 h-4 text-purple-400" /> Rotation Quadrant (RRG Style)
      </h3>
      <p className="text-[10px] text-slate-500 mb-3">X = Relative Strength vs Benchmark | Y = Momentum Delta</p>
      <div className="h-72 relative">
        {/* Quadrant labels */}
        <div className="absolute top-2 right-4 text-[9px] font-bold text-emerald-500/60 z-10">LEADING</div>
        <div className="absolute top-2 left-4 text-[9px] font-bold text-blue-500/60 z-10">IMPROVING</div>
        <div className="absolute bottom-8 left-4 text-[9px] font-bold text-red-500/60 z-10">LAGGING</div>
        <div className="absolute bottom-8 right-4 text-[9px] font-bold text-yellow-500/60 z-10">WEAKENING</div>
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis type="number" dataKey="x" name="Rel Strength" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} domain={['auto', 'auto']} />
            <YAxis type="number" dataKey="y" name="Momentum" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} domain={['auto', 'auto']} />
            <ZAxis type="number" dataKey="z" range={[60, 400]} />
            <Tooltip
              contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }}
              formatter={(val: number | undefined) => (val ?? 0).toFixed(2)}
              labelFormatter={() => ''}
              content={({ payload }) => {
                if (!payload?.[0]) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-[#1a2236] border border-slate-700 rounded-lg p-2 text-xs">
                    <p className="font-bold text-white">{d.name}</p>
                    <p className="text-slate-400">Rel Strength: {d.x.toFixed(2)}</p>
                    <p className="text-slate-400">Momentum: {d.y.toFixed(2)}</p>
                    <p style={{ color: d.fill }} className="font-semibold">{d.phase} | Score: {d.z.toFixed(0)}</p>
                  </div>
                );
              }}
            />
            <Scatter data={data}>
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.fill} stroke={entry.fill} strokeWidth={1} fillOpacity={0.8} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        {/* Crosshair lines */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-700/50 pointer-events-none" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-slate-700/50 pointer-events-none" />
      </div>
    </div>
  );
}

function StrengthRadar({ scores }: { scores: SectorScore[] }) {
  const top6 = scores.slice(0, 6);
  const radarData = [
    { metric: 'Momentum', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), Math.max(0, Math.min(100, 50 + s.momentum * 10))])) },
    { metric: 'RelStr', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), Math.max(0, Math.min(100, 50 + s.relativeStrength * 5))])) },
    { metric: 'Volume', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), s.volumeStrength])) },
    { metric: 'Breadth', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), s.breadth])) },
    { metric: 'Trend', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), s.trendScore])) },
    { metric: 'RSI', ...Object.fromEntries(top6.map(s => [s.sector.substring(0, 8), s.rsi14])) },
  ];

  const colors = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7'];

  return (
    <div className="metric-card rounded-xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
        <Activity className="w-4 h-4 text-cyan-400" /> Top 6 Sector Strength Radar
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid stroke="#1e293b" />
            <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <PolarRadiusAxis tick={{ fill: '#64748b', fontSize: 8 }} domain={[0, 100]} />
            {top6.map((s, i) => (
              <Radar key={s.sector} name={s.sector.substring(0, 8)} dataKey={s.sector.substring(0, 8)} stroke={colors[i]} fill={colors[i]} fillOpacity={0.1} strokeWidth={2} />
            ))}
            <Legend wrapperStyle={{ fontSize: 10 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function HeatmapGrid({ scores, timeframe }: { scores: SectorScore[]; timeframe: string }) {
  const getChange = (s: SectorScore) => {
    switch (timeframe) {
      case '1D': return s.change1D;
      case '1W': return s.change1W;
      case '1M': return s.change1M;
      case '3M': return s.change3M;
      case '6M': return s.change6M;
      case '1Y': return s.change1Y;
      default: return s.change1M;
    }
  };

  const sorted = [...scores].sort((a, b) => getChange(b) - getChange(a));
  const maxAbsChange = Math.max(...sorted.map(s => Math.abs(getChange(s))), 1);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
      {sorted.map(s => {
        const change = getChange(s);
        const intensity = Math.min(1, Math.abs(change) / maxAbsChange);
        const bg = change > 0
          ? `rgba(34, 197, 94, ${0.15 + intensity * 0.55})`
          : `rgba(239, 68, 68, ${0.15 + intensity * 0.55})`;

        return (
          <div key={s.etf} className="rounded-lg p-3 text-center transition-all hover:scale-105 cursor-pointer border border-slate-800/50 hover:border-slate-600" style={{ background: bg }}>
            <p className="text-[10px] text-white/90 font-bold truncate">{s.sector}</p>
            <p className="text-[9px] text-white/50 font-mono">{s.etf}</p>
            <p className={`text-lg font-black font-mono mt-1 ${change >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
              {change >= 0 ? '+' : ''}{change.toFixed(2)}%
            </p>
            <div className="flex items-center justify-center gap-1 mt-1">
              <span className="text-[8px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: s.phaseColor + '30', color: s.phaseColor }}>
                {s.phase}
              </span>
            </div>
            <p className="text-[9px] text-white/40 mt-1 font-mono">Score: {s.compositeStrength.toFixed(0)}</p>
          </div>
        );
      })}
    </div>
  );
}

function MultiTimeframeBar({ scores }: { scores: SectorScore[] }) {
  const chartData = scores.map(s => ({
    name: s.sector.length > 12 ? s.sector.substring(0, 12) + '…' : s.sector,
    '1D': s.change1D,
    '1W': s.change1W,
    '1M': s.change1M,
    '3M': s.change3M,
    '6M': s.change6M,
  }));

  return (
    <div className="metric-card rounded-xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-indigo-400" /> Multi-Timeframe Performance (%)
      </h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ left: 80 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} />
            <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} width={80} />
            <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 10, color: '#fff' }} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            <Bar dataKey="1D" fill="#6366f1" barSize={4} radius={[0, 2, 2, 0]} />
            <Bar dataKey="1W" fill="#22c55e" barSize={4} radius={[0, 2, 2, 0]} />
            <Bar dataKey="1M" fill="#f59e0b" barSize={4} radius={[0, 2, 2, 0]} />
            <Bar dataKey="3M" fill="#ef4444" barSize={4} radius={[0, 2, 2, 0]} />
            <Bar dataKey="6M" fill="#06b6d4" barSize={4} radius={[0, 2, 2, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function SectorHeatmap() {
  const { apiKeys } = useStore();
  const [scores, setScores] = useState<SectorScore[]>([]);
  const [market, setMarket] = useState<'US' | 'India' | 'All'>('US');
  const [timeframe, setTimeframe] = useState('1M');
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<'compositeStrength' | 'change1D' | 'change1M' | 'change3M' | 'rsi14'>('compositeStrength');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [view, setView] = useState<'heatmap' | 'table' | 'quadrant'>('heatmap');
  const [usSnapshot, setUsSnapshot] = useState<RotationSnapshot | null>(null);
  const [indiaSnapshot, setIndiaSnapshot] = useState<RotationSnapshot | null>(null);

  const scan = async () => {
    setLoading(true);
    const data = await SectorRotationEngine.getSectorScores(market, apiKeys, timeframe);
    setScores(data);
    const us = SectorRotationEngine.getRotationSnapshot(data.filter(s => s.market === 'US'), 'US');
    const india = SectorRotationEngine.getRotationSnapshot(data.filter(s => s.market === 'India'), 'India');
    setUsSnapshot(us);
    setIndiaSnapshot(india);
    setLoading(false);

    // Alert on major rotation
        if (apiKeys.telegramBotToken && apiKeys.telegramChatId) {
        const riskOff = data.filter(s => s.phase === 'Lagging').length;
        const riskOn = data.filter(s => s.phase === 'Leading').length;
        if (riskOff > riskOn * 2) {
          TelegramService.sendAlert(apiKeys, 'Sector Rotation Alert', `Regime: RISK-OFF | Lagging: ${riskOff} | Leading: ${riskOn}\n${data.filter(s => s.phase === 'Lagging').slice(0, 5).map(s => `${s.sector}: ${s.change1M.toFixed(1)}%`).join(', ')}`, 'warning');
        }
      }
  };

  useEffect(() => { scan(); }, [market, timeframe]);

  const sorted = useMemo(() => {
    return [...scores].sort((a, b) => {
      const aVal = a[sortBy] as number;
      const bVal = b[sortBy] as number;
      return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
    });
  }, [scores, sortBy, sortDir]);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(col); setSortDir('desc'); }
  };

  const phaseCount = useMemo(() => ({
    Leading: scores.filter(s => s.phase === 'Leading').length,
    Improving: scores.filter(s => s.phase === 'Improving').length,
    Weakening: scores.filter(s => s.phase === 'Weakening').length,
    Lagging: scores.filter(s => s.phase === 'Lagging').length,
  }), [scores]);

  const avgStrength = scores.length ? +(scores.reduce((a, b) => a + b.compositeStrength, 0) / scores.length).toFixed(1) : 0;
  const topSector = scores[0];
  const bottomSector = scores[scores.length - 1];

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" /> Sector Rotation Engine
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Proprietary multi-timeframe sector strength & rotation phase analysis</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Market Filter */}
          <div className="flex bg-slate-800/50 rounded-lg p-0.5">
            {MARKETS.map(m => (
              <button key={m} onClick={() => setMarket(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${market === m ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                {m === 'All' ? '🌍 All' : m === 'US' ? '🇺🇸 US' : '🇮🇳 India'}
              </button>
            ))}
          </div>
          {/* Timeframe */}
          <div className="flex bg-slate-800/50 rounded-lg p-0.5">
            {TIMEFRAMES.map(tf => (
              <button key={tf} onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1.5 text-[10px] font-bold rounded-md transition-all ${timeframe === tf ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                {tf}
              </button>
            ))}
          </div>
          {/* View Toggle */}
          <div className="flex bg-slate-800/50 rounded-lg p-0.5">
            {(['heatmap', 'quadrant', 'table'] as const).map(v => (
              <button key={v} onClick={() => setView(v)}
                className={`px-2.5 py-1.5 text-[10px] font-bold rounded-md transition-all capitalize ${view === v ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={scan} disabled={loading} className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Rotation Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Avg Strength</p>
          <p className="text-2xl font-black font-mono text-white">{avgStrength}</p>
          <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${avgStrength}%`, background: avgStrength > 60 ? '#22c55e' : avgStrength > 40 ? '#eab308' : '#ef4444' }} />
          </div>
        </div>
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Leading</p>
          <p className="text-2xl font-black font-mono text-emerald-400">{phaseCount.Leading}</p>
          <p className="text-[9px] text-emerald-600">Strong momentum</p>
        </div>
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Improving</p>
          <p className="text-2xl font-black font-mono text-blue-400">{phaseCount.Improving}</p>
          <p className="text-[9px] text-blue-600">Gaining strength</p>
        </div>
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Weakening</p>
          <p className="text-2xl font-black font-mono text-yellow-400">{phaseCount.Weakening}</p>
          <p className="text-[9px] text-yellow-600">Losing momentum</p>
        </div>
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Lagging</p>
          <p className="text-2xl font-black font-mono text-red-400">{phaseCount.Lagging}</p>
          <p className="text-[9px] text-red-600">Underperforming</p>
        </div>
        <div className="metric-card rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-500 uppercase font-bold">Sectors</p>
          <p className="text-2xl font-black font-mono text-white">{scores.length}</p>
          <p className="text-[9px] text-slate-500">{market} Universe</p>
        </div>
      </div>

      {/* Regime & Cycle Phase Banners */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {(market === 'US' || market === 'All') && usSnapshot && (
          <div className={`rounded-xl p-4 border ${usSnapshot.regime === 'Risk-On' ? 'border-emerald-600/30 bg-emerald-950/20' : usSnapshot.regime === 'Risk-Off' ? 'border-red-600/30 bg-red-950/20' : 'border-yellow-600/30 bg-yellow-950/20'}`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">🇺🇸 US Rotation Regime</h3>
              <span className={`text-xs font-bold px-2 py-1 rounded-lg ${usSnapshot.regime === 'Risk-On' ? 'bg-emerald-600/30 text-emerald-400' : usSnapshot.regime === 'Risk-Off' ? 'bg-red-600/30 text-red-400' : 'bg-yellow-600/30 text-yellow-400'}`}>
                {usSnapshot.regime}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500 font-semibold mb-1">Cycle Phase</p>
                <p className="text-white font-bold">{usSnapshot.cyclePhase}</p>
              </div>
              <div>
                <p className="text-slate-500 font-semibold mb-1">Rotation</p>
                <p className="text-slate-300">{usSnapshot.rotationDirection}</p>
              </div>
              <div>
                <p className="text-emerald-500/80 font-semibold mb-1">Leading</p>
                <p className="text-slate-300 text-[10px]">{usSnapshot.leadingSectors.join(', ') || 'None'}</p>
              </div>
              <div>
                <p className="text-red-500/80 font-semibold mb-1">Lagging</p>
                <p className="text-slate-300 text-[10px]">{usSnapshot.laggingSectors.join(', ') || 'None'}</p>
              </div>
            </div>
          </div>
        )}
        {(market === 'India' || market === 'All') && indiaSnapshot && (
          <div className={`rounded-xl p-4 border ${indiaSnapshot.regime === 'Risk-On' ? 'border-emerald-600/30 bg-emerald-950/20' : indiaSnapshot.regime === 'Risk-Off' ? 'border-red-600/30 bg-red-950/20' : 'border-yellow-600/30 bg-yellow-950/20'}`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">🇮🇳 India Rotation Regime</h3>
              <span className={`text-xs font-bold px-2 py-1 rounded-lg ${indiaSnapshot.regime === 'Risk-On' ? 'bg-emerald-600/30 text-emerald-400' : indiaSnapshot.regime === 'Risk-Off' ? 'bg-red-600/30 text-red-400' : 'bg-yellow-600/30 text-yellow-400'}`}>
                {indiaSnapshot.regime}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500 font-semibold mb-1">Cycle Phase</p>
                <p className="text-white font-bold">{indiaSnapshot.cyclePhase}</p>
              </div>
              <div>
                <p className="text-slate-500 font-semibold mb-1">Rotation</p>
                <p className="text-slate-300">{indiaSnapshot.rotationDirection}</p>
              </div>
              <div>
                <p className="text-emerald-500/80 font-semibold mb-1">Leading</p>
                <p className="text-slate-300 text-[10px]">{indiaSnapshot.leadingSectors.join(', ') || 'None'}</p>
              </div>
              <div>
                <p className="text-red-500/80 font-semibold mb-1">Lagging</p>
                <p className="text-slate-300 text-[10px]">{indiaSnapshot.laggingSectors.join(', ') || 'None'}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top & Bottom */}
      {topSector && bottomSector && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="metric-card rounded-xl p-4 border border-emerald-800/30">
            <div className="flex items-center gap-2 mb-2">
              <ArrowUpRight className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400 uppercase">#1 Strongest Sector</span>
            </div>
            <p className="text-lg font-black text-white">{topSector.sector}</p>
            <div className="flex items-center gap-4 mt-2 text-[10px]">
              <span className="text-slate-400">Composite: <span className="text-emerald-400 font-bold">{topSector.compositeStrength}</span></span>
              <span className="text-slate-400">Phase: <span style={{ color: topSector.phaseColor }} className="font-bold">{topSector.phase}</span></span>
              <span className="text-slate-400">RSI: <span className="text-white font-mono">{topSector.rsi14}</span></span>
              <span className="text-slate-400">1M: <span className={topSector.change1M >= 0 ? 'text-emerald-400' : 'text-red-400'}>{topSector.change1M.toFixed(1)}%</span></span>
            </div>
          </div>
          <div className="metric-card rounded-xl p-4 border border-red-800/30">
            <div className="flex items-center gap-2 mb-2">
              <ArrowDownRight className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold text-red-400 uppercase">#Last Weakest Sector</span>
            </div>
            <p className="text-lg font-black text-white">{bottomSector.sector}</p>
            <div className="flex items-center gap-4 mt-2 text-[10px]">
              <span className="text-slate-400">Composite: <span className="text-red-400 font-bold">{bottomSector.compositeStrength}</span></span>
              <span className="text-slate-400">Phase: <span style={{ color: bottomSector.phaseColor }} className="font-bold">{bottomSector.phase}</span></span>
              <span className="text-slate-400">RSI: <span className="text-white font-mono">{bottomSector.rsi14}</span></span>
              <span className="text-slate-400">1M: <span className={bottomSector.change1M >= 0 ? 'text-emerald-400' : 'text-red-400'}>{bottomSector.change1M.toFixed(1)}%</span></span>
            </div>
          </div>
        </div>
      )}

      {/* Main View */}
      {view === 'heatmap' && (
        <>
          <div className="metric-card rounded-xl p-4">
            <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" /> Sector Heatmap — {timeframe} Change
            </h3>
            <HeatmapGrid scores={scores} timeframe={timeframe} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <MultiTimeframeBar scores={sorted.slice(0, 15)} />
            <StrengthRadar scores={sorted} />
          </div>
        </>
      )}

      {view === 'quadrant' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PhaseQuadrant scores={scores} />
          <StrengthRadar scores={sorted} />
          <MultiTimeframeBar scores={sorted.slice(0, 15)} />
          <div className="metric-card rounded-xl p-4">
            <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" /> Composite Strength Rankings
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sorted.map(s => ({ name: s.sector.length > 14 ? s.sector.substring(0, 14) + '…' : s.sector, score: s.compositeStrength, phase: s.phase }))} layout="vertical" margin={{ left: 100 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} width={100} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 10, color: '#fff' }} />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={12}>
                    {sorted.map((s) => (
                      <Cell key={s.etf} fill={s.compositeStrength > 65 ? '#22c55e' : s.compositeStrength > 45 ? '#eab308' : '#ef4444'} fillOpacity={0.8} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {view === 'table' && (
        <div className="metric-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50">
                  <th className="text-left p-3 text-slate-500 font-bold">#</th>
                  <th className="text-left p-3 text-slate-500 font-bold">Sector</th>
                  <th className="text-left p-3 text-slate-500 font-bold">ETF</th>
                  <th className="text-left p-3 text-slate-500 font-bold">Mkt</th>
                  <th className="text-center p-3 text-slate-500 font-bold cursor-pointer hover:text-white" onClick={() => handleSort('compositeStrength')}>
                    Score {sortBy === 'compositeStrength' && (sortDir === 'desc' ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronUp className="w-3 h-3 inline" />)}
                  </th>
                  <th className="text-center p-3 text-slate-500 font-bold">Phase</th>
                  <th className="text-right p-3 text-slate-500 font-bold cursor-pointer hover:text-white" onClick={() => handleSort('change1D')}>
                    1D {sortBy === 'change1D' && (sortDir === 'desc' ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronUp className="w-3 h-3 inline" />)}
                  </th>
                  <th className="text-right p-3 text-slate-500 font-bold">1W</th>
                  <th className="text-right p-3 text-slate-500 font-bold cursor-pointer hover:text-white" onClick={() => handleSort('change1M')}>
                    1M {sortBy === 'change1M' && (sortDir === 'desc' ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronUp className="w-3 h-3 inline" />)}
                  </th>
                  <th className="text-right p-3 text-slate-500 font-bold cursor-pointer hover:text-white" onClick={() => handleSort('change3M')}>
                    3M {sortBy === 'change3M' && (sortDir === 'desc' ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronUp className="w-3 h-3 inline" />)}
                  </th>
                  <th className="text-right p-3 text-slate-500 font-bold">6M</th>
                  <th className="text-right p-3 text-slate-500 font-bold">1Y</th>
                  <th className="text-center p-3 text-slate-500 font-bold cursor-pointer hover:text-white" onClick={() => handleSort('rsi14')}>
                    RSI {sortBy === 'rsi14' && (sortDir === 'desc' ? <ChevronDown className="w-3 h-3 inline" /> : <ChevronUp className="w-3 h-3 inline" />)}
                  </th>
                  <th className="text-center p-3 text-slate-500 font-bold">MACD</th>
                  <th className="text-center p-3 text-slate-500 font-bold">SMA</th>
                  <th className="text-center p-3 text-slate-500 font-bold">Signal</th>
                  <th className="text-center p-3 text-slate-500 font-bold">Alert</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.etf} className="border-b border-slate-800/30 hover:bg-slate-800/30 transition-colors">
                    <td className="p-3 text-slate-600 font-mono">{s.rank}</td>
                    <td className="p-3 font-semibold text-white">{s.sector}</td>
                    <td className="p-3 font-mono text-indigo-400">{s.etf}</td>
                    <td className="p-3">{s.market === 'US' ? '🇺🇸' : '🇮🇳'}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-10 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${s.compositeStrength}%`, background: s.compositeStrength > 65 ? '#22c55e' : s.compositeStrength > 45 ? '#eab308' : '#ef4444' }} />
                        </div>
                        <span className="font-bold font-mono text-white">{s.compositeStrength.toFixed(0)}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: s.phaseColor + '25', color: s.phaseColor }}>
                        {s.phase}
                      </span>
                    </td>
                    {[s.change1D, s.change1W, s.change1M, s.change3M, s.change6M, s.change1Y].map((c, idx) => (
                      <td key={idx} className={`p-3 text-right font-mono font-semibold ${c >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {c >= 0 ? '+' : ''}{c.toFixed(2)}%
                      </td>
                    ))}
                    <td className={`p-3 text-center font-mono font-bold ${s.rsi14 > 70 ? 'text-red-400' : s.rsi14 < 30 ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {s.rsi14.toFixed(0)}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`text-[9px] font-bold ${s.macdSignal === 'Bullish' ? 'text-emerald-400' : s.macdSignal === 'Bearish' ? 'text-red-400' : 'text-slate-500'}`}>
                        {s.macdSignal === 'Bullish' ? '▲' : s.macdSignal === 'Bearish' ? '▼' : '—'}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex justify-center gap-0.5">
                        <span className={`w-2 h-2 rounded-full ${s.aboveSma20 ? 'bg-emerald-500' : 'bg-red-500'}`} title="SMA20" />
                        <span className={`w-2 h-2 rounded-full ${s.aboveSma50 ? 'bg-emerald-500' : 'bg-red-500'}`} title="SMA50" />
                        <span className={`w-2 h-2 rounded-full ${s.aboveSma200 ? 'bg-emerald-500' : 'bg-red-500'}`} title="SMA200" />
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                        s.signal.includes('Overweight') ? 'bg-emerald-900/50 text-emerald-400' :
                        s.signal.includes('Underweight') ? 'bg-red-900/50 text-red-400' :
                        s.signal === 'Accumulate' ? 'bg-blue-900/50 text-blue-400' :
                        s.signal === 'Watch' ? 'bg-yellow-900/50 text-yellow-400' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {s.signal}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button onClick={() => {
                        if (apiKeys.telegramBotToken && apiKeys.telegramChatId) {
                          TelegramService.sendAlert(apiKeys, `SECTOR: ${s.sector}`, `Score: ${s.compositeStrength} | Phase: ${s.phase} | 1D: ${s.change1D.toFixed(2)}% | 1M: ${s.change1M.toFixed(2)}%`, 'info');
                        }
                      }} className="p-1 rounded hover:bg-slate-700 text-slate-500 hover:text-indigo-400 transition-colors">
                        <Send className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading && (
        <div className="fixed bottom-4 right-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-xs font-medium animate-pulse flex items-center gap-2">
          <RefreshCw className="w-3 h-3 animate-spin" /> Scanning {market} sectors...
        </div>
      )}
    </div>
  );
}
