import { useEffect, useState } from 'react';
import { MarketService, type MarketQuote, type FearGreedData, type SectorData, type FIIDIIData } from '../services/marketData';
import { useStore } from '../store/useStore';
import { TelegramService } from '../services/telegram';
import { Activity, Zap, Globe, BarChart3, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

function GaugeMeter({ value, title, sentiment, source }: { value: number; title: string; sentiment: string; source: string }) {
  const color = value < 25 ? '#ef4444' : value < 40 ? '#f97316' : value < 60 ? '#eab308' : value < 75 ? '#22c55e' : '#10b981';
  const pct = value / 100;
  return (
    <div className="metric-card rounded-xl p-4 flex flex-col items-center">
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-3">{title}</p>
      <div className="relative w-32 h-16 mb-2">
        <svg viewBox="0 0 120 60" className="w-full h-full">
          <path d="M 10 55 A 50 50 0 0 1 110 55" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
          <path d="M 10 55 A 50 50 0 0 1 110 55" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${pct * 157} 157`} className="transition-all duration-1000" />
        </svg>
        <div className="absolute inset-0 flex items-end justify-center pb-0">
          <span className="text-2xl font-bold font-mono" style={{ color }}>{Math.round(value)}</span>
        </div>
      </div>
      <span className="text-xs font-semibold" style={{ color }}>{sentiment}</span>
      <span className="text-[9px] text-slate-600 mt-1">{source}</span>
    </div>
  );
}

function SectorHeatmap({ data }: { data: SectorData[] }) {
  return (
    <div className="metric-card rounded-xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-indigo-400" /> Sector Rotation Heatmap
      </h3>
      <div className="grid grid-cols-3 md:grid-cols-4 gap-1.5">
        {data.map(s => {
          const bg = s.change > 1.5 ? 'bg-emerald-600/80' : s.change > 0.5 ? 'bg-emerald-700/60' : s.change > 0 ? 'bg-emerald-900/40' : s.change > -0.5 ? 'bg-red-900/40' : s.change > -1.5 ? 'bg-red-700/60' : 'bg-red-600/80';
          return (
            <div key={s.name} className={`${bg} rounded-lg p-2.5 text-center transition-all hover:scale-105 cursor-pointer`}>
              <p className="text-[10px] text-white/80 font-medium truncate">{s.name}</p>
              <p className={`text-sm font-bold font-mono ${s.change >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
                {s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}%
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { apiKeys, addAlert } = useStore();
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [mood, setMood] = useState<Record<string, FearGreedData>>({});
  const [sectors, setSectors] = useState<SectorData[]>([]);
  const [fiiDii, setFiiDii] = useState<FIIDIIData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [q, us, india, crypto, gold, sec, fd] = await Promise.all([
        MarketService.getSpotPrices(apiKeys),
        MarketService.getFearGreed('US', apiKeys),
        MarketService.getFearGreed('India', apiKeys),
        MarketService.getFearGreed('Crypto', apiKeys),
        MarketService.getFearGreed('Gold', apiKeys),
        MarketService.getSectorPerformance(apiKeys),
        MarketService.getFIIDII(),
      ]);
      setQuotes(q);
      setMood({ US: us, India: india, Crypto: crypto, Gold: gold });
      setSectors(sec);
      setFiiDii(fd);
      setLoading(false);

      // Trigger alerts
      const vixQ = q.find(x => x.symbol === 'VIX');
      if (vixQ && vixQ.price > 20) {
        addAlert({ type: 'volatility', title: 'VIX Spike Detected', message: `VIX at ${vixQ.price.toFixed(2)} — elevated risk regime`, severity: 'warning' });
        TelegramService.sendVolatilityAlert(apiKeys, vixQ.price, 20);
      }
      if (us.value < 25 || us.value > 85) {
        addAlert({ type: 'mood', title: 'Extreme Sentiment', message: `US Fear & Greed: ${us.value} (${us.sentiment})`, severity: 'warning' });
        TelegramService.sendMoodAlert(apiKeys, 'US', us.value, us.sentiment);
      }
    };
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [apiKeys]);

  const mainQuotes = quotes.filter(q => ['SPX', 'NDX', 'NIFTY', 'BTCUSD', 'XAUUSD'].includes(q.symbol));
  const metaQuotes = quotes.filter(q => ['VIX', 'INDIAVIX', 'NIFTYPE'].includes(q.symbol));

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Spot Indices */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
          <Globe className="w-3.5 h-3.5" /> Global Indices
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {mainQuotes.map(q => (
            <div key={q.symbol} className="metric-card rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">{q.name}</span>
                <span className="text-[9px] text-slate-600 font-mono">{q.source}</span>
              </div>
              <div className="text-xl font-bold font-mono text-white">{q.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              <div className={`flex items-center gap-1 mt-1 text-xs font-mono ${q.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {q.changePercent >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {q.changePercent >= 0 ? '+' : ''}{q.changePercent.toFixed(2)}%
                <span className="text-slate-600 ml-1">({q.change >= 0 ? '+' : ''}{q.change.toFixed(2)})</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* VIX / PE / Valuation Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {metaQuotes.map(q => (
          <div key={q.symbol} className="metric-card rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase">{q.name}</p>
              <p className="text-2xl font-bold font-mono text-white">{q.price.toFixed(2)}</p>
            </div>
            <div className={`p-2 rounded-lg ${q.symbol === 'VIX' ? 'bg-red-500/10 text-red-400' : q.symbol === 'INDIAVIX' ? 'bg-amber-500/10 text-amber-400' : 'bg-blue-500/10 text-blue-400'}`}>
              <Activity className="w-5 h-5" />
            </div>
          </div>
        ))}
        {/* Shiller PE */}
        <div className="metric-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase">S&P 500 Shiller P/E</p>
            <span className="text-[8px] px-1.5 py-0.5 rounded bg-red-900/50 text-red-400 font-bold">OVERVALUED</span>
          </div>
          <p className="text-2xl font-bold font-mono text-white">34.2<span className="text-sm text-slate-500 ml-1">x</span></p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 rounded-full" style={{ width: '76%' }} />
            </div>
            <span className="text-[9px] text-slate-500">Avg: 17.1x</span>
          </div>
          <p className="text-[9px] text-slate-600 mt-1">Percentile: 76th | Above 30 = Expensive</p>
        </div>
        {/* Buffett Indicator */}
        <div className="metric-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Buffett Indicator</p>
            <span className="text-[8px] px-1.5 py-0.5 rounded bg-red-900/50 text-red-400 font-bold">EXTREME</span>
          </div>
          <p className="text-2xl font-bold font-mono text-white">188<span className="text-sm text-slate-500 ml-1">%</span></p>
          <div className="flex items-center gap-2 mt-1">
            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 rounded-full" style={{ width: '94%' }} />
            </div>
            <span className="text-[9px] text-slate-500">Avg: 100%</span>
          </div>
          <p className="text-[9px] text-slate-600 mt-1">Market Cap / GDP | Above 150% = Significantly Overvalued</p>
        </div>
      </div>

      {/* Fear & Greed */}
      <div>
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5" /> Market Sentiment & Fear/Greed
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {mood.US && <GaugeMeter value={mood.US.value} title="US (CNBC/Bloomberg)" sentiment={mood.US.sentiment} source={mood.US.source} />}
          {mood.India && <GaugeMeter value={mood.India.value} title="India (Tickertape)" sentiment={mood.India.sentiment} source={mood.India.source} />}
          {mood.Crypto && <GaugeMeter value={mood.Crypto.value} title="Crypto Market" sentiment={mood.Crypto.sentiment} source={mood.Crypto.source} />}
          {mood.Gold && <GaugeMeter value={mood.Gold.value} title="Gold Market" sentiment={mood.Gold.sentiment} source={mood.Gold.source} />}
        </div>
      </div>

      {/* Heatmap + FII/DII */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectorHeatmap data={sectors} />
        <div className="metric-card rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" /> FII / DII Activity (₹ Cr)
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fiiDii} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Bar dataKey="fiiNet" name="FII Net" radius={[3, 3, 0, 0]} barSize={16}>
                  {fiiDii.map((d, i) => <Cell key={i} fill={d.fiiNet >= 0 ? '#22c55e' : '#ef4444'} />)}
                </Bar>
                <Bar dataKey="diiNet" name="DII Net" radius={[3, 3, 0, 0]} barSize={16}>
                  {fiiDii.map((d, i) => <Cell key={i} fill={d.diiNet >= 0 ? '#6366f1' : '#f97316'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 mt-2 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> FII Buy</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> FII Sell</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500" /> DII Buy</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> DII Sell</span>
          </div>
        </div>
      </div>

      {loading && <div className="fixed bottom-4 right-4 bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium animate-pulse">Fetching live data...</div>}
    </div>
  );
}
