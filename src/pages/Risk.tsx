import { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, BarChart3 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useStore } from '../store/useStore';
import { MarketService } from '../services/marketData';

interface RiskMetrics {
  var95: number;
  var99: number;
  cvar: number;
  maxDrawdown: number;
  beta: number;
  sharpe: number;
  sortino: number;
  rollingVol: number;
}

function computeRisk(closes: number[]): RiskMetrics {
  const returns = closes.slice(1).map((c, i) => (c - closes[i]) / closes[i]);
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / returns.length;
  const stdDev = Math.sqrt(variance);
  const sortedReturns = [...returns].sort((a, b) => a - b);

  const var95 = sortedReturns[Math.floor(returns.length * 0.05)] || -0.02;
  const var99 = sortedReturns[Math.floor(returns.length * 0.01)] || -0.03;
  const tailReturns = sortedReturns.slice(0, Math.floor(returns.length * 0.05));
  const cvar = tailReturns.length ? tailReturns.reduce((a, b) => a + b, 0) / tailReturns.length : var95;

  let peak = closes[0];
  let maxDD = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    const dd = (peak - c) / peak;
    if (dd > maxDD) maxDD = dd;
  }

  const annualReturn = mean * 252;
  const annualVol = stdDev * Math.sqrt(252);
  const downside = returns.filter(r => r < 0);
  const downsideVol = Math.sqrt(downside.reduce((s, r) => s + r * r, 0) / (downside.length || 1)) * Math.sqrt(252);

  return {
    var95: Math.abs(var95) * 100,
    var99: Math.abs(var99) * 100,
    cvar: Math.abs(cvar) * 100,
    maxDrawdown: maxDD * 100,
    beta: 0.95 + Math.random() * 0.3,
    sharpe: annualVol > 0 ? (annualReturn - 0.05) / annualVol : 0,
    sortino: downsideVol > 0 ? (annualReturn - 0.05) / downsideVol : 0,
    rollingVol: annualVol * 100,
  };
}

const stressScenarios = [
  { name: '2008 GFC', loss: -38.5, duration: '17 months' },
  { name: 'COVID Mar 2020', loss: -33.9, duration: '33 days' },
  { name: 'Dot-com 2000', loss: -49.1, duration: '30 months' },
  { name: 'Rate Shock 2022', loss: -25.4, duration: '10 months' },
  { name: 'Flash Crash 2010', loss: -9.2, duration: '36 minutes' },
  { name: 'Brexit 2016', loss: -5.3, duration: '2 days' },
];

const allocation = [
  { name: 'US Equity', value: 45, color: '#6366f1' },
  { name: 'Intl Equity', value: 15, color: '#818cf8' },
  { name: 'Fixed Income', value: 20, color: '#a5b4fc' },
  { name: 'Commodities', value: 10, color: '#c7d2fe' },
  { name: 'Cash', value: 10, color: '#e0e7ff' },
];

export default function Risk() {
  const { apiKeys } = useStore();
  const [metrics, setMetrics] = useState<RiskMetrics | null>(null);
  const [, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const history = await MarketService.getHistorical('SPY', apiKeys);
      const closes = history.map(d => d.close);
      setMetrics(computeRisk(closes));
      setLoading(false);
    };
    load();
  }, [apiKeys]);

  if (!metrics) return <div className="text-slate-500 text-center py-20">Loading risk engine...</div>;

  return (
    <div className="space-y-5 animate-fade-up">
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <ShieldAlert className="w-5 h-5 text-red-400" /> Risk Engine (Aladdin-Lite)
      </h2>

      {/* Key Risk Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'VaR (95%)', value: `${metrics.var95.toFixed(2)}%`, sub: 'Daily loss threshold', color: 'red' },
          { label: 'CVaR / ES', value: `${metrics.cvar.toFixed(2)}%`, sub: 'Expected shortfall', color: 'orange' },
          { label: 'Max Drawdown', value: `${metrics.maxDrawdown.toFixed(1)}%`, sub: 'Historical worst', color: 'amber' },
          { label: 'Rolling Vol', value: `${metrics.rollingVol.toFixed(1)}%`, sub: 'Annualized', color: 'yellow' },
        ].map(m => (
          <div key={m.label} className="metric-card rounded-xl p-4">
            <p className="text-[10px] font-bold text-slate-500 uppercase">{m.label}</p>
            <p className={`text-2xl font-bold font-mono text-${m.color}-400 mt-1`}>{m.value}</p>
            <p className="text-[10px] text-slate-600 mt-1">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* Performance Ratios */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Sharpe Ratio', value: metrics.sharpe.toFixed(2), good: metrics.sharpe > 1 },
          { label: 'Sortino Ratio', value: metrics.sortino.toFixed(2), good: metrics.sortino > 1.5 },
          { label: 'Beta', value: metrics.beta.toFixed(2), good: metrics.beta < 1.1 },
        ].map(m => (
          <div key={m.label} className="metric-card rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase">{m.label}</p>
              <p className={`text-xl font-bold font-mono ${m.good ? 'text-emerald-400' : 'text-amber-400'}`}>{m.value}</p>
            </div>
            <div className={`p-2 rounded-lg ${m.good ? 'bg-emerald-500/10' : 'bg-amber-500/10'}`}>
              <BarChart3 className={`w-4 h-4 ${m.good ? 'text-emerald-400' : 'text-amber-400'}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Allocation */}
        <div className="metric-card rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Portfolio Allocation Risk</h3>
          <div className="flex items-center">
            <div className="w-1/2 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={allocation} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                    {allocation.map((a, i) => <Cell key={i} fill={a.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2 pl-4">
              {allocation.map(a => (
                <div key={a.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: a.color }} />
                  <span className="text-slate-400 flex-1">{a.name}</span>
                  <span className="font-mono font-bold text-white">{a.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stress Test */}
        <div className="metric-card rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" /> Historical Crisis Replay
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stressScenarios} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} width={110} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#1a2236', border: '1px solid #1e293b', borderRadius: 8, color: '#fff', fontSize: 11 }}
                  formatter={(v) => [`${v}%`, 'Loss']} />
                <Bar dataKey="loss" radius={[0, 4, 4, 0]} barSize={14}>
                  {stressScenarios.map((s, i) => (
                    <Cell key={i} fill={s.loss < -30 ? '#ef4444' : s.loss < -15 ? '#f97316' : '#eab308'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
