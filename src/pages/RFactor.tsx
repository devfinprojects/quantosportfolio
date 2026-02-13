import { useState, useEffect, useCallback } from 'react';
import { Search, Zap, Shield, Activity, TrendingUp, BarChart3, Plus, X, Send, BrainCircuit, ArrowUpRight, ArrowDownRight, Target, Gauge, Layers, Clock } from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Line, CartesianGrid } from 'recharts';
import { useStore } from '../store/useStore';
import { RFactorEngine, type RFactorResult } from '../services/rFactorEngine';
import { TelegramService } from '../services/telegram';
import { AIEngine } from '../services/aiEngine';

const PRESET_WATCHLISTS: Record<string, string[]> = {
  'US Mega-Cap': ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'TSLA', 'BRK-B'],
  'US Tech': ['NVDA', 'AMD', 'AVGO', 'CRM', 'ORCL', 'ADBE', 'NFLX', 'INTC'],
  'India Blue Chip': ['RELIANCE.BSE', 'TCS.BSE', 'INFY.BSE', 'HDFCBANK.BSE', 'ICICIBANK.BSE', 'BHARTIARTL.BSE'],
  'Crypto': ['BTC-USD', 'ETH-USD', 'SOL-USD', 'XRP-USD'],
};

const SIGNAL_CONFIG: Record<string, { color: string; bg: string; border: string; glow: string }> = {
  'Strong Buy':  { color: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/40', glow: 'shadow-emerald-500/20' },
  'Buy':         { color: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', glow: '' },
  'Accumulate':  { color: 'text-lime-400',    bg: 'bg-lime-500/10',    border: 'border-lime-500/25',    glow: '' },
  'Hold':        { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/25',   glow: '' },
  'Reduce':      { color: 'text-orange-400',  bg: 'bg-orange-500/10',  border: 'border-orange-500/25',  glow: '' },
  'Sell':        { color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/25',     glow: '' },
  'Strong Sell': { color: 'text-red-500',     bg: 'bg-red-500/15',     border: 'border-red-500/40',     glow: 'shadow-red-500/20' },
};

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1e293b" strokeWidth="6" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={`${progress} ${circumference}`} strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black font-mono text-white">{score}</span>
        <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-widest">R-SCORE</span>
      </div>
    </div>
  );
}

function StockCard({ result, onClick, isSelected }: { result: RFactorResult; onClick: () => void; isSelected: boolean }) {
  const cfg = SIGNAL_CONFIG[result.signal] || SIGNAL_CONFIG['Hold'];
  const scoreColor = result.rScore >= 70 ? 'text-emerald-400' : result.rScore >= 50 ? 'text-amber-400' : 'text-red-400';
  return (
    <div onClick={onClick}
      className={`metric-card rounded-xl p-3.5 cursor-pointer transition-all duration-200 ${isSelected ? 'ring-2 ring-indigo-500 border-indigo-500/50' : 'hover:border-slate-600'}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white font-mono">{result.symbol}</span>
          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${cfg.bg} ${cfg.color} ${cfg.border} border`}>{result.signal}</span>
        </div>
        <span className={`text-xl font-black font-mono ${scoreColor}`}>{result.rScore}</span>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400 font-mono">${result.price.toFixed(2)}</span>
        <span className={`flex items-center gap-0.5 font-mono ${result.changePct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
          {result.changePct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {result.changePct >= 0 ? '+' : ''}{result.changePct.toFixed(2)}%
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1 mt-2">
        {['1W', '1M', '3M', '6M'].map((label, i) => {
          const val = [result.momentum.w1, result.momentum.m1, result.momentum.m3, result.momentum.m6][i];
          return (
            <div key={label} className="text-center">
              <p className="text-[8px] text-slate-600 uppercase">{label}</p>
              <p className={`text-[10px] font-bold font-mono ${val >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {val >= 0 ? '+' : ''}{val.toFixed(1)}%
              </p>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5 mt-2">
        <span className={`text-[8px] px-1 py-0.5 rounded font-semibold ${result.regime === 'risk-on' ? 'bg-emerald-500/20 text-emerald-400' : result.regime === 'risk-off' ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
          {result.regime.toUpperCase()}
        </span>
        <span className="text-[8px] px-1 py-0.5 rounded bg-slate-700 text-slate-400 font-semibold">{result.trendPhase}</span>
        <span className="text-[8px] text-slate-600 ml-auto font-mono">{result.dataSource}</span>
      </div>
    </div>
  );
}

export default function RFactor() {
  const { apiKeys, addAlert, watchlist } = useStore();
  const [searchInput, setSearchInput] = useState('');
  const [symbols, setSymbols] = useState<string[]>(() => watchlist.map(w => w.symbol));
  const [results, setResults] = useState<RFactorResult[]>([]);
  const [selected, setSelected] = useState<RFactorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [activePreset, setActivePreset] = useState('');

  const runScan = useCallback(async (syms: string[]) => {
    if (syms.length === 0) return;
    setLoading(true);
    setAiInsight('');
    const batch = await RFactorEngine.batchAnalyze(syms, apiKeys);
    setResults(batch);
    if (batch.length > 0) setSelected(batch[0]);

    for (const r of batch) {
      if (r.rScore >= 80) {
        addAlert({ type: 'rfactor', title: `🟢 Strong Buy: ${r.symbol}`, message: `R-Score ${r.rScore} | ${r.signal} | Regime: ${r.regime}`, severity: 'info' });
        TelegramService.sendRFactorAlert(apiKeys, r.symbol, r.rScore, r.signal);
      } else if (r.rScore <= 20) {
        addAlert({ type: 'rfactor', title: `🔴 Strong Sell: ${r.symbol}`, message: `R-Score ${r.rScore} | ${r.signal} | Risk-Off`, severity: 'critical' });
        TelegramService.sendRFactorAlert(apiKeys, r.symbol, r.rScore, r.signal);
      }
    }
    setLoading(false);
  }, [apiKeys, addAlert]);

  useEffect(() => { runScan(symbols); }, []);

  const addSymbol = () => {
    const s = searchInput.trim().toUpperCase();
    if (s && !symbols.includes(s)) {
      const newSyms = [...symbols, s];
      setSymbols(newSyms);
      setSearchInput('');
      runScan(newSyms);
    }
  };

  const removeSymbol = (sym: string) => {
    const newSyms = symbols.filter(s => s !== sym);
    setSymbols(newSyms);
    if (selected?.symbol === sym) setSelected(results.find(r => r.symbol !== sym) || null);
    setResults(results.filter(r => r.symbol !== sym));
  };

  const loadPreset = (name: string) => {
    const syms = PRESET_WATCHLISTS[name];
    if (syms) { setSymbols(syms); setActivePreset(name); runScan(syms); }
  };

  const requestAI = async () => {
    if (!selected || !apiKeys.openRouter) return;
    setAiLoading(true);
    const context = `Analyze ${selected.symbol}: R-Score=${selected.rScore}, Signal=${selected.signal}, Regime=${selected.regime}, Phase=${selected.trendPhase}, RSI=${selected.rsi14}, MACD=${selected.macdSignal}, ADX=${selected.adx}, Momentum 1W=${selected.momentum.w1}% 1M=${selected.momentum.m1}% 3M=${selected.momentum.m3}%, BB%=${selected.bollingerPos}, Support=$${selected.supportLevel}, Resistance=$${selected.resistanceLevel}. Provide institutional-grade analysis with entry/exit levels and position sizing.`;
    const analysis = await AIEngine.analyzeMarket(apiKeys, context);
    setAiInsight(analysis.recommendation + '\n\n' + analysis.keyPoints.join('\n'));
    setAiLoading(false);
  };

  const cfg = selected ? (SIGNAL_CONFIG[selected.signal] || SIGNAL_CONFIG['Hold']) : SIGNAL_CONFIG['Hold'];
  const radarData = selected?.factors.map(f => ({ subject: f.name.split(' ')[0], score: f.score, fullMark: 100 })) || [];

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-400" /> R-Factor Quantitative Engine
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">Multi-factor institutional scoring system · 9 proprietary factors · Multi-timeframe analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && addSymbol()}
              placeholder="Add ticker..."
              className="pl-9 pr-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono w-36" />
          </div>
          <button onClick={addSymbol} className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" />
          </button>
          <button onClick={() => runScan(symbols)} disabled={loading}
            className="px-3 py-2 bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 rounded-lg text-xs font-semibold hover:bg-indigo-600/30 disabled:opacity-50">
            {loading ? 'Scanning...' : '⟳ Re-Scan'}
          </button>
        </div>
      </div>

      {/* Preset Watchlists */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[10px] text-slate-600 font-semibold uppercase">Presets:</span>
        {Object.keys(PRESET_WATCHLISTS).map(name => (
          <button key={name} onClick={() => loadPreset(name)}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all border
              ${activePreset === name ? 'bg-indigo-600/30 text-indigo-400 border-indigo-500/40' : 'bg-slate-800/50 text-slate-500 border-slate-700 hover:text-slate-300'}`}>
            {name}
          </button>
        ))}
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Panel: Stock Rankings */}
        <div className="lg:col-span-4 space-y-2">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> Rankings ({results.length})
            </h3>
            {loading && <span className="text-[10px] text-indigo-400 animate-pulse font-mono">SCANNING...</span>}
          </div>
          <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {results.map((r, i) => (
              <div key={r.symbol} className="relative">
                <div className="absolute -left-0.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-600 w-4 text-center">#{i + 1}</div>
                <div className="ml-4">
                  <StockCard result={r} onClick={() => setSelected(r)} isSelected={selected?.symbol === r.symbol} />
                </div>
                <button onClick={() => removeSymbol(r.symbol)}
                  className="absolute top-1.5 right-1.5 p-0.5 rounded-full text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Detailed Analysis */}
        {selected && (
          <div className="lg:col-span-8 space-y-4">
            {/* Top Bar */}
            <div className="metric-card rounded-xl p-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4">
                  <ScoreRing score={selected.rScore} size={90} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-black text-white font-mono">{selected.symbol}</h3>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${cfg.bg} ${cfg.color} ${cfg.border} ${cfg.glow} shadow-lg`}>
                        {selected.signal}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-lg font-bold font-mono text-white">${selected.price.toFixed(2)}</span>
                      <span className={`text-sm font-mono font-bold ${selected.changePct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {selected.changePct >= 0 ? '+' : ''}{selected.changePct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${selected.regime === 'risk-on' ? 'bg-emerald-500/20 text-emerald-400' : selected.regime === 'risk-off' ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
                        {selected.regime.toUpperCase()}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 font-bold">{selected.trendPhase}</span>
                      <span className="text-[9px] text-slate-500 flex items-center gap-1"><Shield className="w-3 h-3" />Conf: {selected.confidence}%</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => TelegramService.sendRFactorAlert(apiKeys, selected.symbol, selected.rScore, selected.signal)}
                    className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20 transition-colors" title="Send to Telegram">
                    <Send className="w-4 h-4" />
                  </button>
                  <button onClick={requestAI} disabled={aiLoading || !apiKeys.openRouter}
                    className="px-3 py-2 bg-purple-500/10 border border-purple-500/30 text-purple-400 rounded-lg text-xs font-semibold hover:bg-purple-500/20 disabled:opacity-40 flex items-center gap-1.5">
                    <BrainCircuit className="w-3.5 h-3.5" /> {aiLoading ? 'Analyzing...' : 'AI Analysis'}
                  </button>
                </div>
              </div>
            </div>

            {/* Technical Metrics Bar */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {[
                { label: 'RSI(14)', value: selected.rsi14.toFixed(1), icon: Gauge, warn: selected.rsi14 > 70 || selected.rsi14 < 30 },
                { label: 'ADX', value: selected.adx.toFixed(1), icon: TrendingUp, warn: selected.adx > 40 },
                { label: 'MACD', value: selected.macdSignal, icon: Activity, warn: false },
                { label: 'BB%', value: `${selected.bollingerPos}%`, icon: Target, warn: selected.bollingerPos > 90 || selected.bollingerPos < 10 },
                { label: 'Volume', value: selected.volumeProfile, icon: BarChart3, warn: selected.volumeProfile === 'High' },
                { label: 'ATR', value: selected.atr.toFixed(2), icon: Zap, warn: false },
              ].map(m => (
                <div key={m.label} className={`metric-card rounded-lg p-2.5 text-center ${m.warn ? 'border-amber-500/30' : ''}`}>
                  <m.icon className={`w-3.5 h-3.5 mx-auto mb-1 ${m.warn ? 'text-amber-400' : 'text-slate-500'}`} />
                  <p className="text-[9px] text-slate-500 font-semibold uppercase">{m.label}</p>
                  <p className={`text-sm font-bold font-mono ${m.warn ? 'text-amber-400' : 'text-white'}`}>{m.value}</p>
                </div>
              ))}
            </div>

            {/* Moving Averages + Levels */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { label: 'SMA 20', value: selected.sma20, above: selected.price > selected.sma20 },
                { label: 'SMA 50', value: selected.sma50, above: selected.price > selected.sma50 },
                { label: 'Support', value: selected.supportLevel, above: true },
                { label: 'Resistance', value: selected.resistanceLevel, above: selected.price < selected.resistanceLevel },
              ].map(m => (
                <div key={m.label} className="metric-card rounded-lg p-2.5">
                  <p className="text-[9px] text-slate-500 font-semibold uppercase">{m.label}</p>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-sm font-bold font-mono text-white">${m.value.toFixed(2)}</span>
                    <span className={`text-[8px] font-bold ${m.above ? 'text-emerald-400' : 'text-red-400'}`}>
                      {m.above ? '▲ ABOVE' : '▼ BELOW'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Radar Chart */}
              <div className="metric-card rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Factor Decomposition</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#1e293b" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar name={selected.symbol} dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} dot={{ r: 3, fill: '#818cf8' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Factor Bars */}
              <div className="metric-card rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Factor Breakdown</h3>
                <div className="space-y-2">
                  {selected.factors.map(f => (
                    <div key={f.name}>
                      <div className="flex items-center justify-between mb-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${f.signal === 'bullish' ? 'bg-emerald-400' : f.signal === 'bearish' ? 'bg-red-400' : 'bg-amber-400'}`} />
                          <span className="text-[10px] text-slate-400 font-medium">{f.name}</span>
                          <span className="text-[8px] text-slate-600">w:{f.weight}%</span>
                        </div>
                        <span className={`text-xs font-bold font-mono ${f.score > 60 ? 'text-emerald-400' : f.score > 40 ? 'text-amber-400' : 'text-red-400'}`}>{f.score}</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-700 ${f.score > 60 ? 'bg-emerald-500' : f.score > 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                          style={{ width: `${f.score}%` }} />
                      </div>
                      <p className="text-[9px] text-slate-600 mt-0.5 truncate">{f.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Historical R-Score Trend */}
            <div className="metric-card rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> R-Score Historical Trend (30D)
              </h3>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={selected.historicalScores}>
                    <defs>
                      <linearGradient id="rScoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 8 }} axisLine={false} tickLine={false} interval={4} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                    <Area type="monotone" dataKey="score" stroke="#6366f1" fill="url(#rScoreGrad)" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey={() => 65} stroke="#22c55e" strokeDasharray="5 5" strokeWidth={1} dot={false} name="Buy Zone" />
                    <Line type="monotone" dataKey={() => 35} stroke="#ef4444" strokeDasharray="5 5" strokeWidth={1} dot={false} name="Sell Zone" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-1 text-[9px] text-slate-500">
                <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-emerald-500 rounded" /> Buy Zone (65+)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-red-500 rounded" /> Sell Zone (35-)</span>
              </div>
            </div>

            {/* AI Insight */}
            {aiInsight && (
              <div className="metric-card rounded-xl p-4 border-l-4 border-l-purple-500">
                <div className="flex items-center gap-2 mb-2">
                  <BrainCircuit className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold text-purple-400 uppercase">AI Institutional Analysis</span>
                </div>
                <pre className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">{aiInsight}</pre>
              </div>
            )}

            {/* Momentum Heatmap */}
            <div className="metric-card rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-3">Multi-Timeframe Momentum Matrix</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-800">
                      <th className="text-left py-2 px-3 text-slate-500 font-semibold">Symbol</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">R-Score</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">Signal</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">1W</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">1M</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">3M</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">RSI</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">ADX</th>
                      <th className="text-center py-2 px-2 text-slate-500 font-semibold">Regime</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map(r => {
                      const c = SIGNAL_CONFIG[r.signal] || SIGNAL_CONFIG['Hold'];
                      return (
                        <tr key={r.symbol} onClick={() => setSelected(r)}
                          className={`border-b border-slate-800/50 cursor-pointer transition-colors ${selected?.symbol === r.symbol ? 'bg-indigo-500/10' : 'hover:bg-slate-800/30'}`}>
                          <td className="py-2 px-3 font-mono font-bold text-white">{r.symbol}</td>
                          <td className="text-center py-2 px-2">
                            <span className={`font-mono font-black ${r.rScore >= 65 ? 'text-emerald-400' : r.rScore >= 40 ? 'text-amber-400' : 'text-red-400'}`}>{r.rScore}</span>
                          </td>
                          <td className="text-center py-2 px-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${c.bg} ${c.color}`}>{r.signal}</span>
                          </td>
                          {[r.momentum.w1, r.momentum.m1, r.momentum.m3].map((v, i) => (
                            <td key={i} className="text-center py-2 px-2">
                              <span className={`font-mono text-[11px] ${v >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                {v >= 0 ? '+' : ''}{v.toFixed(1)}%
                              </span>
                            </td>
                          ))}
                          <td className={`text-center py-2 px-2 font-mono text-[11px] ${r.rsi14 > 70 ? 'text-red-400' : r.rsi14 < 30 ? 'text-emerald-400' : 'text-slate-300'}`}>
                            {r.rsi14}
                          </td>
                          <td className="text-center py-2 px-2 font-mono text-[11px] text-slate-300">{r.adx}</td>
                          <td className="text-center py-2 px-2">
                            <span className={`text-[9px] font-bold ${r.regime === 'risk-on' ? 'text-emerald-400' : r.regime === 'risk-off' ? 'text-red-400' : 'text-slate-400'}`}>
                              {r.regime.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
