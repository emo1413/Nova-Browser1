import React, { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ExternalLink,
  Clock,
  Bookmark,
  Download,
  Puzzle,
  Sliders,
  Settings,
  Shield,
  Activity,
  Image as ImageIcon,
  Check,
  RotateCcw,
  Moon,
  Sun,
  Sidebar,
  Cpu,
  HardDrive,
  FileDown,
  X,
  Pencil,
} from 'lucide-react';
import {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  ExtensionItem,
  FlagState,
  HistoryEntry,
  NovaFlag,
  SearchEngineId,
  SearchResultItem,
  ShieldSettings,
  SpeedDialItem,
} from '../types/browser';
import {
  NOVA_WALLPAPERS,
  SEARCH_ENGINES,
  formatBytes,
  formatRelativeTime,
  getDomainFromUrl,
} from '../data/defaults';
import { NovaLogo } from './NovaLogo';

export interface InternalPagesProps {
  url: string;
  settings: BrowserSettings;
  shield: ShieldSettings;
  tabs: BrowserTab[];
  speedDials: SpeedDialItem[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  downloads: DownloadItem[];
  extensions: ExtensionItem[];
  flags: NovaFlag[];
  incognito: boolean;
  onNavigate: (url: string) => void;
  onOpenInNewTab: (url: string) => void;
  onUpdateSettings: (updater: (prev: BrowserSettings) => BrowserSettings) => void;
  onUpdateShield: (updater: (prev: ShieldSettings) => ShieldSettings) => void;
  onAddSpeedDial: (title: string, url: string) => void;
  onUpdateSpeedDial: (id: string, title: string, url: string) => void;
  onRemoveSpeedDial: (id: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onAddBookmark: (title: string, url: string, folder: string) => void;
  onUpdateBookmark: (id: string, title: string, url: string, folder: string) => void;
  onDeleteBookmark: (id: string) => void;
  onExportBookmarks: () => void;
  onToggleExtension: (id: string) => void;
  onToggleExtensionPin: (id: string) => void;
  onAddCustomExtension: (name: string, description: string) => void;
  onUpdateFlag: (id: string, state: FlagState) => void;
  onResetFlags: () => void;
  onClearDownloads: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onToggleSleepTab: (id: string) => void;
  onLogNetwork: (entry: {
    method: string;
    url: string;
    status: number;
    type: string;
    bytes: number;
    durationMs: number;
  }) => void;
}

export function InternalPages(props: InternalPagesProps) {
  const cleanRoute = props.url.toLowerCase().split('?')[0];

  if (cleanRoute === 'nova://search') {
    return <SearchResultsPage {...props} />;
  }
  if (cleanRoute === 'nova://settings') {
    return <SettingsPage {...props} />;
  }
  if (cleanRoute === 'nova://history') {
    return <HistoryPage {...props} />;
  }
  if (cleanRoute === 'nova://bookmarks') {
    return <BookmarksPage {...props} />;
  }
  if (cleanRoute === 'nova://extensions') {
    return <ExtensionsPage {...props} />;
  }
  if (cleanRoute === 'nova://flags') {
    return <FlagsPage {...props} />;
  }
  if (cleanRoute === 'nova://downloads') {
    return <DownloadsPage {...props} />;
  }
  if (cleanRoute === 'nova://taskmanager') {
    return <TaskManagerPage {...props} />;
  }
  if (cleanRoute === 'nova://about') {
    return <AboutPage {...props} />;
  }

  return <NewTabPage {...props} />;
}

/* -------------------------------------------------------------------------- */
/*                               nova://newtab                                */
/* -------------------------------------------------------------------------- */

function NewTabPage({
  settings,
  shield,
  speedDials,
  incognito,
  onNavigate,
  onUpdateSettings,
  onAddSpeedDial,
  onUpdateSpeedDial,
  onRemoveSpeedDial,
}: InternalPagesProps) {
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [wallpaperPickerOpen, setWallpaperPickerOpen] = useState(false);
  const [addingDial, setAddingDial] = useState(false);
  const [editingMode, setEditingMode] = useState(false);
  const [editingDialId, setEditingDialId] = useState<string | null>(null);
  const [dialTitle, setDialTitle] = useState('');
  const [dialUrl, setDialUrl] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setImgFailed(false);
  }, [settings.wallpaperId]);

  const activeWallpaper =
    NOVA_WALLPAPERS.find((w) => w.id === settings.wallpaperId) || NOVA_WALLPAPERS[0];
  const hasWallpaper = !incognito && Boolean(activeWallpaper.url) && !imgFailed;

  const formattedTime = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const formattedDate = now.toLocaleDateString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query.trim());
  };

  const startAddingDial = () => {
    setEditingDialId(null);
    setDialTitle('');
    setDialUrl('');
    setAddingDial((v) => !v);
  };

  const startEditingDial = (item: SpeedDialItem) => {
    setAddingDial(false);
    setEditingDialId(item.id);
    setDialTitle(item.title);
    setDialUrl(item.url);
  };

  const closeDialForm = () => {
    setAddingDial(false);
    setEditingDialId(null);
    setDialTitle('');
    setDialUrl('');
  };

  const handleDialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialTitle.trim() || !dialUrl.trim()) return;
    if (editingDialId) {
      onUpdateSpeedDial(editingDialId, dialTitle.trim(), dialUrl.trim());
    } else {
      onAddSpeedDial(dialTitle.trim(), dialUrl.trim());
    }
    closeDialForm();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-100 dark:bg-[#0d1117]">
      {hasWallpaper && activeWallpaper.url && (
        <div className="absolute inset-0 pointer-events-none z-0">
          <img
            src={activeWallpaper.url}
            alt={activeWallpaper.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/45 to-slate-950/80" />
        </div>
      )}

      <div className="relative z-10 h-full w-full overflow-y-auto">
      <div className="min-h-full max-w-4xl mx-auto px-6 py-12 flex flex-col justify-between">
        {/* Top quiet summary row */}
        <div className="flex items-center justify-between gap-4">
          <div
            className={`text-xs flex items-center gap-2 ${
              hasWallpaper ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span className="tabular-nums">
              {shield.totalBlocked.toLocaleString('tr-TR')} izleyici engellendi
            </span>
            <span aria-hidden="true">·</span>
            <span>{incognito ? 'Gizli Oturum' : 'Nova Kalkanı Etkin'}</span>
          </div>

          {!incognito && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setWallpaperPickerOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  hasWallpaper
                    ? 'bg-slate-900/60 hover:bg-slate-900/80 text-white border border-white/15 backdrop-blur-md'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Özelleştir
              </button>

              {wallpaperPickerOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setWallpaperPickerOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-xl z-40 p-3">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                      Yeni Sekme Arka Planı
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {NOVA_WALLPAPERS.map((wp) => {
                        const selected = wp.id === settings.wallpaperId;
                        return (
                          <button
                            key={wp.id}
                            type="button"
                            onClick={() => {
                              onUpdateSettings((prev) => ({ ...prev, wallpaperId: wp.id }));
                            }}
                            className={`text-left rounded-lg overflow-hidden border transition-colors cursor-pointer ${
                              selected
                                ? 'border-blue-500 ring-2 ring-blue-500/25'
                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <div className="h-14 w-full bg-slate-200 dark:bg-slate-900 relative overflow-hidden">
                              {wp.url ? (
                                <img
                                  src={wp.url}
                                  alt={wp.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-950" />
                              )}
                            </div>
                            <div className="px-2 py-1.5 text-[11px] font-medium text-slate-800 dark:text-slate-200 truncate">
                              {wp.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Center focal anchor: Clock + Omnibox Search + Speed Dial */}
        <div className="my-auto py-8 flex flex-col items-center">
          {settings.showClockOnNewTab && (
            <div className="text-center mb-6">
              <div
                className={`text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums ${
                  hasWallpaper ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                {formattedTime}
              </div>
              <div
                className={`text-sm mt-1.5 capitalize ${
                  hasWallpaper ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {incognito ? 'Gizli Pencere — Tarama geçmişi kaydedilmez' : formattedDate}
              </div>
            </div>
          )}

          {/* Central Search Input */}
          <form onSubmit={handleSearchSubmit} className="w-full max-w-2xl mb-10">
            <div
              className={`h-13 rounded-2xl border flex items-center gap-2.5 pl-4 pr-2 transition-all shadow-sm ${
                hasWallpaper
                  ? 'bg-slate-950/75 border-white/20 text-white backdrop-blur-md focus-within:border-blue-400 focus-within:bg-slate-950/85'
                  : 'bg-white dark:bg-[#161b22] border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20'
              }`}
            >
              <Search
                className={`w-4 h-4 shrink-0 ${hasWallpaper ? 'text-slate-300' : 'text-slate-400'}`}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Web'de arayın veya doğrudan bir adres yazın..."
                className={`flex-1 min-w-0 bg-transparent text-sm focus:outline-none ${
                  hasWallpaper ? 'placeholder:text-slate-300/80' : 'placeholder:text-slate-400'
                }`}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Aramayı temizle"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    hasWallpaper
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="h-9 px-5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ara
              </button>
            </div>
          </form>

          {/* Speed Dial Grid */}
          <div className="w-full max-w-3xl">
            <div className="flex items-center justify-between gap-3 mb-3 px-1">
              <h2
                className={`text-xs font-medium ${
                  hasWallpaper ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Hızlı Erişim
              </h2>
              <div className="flex items-center gap-3">
                {speedDials.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditingMode((v) => !v)}
                    className={`text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                      editingMode
                        ? 'text-blue-400'
                        : hasWallpaper
                        ? 'text-slate-200 hover:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-blue-600'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    {editingMode ? 'Bitti' : 'Düzenle'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={startAddingDial}
                  className={`text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    hasWallpaper
                      ? 'text-slate-200 hover:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-blue-600'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Kısayol Ekle
                </button>
              </div>
            </div>

            {(addingDial || editingDialId) && (
              <form
                onSubmit={handleDialSubmit}
                className="mb-4 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span>{editingDialId ? 'Kısayolu Düzenle' : 'Yeni Kısayol Ekle'}</span>
                  <button
                    type="button"
                    onClick={closeDialForm}
                    aria-label="Formu kapat"
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={dialTitle}
                    onChange={(e) => setDialTitle(e.target.value)}
                    placeholder="Başlık (ör. GitHub)"
                    className="flex-1 min-w-[140px] px-3 py-2 text-xs rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={dialUrl}
                    onChange={(e) => setDialUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-w-[180px] px-3 py-2 text-xs font-mono rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
                    >
                      {editingDialId ? 'Güncelle' : 'Kaydet'}
                    </button>
                    {editingDialId && (
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveSpeedDial(editingDialId);
                          closeDialForm();
                        }}
                        className="px-3 py-2 text-xs font-medium rounded-lg bg-rose-600/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600/20 cursor-pointer whitespace-nowrap"
                      >
                        Sil
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}

            {speedDials.length === 0 ? (
              <div
                className={`p-8 rounded-xl border text-center text-xs ${
                  hasWallpaper
                    ? 'bg-slate-950/55 border-white/15 text-slate-200 backdrop-blur-md'
                    : 'bg-white dark:bg-[#161b22] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                Henüz hızlı erişim kısayolu yok. Sağ üstteki “Kısayol Ekle” ile kendi kısayollarınızı oluşturabilirsiniz.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {speedDials.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (editingMode) {
                        startEditingDial(item);
                      } else {
                        onNavigate(item.url);
                      }
                    }}
                    className={`group relative rounded-xl p-3.5 pt-7 border transition-colors cursor-pointer flex flex-col items-center text-center ${
                      editingDialId === item.id
                        ? 'border-blue-500 ring-2 ring-blue-500/25 bg-slate-950/80 text-white'
                        : hasWallpaper
                        ? 'bg-slate-950/60 hover:bg-slate-950/80 border-white/15 text-white backdrop-blur-md'
                        : 'bg-white dark:bg-[#161b22] hover:bg-slate-50 dark:hover:bg-[#1c232d] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <div
                      className={`absolute top-1.5 right-1.5 flex items-center gap-0.5 transition-opacity ${
                        editingMode
                          ? 'opacity-100'
                          : 'opacity-85 sm:opacity-0 sm:group-hover:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditingDial(item);
                        }}
                        title="Kısayolu düzenle"
                        aria-label={`${item.title} kısayolunu düzenle`}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          hasWallpaper
                            ? 'text-slate-300 hover:text-white hover:bg-white/15'
                            : 'text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (editingDialId === item.id) closeDialForm();
                          onRemoveSpeedDial(item.id);
                        }}
                        title="Kısayolu sil"
                        aria-label={`${item.title} kısayolunu sil`}
                        className={`p-1 rounded-md transition-colors cursor-pointer ${
                          hasWallpaper
                            ? 'text-slate-300 hover:text-rose-400 hover:bg-white/15'
                            : 'text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-semibold mb-2.5 ${
                        hasWallpaper
                          ? 'bg-white/10 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {item.title.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="text-xs font-medium truncate w-full">{item.title}</div>
                    <div
                      className={`text-[11px] truncate w-full mt-0.5 ${
                        hasWallpaper ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.domain}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom quick links to internal Chromium modules */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-4">
          {(
            [
              { label: 'Geçmiş', url: 'nova://history' },
              { label: 'Yer İmleri', url: 'nova://bookmarks' },
              { label: 'Eklentiler', url: 'nova://extensions' },
              { label: 'İndirilenler', url: 'nova://downloads' },
              { label: 'Görev Yöneticisi', url: 'nova://taskmanager' },
              { label: 'Deneysel Bayraklar', url: 'nova://flags' },
              { label: 'Ayarlar', url: 'nova://settings' },
              { label: 'Hakkında', url: 'nova://about' },
            ] as const
          ).map((link) => (
            <button
              key={link.url}
              type="button"
              onClick={() => onNavigate(link.url)}
              className={`text-xs transition-colors cursor-pointer whitespace-nowrap ${
                hasWallpaper
                  ? 'text-slate-200 hover:text-white hover:underline'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:underline'
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               nova://search                                */
/* -------------------------------------------------------------------------- */

function SearchResultsPage({
  url,
  settings,
  onNavigate,
  onOpenInNewTab,
  onLogNetwork,
}: InternalPagesProps) {
  const parsedQuery = (() => {
    try {
      const u = new URL(url.replace(/^nova:\/\//i, 'https://nova.local/'));
      return u.searchParams.get('q') || '';
    } catch {
      return '';
    }
  })();

  const [input, setInput] = useState(parsedQuery);
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [filterSource, setFilterSource] = useState<'all' | 'Web' | 'Vikipedi'>('all');

  useEffect(() => {
    setInput(parsedQuery);
    if (!parsedQuery.trim()) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const apiUrl = `/api/search?q=${encodeURIComponent(parsedQuery)}&engine=${encodeURIComponent(
      settings.searchEngine
    )}`;

    fetch(apiUrl)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        onLogNetwork({
          method: 'GET',
          url: apiUrl,
          status: res.status,
          type: 'search/json',
          bytes: JSON.stringify(data).length,
          durationMs: data.durationMs || 0,
        });
        if (!res.ok) {
          setError(data.error || 'Arama sırasında bir hata oluştu.');
          setResults([]);
        } else {
          setResults(Array.isArray(data.results) ? data.results : []);
          setDurationMs(data.durationMs ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Arama servisine bağlanılamadı.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [parsedQuery, settings.searchEngine]);

  const visibleResults =
    filterSource === 'all' ? results : results.filter((r) => r.source === filterSource);

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-[#0d1117]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Search header */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) {
              onNavigate(`nova://search?q=${encodeURIComponent(input.trim())}`);
            }
          }}
          className="flex flex-col sm:flex-row sm:items-center gap-3 pb-6 border-b border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 shrink-0 pr-1">
            <NovaLogo className="w-6 h-6" />
            <span className="font-semibold text-sm text-slate-900 dark:text-white whitespace-nowrap">
              Nova Arama
            </span>
          </div>
          <div className="flex-1 flex items-center gap-2 h-11 pl-3.5 pr-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#161b22] focus-within:bg-white dark:focus-within:bg-[#0d1117] focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Web'de arayın..."
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            {input.length > 0 && (
              <button
                type="button"
                onClick={() => setInput('')}
                aria-label="Arama kutusunu temizle"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Ara
            </button>
          </div>
        </form>

        {/* Filter bar + result count */}
        <div className="py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#161b22]">
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'Web', label: 'Web' },
                { id: 'Vikipedi', label: 'Vikipedi' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterSource(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filterSource === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!loading && durationMs !== null && (
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {visibleResults.length} sonuç · {durationMs} ms
            </div>
          )}
        </div>

        {/* States */}
        {loading && (
          <div className="space-y-5 py-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-2 animate-pulse">
                <div className="h-3 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-5 w-96 max-w-full bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3.5 w-full max-w-2xl bg-slate-200/70 dark:bg-slate-800/70 rounded" />
              </div>
            ))}
          </div>
        )}

        {error && !loading && (
          <div className="py-10 text-sm text-rose-600 dark:text-rose-400">{error}</div>
        )}

        {!loading && !error && visibleResults.length === 0 && (
          <div className="py-12 text-center">
            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              “{parsedQuery}” için sonuç bulunamadı.
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              Farklı anahtar kelimeler deneyin veya doğrudan bir web adresi girin.
            </p>
          </div>
        )}

        {!loading && visibleResults.length > 0 && (
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {visibleResults.map((item) => (
              <article key={item.url} className="py-4 group">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span className="font-mono truncate">{item.domain}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="text-left text-base font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInNewTab(item.url)}
                    title="Yeni sekmede aç"
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
                {item.snippet && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed max-w-3xl">
                    {item.snippet}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              nova://settings                               */
/* -------------------------------------------------------------------------- */

function SettingsPage({
  settings,
  shield,
  onUpdateSettings,
  onUpdateShield,
  onClearHistory,
  onNavigate,
}: InternalPagesProps) {
  const [section, setSection] = useState<'appearance' | 'search' | 'privacy' | 'performance'>(
    'appearance'
  );
  const [clearedNotice, setClearedNotice] = useState(false);

  const navItems = [
    { id: 'appearance', label: 'Görünüm', icon: Sun },
    { id: 'search', label: 'Arama Motoru', icon: Search },
    { id: 'privacy', label: 'Gizlilik ve Kalkan', icon: Shield },
    { id: 'performance', label: 'Performans ve Bellek', icon: Cpu },
  ] as const;

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col md:flex-row gap-8">
        {/* Left category rail */}
        <aside className="w-full md:w-56 shrink-0">
          <div className="flex items-center gap-2.5 mb-6">
            <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Ayarlar</h1>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600/10 text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <button
              type="button"
              onClick={() => onNavigate('nova://flags')}
              className="w-full px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white text-left cursor-pointer"
            >
              Deneysel Özellikler (Flags)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('nova://about')}
              className="w-full px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white text-left cursor-pointer"
            >
              Nova Hakkında
            </button>
          </div>
        </aside>

        {/* Right settings content */}
        <div className="flex-1 min-w-0 bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {section === 'appearance' && (
            <>
              <div className="p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Görünüm</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tarayıcı temasını, sekme yerleşimini ve araç çubuğu yoğunluğunu yapılandırın.
                </p>
              </div>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Tema Modu
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Koyu veya açık Chromium arayüz paletini seçin.
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, theme: 'light' }))}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      settings.theme === 'light'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Açık
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, theme: 'dark' }))}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      settings.theme === 'dark'
                        ? 'bg-slate-800 text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Koyu
                  </button>
                </div>
              </div>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Sekme Yerleşimi
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Klasik yatay sekme şeridi veya geniş ekranlar için dikey yan kenar çubuğu.
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, tabLayout: 'horizontal' }))}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      settings.tabLayout === 'horizontal'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Yatay
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings((p) => ({ ...p, tabLayout: 'vertical' }))}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      settings.tabLayout === 'vertical'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Sidebar className="w-3.5 h-3.5" />
                    Dikey
                  </button>
                </div>
              </div>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Yer İmleri Çubuğunu Göster
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Adres çubuğunun hemen altında sık kullanılan bağlantıları sabit tutar.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showBookmarksBar}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, showBookmarksBar: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Yeni Sekmede Saat ve Tarih
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Başlangıç sayfasında canlı yerel saati gösterir.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showClockOnNewTab}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, showClockOnNewTab: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Kompakt Araç Çubuğu Yoğunluğu
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    İçerik alanını artırmak için sekme ve adres çubuğu yüksekliğini azaltır.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.compactDensity}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, compactDensity: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>
            </>
          )}

          {section === 'search' && (
            <>
              <div className="p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Arama Motoru
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Omnibox üzerinden yapılan sorgularda kullanılacak varsayılan arama sağlayıcısı.
                </p>
              </div>
              <div className="p-6 space-y-2.5">
                {SEARCH_ENGINES.map((engine) => {
                  const active = settings.searchEngine === engine.id;
                  return (
                    <button
                      key={engine.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings((p) => ({
                          ...p,
                          searchEngine: engine.id as SearchEngineId,
                        }))
                      }
                      className={`w-full p-4 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-500 bg-blue-600/5'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {engine.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {engine.description}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === 'privacy' && (
            <>
              <div className="p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Gizlilik ve Nova Kalkanı
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  İzleyici engelleme, HTTPS yükseltme ve tarama verisi kontrolleri.
                </p>
              </div>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Global Nova Kalkanı
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tüm web sitelerinde reklam ve üçüncü taraf izleyicileri varsayılan olarak engeller.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={shield.enabled}
                  onChange={(e) => onUpdateShield((p) => ({ ...p, enabled: e.target.checked }))}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Yalnızca HTTPS Bağlantıları
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Şifresiz HTTP adreslerini otomatik olarak HTTPS protokolüne yükseltir.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={shield.httpsOnly}
                  onChange={(e) => onUpdateShield((p) => ({ ...p, httpsOnly: e.target.checked }))}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Parmak İzi Koruması
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tarayıcı ve cihaz tanımlama girişimlerini kısıtlar.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={shield.fingerprintProtection}
                  onChange={(e) =>
                    onUpdateShield((p) => ({ ...p, fingerprintProtection: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Tarama Geçmişini Temizle
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ziyaret edilen tüm sayfa kayıtlarını yerel depolamadan siler.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setClearedNotice(true);
                    setTimeout(() => setClearedNotice(false), 2500);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {clearedNotice ? 'Temizlendi' : 'Geçmişi Temizle'}
                </button>
              </div>
            </>
          )}

          {section === 'performance' && (
            <>
              <div className="p-6">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Performans ve Bellek Tasarrufu
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Çoklu sekme kullanımında RAM tüketimini azaltmak için Chromium uyutma ayarları.
                </p>
              </div>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Bellek Tasarrufu Modu
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Etkin olmayan sekmelerin belleğini serbest bırakır, geri dönüldüğünde yeniden yükler.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.memorySaverEnabled}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, memorySaverEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="p-6 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Sekme Uyutma Süresi
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Boşta kalan sekmelerin askıya alınma eşiği.
                  </div>
                </div>
                <select
                  value={settings.memorySaverMinutes}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, memorySaverMinutes: Number(e.target.value) }))
                  }
                  className="px-3 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value={15}>15 dakika</option>
                  <option value={30}>30 dakika</option>
                  <option value={60}>1 saat</option>
                  <option value={120}>2 saat</option>
                </select>
              </div>

              <label className="p-6 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Donanım Hızlandırma (GPU Compositor)
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Mümkün olduğunda sayfa çizimi ve video çözme için GPU kullanır.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.hardwareAcceleration}
                  onChange={(e) =>
                    onUpdateSettings((p) => ({ ...p, hardwareAcceleration: e.target.checked }))
                  }
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               nova://history                               */
/* -------------------------------------------------------------------------- */

function HistoryPage({
  history,
  onNavigate,
  onDeleteHistoryItem,
  onClearHistory,
}: InternalPagesProps) {
  const [search, setSearch] = useState('');

  const filtered = history.filter(
    (h) =>
      !search.trim() ||
      h.title.toLowerCase().includes(search.toLowerCase()) ||
      h.url.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Geçmiş</h1>
            <span className="text-xs text-slate-500 tabular-nums">({filtered.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22]">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Geçmişte ara..."
                className="bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none w-44"
              />
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="h-9 px-3.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer whitespace-nowrap"
              >
                Tümünü Temizle
              </button>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
              {search ? 'Aramanızla eşleşen geçmiş kaydı bulunamadı.' : 'Henüz tarama geçmişi kaydı yok.'}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.url)}
                    className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block text-left cursor-pointer"
                  >
                    {item.title}
                  </button>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span className="font-mono truncate">{item.url}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0 tabular-nums">
                      {formatRelativeTime(item.visitedAt)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteHistoryItem(item.id)}
                  aria-label="Kaydı sil"
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              nova://bookmarks                              */
/* -------------------------------------------------------------------------- */

function BookmarksPage({
  bookmarks,
  onNavigate,
  onAddBookmark,
  onUpdateBookmark,
  onDeleteBookmark,
  onExportBookmarks,
}: InternalPagesProps) {
  const [selectedFolder, setSelectedFolder] = useState<string>('Tümü');
  const [search, setSearch] = useState('');
  const [editingBmId, setEditingBmId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');
  const [folder, setFolder] = useState('Yer İmleri Çubuğu');

  const folders = ['Tümü', ...Array.from(new Set(bookmarks.map((b) => b.folder)))];

  const filtered = bookmarks.filter((b) => {
    const matchesFolder = selectedFolder === 'Tümü' || b.folder === selectedFolder;
    const matchesQuery =
      !search.trim() ||
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.url.toLowerCase().includes(search.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  const resetBookmarkForm = () => {
    setEditingBmId(null);
    setTitle('');
    setBmUrl('');
    setFolder('Yer İmleri Çubuğu');
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Yer İmleri</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22]">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Yer imlerinde ara..."
                className="bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none w-44"
              />
            </div>
            <button
              type="button"
              onClick={onExportBookmarks}
              className="h-9 px-3.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              JSON Dışa Aktar
            </button>
          </div>
        </div>

        {/* Add or edit bookmark row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !bmUrl.trim()) return;
            if (editingBmId) {
              onUpdateBookmark(editingBmId, title.trim(), bmUrl.trim(), folder);
            } else {
              onAddBookmark(title.trim(), bmUrl.trim(), folder);
            }
            resetBookmarkForm();
          }}
          className="mb-6 p-4 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 flex flex-wrap gap-2.5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Başlık"
            className="flex-1 min-w-[150px] px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={bmUrl}
            onChange={(e) => setBmUrl(e.target.value)}
            placeholder="https://ornek.com"
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            <option value="Yer İmleri Çubuğu">Yer İmleri Çubuğu</option>
            <option value="Geliştirme">Geliştirme</option>
            <option value="Araştırma">Araştırma</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
          >
            {editingBmId ? 'Güncelle' : 'Yer İmi Ekle'}
          </button>
          {editingBmId && (
            <button
              type="button"
              onClick={resetBookmarkForm}
              className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              İptal
            </button>
          )}
        </form>

        {/* Folder Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#161b22] w-fit mb-4 overflow-x-auto max-w-full">
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setSelectedFolder(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedFolder === f
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Bu klasörde yer imi bulunmuyor.
            </div>
          ) : (
            filtered.map((bm) => (
              <div
                key={bm.id}
                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    className="text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block text-left cursor-pointer"
                  >
                    {bm.title}
                  </button>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                    <span className="font-mono truncate">{bm.url}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{bm.folder}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBmId(bm.id);
                      setTitle(bm.title);
                      setBmUrl(bm.url);
                      setFolder(bm.folder);
                    }}
                    aria-label="Yer imini düzenle"
                    className="p-1.5 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingBmId === bm.id) resetBookmarkForm();
                      onDeleteBookmark(bm.id);
                    }}
                    aria-label="Yer imini sil"
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             nova://extensions                              */
/* -------------------------------------------------------------------------- */

function ExtensionsPage({
  extensions,
  onToggleExtension,
  onToggleExtensionPin,
  onAddCustomExtension,
}: InternalPagesProps) {
  const [devMode, setDevMode] = useState(false);
  const [extName, setExtName] = useState('');
  const [extDesc, setExtDesc] = useState('');

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Puzzle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Eklentiler</h1>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <span>Geliştirici Modu</span>
            <input
              type="checkbox"
              checked={devMode}
              onChange={(e) => setDevMode(e.target.checked)}
              className="w-4 h-4 accent-blue-600 cursor-pointer"
            />
          </label>
        </div>

        {devMode && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!extName.trim()) return;
              onAddCustomExtension(
                extName.trim(),
                extDesc.trim() || 'Yerel Manifest V3 geliştirici paketi.'
              );
              setExtName('');
              setExtDesc('');
            }}
            className="mb-6 p-4 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              value={extName}
              onChange={(e) => setExtName(e.target.value)}
              placeholder="Paketlenmemiş eklenti adı"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={extDesc}
              onChange={(e) => setExtDesc(e.target.value)}
              placeholder="Kısa açıklama"
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer whitespace-nowrap"
            >
              Manifest V3 Yükle
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {extensions.map((ext) => (
            <div
              key={ext.id}
              className="p-5 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {ext.name}
                    </h2>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      Sürüm {ext.version} · {ext.author}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
                    <span>{ext.enabled ? 'Etkin' : 'Kapalı'}</span>
                    <input
                      type="checkbox"
                      checked={ext.enabled}
                      onChange={() => onToggleExtension(ext.id)}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
                    />
                  </label>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                  {ext.description}
                </p>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2.5">
                  İzinler: {ext.permissions.join(', ')}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  disabled={!ext.enabled}
                  onClick={() => onToggleExtensionPin(ext.id)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40 cursor-pointer"
                >
                  {ext.pinned ? 'Araç çubuğundan kaldır' : 'Araç çubuğuna sabitle'}
                </button>
                <span className="text-[11px] font-mono text-slate-400">Manifest V3</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                nova://flags                                */
/* -------------------------------------------------------------------------- */

function FlagsPage({ flags, onUpdateFlag, onResetFlags }: InternalPagesProps) {
  const [search, setSearch] = useState('');
  const filtered = flags.filter(
    (f) =>
      !search.trim() ||
      f.title.toLowerCase().includes(search.toLowerCase()) ||
      f.description.toLowerCase().includes(search.toLowerCase()) ||
      f.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <Sliders className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
                Deneysel Özellikler
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Chromium çekirdeği ve Nova arayüzü için ileri düzey deneysel bayraklar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161b22]">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Bayrak ara..."
                className="bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none w-44"
              />
            </div>
            <button
              type="button"
              onClick={onResetFlags}
              className="h-9 px-3.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Varsayılana Sıfırla
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((flag) => (
            <div key={flag.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {flag.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  {flag.description}
                </p>
                <div className="text-[11px] font-mono text-slate-500 mt-1.5">
                  #{flag.id} · {flag.category}
                </div>
              </div>
              <select
                value={flag.state}
                onChange={(e) => onUpdateFlag(flag.id, e.target.value as FlagState)}
                aria-label={flag.title}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 shrink-0 cursor-pointer"
              >
                <option value="default">Varsayılan</option>
                <option value="enabled">Etkin</option>
                <option value="disabled">Devre Dışı</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              nova://downloads                              */
/* -------------------------------------------------------------------------- */

function DownloadsPage({ downloads, onClearDownloads }: InternalPagesProps) {
  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">İndirilenler</h1>
          </div>
          {downloads.length > 0 && (
            <button
              type="button"
              onClick={onClearDownloads}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Listeyi Temizle
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {downloads.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              İndirilen dosya bulunmuyor. Yer imlerini dışa aktarabilir veya okuyucu modunda sayfaları kaydedebilirsiniz.
            </div>
          ) : (
            downloads.map((dl) => (
              <div key={dl.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {dl.filename}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5 tabular-nums">
                    <span>{formatBytes(dl.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate font-mono">{dl.url}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTime(dl.createdAt)}</span>
                  </div>
                </div>
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                  Tamamlandı
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                             nova://taskmanager                             */
/* -------------------------------------------------------------------------- */

function TaskManagerPage({
  tabs,
  extensions,
  onSelectTab,
  onCloseTab,
  onToggleSleepTab,
}: InternalPagesProps) {
  const activeExt = extensions.filter((e) => e.enabled);
  const browserBaseMb = 114;
  const totalTabMb = tabs.reduce((acc, t) => acc + (t.isSleeping ? 6 : t.estimatedMemoryMb), 0);
  const totalExtMb = activeExt.length * 14;
  const totalMb = browserBaseMb + totalTabMb + totalExtMb;

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
                Görev Yöneticisi
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Çoklu işlem Chromium sekme ve eklenti kaynak kullanımı.
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">Aktif Sekme</div>
              <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                {tabs.length}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">Toplam Bellek</div>
              <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                {totalMb} MB
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">İşlem</th>
                <th className="py-3 px-4 font-medium">Durum</th>
                <th className="py-3 px-4 font-medium text-right">Bellek</th>
                <th className="py-3 px-4 font-medium text-right">Eylem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              <tr>
                <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                  Tarayıcı Çekirdeği (Browser & GPU Process)
                </td>
                <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400">Çalışıyor</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {browserBaseMb} MB
                </td>
                <td className="py-3 px-4 text-right text-slate-400">Sistem</td>
              </tr>

              {tabs.map((tab) => (
                <tr key={tab.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 text-left cursor-pointer"
                    >
                      Sekme: {tab.title}
                    </button>
                    <div className="text-[11px] font-mono text-slate-400 truncate max-w-md">
                      {getDomainFromUrl(tab.url)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {tab.isSleeping ? (
                      <span className="text-amber-600 dark:text-amber-400">Uykuda</span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">Aktif</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {tab.isSleeping ? 6 : tab.estimatedMemoryMb} MB
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleSleepTab(tab.id)}
                      className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {tab.isSleeping ? 'Uyandır' : 'Uyut'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseTab(tab.id)}
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Sonlandır
                    </button>
                  </td>
                </tr>
              ))}

              {activeExt.map((ext) => (
                <tr key={ext.id}>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                    Eklenti: {ext.name}
                  </td>
                  <td className="py-3 px-4 text-slate-500">Hizmet Çalışanı</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    14 MB
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400">Eklenti</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                nova://about                                */
/* -------------------------------------------------------------------------- */

function AboutPage({ onNavigate }: InternalPagesProps) {
  const shortcuts = [
    { keys: 'Ctrl + K', desc: 'Hızlı Komut Paletini aç' },
    { keys: 'Ctrl + T', desc: 'Yeni sekme aç' },
    { keys: 'Ctrl + W', desc: 'Aktif sekmeyi kapat' },
    { keys: 'Ctrl + Shift + T', desc: 'Son kapatılan sekmeyi geri aç' },
    { keys: 'Ctrl + L', desc: 'Adres çubuğuna (Omnibox) odaklan' },
    { keys: 'F12', desc: 'Geliştirici Araçlarını (DevTools) aç/kapat' },
  ];

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <NovaLogo className="w-12 h-12 shrink-0" />
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Nova Browser</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Chromium tabanlı çoklu çalışma alanı, gizlilik kalkanı ve geliştirici odaklı web tarayıcı sistemi.
              </p>
            </div>
          </div>
          <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 dark:border-slate-800 shrink-0">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Geliştirici</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
              Yunus Emre Yıldız
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-500" />
            Mimari Bileşenler ve Geliştirici Bilgisi
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Geliştirici</dt>
              <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Yunus Emre Yıldız
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Tarayıcı Çekirdeği</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                Chromium / Blink Uyumlu Katman
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Güvenlik ve Kalkan</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                Nova Shield · TLS + İzleyici Filtresi
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Eklenti Platformu</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                Manifest V3 Uyumlu Araçlar
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">İçerik Görünümü</dt>
              <dd className="font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                Hibrit Canlı Web + Güvenli Okuyucu Modu
              </dd>
            </div>
          </dl>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
            Klavye Kısayolları
          </h2>
          <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
            {shortcuts.map((s) => (
              <div key={s.keys} className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">{s.desc}</span>
                <kbd className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('nova://flags')}
              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Deneysel Bayrakları Aç
            </button>
            <button
              type="button"
              onClick={() => onNavigate('nova://taskmanager')}
              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Görev Yöneticisini Aç
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
