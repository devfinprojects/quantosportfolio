import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ApiKeys {
  alphaVantage: string;
  fmp: string;
  twelveData: string;
  fred: string;
  polygon: string;
  openRouter: string;
  telegramBotToken: string;
  telegramChatId: string;
}

export interface Alert {
  id: string;
  type: 'rfactor' | 'mood' | 'volatility' | 'options' | 'ai';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: number;
  read: boolean;
  telegramSent: boolean;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  addedAt: number;
}

interface AppState {
  apiKeys: ApiKeys;
  setApiKey: (key: keyof ApiKeys, value: string) => void;
  alerts: Alert[];
  addAlert: (alert: Omit<Alert, 'id' | 'timestamp' | 'read' | 'telegramSent'>) => void;
  markAlertRead: (id: string) => void;
  clearAlerts: () => void;
  watchlist: WatchlistItem[];
  addToWatchlist: (item: WatchlistItem) => void;
  removeFromWatchlist: (symbol: string) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  activeAlertCount: () => number;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      apiKeys: {
        alphaVantage: '',
        fmp: '',
        twelveData: '',
        fred: '',
        polygon: '',
        openRouter: '',
        telegramBotToken: '',
        telegramChatId: '',
      },
      setApiKey: (key, value) =>
        set((state) => ({ apiKeys: { ...state.apiKeys, [key]: value } })),
      alerts: [],
      addAlert: (alert) =>
        set((state) => ({
          alerts: [
            {
              ...alert,
              id: crypto.randomUUID(),
              timestamp: Date.now(),
              read: false,
              telegramSent: false,
            },
            ...state.alerts,
          ].slice(0, 100),
        })),
      markAlertRead: (id) =>
        set((state) => ({
          alerts: state.alerts.map((a) => (a.id === id ? { ...a, read: true } : a)),
        })),
      clearAlerts: () => set({ alerts: [] }),
      watchlist: [
        { symbol: 'AAPL', name: 'Apple Inc.', addedAt: Date.now() },
        { symbol: 'MSFT', name: 'Microsoft', addedAt: Date.now() },
        { symbol: 'NVDA', name: 'NVIDIA Corp', addedAt: Date.now() },
        { symbol: 'RELIANCE.BSE', name: 'Reliance Ind', addedAt: Date.now() },
      ],
      addToWatchlist: (item) =>
        set((state) => ({ watchlist: [...state.watchlist, item] })),
      removeFromWatchlist: (symbol) =>
        set((state) => ({ watchlist: state.watchlist.filter((w) => w.symbol !== symbol) })),
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      activeAlertCount: () => get().alerts.filter((a) => !a.read).length,
    }),
    { name: 'quantos-v2-storage' }
  )
);
