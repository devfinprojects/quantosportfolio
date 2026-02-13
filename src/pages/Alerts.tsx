import { useStore } from '../store/useStore';
import { Bell, Check, Trash2, Send, AlertTriangle, Info, XCircle } from 'lucide-react';
import { TelegramService } from '../services/telegram';

export default function Alerts() {
  const { alerts, markAlertRead, clearAlerts, apiKeys } = useStore();

  const resendToTelegram = async (title: string, message: string, severity: string) => {
    const ok = await TelegramService.sendAlert(apiKeys, title, message, severity);
    if (ok) alert('Sent to Telegram!');
    else alert('Failed. Check Telegram settings.');
  };

  const severityIcon = (s: string) => {
    if (s === 'critical') return <XCircle className="w-4 h-4 text-red-400" />;
    if (s === 'warning') return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    return <Info className="w-4 h-4 text-blue-400" />;
  };

  const severityBorder = (s: string) => {
    if (s === 'critical') return 'border-l-red-500';
    if (s === 'warning') return 'border-l-amber-500';
    return 'border-l-blue-500';
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Bell className="w-5 h-5 text-amber-400" /> Alert Center
        </h2>
        <div className="flex gap-2">
          <button onClick={clearAlerts}
            className="px-3 py-1.5 bg-red-500/10 text-red-400 rounded-lg text-xs font-semibold hover:bg-red-500/20 flex items-center gap-1.5">
            <Trash2 className="w-3.5 h-3.5" /> Clear All
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="metric-card rounded-xl p-12 text-center">
          <Bell className="w-12 h-12 text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 text-sm">No alerts yet. Alerts trigger automatically when:</p>
          <ul className="text-xs text-slate-600 mt-3 space-y-1">
            <li>• R-Factor score exceeds threshold</li>
            <li>• VIX spikes above 20</li>
            <li>• Extreme Fear or Greed detected</li>
            <li>• Options signal with high score</li>
          </ul>
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map(alert => (
            <div key={alert.id}
              className={`metric-card rounded-xl p-4 border-l-4 ${severityBorder(alert.severity)} ${alert.read ? 'opacity-60' : ''} transition-all`}>
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{severityIcon(alert.severity)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-white">{alert.title}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-500 font-mono">{alert.type}</span>
                  </div>
                  <p className="text-xs text-slate-400">{alert.message}</p>
                  <p className="text-[9px] text-slate-600 mt-1 font-mono">{new Date(alert.timestamp).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!alert.read && (
                    <button onClick={() => markAlertRead(alert.id)}
                      className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-emerald-400 transition-colors" title="Mark read">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button onClick={() => resendToTelegram(alert.title, alert.message, alert.severity)}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-blue-400 transition-colors" title="Send to Telegram">
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
