import { useEffect, useState } from 'react';
import { MarketService, type MarketQuote } from '../services/marketData';
import { useStore } from '../store/useStore';
import { TrendingUp, TrendingDown, Wifi, WifiOff } from 'lucide-react';

export default function SpotTicker() {
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [live, setLive] = useState(false);
  const { apiKeys } = useStore();

  useEffect(() => {
    const fetch = async () => {
      const data = await MarketService.getSpotPrices(apiKeys);
      setQuotes(data);
      setLive(data.some(q => q.source !== 'Simulated'));
    };
    fetch();
    const id = setInterval(fetch, 8000);
    return () => clearInterval(id);
  }, [apiKeys]);

  return (
    <div className="w-full bg-[#0d1221] border-b border-slate-800/50 h-10 flex items-center overflow-hidden relative">
      <div className="flex items-center px-3 border-r border-slate-800/50 h-full gap-1.5 shrink-0">
        {live ? <Wifi className="w-3 h-3 text-emerald-400" /> : <WifiOff className="w-3 h-3 text-amber-400" />}
        <span className="text-[10px] font-mono text-slate-500">{live ? 'LIVE' : 'SIM'}</span>
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="flex items-center gap-6 px-4 animate-ticker whitespace-nowrap" style={{ width: 'max-content' }}>
          {[...quotes, ...quotes].map((q, i) => (
            <div key={`${q.symbol}-${i}`} className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-500 font-semibold">{q.symbol}</span>
              <span className="text-white font-medium">{q.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className={`flex items-center gap-0.5 ${q.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {q.changePercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {q.changePercent >= 0 ? '+' : ''}{q.changePercent.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
