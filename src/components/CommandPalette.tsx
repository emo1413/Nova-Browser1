import { useEffect, useRef, useState } from 'react';
import {
  Search,
  Globe,
  Sliders,
  Star,
  Columns2,
  Moon,
  Sun,
  Sidebar,
  Terminal,
  Plus,
} from 'lucide-react';
import { BookmarkItem, BrowserTab } from '../types/browser';
import { INTERNAL_ROUTES } from '../data/defaults';

interface CommandPaletteProps {
  open: boolean;
  tabs: BrowserTab[];
  bookmarks: BookmarkItem[];
  theme: 'dark' | 'light';
  tabLayout: 'horizontal' | 'vertical';
  onClose: () => void;
  onSelectTab: (id: string) => void;
  onNavigate: (url: string) => void;
  onNewTab: () => void;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onToggleSplit: () => void;
  onToggleDevTools: () => void;
}

export function CommandPalette({
  open,
  tabs,
  bookmarks,
  theme,
  tabLayout,
  onClose,
  onSelectTab,
  onNavigate,
  onNewTab,
  onToggleTheme,
  onToggleLayout,
  onToggleSplit,
  onToggleDevTools,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const actions = [
    {
      id: 'act-newtab',
      label: 'Yeni Sekme Aç',
      icon: Plus,
      run: () => onNewTab(),
    },
    {
      id: 'act-split',
      label: 'Bölünmüş Ekranı Aç / Kapat',
      icon: Columns2,
      run: () => onToggleSplit(),
    },
    {
      id: 'act-layout',
      label: tabLayout === 'vertical' ? 'Yatay Sekmelere Geç' : 'Dikey Sekmelere Geç',
      icon: Sidebar,
      run: () => onToggleLayout(),
    },
    {
      id: 'act-theme',
      label: theme === 'dark' ? 'Açık Temaya Geç' : 'Koyu Temaya Geç',
      icon: theme === 'dark' ? Sun : Moon,
      run: () => onToggleTheme(),
    },
    {
      id: 'act-devtools',
      label: 'Geliştirici Araçlarını (DevTools) Aç / Kapat',
      icon: Terminal,
      run: () => onToggleDevTools(),
    },
  ].filter((a) => !q || a.label.toLowerCase().includes(q));

  const matchedTabs = tabs
    .filter((t) => !q || t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q))
    .slice(0, 5);

  const matchedRoutes = INTERNAL_ROUTES.filter(
    (r) => !q || r.title.toLowerCase().includes(q) || r.url.toLowerCase().includes(q)
  ).slice(0, 5);

  const matchedBookmarks = bookmarks
    .filter((b) => q && (b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q)))
    .slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Hızlı Komut Paleti"
        className="relative z-10 w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-2xl overflow-hidden"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) {
              onNavigate(query.trim());
              onClose();
            }
          }}
          className="h-12 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
            }}
            placeholder="Sekme ara, komut çalıştır veya URL girin..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-500">
            ESC
          </kbd>
        </form>

        <div className="max-h-[56vh] overflow-y-auto p-2 space-y-3 text-xs">
          {q && (
            <button
              type="button"
              onClick={() => {
                onNavigate(query.trim());
                onClose();
              }}
              className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-left bg-blue-600/10 text-blue-700 dark:text-blue-300 font-medium cursor-pointer"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate">“{query.trim()}” adresine git veya ara</span>
            </button>
          )}

          {actions.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">Tarayıcı Komutları</div>
              {actions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      act.run();
                      onClose();
                    }}
                    className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{act.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {matchedTabs.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">Açık Sekmeler</div>
              {matchedTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(tab.id);
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="truncate font-medium">{tab.title}</span>
                  <span className="font-mono text-[11px] text-slate-400 truncate max-w-[200px]">
                    {tab.url}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedBookmarks.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">Yer İmleri</div>
              {matchedBookmarks.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => {
                    onNavigate(bm.url);
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{bm.title}</span>
                </button>
              ))}
            </div>
          )}

          {matchedRoutes.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">Nova Sistem Sayfaları</div>
              {matchedRoutes.map((route) => (
                <button
                  key={route.url}
                  type="button"
                  onClick={() => {
                    onNavigate(route.url);
                    onClose();
                  }}
                  className="w-full px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Sliders className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>{route.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">{route.url}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
