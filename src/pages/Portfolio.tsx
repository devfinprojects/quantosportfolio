import { useState, useMemo, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { PortfolioEngine, type Position, type NetWorthCategory, type CrashScenario } from '../services/portfolioEngine';
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Legend, LineChart, Line } from 'recharts';
import { Plus, Trash2, Send, BrainCircuit, AlertTriangle, TrendingUp, TrendingDown, Target, Shield, Flame, DollarSign, Wallet, BarChart3 } from 'lucide-react';

type Tab = 'holdings' | 'rebalance' | 'projections' | 'crashtest' | 'networth' | 'fire';

const DEFAULT_POSITIONS: Position[] = [
  { id: '1', ticker: 'AAPL', name: 'Apple Inc', shares: 50, avgCost: 145, currentPrice: 227, targetAllocation: 15, sector: 'Technology', market: 'US' },
  { id: '2', ticker: 'MSFT', name: 'Microsoft', shares: 30, avgCost: 280, currentPrice: 435, targetAllocation: 12, sector: 'Technology', market: 'US' },
  { id: '3', ticker: 'GOOGL', name: 'Alphabet', shares: 25, avgCost: 120, currentPrice: 175, targetAllocation: 10, sector: 'Technology', market: 'US' },
  { id: '4', ticker: 'JPM', name: 'JPMorgan', shares: 40, avgCost: 140, currentPrice: 225, targetAllocation: 10, sector: 'Financials', market: 'US' },
  { id: '5', ticker: 'JNJ', name: 'J&J', shares: 35, avgCost: 160, currentPrice: 155, targetAllocation: 8, sector: 'Healthcare', market: 'US' },
  { id: '6', ticker: 'XOM', name: 'ExxonMobil', shares: 60, avgCost: 85, currentPrice: 115, targetAllocation: 8, sector: 'Energy', market: 'US' },
  { id: '7', ticker: 'V', name: 'Visa Inc', shares: 20, avgCost: 210, currentPrice: 295, targetAllocation: 8, sector: 'Financials', market: 'US' },
  { id: '8', ticker: 'PG', name: 'P&G', shares: 25, avgCost: 140, currentPrice: 172, targetAllocation: 7, sector: 'Consumer Staples', market: 'US' },
  { id: '9', ticker: 'RELIANCE.NS', name: 'Reliance', shares: 100, avgCost: 2200, currentPrice: 2950, targetAllocation: 12, sector: 'Energy', market: 'India' },
  { id: '10', ticker: 'TCS.NS', name: 'TCS', shares: 50, avgCost: 3200, currentPrice: 3850, targetAllocation: 10, sector: 'Technology', market: 'India' },
];

const ALLOC_COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#84cc16'];

export default function Portfolio() {
  const { apiKeys } = useStore();
  const [tab, setTab] = useState<Tab>('holdings');
  const [positions, setPositions] = useState<Position[]>(DEFAULT_POSITIONS);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPos, setNewPos] = useState({ ticker: '', name: '', shares: 0, avgCost: 0, currentPrice: 0, targetAllocation: 0, sector: 'Technology', market: 'US' as 'US' | 'India' });
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [netWorth, setNetWorth] = useState<NetWorthCategory[]>([
    { name: 'Stocks', value: 0, type: 'liquid' }, { name: 'Bonds', value: 50000, type: 'liquid' },
    { name: 'Cash', value: 25000, type: 'liquid' }, { name: 'Crypto', value: 15000, type: 'liquid' },
    { name: 'Real Estate', value: 350000, type: 'illiquid' }, { name: 'Other', value: 20000, type: 'illiquid' },
  ]);
  const [fireInputs, setFireInputs] = useState({ expenses: 5000, contribution: 3000, returnRate: 8, inflation: 3, swr: 4 });
  const [annualContribution, setAnnualContribution] = useState(60000);

  const analyzed = useMemo(() => PortfolioEngine.analyzePositions(positions), [positions]);
  const summary = useMemo(() => PortfolioEngine.getSummary(analyzed), [analyzed]);
  const cagrProjections = useMemo(() => PortfolioEngine.projectCAGR(summary.totalValue, annualContribution, 30), [summary.totalValue, annualContribution]);
  const crashResults = useMemo(() => PortfolioEngine.crashTest(positions, summary.totalValue), [positions, summary.totalValue]);
  const fireResult = useMemo(() => PortfolioEngine.calculateFIRE(fireInputs.expenses, summary.totalValue, fireInputs.contribution, fireInputs.returnRate, fireInputs.inflation, fireInputs.swr), [fireInputs, summary.totalValue]);

  const updatedNetWorth = useMemo(() => netWorth.map(n => n.name === 'Stocks' ? { ...n, value: Math.round(summary.totalValue) } : n), [netWorth, summary.totalValue]);
  const totalNetWorth = updatedNetWorth.reduce((s, n) => s + n.value, 0);

  const addPosition = useCallback(() => {
    if (!newPos.ticker) return;
    setPositions(prev => [...prev, { ...newPos, id: crypto.randomUUID() }]);
    setNewPos({ ticker: '', name: '', shares: 0, avgCost: 0, currentPrice: 0, targetAllocation: 0, sector: 'Technology', market: 'US' });
    setShowAddForm(false);
  }, [newPos]);

  const removePosition = useCallback((id: string) => { setPositions(prev => prev.filter(p => p.id !== id)); }, []);

  const getAIRebalance = async () => {
    setAiLoading(true);
    const insight = await PortfolioEngine.getRegimeAwareRebalance(positions, apiKeys);
    setAiInsight(insight);
    setAiLoading(false);
  };

  const allocData = analyzed.map((p, i) => ({ name: p.ticker, value: Math.round(p.currentWeight * 10) / 10, color: ALLOC_COLORS[i % ALLOC_COLORS.length] }));
  const sectorData = Object.entries(analyzed.reduce((acc, p) => { acc[p.sector] = (acc[p.sector] || 0) + p.currentWeight; return acc; }, {} as Record<string, number>)).map(([name, value]) => ({ name, value: Math.round(value * 10) / 10 }));

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2"><Wallet className="w-5 h-5 text-indigo-400" /> Advanced Portfolio Manager</h1>
          <p className="text-xs text-slate-500 mt-0.5">Institutional-grade portfolio analytics, regime-aware rebalancing & crash simulation</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => PortfolioEngine.sendRebalanceAlert(apiKeys, summary, analyzed)} className="px-3 py-1.5 bg-blue-600/20 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-600/30 flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /> Telegram</button>
          <button onClick={() => setShowAddForm(!showAddForm)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" /> Add Position</button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Value', value: `$${summary.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, color: 'text-white', icon: DollarSign },
          { label: 'Total P&L', value: `${summary.totalPnl >= 0 ? '+' : ''}$${summary.totalPnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, color: summary.totalPnl >= 0 ? 'text-emerald-400' : 'text-red-400', icon: TrendingUp },
          { label: 'Return', value: `${summary.totalPnlPercent >= 0 ? '+' : ''}${summary.totalPnlPercent.toFixed(2)}%`, color: summary.totalPnlPercent >= 0 ? 'text-emerald-400' : 'text-red-400', icon: BarChart3 },
          { label: 'Max Drift', value: `${summary.maxDrift.toFixed(1)}%`, color: summary.maxDrift > 5 ? 'text-red-400' : summary.maxDrift > 2 ? 'text-amber-400' : 'text-emerald-400', icon: Target },
          { label: 'Positions', value: `${summary.positionCount}`, color: 'text-white', icon: Shield },
        ].map(c => (
          <div key={c.label} className="metric-card rounded-xl p-3.5 flex items-center justify-between">
            <div><p className="text-[10px] text-slate-500 uppercase font-bold">{c.label}</p><p className={`text-lg font-bold font-mono ${c.color}`}>{c.value}</p></div>
            <c.icon className={`w-5 h-5 ${c.color} opacity-50`} />
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {([
          { key: 'holdings', label: '📊 Holdings', icon: null },
          { key: 'rebalance', label: '⚖️ Rebalance', icon: null },
          { key: 'projections', label: '📈 CAGR Projections', icon: null },
          { key: 'crashtest', label: '💥 Crash Test', icon: null },
          { key: 'networth', label: '💰 Net Worth', icon: null },
          { key: 'fire', label: '🔥 FIRE Planner', icon: null },
        ] as { key: Tab; label: string; icon: null }[]).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${tab === t.key ? 'bg-indigo-600 text-white' : 'bg-slate-800/50 text-slate-500 hover:text-white'}`}>{t.label}</button>
        ))}
      </div>

      {/* Add Position Form */}
      {showAddForm && (
        <div className="metric-card rounded-xl p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Ticker', key: 'ticker', type: 'text' }, { label: 'Name', key: 'name', type: 'text' },
              { label: 'Shares', key: 'shares', type: 'number' }, { label: 'Avg Cost', key: 'avgCost', type: 'number' },
              { label: 'Current Price', key: 'currentPrice', type: 'number' }, { label: 'Target Alloc %', key: 'targetAllocation', type: 'number' },
            ].map(f => (
              <div key={f.key}>
                <label className="text-[10px] text-slate-500 uppercase font-bold">{f.label}</label>
                <input type={f.type} value={(newPos as any)[f.key]} onChange={e => setNewPos({ ...newPos, [f.key]: f.type === 'number' ? +e.target.value : e.target.value })}
                  className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white" />
              </div>
            ))}
            <div>
              <label className="text-[10px] text-slate-500 uppercase font-bold">Sector</label>
              <select value={newPos.sector} onChange={e => setNewPos({ ...newPos, sector: e.target.value })} className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white">
                {['Technology', 'Healthcare', 'Financials', 'Energy', 'Consumer Discretionary', 'Consumer Staples', 'Industrials', 'Materials', 'Utilities', 'Real Estate', 'Communication', 'Crypto'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex items-end"><button onClick={addPosition} className="w-full px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700">Add</button></div>
          </div>
        </div>
      )}

      {/* ═══════ TAB: HOLDINGS ═══════ */}
      {tab === 'holdings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Allocation Pie */}
            <div className="metric-card rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Allocation</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={allocData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                    {allocData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie><Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} /></PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1 mt-2">{allocData.map(a => (
                <div key={a.name} className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: a.color }} /><span className="text-slate-400">{a.name}</span></span>
                  <span className="text-white font-mono">{a.value}%</span>
                </div>
              ))}</div>
            </div>
            {/* Sector Pie */}
            <div className="metric-card rounded-xl p-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Sector Exposure</h3>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart><Pie data={sectorData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                    {sectorData.map((_, i) => <Cell key={i} fill={ALLOC_COLORS[i % ALLOC_COLORS.length]} />)}
                  </Pie><Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} /></PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1 mt-2">{sectorData.map((s, i) => (
                <div key={s.name} className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: ALLOC_COLORS[i % ALLOC_COLORS.length] }} /><span className="text-slate-400">{s.name}</span></span>
                  <span className="text-white font-mono">{s.value}%</span>
                </div>
              ))}</div>
            </div>
            {/* Quick Stats */}
            <div className="metric-card rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase">Portfolio Health</h3>
              {[
                { label: 'Rebalance Needed', value: summary.needsRebalance ? 'YES' : 'NO', color: summary.needsRebalance ? 'text-red-400' : 'text-emerald-400' },
                { label: 'Diversification', value: positions.length >= 8 ? 'Good' : 'Low', color: positions.length >= 8 ? 'text-emerald-400' : 'text-amber-400' },
                { label: 'Sector Concentration', value: sectorData.some(s => s.value > 40) ? 'High Risk' : 'Healthy', color: sectorData.some(s => s.value > 40) ? 'text-red-400' : 'text-emerald-400' },
                { label: 'Winners', value: `${analyzed.filter(p => p.pnl > 0).length}/${analyzed.length}`, color: 'text-white' },
                { label: 'Biggest Winner', value: analyzed.length > 0 ? `${analyzed.sort((a, b) => b.pnlPercent - a.pnlPercent)[0]?.ticker} +${analyzed.sort((a, b) => b.pnlPercent - a.pnlPercent)[0]?.pnlPercent.toFixed(1)}%` : '-', color: 'text-emerald-400' },
                { label: 'Biggest Loser', value: analyzed.length > 0 ? `${analyzed.sort((a, b) => a.pnlPercent - b.pnlPercent)[0]?.ticker} ${analyzed.sort((a, b) => a.pnlPercent - b.pnlPercent)[0]?.pnlPercent.toFixed(1)}%` : '-', color: 'text-red-400' },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">{s.label}</span>
                  <span className={`text-xs font-bold font-mono ${s.color}`}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Holdings Table */}
          <div className="metric-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-800 text-slate-500">
                  {['Ticker', 'Shares', 'Avg Cost', 'Price', 'Value', 'P&L', 'P&L %', 'Weight', 'Target', 'Drift', 'Status', ''].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left font-semibold">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {analyzed.map(p => (
                    <tr key={p.id} className="border-b border-slate-800/40 hover:bg-slate-800/20">
                      <td className="px-3 py-2.5"><div><span className="font-mono font-bold text-white">{p.ticker}</span><br /><span className="text-[9px] text-slate-600">{p.name}</span></div></td>
                      <td className="px-3 py-2.5 font-mono text-slate-300">{p.shares}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-400">${p.avgCost.toFixed(2)}</td>
                      <td className="px-3 py-2.5 font-mono text-white">${p.currentPrice.toFixed(2)}</td>
                      <td className="px-3 py-2.5 font-mono text-white">${p.marketValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                      <td className={`px-3 py-2.5 font-mono font-bold ${p.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{p.pnl >= 0 ? '+' : ''}${p.pnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                      <td className={`px-3 py-2.5 font-mono font-bold ${p.pnlPercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{p.pnlPercent >= 0 ? '+' : ''}{p.pnlPercent.toFixed(1)}%</td>
                      <td className="px-3 py-2.5 font-mono text-white">{p.currentWeight.toFixed(1)}%</td>
                      <td className="px-3 py-2.5 font-mono text-slate-400">{p.targetAllocation}%</td>
                      <td className={`px-3 py-2.5 font-mono font-bold ${Math.abs(p.drift) < 2 ? 'text-emerald-400' : Math.abs(p.drift) < 5 ? 'text-amber-400' : 'text-red-400'}`}>{p.drift > 0 ? '+' : ''}{p.drift.toFixed(1)}%</td>
                      <td className="px-3 py-2.5"><span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${p.driftStatus === 'OK' ? 'bg-emerald-900/50 text-emerald-400' : p.driftStatus === 'Warning' ? 'bg-amber-900/50 text-amber-400' : 'bg-red-900/50 text-red-400'}`}>{p.driftStatus}</span></td>
                      <td className="px-3 py-2.5"><button onClick={() => removePosition(p.id)} className="p-1 hover:bg-red-900/30 rounded text-slate-600 hover:text-red-400"><Trash2 className="w-3 h-3" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ TAB: REBALANCE ═══════ */}
      {tab === 'rebalance' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Regime-Aware Rebalancing</h3>
            <button onClick={getAIRebalance} disabled={aiLoading} className="px-3 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-400 rounded-lg text-xs font-semibold hover:bg-purple-600/30 flex items-center gap-1.5 disabled:opacity-50">
              <BrainCircuit className="w-3.5 h-3.5" /> {aiLoading ? 'Analyzing Regime...' : 'AI Regime Analysis'}
            </button>
          </div>
          {/* Drift Chart */}
          <div className="metric-card rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Current vs Target Allocation</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyzed.map(p => ({ name: p.ticker, current: +p.currentWeight.toFixed(1), target: p.targetAllocation, drift: +p.drift.toFixed(1) }))} margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="current" fill="#6366f1" name="Current %" barSize={16} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="target" fill="#22c55e50" name="Target %" barSize={16} radius={[3, 3, 0, 0]} stroke="#22c55e" strokeWidth={1} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          {/* Rebalance Orders */}
          <div className="metric-card rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800"><h3 className="text-sm font-bold text-white">Rebalance Orders</h3></div>
            <div className="divide-y divide-slate-800/40">
              {analyzed.filter(p => p.driftStatus !== 'OK').map(p => (
                <div key={p.id} className="px-4 py-3 flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${p.rebalanceAction === 'Buy' ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
                    {p.rebalanceAction === 'Buy' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2"><span className="font-mono font-bold text-white">{p.ticker}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${p.rebalanceAction === 'Buy' ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>{p.rebalanceAction}</span></div>
                    <p className="text-[10px] text-slate-500">{p.rebalanceShares} shares · ${p.rebalanceAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })} · Drift: {p.drift > 0 ? '+' : ''}{p.drift.toFixed(1)}%</p>
                  </div>
                  <div className="text-right text-xs"><p className="text-slate-400">{p.currentWeight.toFixed(1)}% → {p.targetAllocation}%</p></div>
                </div>
              ))}
              {analyzed.filter(p => p.driftStatus !== 'OK').length === 0 && (
                <div className="px-4 py-8 text-center text-slate-500 text-sm">✅ Portfolio is within tolerance. No rebalancing needed.</div>
              )}
            </div>
          </div>
          {/* AI Insight */}
          {aiInsight && (
            <div className="metric-card rounded-xl p-4 border-l-4 border-l-purple-500">
              <div className="flex items-center gap-2 mb-2"><BrainCircuit className="w-4 h-4 text-purple-400" /><span className="text-xs font-bold text-purple-400 uppercase">AI Regime-Aware Analysis</span></div>
              <pre className="text-[11px] text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">{aiInsight}</pre>
            </div>
          )}
        </div>
      )}

      {/* ═══════ TAB: CAGR PROJECTIONS ═══════ */}
      {tab === 'projections' && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-500">Annual Contribution:</span>
            <input type="range" min={0} max={200000} step={5000} value={annualContribution} onChange={e => setAnnualContribution(+e.target.value)} className="w-40 accent-indigo-500" />
            <span className="text-sm font-mono text-white">${annualContribution.toLocaleString()}/yr</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Bear Case (4%)', value: cagrProjections[cagrProjections.length - 1]?.bear, color: 'text-red-400' },
              { label: 'Base Case (8%)', value: cagrProjections[cagrProjections.length - 1]?.base, color: 'text-emerald-400' },
              { label: 'Best Case (12%)', value: cagrProjections[cagrProjections.length - 1]?.best, color: 'text-cyan-400' },
            ].map(c => (
              <div key={c.label} className="metric-card rounded-xl p-4 text-center">
                <p className="text-[10px] text-slate-500 uppercase font-bold">{c.label} (30Y)</p>
                <p className={`text-2xl font-bold font-mono ${c.color}`}>${(c.value || 0) >= 1e6 ? ((c.value || 0) / 1e6).toFixed(1) + 'M' : (c.value || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>
          <div className="metric-card rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Portfolio Growth Projection — Bear / Base / Best Case</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cagrProjections}>
                  <defs>
                    <linearGradient id="bearGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ef4444" stopOpacity={0.15} /><stop offset="95%" stopColor="#ef4444" stopOpacity={0} /></linearGradient>
                    <linearGradient id="baseGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} /><stop offset="95%" stopColor="#22c55e" stopOpacity={0} /></linearGradient>
                    <linearGradient id="bestGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#06b6d4" stopOpacity={0.15} /><stop offset="95%" stopColor="#06b6d4" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 9 }} label={{ value: 'Years', position: 'insideBottom', offset: -5, style: { fill: '#64748b', fontSize: 10 } }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} tickFormatter={v => v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${(v / 1e3).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} formatter={(v: number | undefined) => ['$' + (v ?? 0).toLocaleString(), '']} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Area type="monotone" dataKey="best" stroke="#06b6d4" fill="url(#bestGrad)" strokeWidth={2} name="Best (12%)" dot={false} />
                  <Area type="monotone" dataKey="base" stroke="#22c55e" fill="url(#baseGrad)" strokeWidth={2} name="Base (8%)" dot={false} />
                  <Area type="monotone" dataKey="bear" stroke="#ef4444" fill="url(#bearGrad)" strokeWidth={2} name="Bear (4%)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ TAB: CRASH TEST ═══════ */}
      {tab === 'crashtest' && (
        <div className="space-y-4">
          <div className="metric-card rounded-xl p-4 border-l-4 border-l-red-500">
            <p className="text-xs text-slate-400">Simulates how your portfolio would perform under historical and hypothetical crisis scenarios. Uses sector betas and correlation adjustments.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {crashResults.map((s: CrashScenario) => (
              <div key={s.name} className="metric-card rounded-xl p-4 border border-slate-800 hover:border-red-800/30 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div><h4 className="text-sm font-bold text-white">{s.name}</h4><p className="text-[10px] text-slate-500 mt-0.5">{s.description}</p></div>
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center"><p className="text-[9px] text-slate-500">S&P Impact</p><p className="text-sm font-bold text-red-400 font-mono">{s.spxDrop}%</p></div>
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center"><p className="text-[9px] text-slate-500">Your Portfolio</p><p className={`text-sm font-bold font-mono ${s.portfolioImpact < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{s.portfolioImpact > 0 ? '+' : ''}{s.portfolioImpact}%</p></div>
                  <div className="bg-slate-800/50 rounded-lg p-2 text-center"><p className="text-[9px] text-slate-500">Value After</p><p className="text-sm font-bold text-white font-mono">${(s.portfolioValueAfter / 1000).toFixed(0)}K</p></div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Recovery: ~{s.recoveryMonths} months</span>
                  <span>Loss: <span className="text-red-400 font-mono">${((summary.totalValue - s.portfolioValueAfter) / 1000).toFixed(0)}K</span></span>
                  <span>Worst: <span className="text-red-400 font-bold">{s.worstPosition} ({s.worstPositionLoss}%)</span></span>
                </div>
              </div>
            ))}
          </div>
          {/* Impact Bar Chart */}
          <div className="metric-card rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">Scenario Comparison — Portfolio Impact</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={crashResults.map(s => ({ name: s.name.split(' ')[0] + ' ' + (s.name.split(' ')[1] || ''), impact: s.portfolioImpact, spx: s.spxDrop }))} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} width={80} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="spx" fill="#ef444480" name="S&P 500" barSize={8} radius={[0, 4, 4, 0]} />
                  <Bar dataKey="impact" fill="#ef4444" name="Your Portfolio" barSize={8} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ═══════ TAB: NET WORTH ═══════ */}
      {tab === 'networth' && (
        <div className="space-y-4">
          <div className="metric-card rounded-xl p-5 text-center">
            <p className="text-[10px] text-slate-500 uppercase font-bold">Total Net Worth</p>
            <p className="text-4xl font-black font-mono text-white mt-1">${totalNetWorth.toLocaleString()}</p>
            <div className="flex justify-center gap-6 mt-3 text-xs">
              <span className="text-emerald-400">Liquid: ${updatedNetWorth.filter(n => n.type === 'liquid').reduce((s, n) => s + n.value, 0).toLocaleString()}</span>
              <span className="text-amber-400">Illiquid: ${updatedNetWorth.filter(n => n.type === 'illiquid').reduce((s, n) => s + n.value, 0).toLocaleString()}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {updatedNetWorth.map((n, i) => (
              <div key={n.name} className="metric-card rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-400">{n.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${n.type === 'liquid' ? 'bg-emerald-900/50 text-emerald-400' : 'bg-amber-900/50 text-amber-400'}`}>{n.type}</span>
                </div>
                {n.name === 'Stocks' ? (
                  <p className="text-xl font-bold font-mono text-white">${n.value.toLocaleString()}</p>
                ) : (
                  <input type="number" value={n.value} onChange={e => setNetWorth(prev => prev.map((p, j) => j === i ? { ...p, value: +e.target.value } : p))}
                    className="w-full text-xl font-bold font-mono text-white bg-transparent border-b border-slate-700 focus:border-indigo-500 outline-none pb-1" />
                )}
                <div className="h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(100, (n.value / totalNetWorth) * 100)}%` }} />
                </div>
                <p className="text-[9px] text-slate-600 mt-1 text-right">{((n.value / totalNetWorth) * 100).toFixed(1)}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══════ TAB: FIRE PLANNER ═══════ */}
      {tab === 'fire' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Monthly Expenses', key: 'expenses', prefix: '$' },
              { label: 'Monthly Savings', key: 'contribution', prefix: '$' },
              { label: 'Expected Return %', key: 'returnRate', prefix: '' },
              { label: 'Inflation %', key: 'inflation', prefix: '' },
              { label: 'SWR %', key: 'swr', prefix: '' },
            ].map(f => (
              <div key={f.key} className="metric-card rounded-xl p-3">
                <label className="text-[9px] text-slate-500 uppercase font-bold">{f.label}</label>
                <div className="flex items-center gap-1 mt-1">
                  {f.prefix && <span className="text-slate-500 text-sm">{f.prefix}</span>}
                  <input type="number" value={(fireInputs as any)[f.key]} onChange={e => setFireInputs({ ...fireInputs, [f.key]: +e.target.value })}
                    className="w-full bg-transparent text-lg font-bold font-mono text-white outline-none" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="metric-card rounded-xl p-4 text-center border border-orange-800/30">
              <Flame className="w-6 h-6 text-orange-400 mx-auto mb-1" />
              <p className="text-[10px] text-slate-500 uppercase font-bold">FIRE Number</p>
              <p className="text-2xl font-black font-mono text-orange-400">${(fireResult.fireNumber / 1e6).toFixed(2)}M</p>
            </div>
            <div className="metric-card rounded-xl p-4 text-center">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Time to FIRE</p>
              <p className="text-2xl font-black font-mono text-white">{fireResult.yearsToFire}y {fireResult.monthsToFire}m</p>
            </div>
            <div className="metric-card rounded-xl p-4 text-center">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Progress</p>
              <p className="text-2xl font-black font-mono text-indigo-400">{fireResult.currentProgress.toFixed(1)}%</p>
              <div className="h-2 bg-slate-800 rounded-full mt-2 overflow-hidden"><div className="h-full bg-indigo-500 rounded-full" style={{ width: `${fireResult.currentProgress}%` }} /></div>
            </div>
            <div className="metric-card rounded-xl p-4 text-center">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Monthly Passive Income</p>
              <p className="text-2xl font-black font-mono text-emerald-400">${fireResult.monthlyPassiveIncome.toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Lean FIRE (70%)', value: fireResult.leanFire, color: 'text-amber-400' },
              { label: 'Regular FIRE', value: fireResult.regularFire, color: 'text-orange-400' },
              { label: 'Fat FIRE (150%)', value: fireResult.fatFire, color: 'text-red-400' },
            ].map(f => (
              <div key={f.label} className="metric-card rounded-xl p-3 text-center">
                <p className="text-[9px] text-slate-500 uppercase font-bold">{f.label}</p>
                <p className={`text-lg font-bold font-mono ${f.color}`}>${(f.value / 1e6).toFixed(2)}M</p>
              </div>
            ))}
          </div>

          <div className="metric-card rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase mb-3">FIRE Projection — Portfolio Growth vs Target</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fireResult.projections.slice(0, 35)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: '#64748b', fontSize: 9 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} tickFormatter={v => v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${(v / 1e3).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, fontSize: 11, color: '#fff' }} formatter={(v: number | undefined) => ['$' + (v ?? 0).toLocaleString(), '']} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="portfolio" stroke="#6366f1" strokeWidth={2.5} dot={false} name="Portfolio" />
                  <Line type="monotone" dataKey="fireTarget" stroke="#f97316" strokeWidth={1.5} strokeDasharray="5 5" dot={false} name="FIRE Target" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
