import { useState, useEffect, useMemo, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { MarketService } from '../services/marketData';
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Area, ReferenceLine, Legend, Brush
} from 'recharts';
import { Search, TrendingUp, TrendingDown, Minus, Activity, BarChart3, ChevronDown, Loader2 } from 'lucide-react';

interface OHLCV {
  date: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
}

interface ChartPoint {
  date: string;
  dateShort: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  ma20: number | null;
  ma50: number | null;
  ma200: number | null;
  vwap: number | null;
  volSma20: number | null;
  volColor: string;
  aboveMa50: boolean;
  aboveMa200: boolean;
  goldenCross: boolean;
  deathCross: boolean;
}

const PRESETS = [
  { label: 'US Mega-Cap', symbols: ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA'] },
  { label: 'India Blue Chip', symbols: ['RELIANCE.BSE', 'TCS.BSE', 'INFY.BSE', 'HDFCBANK.BSE', 'ICICIBANK.BSE'] },
  { label: 'Crypto', symbols: ['BTCUSD', 'ETHUSD', 'SOLUSD'] },
  { label: 'ETFs', symbols: ['SPY', 'QQQ', 'IWM', 'DIA', 'GLD', 'TLT'] },
];

function computeMA(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += data[j];
    result.push(+(sum / period).toFixed(2));
  }
  return result;
}

function computeVWAP(data: OHLCV[]): (number | null)[] {
  const result: (number | null)[] = [];
  let cumVolPrice = 0, cumVol = 0;
  for (let i = 0; i < data.length; i++) {
    const typical = (data[i].high + data[i].low + data[i].close) / 3;
    cumVolPrice += typical * data[i].volume;
    cumVol += data[i].volume;
    result.push(cumVol > 0 ? +(cumVolPrice / cumVol).toFixed(2) : null);
  }
  return result;
}

export default function TechnicalCharts() {
  const { apiKeys } = useStore();
  const [symbol, setSymbol] = useState('AAPL');
  const [inputVal, setInputVal] = useState('AAPL');
  const [rawData, setRawData] = useState<OHLCV[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMA20, setShowMA20] = useState(true);
  const [showMA50, setShowMA50] = useState(true);
  const [showMA200, setShowMA200] = useState(true);
  const [showVWAP, setShowVWAP] = useState(false);
  const [showVolSma, setShowVolSma] = useState(true);
  const [presetsOpen, setPresetsOpen] = useState(false);

  const fetchData = useCallback(async (sym: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await MarketService.getHistoricalExtended(sym, apiKeys, 300);
      if (!data || data.length === 0) {
        setError('No data returned. Check API keys in Settings.');
        setRawData([]);
      } else {
        setRawData(data);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch data');
    }
    setLoading(false);
  }, [apiKeys]);

  useEffect(() => { fetchData(symbol); }, [symbol, fetchData]);

  const chartData: ChartPoint[] = useMemo(() => {
    if (rawData.length === 0) return [];
    const closes = rawData.map(d => d.close);
    const volumes = rawData.map(d => d.volume);
    const ma20 = computeMA(closes, 20);
    const ma50 = computeMA(closes, 50);
    const ma200 = computeMA(closes, 200);
    const volSma20 = computeMA(volumes, 20);
    const vwap = computeVWAP(rawData);

    return rawData.map((d, i) => {
      const aboveMa50 = ma50[i] !== null && d.close > ma50[i]!;
      const aboveMa200 = ma200[i] !== null && d.close > ma200[i]!;
      const goldenCross = i > 0 && ma50[i] !== null && ma200[i] !== null && ma50[i - 1] !== null && ma200[i - 1] !== null
        && ma50[i]! > ma200[i]! && ma50[i - 1]! <= ma200[i - 1]!;
      const deathCross = i > 0 && ma50[i] !== null && ma200[i] !== null && ma50[i - 1] !== null && ma200[i - 1] !== null
        && ma50[i]! < ma200[i]! && ma50[i - 1]! >= ma200[i - 1]!;
      const volAboveAvg = volSma20[i] !== null && d.volume > volSma20[i]! * 1.5;
      return {
        date: d.date,
        dateShort: d.date.slice(5),
        close: d.close,
        open: d.open || d.close,
        high: d.high || d.close,
        low: d.low || d.close,
        volume: d.volume,
        ma20: ma20[i],
        ma50: ma50[i],
        ma200: ma200[i],
        vwap: vwap[i],
        volSma20: volSma20[i],
        volColor: volAboveAvg ? (d.close >= (d.open || d.close) ? '#22c55e' : '#ef4444') : (d.close >= (d.open || d.close) ? '#16a34a80' : '#dc262680'),
        aboveMa50,
        aboveMa200,
        goldenCross,
        deathCross,
      };
    });
  }, [rawData]);

  const signals = useMemo(() => {
    if (chartData.length === 0) return null;
    const last = chartData[chartData.length - 1];
    const goldenCrosses = chartData.filter(d => d.goldenCross);
    const deathCrosses = chartData.filter(d => d.deathCross);
    const lastGolden = goldenCrosses.length > 0 ? goldenCrosses[goldenCrosses.length - 1] : null;
    const lastDeath = deathCrosses.length > 0 ? deathCrosses[deathCrosses.length - 1] : null;

    let trendBias = 'Neutral';
    if (last.aboveMa50 && last.aboveMa200) trendBias = 'Strong Bullish';
    else if (last.aboveMa50 && !last.aboveMa200) trendBias = 'Bullish';
    else if (!last.aboveMa50 && last.aboveMa200) trendBias = 'Weakening';
    else trendBias = 'Bearish';

    const distFromMa50 = last.ma50 ? +((last.close / last.ma50 - 1) * 100).toFixed(2) : null;
    const distFromMa200 = last.ma200 ? +((last.close / last.ma200 - 1) * 100).toFixed(2) : null;

    const recentVolumes = chartData.slice(-5).map(d => d.volume);
    const avgVol = chartData.slice(-20).reduce((s, d) => s + d.volume, 0) / 20;
    const volTrend = recentVolumes.reduce((s, v) => s + v, 0) / 5 > avgVol * 1.2 ? 'Expanding' : recentVolumes.reduce((s, v) => s + v, 0) / 5 < avgVol * 0.8 ? 'Contracting' : 'Normal';

    return { trendBias, distFromMa50, distFromMa200, lastGolden, lastDeath, volTrend, last };
  }, [chartData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputVal.trim()) setSymbol(inputVal.trim().toUpperCase());
  };

  const trendColor = (bias: string) => {
    if (bias.includes('Bullish') || bias === 'Strong Bullish') return 'text-emerald-400';
    if (bias === 'Bearish') return 'text-red-400';
    return 'text-yellow-400';
  };

  const priceMin = chartData.length > 0 ? Math.min(...chartData.map(d => Math.min(d.low, d.ma200 || Infinity, d.ma50 || Infinity)).filter(v => v !== Infinity && v !== null)) * 0.98 : 0;
  const priceMax = chartData.length > 0 ? Math.max(...chartData.map(d => Math.max(d.high, d.ma200 || -Infinity, d.ma50 || -Infinity)).filter(v => v !== -Infinity && v !== null)) * 1.02 : 100;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Technical Charts — Moving Averages & Volume
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Price with 20/50/200-day MA overlays · Volume with 20-day SMA · Golden/Death cross detection</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Presets dropdown */}
          <div className="relative">
            <button onClick={() => setPresetsOpen(!presetsOpen)}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs hover:bg-slate-700">
              <BarChart3 className="w-3 h-3" /> Watchlist <ChevronDown className="w-3 h-3" />
            </button>
            {presetsOpen && (
              <div className="absolute right-0 top-full mt-1 w-56 bg-[#141a2a] border border-slate-700 rounded-lg shadow-xl z-50 p-2 max-h-64 overflow-y-auto">
                {PRESETS.map(g => (
                  <div key={g.label}>
                    <p className="text-[10px] font-bold text-slate-500 uppercase px-2 pt-2 pb-1">{g.label}</p>
                    {g.symbols.map(s => (
                      <button key={s} onClick={() => { setSymbol(s); setInputVal(s); setPresetsOpen(false); }}
                        className={`w-full text-left px-2 py-1.5 text-xs rounded hover:bg-slate-700 ${s === symbol ? 'bg-cyan-900/30 text-cyan-400' : 'text-slate-300'}`}>{s}</button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
          <form onSubmit={handleSearch} className="flex gap-1">
            <input value={inputVal} onChange={e => setInputVal(e.target.value.toUpperCase())} placeholder="Symbol"
              className="w-28 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs focus:border-cyan-500 outline-none" />
            <button type="submit" className="p-1.5 bg-cyan-600 hover:bg-cyan-500 rounded-lg"><Search className="w-3.5 h-3.5" /></button>
          </form>
        </div>
      </div>

      {/* Signal Summary Bar */}
      {signals && !loading && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Trend Bias</p>
            <p className={`text-sm font-bold ${trendColor(signals.trendBias)} flex items-center gap-1`}>
              {signals.trendBias.includes('Bullish') ? <TrendingUp className="w-3.5 h-3.5" /> : signals.trendBias === 'Bearish' ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              {signals.trendBias}
            </p>
          </div>
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Price</p>
            <p className="text-sm font-bold text-white">${signals.last.close.toFixed(2)}</p>
          </div>
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Dist from 50 MA</p>
            <p className={`text-sm font-bold ${(signals.distFromMa50 ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {signals.distFromMa50 !== null ? `${signals.distFromMa50 > 0 ? '+' : ''}${signals.distFromMa50}%` : 'N/A'}
            </p>
          </div>
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Dist from 200 MA</p>
            <p className={`text-sm font-bold ${(signals.distFromMa200 ?? 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {signals.distFromMa200 !== null ? `${signals.distFromMa200 > 0 ? '+' : ''}${signals.distFromMa200}%` : 'N/A'}
            </p>
          </div>
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Volume Trend</p>
            <p className={`text-sm font-bold ${signals.volTrend === 'Expanding' ? 'text-cyan-400' : signals.volTrend === 'Contracting' ? 'text-amber-400' : 'text-slate-300'}`}>{signals.volTrend}</p>
          </div>
          <div className="bg-[#0d1221] border border-slate-800 rounded-lg p-3">
            <p className="text-[10px] text-slate-500 uppercase">Last Cross</p>
            {signals.lastGolden && (!signals.lastDeath || signals.lastGolden.date > signals.lastDeath.date) ? (
              <p className="text-sm font-bold text-emerald-400">Golden {signals.lastGolden.date.slice(5)}</p>
            ) : signals.lastDeath ? (
              <p className="text-sm font-bold text-red-400">Death {signals.lastDeath.date.slice(5)}</p>
            ) : (
              <p className="text-sm font-bold text-slate-500">None</p>
            )}
          </div>
        </div>
      )}

      {/* Toggle Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] text-slate-500 uppercase font-bold mr-1">Overlays:</span>
        {[
          { label: '20 MA', active: showMA20, set: setShowMA20, color: 'bg-amber-500' },
          { label: '50 MA', active: showMA50, set: setShowMA50, color: 'bg-cyan-500' },
          { label: '200 MA', active: showMA200, set: setShowMA200, color: 'bg-fuchsia-500' },
          { label: 'VWAP', active: showVWAP, set: setShowVWAP, color: 'bg-orange-500' },
          { label: 'Vol SMA', active: showVolSma, set: setShowVolSma, color: 'bg-sky-500' },
        ].map(t => (
          <button key={t.label} onClick={() => t.set(!t.active)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${t.active ? 'border-slate-600 bg-slate-800 text-white' : 'border-slate-800 bg-transparent text-slate-600'}`}>
            <span className={`w-2 h-2 rounded-full ${t.active ? t.color : 'bg-slate-700'}`} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Loading / Error */}
      {loading && (
        <div className="flex items-center justify-center h-64 bg-[#0d1221] rounded-xl border border-slate-800">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
          <span className="ml-2 text-sm text-slate-400">Loading {symbol}...</span>
        </div>
      )}
      {error && !loading && (
        <div className="bg-red-900/20 border border-red-800 rounded-xl p-4 text-sm text-red-400">{error}</div>
      )}

      {/* Price Chart with MA overlays */}
      {!loading && chartData.length > 0 && (
        <div className="bg-[#0d1221] border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-300">{symbol} — Price History with Moving Averages</h2>
            <span className="text-[10px] text-slate-600">{chartData.length} trading days</span>
          </div>
          <ResponsiveContainer width="100%" height={420}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
              <defs>
                <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="dateShort" tick={{ fontSize: 10, fill: '#475569' }} interval={Math.floor(chartData.length / 12)} />
              <YAxis domain={[priceMin, priceMax]} tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={v => `$${v.toFixed(0)}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f1729', border: '1px solid #334155', borderRadius: '8px', fontSize: '11px' }}
                labelStyle={{ color: '#94a3b8', fontWeight: 'bold' }}
                formatter={(value: any, name: any) => {
                  const n = String(name || '');
                  if (n === 'close') return [`$${Number(value).toFixed(2)}`, 'Close'];
                  if (n === 'ma20') return [`$${Number(value).toFixed(2)}`, '20 MA'];
                  if (n === 'ma50') return [`$${Number(value).toFixed(2)}`, '50 MA'];
                  if (n === 'ma200') return [`$${Number(value).toFixed(2)}`, '200 MA'];
                  if (n === 'vwap') return [`$${Number(value).toFixed(2)}`, 'VWAP'];
                  return [value, n];
                }}
              />
              <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: '11px' }} />

              {/* Price area fill */}
              <Area type="monotone" dataKey="close" stroke="none" fill="url(#priceAreaGrad)" name="close" legendType="none" />

              {/* Price line */}
              <Line type="monotone" dataKey="close" stroke="#06b6d4" strokeWidth={2} dot={false} name="close" />

              {/* Moving averages */}
              {showMA20 && <Line type="monotone" dataKey="ma20" stroke="#f59e0b" strokeWidth={1.2} dot={false} name="ma20" strokeDasharray="4 2" connectNulls />}
              {showMA50 && <Line type="monotone" dataKey="ma50" stroke="#22d3ee" strokeWidth={1.5} dot={false} name="ma50" connectNulls />}
              {showMA200 && <Line type="monotone" dataKey="ma200" stroke="#d946ef" strokeWidth={1.8} dot={false} name="ma200" connectNulls />}
              {showVWAP && <Line type="monotone" dataKey="vwap" stroke="#f97316" strokeWidth={1} dot={false} name="vwap" strokeDasharray="6 3" connectNulls />}

              {/* Golden/Death Cross markers */}
              {chartData.filter(d => d.goldenCross).map(d => (
                <ReferenceLine key={`gc-${d.date}`} x={d.dateShort} stroke="#22c55e" strokeDasharray="3 3" strokeWidth={1.5} label={{ value: '★ Golden', fill: '#22c55e', fontSize: 9, position: 'top' }} />
              ))}
              {chartData.filter(d => d.deathCross).map(d => (
                <ReferenceLine key={`dc-${d.date}`} x={d.dateShort} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1.5} label={{ value: '✝ Death', fill: '#ef4444', fontSize: 9, position: 'top' }} />
              ))}

              <Brush dataKey="dateShort" height={20} stroke="#334155" fill="#0d1221" travellerWidth={8} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Volume Chart */}
      {!loading && chartData.length > 0 && (
        <div className="bg-[#0d1221] border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-300">{symbol} — Volume Profile</h2>
            <div className="flex items-center gap-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Bullish Vol</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Bearish Vol</span>
              {showVolSma && <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400" /> 20d SMA</span>}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="dateShort" tick={{ fontSize: 10, fill: '#475569' }} interval={Math.floor(chartData.length / 12)} />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={v => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f1729', border: '1px solid #334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(value: any, name: any) => {
                  const v = Number(value);
                  const n = String(name || '');
                  if (n === 'volume') return [v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${(v / 1e3).toFixed(0)}K`, 'Volume'];
                  if (n === 'volSma20') return [v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${(v / 1e3).toFixed(0)}K`, '20d Avg'];
                  return [value, n];
                }}
              />
              <Bar dataKey="volume" name="volume" radius={[2, 2, 0, 0]}
                fill="#334155"
                shape={(props: any) => {
                  const { x, y, width, height, payload } = props;
                  return <rect x={x} y={y} width={width} height={height} fill={payload.volColor} rx={2} />;
                }}
              />
              {showVolSma && <Line type="monotone" dataKey="volSma20" stroke="#38bdf8" strokeWidth={1.5} dot={false} name="volSma20" connectNulls />}
              <Brush dataKey="dateShort" height={18} stroke="#334155" fill="#0d1221" travellerWidth={8} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* MA Reference Table */}
      {!loading && chartData.length > 0 && signals && (
        <div className="bg-[#0d1221] border border-slate-800 rounded-xl p-4">
          <h2 className="text-sm font-bold text-slate-300 mb-3">Moving Average Reference</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500">
                  <th className="py-2 text-left">MA Period</th>
                  <th className="py-2 text-right">Value</th>
                  <th className="py-2 text-right">Distance</th>
                  <th className="py-2 text-center">Position</th>
                  <th className="py-2 text-left">Signal</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: '20-Day SMA', val: signals.last.ma20, color: '#f59e0b' },
                  { label: '50-Day SMA', val: signals.last.ma50, color: '#22d3ee' },
                  { label: '200-Day SMA', val: signals.last.ma200, color: '#d946ef' },
                ].map(row => {
                  const dist = row.val ? +((signals.last.close / row.val - 1) * 100).toFixed(2) : null;
                  const above = row.val ? signals.last.close > row.val : null;
                  let signal = 'N/A';
                  if (dist !== null) {
                    if (dist > 10) signal = 'Extended — Consider taking profits';
                    else if (dist > 3) signal = 'Strong uptrend continuation';
                    else if (dist > 0) signal = 'Healthy above MA';
                    else if (dist > -3) signal = 'Testing support at MA';
                    else if (dist > -10) signal = 'Below MA — Weakness';
                    else signal = 'Deeply below — Oversold bounce likely';
                  }
                  return (
                    <tr key={row.label} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="py-2.5 text-left font-medium flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                        {row.label}
                      </td>
                      <td className="py-2.5 text-right font-mono">{row.val ? `$${row.val.toFixed(2)}` : '—'}</td>
                      <td className={`py-2.5 text-right font-mono font-bold ${dist !== null ? (dist >= 0 ? 'text-emerald-400' : 'text-red-400') : 'text-slate-600'}`}>
                        {dist !== null ? `${dist > 0 ? '+' : ''}${dist}%` : '—'}
                      </td>
                      <td className="py-2.5 text-center">
                        {above !== null && (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${above ? 'bg-emerald-900/40 text-emerald-400' : 'bg-red-900/40 text-red-400'}`}>
                            {above ? '▲ Above' : '▼ Below'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-left text-slate-400">{signal}</td>
                    </tr>
                  );
                })}
                {signals.last.vwap && showVWAP && (
                  <tr className="border-b border-slate-800/50 hover:bg-slate-800/30">
                    <td className="py-2.5 text-left font-medium flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      VWAP
                    </td>
                    <td className="py-2.5 text-right font-mono">${signals.last.vwap.toFixed(2)}</td>
                    <td className={`py-2.5 text-right font-mono font-bold ${signals.last.close >= signals.last.vwap ? 'text-emerald-400' : 'text-red-400'}`}>
                      {((signals.last.close / signals.last.vwap - 1) * 100).toFixed(2)}%
                    </td>
                    <td className="py-2.5 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${signals.last.close >= signals.last.vwap ? 'bg-emerald-900/40 text-emerald-400' : 'bg-red-900/40 text-red-400'}`}>
                        {signals.last.close >= signals.last.vwap ? '▲ Above' : '▼ Below'}
                      </span>
                    </td>
                    <td className="py-2.5 text-left text-slate-400">Institutional fair value</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
