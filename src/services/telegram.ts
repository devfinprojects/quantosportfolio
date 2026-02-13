import type { ApiKeys } from '../store/useStore';

export const TelegramService = {
  async sendMessage(keys: ApiKeys, text: string): Promise<boolean> {
    if (!keys.telegramBotToken || !keys.telegramChatId) return false;
    try {
      const resp = await fetch(
        `https://api.telegram.org/bot${keys.telegramBotToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: keys.telegramChatId,
            text,
            parse_mode: 'HTML',
          }),
        }
      );
      return resp.ok;
    } catch {
      return false;
    }
  },

  async sendAlert(keys: ApiKeys, title: string, message: string, severity: string): Promise<boolean> {
    const emoji = severity === 'critical' ? '🚨' : severity === 'warning' ? '⚠️' : 'ℹ️';
    const text = `${emoji} <b>QuantOS Alert</b>\n\n<b>${title}</b>\n${message}\n\n🕐 ${new Date().toLocaleString()}`;
    return this.sendMessage(keys, text);
  },

  async sendRFactorAlert(keys: ApiKeys, symbol: string, score: number, signal: string): Promise<boolean> {
    const emoji = score > 75 ? '🟢' : score < 30 ? '🔴' : '🟡';
    const text = `${emoji} <b>R-Factor Signal</b>\n\n📊 <b>${symbol}</b>: Score ${score}/100\n📈 Signal: ${signal}\n\n🕐 ${new Date().toLocaleString()}`;
    return this.sendMessage(keys, text);
  },

  async sendMoodAlert(keys: ApiKeys, market: string, value: number, sentiment: string): Promise<boolean> {
    const text = `🌡️ <b>Market Mood Shift</b>\n\n🏦 Market: ${market}\n📊 Value: ${value}/100\n🎯 Sentiment: ${sentiment}\n\n🕐 ${new Date().toLocaleString()}`;
    return this.sendMessage(keys, text);
  },

  async sendVolatilityAlert(keys: ApiKeys, vix: number, threshold: number): Promise<boolean> {
    const text = `⚡ <b>Volatility Spike</b>\n\n📈 VIX: ${vix.toFixed(2)}\n🎯 Threshold: ${threshold}\n⚠️ Risk regime shift detected\n\n🕐 ${new Date().toLocaleString()}`;
    return this.sendMessage(keys, text);
  },

  async sendPortfolioAlert(keys: ApiKeys, pnl: number, drawdown: number): Promise<boolean> {
    const emoji = pnl >= 0 ? '📈' : '📉';
    const text = `${emoji} <b>Portfolio Update</b>\n\n💰 P&L: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}%\n📉 Drawdown: ${drawdown.toFixed(2)}%\n\n🕐 ${new Date().toLocaleString()}`;
    return this.sendMessage(keys, text);
  },

  async testConnection(keys: ApiKeys): Promise<{ ok: boolean; chatName?: string }> {
    if (!keys.telegramBotToken) return { ok: false };
    try {
      const resp = await fetch(`https://api.telegram.org/bot${keys.telegramBotToken}/getMe`);
      if (resp.ok) {
        const data = await resp.json();
        await this.sendMessage(keys, '✅ <b>QuantOS Connected</b>\n\nYour Telegram alerts are now active.');
        return { ok: true, chatName: data.result?.username };
      }
    } catch { /* */ }
    return { ok: false };
  }
};
