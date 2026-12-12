import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Shield,
  ShieldAlert,
  Lock,
  Star,
  BookOpen,
  Globe,
  Columns2,
  PanelRight,
  Terminal,
  MoreVertical,
  Search,
  ZoomIn,
  ZoomOut,
  History,
  Bookmark,
  Download,
  Puzzle,
  Settings,
  Sliders,
  Activity,
  Moon,
  Sun,
  Sidebar,
  EyeOff,
  Command,
  Plus,
  X,
} from 'lucide-react';
import {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ExtensionItem,
  HistoryEntry,
  ShieldSettings,
} from '../types/browser';
import { INTERNAL_ROUTES, getDomainFromUrl, isInternalUrl } from '../data/defaults';
import { ShieldPopover } from './ShieldPopover';

interface OmniboxToolbarProps {
  activeTab: BrowserTab;
  allTabs: BrowserTab[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  extensions: ExtensionItem[];
  settings: BrowserSettings;
  shield: ShieldSettings;
  detectedTrackers: string[];
  incognito: boolean;
  splitActive: boolean;
  sidePanelOpen: boolean;
  devToolsOpen: boolean;
  omniboxInputRef: React.RefObject<HTMLInputElement | null>;
  onNavigate: (input: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onToggleBookmark: () => void;
  onToggleRenderMode: () => void;
  onAdjustZoom: (delta: number) => void;
  onResetZoom: () => void;
  onToggleSplitView: () => void;
  onToggleSidePanel: (tab?: 'reading_list' | 'notes' | 'bookmarks' | 'extensions_tools') => void;
  onToggleDevTools: () => void;
  onToggleTheme: () => void;
  onToggleTabLayout: () => void;
  onToggleIncognito: () => void;
  onOpenCommandPalette: () => void;
  onUpdateShield: (updater: (prev: ShieldSettings) => ShieldSettings) => void;
  onSelectTab: (id: string) => void;
  onOpenInNewTab: (url: string) => void;
}

export function OmniboxToolbar({
  activeTab,
  allTabs,
  bookmarks,
  history,
  extensions,
  settings,
  shield,
  detectedTrackers,
  incognito,
  splitActive,
  sidePanelOpen,
  devToolsOpen,
  omniboxInputRef,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onToggleBookmark,
  onToggleRenderMode,
  onAdjustZoom,
  onResetZoom,
  onToggleSplitView,
  onToggleSidePanel,
  onToggleDevTools,
  onToggleTheme,
  onToggleTabLayout,
  onToggleIncognito,
  onOpenCommandPalette,
  onUpdateShield,
  onSelectTab,
  onOpenInNewTab,
}: OmniboxToolbarProps) {
  const [inputValue, setInputValue] = useState(activeTab.url);
  const [focused, setFocused] = useState(false);
  const [shieldOpen, setShieldOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focused) {
      setInputValue(activeTab.url === 'nova://newtab' ? '' : activeTab.url);
    }
  }, [activeTab.id, activeTab.url, focused]);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const isInternal = isInternalUrl(activeTab.url);
  const domain = getDomainFromUrl(activeTab.url);
  const siteShieldEnabled =
    shield.siteOverrides[domain] !== undefined ? shield.siteOverrides[domain] : shield.enabled;
  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);
  const pinnedExtensions = extensions.filter((e) => e.enabled && e.pinned);

  // Build smart omnibox suggestions
  const q = inputValue.trim().toLowerCase();
  const suggestions = focused
    ? [
        ...INTERNAL_ROUTES.filter(
          (r) => !q || r.url.includes(q) || r.title.toLowerCase().includes(q)
        )
          .slice(0, 3)
          .map((r) => ({ kind: 'internal' as const, title: r.title, url: r.url })),
        ...bookmarks
          .filter(
            (b) =>
              q.length > 0 &&
              (b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q))
          )
          .slice(0, 3)
          .map((b) => ({ kind: 'bookmark' as const, title: b.title, url: b.url })),
        ...history
          .filter(
            (h) =>
              q.length > 0 &&
              (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q))
          )
          .slice(0, 3)
          .map((h) => ({ kind: 'history' as const, title: h.title, url: h.url })),
      ].filter((item, idx, arr) => arr.findIndex((x) => x.url === item.url) === idx)
    : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = inputValue.trim() || 'nova://newtab';
    setFocused(false);
    omniboxInputRef.current?.blur();
    onNavigate(target);
  };

  const bookmarkBarItems = bookmarks.filter((b) => b.folder === 'Yer İmleri Çubuğu').slice(0, 10);

  return (
    <div
      className={`border-b select-none ${
        incognito
          ? 'bg-[#1a1d26] border-slate-800 text-slate-100'
          : 'bg-white dark:bg-[#161b22] border-slate-200 dark:border-slate-800/90 text-slate-800 dark:text-slate-100'
      }`}
    >
      {/* Primary Navigation & Omnibox Row */}
      <div className={`px-2 sm:px-3 flex items-center gap-1.5 sm:gap-3 ${settings.compactDensity ? 'h-10' : 'h-12'}`}>
        {/* Navigation Controls */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            title="Geri"
            aria-label="Geri"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            title="İleri"
            aria-label="İleri"
            className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onReload}
            title="Yenile"
            aria-label="Sayfayı yenile"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCw className={`w-3.5 h-3.5 ${activeTab.isLoading ? 'animate-spin text-blue-500' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate(settings.homepageUrl || 'nova://newtab')}
            title="Ana Sayfa"
            aria-label="Ana Sayfa"
            className="hidden md:flex w-8 h-8 rounded-lg items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Omnibox */}
        <div className="relative flex-1 min-w-[150px] max-w-3xl mx-auto" ref={dropdownRef}>
          <form
            onSubmit={handleSubmit}
            className={`h-9 rounded-xl border flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 transition-all ${
              focused
                ? 'bg-white dark:bg-[#0d1117] border-blue-500 ring-2 ring-blue-500/20'
                : incognito
                ? 'bg-[#12141c] border-slate-700/80 hover:border-slate-600'
                : 'bg-slate-100/90 dark:bg-[#0d1117] border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {/* Nova Shield Trigger */}
            <button
              type="button"
              onClick={() => setShieldOpen((o) => !o)}
              title="Nova Gizlilik Kalkanı ve Site Bilgisi"
              aria-label="Nova Gizlilik Kalkanı"
              className="px-1 sm:px-1.5 py-1 rounded-lg hover:bg-slate-200/80 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer flex items-center gap-1"
            >
              {isInternal ? (
                <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              ) : siteShieldEnabled ? (
                <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              )}
              {!isInternal && siteShieldEnabled && detectedTrackers.length > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {detectedTrackers.length}
                </span>
              )}
            </button>

            <span className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" aria-hidden="true" />

            <input
              ref={omniboxInputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onFocus={(e) => {
                setFocused(true);
                e.currentTarget.select();
              }}
              onBlur={() => {
                setTimeout(() => setFocused(false), 160);
              }}
              placeholder="Adres yazın veya Nova ile arayın..."
              aria-label="Adres ve arama çubuğu"
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-[13px] font-mono text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
            />

            {/* Contextual inline controls inside Omnibox */}
            <div className="flex items-center gap-1 shrink-0">
              {focused && inputValue.length > 0 && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setInputValue('');
                    omniboxInputRef.current?.focus();
                  }}
                  aria-label="Adresi temizle"
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {!isInternal && (
                <button
                  type="button"
                  onClick={onToggleRenderMode}
                  title={
                    activeTab.renderMode === 'reader'
                      ? 'Canlı web görünümüne geç'
                      : 'Okuyucu moduna geç'
                  }
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab.renderMode === 'reader'
                      ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                      : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {activeTab.renderMode === 'reader' ? (
                    <>
                      <BookOpen className="w-3 h-3" />
                      <span className="hidden md:inline">Okuyucu</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-3 h-3" />
                      <span className="hidden md:inline">Canlı</span>
                    </>
                  )}
                </button>
              )}

              {activeTab.zoom !== 100 && (
                <button
                  type="button"
                  onClick={onResetZoom}
                  title="Yakınlaştırmayı sıfırla"
                  className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {activeTab.zoom}%
                </button>
              )}

              {!isInternal && (
                <button
                  type="button"
                  onClick={onToggleBookmark}
                  title={isBookmarked ? 'Yer iminden kaldır' : 'Yer imlerine ekle'}
                  aria-label="Yer imi"
                  className="p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isBookmarked
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  />
                </button>
              )}
            </div>
          </form>

          {/* Shield Popover */}
          {shieldOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShieldOpen(false)} />
              <ShieldPopover
                url={activeTab.url}
                shield={shield}
                detectedTrackers={detectedTrackers}
                onUpdateShield={onUpdateShield}
                onClose={() => setShieldOpen(false)}
                onOpenPrivacySettings={() => onNavigate('nova://settings')}
              />
            </>
          )}

          {/* Omnibox Autocomplete Dropdown */}
          {focused && (q.length > 0 || suggestions.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#161b22] shadow-xl z-50 overflow-hidden py-1">
              {q.length > 0 && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFocused(false);
                    onNavigate(inputValue);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {inputValue}
                  </span>
                  <span className="text-slate-400 shrink-0">— Nova ile git / ara</span>
                </button>
              )}

              {allTabs
                .filter(
                  (t) =>
                    q.length > 1 &&
                    t.id !== activeTab.id &&
                    (t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q))
                )
                .slice(0, 2)
                .map((tab) => (
                  <button
                    key={`open-${tab.id}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setFocused(false);
                      onSelectTab(tab.id);
                    }}
                    className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer"
                  >
                    <span className="truncate text-slate-800 dark:text-slate-200">{tab.title}</span>
                    <span className="text-[11px] text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                      Sekmeye geç
                    </span>
                  </button>
                ))}

              {suggestions.map((item) => (
                <button
                  key={`${item.kind}-${item.url}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFocused(false);
                    onNavigate(item.url);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer"
                >
                  {item.kind === 'bookmark' ? (
                    <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : item.kind === 'history' ? (
                    <History className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <Sliders className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  )}
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {item.title}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 truncate ml-auto">
                    {item.url}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {pinnedExtensions.length > 0 && (
            <>
              <div className="hidden lg:flex items-center gap-0.5">
                {pinnedExtensions.map((ext) => (
                  <button
                    key={ext.id}
                    type="button"
                    onClick={() => onToggleSidePanel('extensions_tools')}
                    title={ext.name}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Puzzle className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
              <span
                className="hidden lg:block h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5"
                aria-hidden="true"
              />
            </>
          )}

          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Hızlı Komut Paleti (Ctrl+K)"
            aria-label="Hızlı Komut Paleti"
            className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Command className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSplitView}
            title="Bölünmüş Ekran"
            aria-label="Bölünmüş Ekran"
            className={`hidden md:flex w-8 h-8 rounded-lg items-center justify-center transition-colors cursor-pointer ${
              splitActive
                ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Columns2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleSidePanel()}
            title="Yan Panel (Okuma Listesi, Notlar, Araçlar)"
            aria-label="Yan Panel"
            className={`hidden md:flex w-8 h-8 rounded-lg items-center justify-center transition-colors cursor-pointer ${
              sidePanelOpen
                ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDevTools}
            title="Geliştirici Araçları (F12)"
            aria-label="Geliştirici Araçları"
            className={`hidden md:flex w-8 h-8 rounded-lg items-center justify-center transition-colors cursor-pointer ${
              devToolsOpen
                ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Terminal className="w-4 h-4" />
          </button>

          <span className="hidden md:block h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" aria-hidden="true" />

          {/* Main Browser Overflow Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              title="Nova Menüsü"
              aria-label="Nova Menüsü"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 w-64 max-h-[80vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-xl z-50 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                  <div className="md:hidden px-2 py-1.5 grid grid-cols-4 gap-1 border-b border-slate-200 dark:border-slate-800 mb-1">
                    <button
                      type="button"
                      onClick={() => {
                        onGoForward();
                        setMenuOpen(false);
                      }}
                      disabled={!canGoForward}
                      title="İleri"
                      className="h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(settings.homepageUrl || 'nova://newtab');
                        setMenuOpen(false);
                      }}
                      title="Ana Sayfa"
                      className="h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Home className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCommandPalette();
                        setMenuOpen(false);
                      }}
                      title="Komut Paleti"
                      className="h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Command className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSidePanel();
                        setMenuOpen(false);
                      }}
                      title="Yan Panel"
                      className="h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <PanelRight className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleSplitView();
                      setMenuOpen(false);
                    }}
                    className="md:hidden w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Columns2 className="w-3.5 h-3.5 text-slate-400" />
                    {splitActive ? 'Bölünmüş ekranı kapat' : 'Bölünmüş ekran'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDevTools();
                      setMenuOpen(false);
                    }}
                    className="md:hidden w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5 text-slate-400" />
                    Geliştirici Araçları
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenInNewTab('nova://newtab');
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      Yeni Sekme
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">Ctrl+T</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleIncognito();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                      {incognito ? 'Normal pencereye dön' : 'Gizli pencere modu'}
                    </span>
                    <span className="text-[11px] text-slate-400">{incognito ? 'Açık' : 'Kapalı'}</span>
                  </button>

                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                  <div className="px-3.5 py-1.5 flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Yakınlaştır</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAdjustZoom(-10)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Uzaklaştır"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={onResetZoom}
                        className="px-1.5 font-mono tabular-nums text-[11px] cursor-pointer"
                      >
                        {activeTab.zoom}%
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustZoom(10)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Yakınlaştır"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                  {(
                    [
                      { label: 'Geçmiş', url: 'nova://history', icon: History },
                      { label: 'Yer İmleri', url: 'nova://bookmarks', icon: Bookmark },
                      { label: 'İndirilenler', url: 'nova://downloads', icon: Download },
                      { label: 'Eklentiler', url: 'nova://extensions', icon: Puzzle },
                      { label: 'Görev Yöneticisi', url: 'nova://taskmanager', icon: Activity },
                      { label: 'Deneysel Özellikler', url: 'nova://flags', icon: Sliders },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => {
                          onOpenInNewTab(item.url);
                          setMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-slate-400" />
                        {item.label}
                      </button>
                    );
                  })}

                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      onToggleTabLayout();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Sidebar className="w-3.5 h-3.5 text-slate-400" />
                      {settings.tabLayout === 'vertical' ? 'Yatay sekmelere geç' : 'Dikey sekmelere geç'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {settings.theme === 'dark' ? (
                        <Sun className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      {settings.theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
                    </span>
                  </button>

                  <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

                  <button
                    type="button"
                    onClick={() => {
                      onOpenInNewTab('nova://settings');
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    Ayarlar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInNewTab('nova://about');
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5 text-slate-400" />
                    Nova Hakkında
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bookmarks Bar */}
      {settings.showBookmarksBar && (
        <div className="h-8 px-3.5 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-1 overflow-x-auto min-w-0">
            {bookmarkBarItems.map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => onNavigate(bm.url)}
                className="px-2.5 py-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
              >
                {bm.title}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-1 shrink-0 pl-2 border-l border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onNavigate('nova://bookmarks')}
              className="px-2 py-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Yer İmleri
            </button>
            <button
              type="button"
              onClick={() => onNavigate('nova://taskmanager')}
              className="px-2 py-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Görev Yöneticisi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('nova://about')}
              className="px-2 py-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hakkında
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
