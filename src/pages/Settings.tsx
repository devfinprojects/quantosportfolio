import { useState } from 'react';
import { useStore } from '../store/useStore';
import { Save, Eye, EyeOff, Send, CheckCircle, XCircle, ExternalLink, Key, MessageSquare, BrainCircuit } from 'lucide-react';
import { TelegramService } from '../services/telegram';

export default function Settings() {
  const { apiKeys, setApiKey } = useStore();
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [telegramStatus, setTelegramStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [saved, setSaved] = useState(false);

  const toggle = (key: string) => setShowKeys(prev => ({ ...prev, [key]: !prev[key] }));

  const testTelegram = async () => {
    setTelegramStatus('testing');
    const result = await TelegramService.testConnection(apiKeys);
    setTelegramStatus(result.ok ? 'success' : 'error');
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const sections = [
    {
      title: 'Market Data Providers',
      icon: Key,
      items: [
        { key: 'fmp' as const, label: 'Financial Modeling Prep (FMP)', hint: 'Primary data source. Get key at financialmodelingprep.com', url: 'https://financialmodelingprep.com/developer' },
        { key: 'alphaVantage' as const, label: 'Alpha Vantage', hint: 'Free tier: 5 calls/min. Get key at alphavantage.co', url: 'https://www.alphavantage.co/support/#api-key' },
        { key: 'twelveData' as const, label: 'Twelve Data', hint: 'Real-time prices. Get key at twelvedata.com', url: 'https://twelvedata.com' },
        { key: 'fred' as const, label: 'FRED (Federal Reserve)', hint: 'Macro economic data. Get key at fred.stlouisfed.org', url: 'https://fred.stlouisfed.org/docs/api/api_key.html' },
        { key: 'polygon' as const, label: 'Polygon.io', hint: 'Options and tick data. Get key at polygon.io', url: 'https://polygon.io' },
      ]
    },
    {
      title: 'AI Engine',
      icon: BrainCircuit,
      items: [
        { key: 'openRouter' as const, label: 'OpenRouter API Key', hint: 'Powers the AI Analyst. Free tier available at openrouter.ai', url: 'https://openrouter.ai/keys' },
      ]
    },
    {
      title: 'Telegram Alerts',
      icon: MessageSquare,
      items: [
        { key: 'telegramBotToken' as const, label: 'Telegram Bot Token', hint: 'Create a bot via @BotFather on Telegram', url: 'https://t.me/botfather' },
        { key: 'telegramChatId' as const, label: 'Telegram Chat ID', hint: 'Send /start to @userinfobot to get your chat ID', url: 'https://t.me/userinfobot' },
      ]
    }
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-up">
      <h2 className="text-lg font-bold text-white">System Configuration</h2>

      {sections.map(section => (
        <div key={section.title} className="metric-card rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-800 flex items-center gap-2">
            <section.icon className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-300">{section.title}</h3>
          </div>
          <div className="p-5 space-y-5">
            {section.items.map(item => (
              <div key={item.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-400">{item.label}</label>
                  <a href={item.url} target="_blank" rel="noopener noreferrer"
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                    Get Key <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showKeys[item.key] ? 'text' : 'password'}
                    value={apiKeys[item.key]}
                    onChange={e => setApiKey(item.key, e.target.value)}
                    placeholder={`Enter ${item.label}`}
                    className="w-full pl-4 pr-12 py-2.5 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all font-mono"
                  />
                  <button onClick={() => toggle(item.key)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                    {showKeys[item.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-600 mt-1">{item.hint}</p>
              </div>
            ))}
          </div>

          {section.title === 'Telegram Alerts' && (
            <div className="px-5 pb-4">
              <button onClick={testTelegram} disabled={telegramStatus === 'testing'}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 border border-blue-500/30 text-blue-400 rounded-lg text-xs font-semibold hover:bg-blue-600/30 transition-colors disabled:opacity-50">
                {telegramStatus === 'testing' ? <span className="animate-pulse">Testing...</span> :
                  telegramStatus === 'success' ? <><CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Connected!</> :
                  telegramStatus === 'error' ? <><XCircle className="w-3.5 h-3.5 text-red-400" /> Failed</> :
                  <><Send className="w-3.5 h-3.5" /> Test Connection</>}
              </button>
            </div>
          )}
        </div>
      ))}

      <div className="flex justify-end">
        <button onClick={handleSave}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${saved ? 'bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}>
          {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Configuration</>}
        </button>
      </div>

      <div className="metric-card rounded-xl p-5 border-l-4 border-l-indigo-500">
        <h4 className="text-xs font-bold text-indigo-400 uppercase mb-2">Security Notice</h4>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          All API keys are stored exclusively in your browser's local storage. They are never transmitted to any server. 
          Data requests are made directly from your browser to the respective API providers. 
          Clear your browser data to remove all stored keys.
        </p>
      </div>
    </div>
  );
}
