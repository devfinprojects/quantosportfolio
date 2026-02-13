import { useState, useEffect, useCallback } from 'react';
import { Target, Play, Filter, TrendingUp, TrendingDown, Minus, AlertTriangle, Clock, Zap, ArrowUpDown, Send } from 'lucide-react';
import { useStore } from '../store/useStore';
import { TelegramService } from '../services/telegram';
import { scanFullUniverse, type OptionOpportunity, type ScanProgress } from '../services/optionsEngine';

const SETUP_COLORS: Record<string, string> = {
  'Iron Condor': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Short Strangle': 'bg-red-500/20 text-red-300 border-red-500/30',
  'Bull Call Spread': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Bear Put Spread': 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  'Cash Secured Put': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Covered Call': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'Straddle': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Calendar Spread': 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  'Gamma Squeeze': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  'Breakout Long Call': 'bg-lime-500/20 text-lime-300 border-lime-500/30',
  'Breakdown Long Put': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  'Volatility Crush': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  'Naked Put': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
};

const URGENCY_COLORS: Record<string, string> = {
  'Immediate': 'bg-red-500/30 text-red-300 animate-pulse',
  'Today': 'bg-orange-500/20 text-orange-300',
  'This Week': 'bg-blue-500/20 text-blue-300',
  'Monitor': 'bg-slate-500/20 text-slate-400',
};

export default function Options() {
  const { apiKeys, addAlert } = useStore();
  const [opportunities, setOpportunities] = useState<OptionOpportunity[]>([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress>({ current: 0, total: 0, currentSymbol: '', found: 0 });
  const [marketFilter, setMarketFilter] = useState<'All' | 'US' | 'India'>('All');
  const [setupFilter, setSetupFilter] = useState<string>('All');
  const [directionFilter, setDirectionFilter] = useState<string>('All');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('All');
  const [minScore, setMinScore] = useState(70);
  const [sortBy, setSortBy] = useState<'score' | 'riskReward' | 'pop' | 'premium'>('score');
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [scanComplete, setScanComplete] = useState(false);

  const runScan = useCallback(async () => {
    setScanning(true);
    setScanComplete(false);
    setOpportunities([]);
    setExpandedRow(null);
    try {
      const results = await scanFullUniverse(apiKeys, (p) => setProgress(p), marketFilter, minScore);
      setOpportunities(results);
      setScanComplete(true);

      // Send Telegram alerts for top opportunities
      const topOpps = results.filter(o => o.score >= 85).slice(0, 5);
      for (const opp of topOpps) {
        const msg = `🎯 ${opp.setupType} on ${opp.symbol}\n` +
          `Price: $${opp.currentPrice} | Strike: $${opp.strike}${opp.strike2 ? `/$${opp.strike2}` : ''}\n` +
          `Type: ${opp.optionType} | Expiry: ${opp.expiry} (${opp.dte}d)\n` +
          `IV: ${opp.iv.toFixed(1)}% (${opp.ivPercentile}th pctile)\n` +
          `Max Profit: $${opp.maxProfit} | Max Loss: $${opp.maxLoss}\n` +
          `R:R ${opp.riskRewardRatio} | PoP: ${opp.popPercent}%\n` +
          `Score: ${opp.score}/100 | ${opp.urgency}\n` +
          `💡 ${opp.reasoning}`;
        TelegramService.sendAlert(apiKeys, `Options: ${opp.symbol}`, msg, 'info');
        addAlert({ type: 'options', title: `${opp.setupType}: ${opp.symbol}`, message: `Strike $${opp.strike} ${opp.optionType} — Score ${opp.score}`, severity: opp.score >= 90 ? 'critical' : 'info' });
      }
    } catch (err) {
      console.error('Scan error:', err);
    }
    setScanning(false);
  }, [apiKeys, marketFilter, minScore, addAlert]);

  useEffect(() => { runScan(); }, []);

  const filtered = opportunities.filter(o => {
    if (setupFilter !== 'All' && o.setupType !== setupFilter) return false;
    if (directionFilter !== 'All' && o.direction !== directionFilter) return false;
    if (urgencyFilter !== 'All' && o.urgency !== urgencyFilter) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'score') return b.score - a.score;
    if (sortBy === 'riskReward') return b.riskRewardRatio - a.riskRewardRatio;
    if (sortBy === 'pop') return b.popPercent - a.popPercent;
    if (sortBy === 'premium') return b.premiumCollected - a.premiumCollected;
    return 0;
  });

  const setupTypes = [...new Set(opportunities.map(o => o.setupType))];
  const topScore = sorted[0]?.score || 0;

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="w-6 h-6 text-purple-400" />
            Options Opportunity Scanner
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Scanning {marketFilter === 'All' ? '200+' : marketFilter === 'US' ? '150+' : '50+'} stocks across S&P 500 &amp; Nifty for the highest-probability setups
          </p>
        </div>
        <button onClick={runScan} disabled={scanning}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all ${scanning ? 'bg-slate-700 text-slate-400 cursor-wait' : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-500/20'}`}>
          {scanning ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              Scanning {progress.currentSymbol}... ({progress.current}/{progress.total})
            </>
          ) : (
            <><Play className="w-4 h-4" /> Run Full Scan</>
          )}
        </button>
      </div>

      {/* Progress Bar */}
      {scanning && (
        <div className="metric-card rounded-xl p-4">
          <div className="flex justify-between text-xs text-slate-400 mb-2">
            <span>Analyzing: <span className="text-white font-mono">{progress.currentSymbol}</span></span>
            <span><span className="text-emerald-400 font-bold">{progress.found}</span> opportunities found</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-2">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }} />
          </div>
          <p className="text-[10px] text-slate-600 mt-1 text-right">{Math.round(progress.total ? (progress.current / progress.total) * 100 : 0)}% complete</p>
        </div>
      )}

      {/* Summary Stats */}
      {scanComplete && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total Opportunities', value: opportunities.length, color: 'text-white' },
            { label: 'Immediate Action', value: opportunities.filter(o => o.urgency === 'Immediate').length, color: 'text-red-400' },
            { label: 'Best Score', value: topScore, color: 'text-emerald-400' },
            { label: 'Avg PoP', value: `${Math.round(opportunities.reduce((s, o) => s + o.popPercent, 0) / (opportunities.length || 1))}%`, color: 'text-blue-400' },
            { label: 'High IV (>70th)', value: opportunities.filter(o => o.ivPercentile > 70).length, color: 'text-amber-400' },
          ].map(s => (
            <div key={s.label} className="metric-card rounded-xl p-3 text-center">
              <p className="text-[10px] text-slate-500 uppercase font-bold">{s.label}</p>
              <p className={`text-2xl font-bold font-mono ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="metric-card rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="w-4 h-4 text-slate-500" />

          <select value={marketFilter} onChange={e => setMarketFilter(e.target.value as 'All' | 'US' | 'India')}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none">
            <option value="All">All Markets</option>
            <option value="US">US (S&P 500)</option>
            <option value="India">India (Nifty)</option>
          </select>

          <select value={setupFilter} onChange={e => setSetupFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none">
            <option value="All">All Setups</option>
            {setupTypes.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select value={directionFilter} onChange={e => setDirectionFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none">
            <option value="All">All Directions</option>
            <option value="Bullish">Bullish</option>
            <option value="Bearish">Bearish</option>
            <option value="Neutral">Neutral</option>
          </select>

          <select value={urgencyFilter} onChange={e => setUrgencyFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none">
            <option value="All">All Urgency</option>
            <option value="Immediate">Immediate</option>
            <option value="Today">Today</option>
            <option value="This Week">This Week</option>
          </select>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[10px] text-slate-500">MIN SCORE</span>
            <input type="range" min={50} max={95} value={minScore} onChange={e => setMinScore(+e.target.value)}
              className="w-20 accent-purple-500" />
            <span className="text-xs font-mono text-white w-6">{minScore}</span>
          </div>

          <div className="flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3 text-slate-500" />
            <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
              className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-purple-500 focus:outline-none">
              <option value="score">Score</option>
              <option value="riskReward">Risk/Reward</option>
              <option value="pop">Probability</option>
              <option value="premium">Premium</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="metric-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">
            {sorted.length} Opportunities Found
            {scanning && <span className="ml-2 text-purple-400 animate-pulse text-xs font-normal">scanning...</span>}
          </h3>
          <span className="text-[10px] text-slate-500">Click row for full trade details</span>
        </div>

        <div className="overflow-x-auto max-h-[calc(100vh-420px)] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[#0d1117] z-10">
              <tr className="border-b border-slate-800 text-slate-500">
                <th className="px-3 py-2.5 text-left font-semibold w-8">#</th>
                <th className="px-3 py-2.5 text-left font-semibold">Symbol</th>
                <th className="px-3 py-2.5 text-left font-semibold">Setup</th>
                <th className="px-3 py-2.5 text-left font-semibold">Dir</th>
                <th className="px-3 py-2.5 text-right font-semibold">Price</th>
                <th className="px-3 py-2.5 text-right font-semibold">Strike</th>
                <th className="px-3 py-2.5 text-center font-semibold">Type</th>
                <th className="px-3 py-2.5 text-left font-semibold">Expiry</th>
                <th className="px-3 py-2.5 text-center font-semibold">DTE</th>
                <th className="px-3 py-2.5 text-right font-semibold">IV%</th>
                <th className="px-3 py-2.5 text-right font-semibold">IVP</th>
                <th className="px-3 py-2.5 text-right font-semibold">Max P</th>
                <th className="px-3 py-2.5 text-right font-semibold">Max L</th>
                <th className="px-3 py-2.5 text-center font-semibold">R:R</th>
                <th className="px-3 py-2.5 text-center font-semibold">PoP</th>
                <th className="px-3 py-2.5 text-center font-semibold">Score</th>
                <th className="px-3 py-2.5 text-center font-semibold">Urgency</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((opp, idx) => (
                <>
                  <tr key={`row-${idx}`} onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                    className={`border-b border-slate-800/40 cursor-pointer transition-colors ${expandedRow === idx ? 'bg-slate-800/50' : 'hover:bg-slate-800/20'} ${opp.score >= 90 ? 'bg-emerald-500/5' : ''}`}>
                    <td className="px-3 py-2.5 text-slate-600 font-mono">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full ${opp.market === 'US' ? 'bg-blue-400' : 'bg-orange-400'}`} />
                        <div>
                          <p className="font-bold text-white font-mono">{opp.symbol.replace('.BSE', '')}</p>
                          <p className="text-[9px] text-slate-600">{opp.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${SETUP_COLORS[opp.setupType] || 'bg-slate-500/20 text-slate-300'}`}>
                        {opp.setupType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {opp.direction === 'Bullish' ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> :
                        opp.direction === 'Bearish' ? <TrendingDown className="w-3.5 h-3.5 text-red-400" /> :
                          <Minus className="w-3.5 h-3.5 text-amber-400" />}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-300">${opp.currentPrice.toFixed(2)}</td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold text-white">
                      ${opp.strike}{opp.strike2 ? <span className="text-slate-500">/${opp.strike2}</span> : ''}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-[10px] font-bold ${opp.optionType === 'CE' ? 'text-emerald-400' : opp.optionType === 'PE' ? 'text-red-400' : 'text-purple-400'}`}>
                        {opp.optionType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-400">{opp.expiry}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`font-mono font-bold ${opp.dte <= 7 ? 'text-red-400' : opp.dte <= 21 ? 'text-amber-400' : 'text-slate-300'}`}>
                        {opp.dte}d
                      </span>
                    </td>
                    <td className={`px-3 py-2.5 text-right font-mono ${opp.iv > 40 ? 'text-red-400' : 'text-slate-300'}`}>{opp.iv.toFixed(1)}%</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={`font-mono font-bold ${opp.ivPercentile > 70 ? 'text-red-400' : opp.ivPercentile > 40 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {opp.ivPercentile}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-emerald-400">${opp.maxProfit}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-red-400">${opp.maxLoss}</td>
                    <td className="px-3 py-2.5 text-center font-mono font-bold text-white">{opp.riskRewardRatio}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`font-mono font-bold ${opp.popPercent > 65 ? 'text-emerald-400' : opp.popPercent > 45 ? 'text-amber-400' : 'text-red-400'}`}>
                        {opp.popPercent}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-8 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${opp.score >= 85 ? 'bg-emerald-400' : opp.score >= 70 ? 'bg-amber-400' : 'bg-slate-500'}`}
                            style={{ width: `${opp.score}%` }} />
                        </div>
                        <span className={`font-mono font-bold text-[11px] ${opp.score >= 85 ? 'text-emerald-400' : opp.score >= 70 ? 'text-amber-400' : 'text-slate-400'}`}>
                          {opp.score}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${URGENCY_COLORS[opp.urgency] || ''}`}>
                        {opp.urgency === 'Immediate' ? '🔥' : opp.urgency === 'Today' ? '⏰' : '📅'} {opp.urgency}
                      </span>
                    </td>
                  </tr>
                  {/* Expanded Detail Row */}
                  {expandedRow === idx && (
                    <tr key={`detail-${idx}`} className="bg-slate-800/30">
                      <td colSpan={17} className="px-4 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Trade Setup */}
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1"><Zap className="w-3 h-3" /> Trade Setup</h4>
                            <div className="bg-[#0d1117] rounded-lg p-3 space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-slate-500">Strategy:</span><span className="text-white font-bold">{opp.setupType}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Direction:</span><span className={opp.direction === 'Bullish' ? 'text-emerald-400' : opp.direction === 'Bearish' ? 'text-red-400' : 'text-amber-400'}>{opp.direction}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Entry Strike:</span><span className="text-white font-mono font-bold">${opp.strike}</span></div>
                              {opp.strike2 && <div className="flex justify-between"><span className="text-slate-500">Exit Strike:</span><span className="text-white font-mono font-bold">${opp.strike2}</span></div>}
                              <div className="flex justify-between"><span className="text-slate-500">Option Type:</span><span className="text-white">{opp.optionType === 'CE' ? 'Call (CE)' : opp.optionType === 'PE' ? 'Put (PE)' : 'Call + Put'}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Expiry:</span><span className="text-white font-mono">{opp.expiry}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Days to Expiry:</span><span className={`font-mono font-bold ${opp.dte <= 7 ? 'text-red-400' : 'text-white'}`}>{opp.dte} days</span></div>
                              {opp.premiumCollected > 0 && <div className="flex justify-between"><span className="text-slate-500">Premium:</span><span className="text-emerald-400 font-mono font-bold">${opp.premiumCollected}</span></div>}
                            </div>
                          </div>

                          {/* Greeks & Volatility */}
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Greeks &amp; Volatility</h4>
                            <div className="bg-[#0d1117] rounded-lg p-3 space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-slate-500">Delta:</span><span className="text-white font-mono">{opp.delta}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Gamma:</span><span className="text-white font-mono">{opp.gamma}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Theta:</span><span className={`font-mono ${opp.theta < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{opp.theta}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Vega:</span><span className="text-white font-mono">{opp.vega}</span></div>
                              <div className="h-px bg-slate-700 my-1" />
                              <div className="flex justify-between"><span className="text-slate-500">IV:</span><span className={`font-mono ${opp.iv > 40 ? 'text-red-400' : 'text-white'}`}>{opp.iv.toFixed(1)}%</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">IV Percentile:</span>
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${opp.ivPercentile > 70 ? 'bg-red-400' : opp.ivPercentile > 40 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                                      style={{ width: `${opp.ivPercentile}%` }} />
                                  </div>
                                  <span className="font-mono font-bold text-white">{opp.ivPercentile}th</span>
                                </div>
                              </div>
                              <div className="flex justify-between"><span className="text-slate-500">Volume:</span><span className="text-white font-mono">{opp.volume.toLocaleString()}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Open Interest:</span><span className="text-white font-mono">{opp.openInterest.toLocaleString()}</span></div>
                            </div>
                          </div>

                          {/* Risk Profile */}
                          <div className="space-y-3">
                            <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1"><Clock className="w-3 h-3" /> Risk Profile</h4>
                            <div className="bg-[#0d1117] rounded-lg p-3 space-y-2 text-xs">
                              <div className="flex justify-between"><span className="text-slate-500">Max Profit:</span><span className="text-emerald-400 font-mono font-bold">${opp.maxProfit}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Max Loss:</span><span className="text-red-400 font-mono font-bold">${opp.maxLoss}</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Risk/Reward:</span><span className="text-white font-mono font-bold">{opp.riskRewardRatio}x</span></div>
                              <div className="flex justify-between"><span className="text-slate-500">Breakeven:</span><span className="text-white font-mono">${opp.breakeven}</span></div>
                              {opp.breakeven2 && <div className="flex justify-between"><span className="text-slate-500">Breakeven 2:</span><span className="text-white font-mono">${opp.breakeven2}</span></div>}
                              <div className="flex justify-between"><span className="text-slate-500">Prob of Profit:</span><span className="text-emerald-400 font-mono font-bold">{opp.popPercent}%</span></div>
                              <div className="h-px bg-slate-700 my-1" />
                              <div className="p-2 bg-slate-900 rounded-lg">
                                <p className="text-slate-400 text-[10px] leading-relaxed">💡 {opp.reasoning}</p>
                              </div>
                              <button onClick={() => {
                                const msg = `🎯 TRADE: ${opp.setupType} on ${opp.symbol}\nStrike: $${opp.strike}${opp.strike2 ? `/$${opp.strike2}` : ''} ${opp.optionType}\nExpiry: ${opp.expiry} (${opp.dte}d)\nR:R ${opp.riskRewardRatio} | PoP ${opp.popPercent}%`;
                                TelegramService.sendAlert(apiKeys, `Trade: ${opp.symbol}`, msg, 'info');
                              }} className="w-full mt-1 flex items-center justify-center gap-1.5 py-1.5 bg-blue-600/20 text-blue-400 rounded-lg text-[10px] font-bold hover:bg-blue-600/30 transition-colors">
                                <Send className="w-3 h-3" /> Send to Telegram
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>

          {sorted.length === 0 && !scanning && (
            <div className="p-12 text-center">
              <Target className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No opportunities match your filters.</p>
              <p className="text-slate-600 text-xs mt-1">Try lowering the minimum score or changing filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="metric-card rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-3 text-[10px]">
          <span className="text-slate-500 font-bold">SETUPS:</span>
          {Object.entries(SETUP_COLORS).slice(0, 8).map(([name, cls]) => (
            <span key={name} className={`px-2 py-0.5 rounded border ${cls}`}>{name}</span>
          ))}
          <span className="text-slate-600 ml-auto">
            DTE = Days to Expiry | IVP = IV Percentile | PoP = Probability of Profit | R:R = Risk/Reward
          </span>
        </div>
      </div>
    </div>
  );
}
