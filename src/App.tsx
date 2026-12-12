import { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, ArrowLeftRight, X } from 'lucide-react';
import {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  ConsoleLogEntry,
  DownloadItem,
  ExtensionItem,
  FetchedPageData,
  FlagState,
  HistoryEntry,
  NetworkLogEntry,
  NovaFlag,
  PageNote,
  ReadingListItem,
  ShieldSettings,
  SidePanelTab,
  SpeedDialItem,
  TabGroup,
  Workspace,
} from './types/browser';
import {
  DEFAULT_BOOKMARKS,
  DEFAULT_DOWNLOADS,
  DEFAULT_EXTENSIONS,
  DEFAULT_FLAGS,
  DEFAULT_HISTORY,
  DEFAULT_READING_LIST,
  DEFAULT_SETTINGS,
  DEFAULT_SHIELD,
  DEFAULT_SPEED_DIALS,
  DEFAULT_TAB_GROUPS,
  DEFAULT_WORKSPACES,
  INITIAL_TABS,
  getDomainFromUrl,
  getTitleForInternalUrl,
  isInternalUrl,
  normalizeInputToUrl,
} from './data/defaults';
import { TabStrip } from './components/TabStrip';
import { OmniboxToolbar } from './components/OmniboxToolbar';
import { WebViewport } from './components/WebViewport';
import { DevToolsPanel } from './components/DevToolsPanel';
import { SidePanel } from './components/SidePanel';
import { CommandPalette } from './components/CommandPalette';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>(() =>
    loadStored('nova.workspaces', DEFAULT_WORKSPACES)
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() =>
    loadStored('nova.activeWorkspaceId', DEFAULT_WORKSPACES[0].id)
  );
  const [tabs, setTabs] = useState<BrowserTab[]>(() => loadStored('nova.tabs', INITIAL_TABS));
  const [tabGroups, setTabGroups] = useState<TabGroup[]>(() =>
    loadStored('nova.tabGroups', DEFAULT_TAB_GROUPS)
  );
  const [activeTabId, setActiveTabId] = useState<string>(() =>
    loadStored('nova.activeTabId', INITIAL_TABS[0].id)
  );
  const [closedTabs, setClosedTabs] = useState<BrowserTab[]>([]);

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadStored('nova.bookmarks', DEFAULT_BOOKMARKS)
  );
  const [speedDials, setSpeedDials] = useState<SpeedDialItem[]>(() =>
    loadStored('nova.speedDials', DEFAULT_SPEED_DIALS)
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadStored('nova.history', DEFAULT_HISTORY)
  );
  const [downloads, setDownloads] = useState<DownloadItem[]>(() =>
    loadStored('nova.downloads', DEFAULT_DOWNLOADS)
  );
  const [extensions, setExtensions] = useState<ExtensionItem[]>(() =>
    loadStored('nova.extensions', DEFAULT_EXTENSIONS)
  );
  const [flags, setFlags] = useState<NovaFlag[]>(() => loadStored('nova.flags', DEFAULT_FLAGS));
  const [settings, setSettings] = useState<BrowserSettings>(() =>
    loadStored('nova.settings', DEFAULT_SETTINGS)
  );
  const [shield, setShield] = useState<ShieldSettings>(() =>
    loadStored('nova.shield', DEFAULT_SHIELD)
  );
  const [readingList, setReadingList] = useState<ReadingListItem[]>(() =>
    loadStored('nova.readingList', DEFAULT_READING_LIST)
  );
  const [notes, setNotes] = useState<PageNote[]>(() => loadStored('nova.notes', []));

  // Session UI states
  const [incognito, setIncognito] = useState(false);
  const [splitTabId, setSplitTabId] = useState<string | null>(null);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [sidePanelTab, setSidePanelTab] = useState<SidePanelTab>('reading_list');
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [reloadNonceMap, setReloadNonceMap] = useState<Record<string, number>>({});
  const [pageCache, setPageCache] = useState<Record<string, FetchedPageData>>({});
  const [networkLogs, setNetworkLogs] = useState<NetworkLogEntry[]>([]);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogEntry[]>([
    {
      id: 'init-log',
      level: 'info',
      message: 'Nova Browser Chromium ortamı hazır. Komutlar için "help" yazabilirsiniz.',
      timestamp: Date.now(),
    },
  ]);

  const omniboxInputRef = useRef<HTMLInputElement | null>(null);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark' || incognito) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme, incognito]);

  // Persist browser state safely to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem('nova.workspaces', JSON.stringify(workspaces));
      window.localStorage.setItem('nova.activeWorkspaceId', JSON.stringify(activeWorkspaceId));
      window.localStorage.setItem('nova.tabs', JSON.stringify(tabs));
      window.localStorage.setItem('nova.tabGroups', JSON.stringify(tabGroups));
      window.localStorage.setItem('nova.activeTabId', JSON.stringify(activeTabId));
      window.localStorage.setItem('nova.bookmarks', JSON.stringify(bookmarks));
      window.localStorage.setItem('nova.speedDials', JSON.stringify(speedDials));
      window.localStorage.setItem('nova.history', JSON.stringify(history));
      window.localStorage.setItem('nova.downloads', JSON.stringify(downloads));
      window.localStorage.setItem('nova.extensions', JSON.stringify(extensions));
      window.localStorage.setItem('nova.flags', JSON.stringify(flags));
      window.localStorage.setItem('nova.settings', JSON.stringify(settings));
      window.localStorage.setItem('nova.shield', JSON.stringify(shield));
      window.localStorage.setItem('nova.readingList', JSON.stringify(readingList));
      window.localStorage.setItem('nova.notes', JSON.stringify(notes));
    } catch {
      // ignore quota errors
    }
  }, [
    workspaces,
    activeWorkspaceId,
    tabs,
    tabGroups,
    activeTabId,
    bookmarks,
    speedDials,
    history,
    downloads,
    extensions,
    flags,
    settings,
    shield,
    readingList,
    notes,
  ]);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const splitTab = splitTabId ? tabs.find((t) => t.id === splitTabId) || null : null;

  const autoReaderFlag =
    (flags.find((f) => f.id === 'reader-mode-auto-detect')?.state ?? 'enabled') !== 'disabled';
  const darkReaderEnabled =
    extensions.find((e) => e.toolId === 'dark_reader')?.enabled ?? false;

  const appendConsole = useCallback(
    (level: ConsoleLogEntry['level'], message: string) => {
      setConsoleLogs((prev) => [
        ...prev.slice(-80),
        { id: makeId('log'), level, message, timestamp: Date.now() },
      ]);
    },
    []
  );

  const handleLogNetwork = useCallback(
    (entry: Omit<NetworkLogEntry, 'id' | 'timestamp'>) => {
      setNetworkLogs((prev) => [
        { ...entry, id: makeId('net'), timestamp: Date.now() },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  const createNewTab = useCallback(
    (rawUrl?: string, workspaceOverride?: string) => {
      const targetUrl = rawUrl
        ? normalizeInputToUrl(rawUrl, shield.httpsOnly)
        : 'nova://newtab';
      const wsId = workspaceOverride || activeWorkspaceId;
      const newTab: BrowserTab = {
        id: makeId('tab'),
        workspaceId: wsId,
        title: isInternalUrl(targetUrl)
          ? getTitleForInternalUrl(targetUrl)
          : getDomainFromUrl(targetUrl),
        url: targetUrl,
        history: [targetUrl],
        historyIndex: 0,
        isPinned: false,
        isMuted: false,
        isSleeping: false,
        isLoading: false,
        groupId: null,
        renderMode: 'live',
        zoom: 100,
        lastActiveAt: Date.now(),
        estimatedMemoryMb: 44 + Math.floor(Math.random() * 28),
      };
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newTab.id);
      if (wsId !== activeWorkspaceId) setActiveWorkspaceId(wsId);
      return newTab.id;
    },
    [activeWorkspaceId, shield.httpsOnly]
  );

  const navigateInTab = useCallback(
    (tabId: string, rawInput: string) => {
      const nextUrl = normalizeInputToUrl(rawInput, shield.httpsOnly);
      const nextTitle = isInternalUrl(nextUrl)
        ? getTitleForInternalUrl(nextUrl)
        : getDomainFromUrl(nextUrl);

      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== tabId) return tab;
          const slicedHistory = tab.history.slice(0, tab.historyIndex + 1);
          const shouldPush = slicedHistory[slicedHistory.length - 1] !== nextUrl;
          const nextHistory = shouldPush ? [...slicedHistory, nextUrl] : slicedHistory;
          return {
            ...tab,
            url: nextUrl,
            title: nextTitle,
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
            isSleeping: false,
            lastActiveAt: Date.now(),
          };
        })
      );

      if (!incognito && !isInternalUrl(nextUrl)) {
        setHistory((prev) => [
          { id: makeId('hist'), title: nextTitle, url: nextUrl, visitedAt: Date.now() },
          ...prev.slice(0, 199),
        ]);
      }

      appendConsole('info', `Gezinme -> ${nextUrl}`);
    },
    [shield.httpsOnly, incognito, appendConsole]
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return;

      setClosedTabs((prev) => [target, ...prev.slice(0, 14)]);
      if (splitTabId === tabId) setSplitTabId(null);

      setTabs((prev) => {
        const remaining = prev.filter((t) => t.id !== tabId);
        const sameWs = remaining.filter((t) => t.workspaceId === target.workspaceId);

        if (sameWs.length === 0) {
          const fallback: BrowserTab = {
            id: makeId('tab'),
            workspaceId: target.workspaceId,
            title: 'Yeni Sekme',
            url: 'nova://newtab',
            history: ['nova://newtab'],
            historyIndex: 0,
            isPinned: false,
            isMuted: false,
            isSleeping: false,
            isLoading: false,
            groupId: null,
            renderMode: 'live',
            zoom: 100,
            lastActiveAt: Date.now(),
            estimatedMemoryMb: 40,
          };
          if (activeTabId === tabId) setActiveTabId(fallback.id);
          return [...remaining, fallback];
        }

        if (activeTabId === tabId) {
          setActiveTabId(sameWs[sameWs.length - 1].id);
        }
        return remaining;
      });
    },
    [tabs, activeTabId, splitTabId]
  );

  const handleReopenClosedTab = useCallback(() => {
    setClosedTabs((prev) => {
      if (prev.length === 0) return prev;
      const [restored, ...rest] = prev;
      const revived: BrowserTab = {
        ...restored,
        id: makeId('tab'),
        workspaceId: activeWorkspaceId,
        isSleeping: false,
        lastActiveAt: Date.now(),
      };
      setTabs((curr) => [...curr, revived]);
      setActiveTabId(revived.id);
      return rest;
    });
  }, [activeWorkspaceId]);

  const handleSelectWorkspace = useCallback(
    (wsId: string) => {
      setActiveWorkspaceId(wsId);
      const wsTabs = tabs.filter((t) => t.workspaceId === wsId);
      if (wsTabs.length > 0) {
        setActiveTabId(wsTabs[0].id);
      } else {
        createNewTab('nova://newtab', wsId);
      }
    },
    [tabs, createNewTab]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      } else if (mod && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        omniboxInputRef.current?.focus();
        omniboxInputRef.current?.select();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleReopenClosedTab();
      } else if (e.key === 'F12') {
        e.preventDefault();
        setDevToolsOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReopenClosedTab]);

  const handlePageDataFetched = useCallback(
    (url: string, data: FetchedPageData) => {
      setPageCache((prev) => ({ ...prev, [url]: data }));
      if (data.detectedTrackers.length > 0 && shield.enabled && shield.blockTrackers) {
        setShield((prev) => ({
          ...prev,
          totalBlocked: prev.totalBlocked + data.detectedTrackers.length,
        }));
      }
      if (!incognito && data.title) {
        setHistory((prev) =>
          prev.map((h, idx) => (idx === 0 && h.url === url ? { ...h, title: data.title } : h))
        );
      }
    },
    [shield.enabled, shield.blockTrackers, incognito]
  );

  const triggerTextFileDownload = useCallback((filename: string, content: string, sourceUrl: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);

    setDownloads((prev) => [
      {
        id: makeId('dl'),
        filename,
        url: sourceUrl,
        sizeBytes: blob.size,
        status: 'completed',
        createdAt: Date.now(),
      },
      ...prev,
    ]);
  }, []);

  const handleRunConsoleCommand = useCallback(
    (cmd: string) => {
      appendConsole('info', `> ${cmd}`);
      const lower = cmd.trim().toLowerCase();

      if (lower === 'help') {
        appendConsole(
          'result',
          'Kullanılabilir komutlar:\n  nova.tabs()     — Açık sekmeleri listeler\n  nova.url        — Aktif sekme adresini gösterir\n  nova.memory()   — Tahmini bellek özetini hesaplar\n  nova.shield()   — Kalkan durumunu gösterir\n  date            — Güncel zaman damgasını döndürür\n  clear           — Konsolu temizler'
        );
        return;
      }
      if (lower === 'clear') {
        setConsoleLogs([]);
        return;
      }
      if (lower === 'nova.tabs()') {
        const list = tabs.map((t, i) => `[${i + 1}] ${t.title} (${t.url})`).join('\n');
        appendConsole('result', list);
        return;
      }
      if (lower === 'nova.url') {
        appendConsole('result', activeTab.url);
        return;
      }
      if (lower === 'nova.memory()') {
        const total = tabs.reduce((sum, t) => sum + (t.isSleeping ? 6 : t.estimatedMemoryMb), 114);
        appendConsole('result', `Toplam tahmini bellek: ${total} MB (${tabs.length} sekme)`);
        return;
      }
      if (lower === 'nova.shield()') {
        appendConsole(
          'result',
          `Nova Kalkanı: ${shield.enabled ? 'Etkin' : 'Kapalı'} | Engellenen: ${shield.totalBlocked} | HTTPS-Only: ${shield.httpsOnly}`
        );
        return;
      }
      if (lower === 'date') {
        appendConsole('result', new Date().toLocaleString('tr-TR'));
        return;
      }

      appendConsole('warn', `Bilinmeyen komut: "${cmd}". Kullanılabilir komutlar için "help" yazın.`);
    },
    [tabs, activeTab, shield, appendConsole]
  );

  const handleToggleSplitView = useCallback(() => {
    if (splitTabId) {
      setSplitTabId(null);
      return;
    }
    const workspaceTabs = tabs.filter((t) => t.workspaceId === activeWorkspaceId);
    const other = workspaceTabs.find((t) => t.id !== activeTab.id);
    if (other) {
      setSplitTabId(other.id);
    } else {
      const createdId = createNewTab('nova://newtab');
      setSplitTabId(activeTab.id);
      setActiveTabId(createdId);
    }
  }, [splitTabId, tabs, activeWorkspaceId, activeTab.id, createNewTab]);

  const activePageData = pageCache[activeTab.url];

  const internalProps = {
    settings,
    shield,
    tabs,
    speedDials,
    bookmarks,
    history,
    downloads,
    extensions,
    flags,
    incognito,
    onNavigate: (url: string) => navigateInTab(activeTab.id, url),
    onOpenInNewTab: (url: string) => createNewTab(url),
    onUpdateSettings: setSettings,
    onUpdateShield: setShield,
    onAddSpeedDial: (title: string, rawUrl: string) => {
      const url = normalizeInputToUrl(rawUrl, shield.httpsOnly);
      setSpeedDials((prev) => [
        ...prev,
        { id: makeId('sd'), title, url, domain: getDomainFromUrl(url) },
      ]);
    },
    onUpdateSpeedDial: (id: string, title: string, rawUrl: string) => {
      const url = normalizeInputToUrl(rawUrl, shield.httpsOnly);
      setSpeedDials((prev) =>
        prev.map((d) => (d.id === id ? { ...d, title, url, domain: getDomainFromUrl(url) } : d))
      );
    },
    onRemoveSpeedDial: (id: string) => setSpeedDials((prev) => prev.filter((d) => d.id !== id)),
    onDeleteHistoryItem: (id: string) => setHistory((prev) => prev.filter((h) => h.id !== id)),
    onClearHistory: () => setHistory([]),
    onAddBookmark: (title: string, rawUrl: string, folder: string) => {
      const url = normalizeInputToUrl(rawUrl, shield.httpsOnly);
      setBookmarks((prev) => [
        { id: makeId('bm'), title, url, folder, createdAt: Date.now() },
        ...prev,
      ]);
    },
    onUpdateBookmark: (id: string, title: string, rawUrl: string, folder: string) => {
      const url = normalizeInputToUrl(rawUrl, shield.httpsOnly);
      setBookmarks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, title, url, folder } : b))
      );
    },
    onDeleteBookmark: (id: string) => setBookmarks((prev) => prev.filter((b) => b.id !== id)),
    onExportBookmarks: () => {
      triggerTextFileDownload(
        'nova-yer-imleri.json',
        JSON.stringify(bookmarks, null, 2),
        'nova://bookmarks'
      );
    },
    onToggleExtension: (id: string) => {
      setExtensions((prev) =>
        prev.map((e) => (e.id === id ? { ...e, enabled: !e.enabled } : e))
      );
    },
    onToggleExtensionPin: (id: string) => {
      setExtensions((prev) =>
        prev.map((e) => (e.id === id ? { ...e, pinned: !e.pinned } : e))
      );
    },
    onAddCustomExtension: (name: string, description: string) => {
      setExtensions((prev) => [
        {
          id: makeId('ext'),
          name,
          description,
          version: '0.1.0',
          author: 'Yerel Geliştirici',
          enabled: true,
          pinned: false,
          permissions: ['Aktif sekme erişimi'],
        },
        ...prev,
      ]);
    },
    onUpdateFlag: (id: string, state: FlagState) => {
      setFlags((prev) => prev.map((f) => (f.id === id ? { ...f, state } : f)));
      if (id === 'compact-toolbar-density') {
        setSettings((p) => ({ ...p, compactDensity: state === 'enabled' }));
      }
    },
    onResetFlags: () => setFlags(DEFAULT_FLAGS),
    onClearDownloads: () => setDownloads([]),
    onSelectTab: (id: string) => {
      const found = tabs.find((t) => t.id === id);
      if (found) {
        setActiveWorkspaceId(found.workspaceId);
        setActiveTabId(found.id);
      }
    },
    onCloseTab: handleCloseTab,
    onToggleSleepTab: (id: string) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isSleeping: !t.isSleeping } : t))
      );
    },
    onLogNetwork: handleLogNetwork,
  };

  const tabStripElement = (
    <TabStrip
      mode={settings.tabLayout}
      workspaces={workspaces}
      activeWorkspaceId={activeWorkspaceId}
      tabs={tabs}
      tabGroups={tabGroups}
      activeTabId={activeTab.id}
      splitTabId={splitTabId}
      incognito={incognito}
      canReopenClosed={closedTabs.length > 0}
      compact={settings.compactDensity}
      onSelectWorkspace={handleSelectWorkspace}
      onCreateWorkspace={(name) => {
        const ws: Workspace = { id: makeId('ws'), name, accent: 'blue' };
        setWorkspaces((prev) => [...prev, ws]);
        createNewTab('nova://newtab', ws.id);
      }}
      onSelectTab={(id) => {
        setActiveTabId(id);
        setTabs((prev) =>
          prev.map((t) => (t.id === id ? { ...t, lastActiveAt: Date.now() } : t))
        );
      }}
      onCloseTab={handleCloseTab}
      onNewTab={(u) => createNewTab(u)}
      onDuplicateTab={(id) => {
        const src = tabs.find((t) => t.id === id);
        if (src) createNewTab(src.url, src.workspaceId);
      }}
      onTogglePinTab={(id) => {
        setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, isPinned: !t.isPinned } : t)));
      }}
      onToggleMuteTab={(id) => {
        setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, isMuted: !t.isMuted } : t)));
      }}
      onToggleSleepTab={(id) => {
        setTabs((prev) =>
          prev.map((t) => (t.id === id ? { ...t, isSleeping: !t.isSleeping } : t))
        );
      }}
      onAssignTabGroup={(tabId, groupId) => {
        setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId } : t)));
      }}
      onCreateTabGroup={(title, tabId) => {
        const colors: TabGroup['color'][] = ['blue', 'emerald', 'amber', 'rose', 'slate'];
        const newGrp: TabGroup = {
          id: makeId('grp'),
          workspaceId: activeWorkspaceId,
          title,
          color: colors[tabGroups.length % colors.length],
          collapsed: false,
        };
        setTabGroups((prev) => [...prev, newGrp]);
        if (tabId) {
          setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId: newGrp.id } : t)));
        }
      }}
      onToggleGroupCollapse={(groupId) => {
        setTabGroups((prev) =>
          prev.map((g) => (g.id === groupId ? { ...g, collapsed: !g.collapsed } : g))
        );
      }}
      onOpenInSplit={(tabId) => {
        if (tabId === activeTab.id) {
          handleToggleSplitView();
        } else {
          setSplitTabId(tabId);
        }
      }}
      onReopenClosedTab={handleReopenClosedTab}
      onToggleLayout={() =>
        setSettings((p) => ({
          ...p,
          tabLayout: p.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
        }))
      }
      onOpenInternal={(u) => navigateInTab(activeTab.id, u)}
    />
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-100 dark:bg-[#0d1117] text-slate-900 dark:text-slate-100">
      {/* Vertical Tab Sidebar if enabled */}
      {settings.tabLayout === 'vertical' && tabStripElement}

      {/* Main Browser Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        {/* Horizontal Tab Strip if enabled */}
        {settings.tabLayout === 'horizontal' && tabStripElement}

        {/* Omnibox & Toolbar */}
        <OmniboxToolbar
          activeTab={activeTab}
          allTabs={tabs}
          bookmarks={bookmarks}
          history={history}
          extensions={extensions}
          settings={settings}
          shield={shield}
          detectedTrackers={activePageData?.detectedTrackers || []}
          incognito={incognito}
          splitActive={Boolean(splitTab)}
          sidePanelOpen={sidePanelOpen}
          devToolsOpen={devToolsOpen}
          omniboxInputRef={omniboxInputRef}
          onNavigate={(input) => navigateInTab(activeTab.id, input)}
          onGoBack={() => {
            setTabs((prev) =>
              prev.map((t) => {
                if (t.id !== activeTab.id || t.historyIndex <= 0) return t;
                const idx = t.historyIndex - 1;
                const url = t.history[idx];
                return {
                  ...t,
                  historyIndex: idx,
                  url,
                  title: isInternalUrl(url) ? getTitleForInternalUrl(url) : getDomainFromUrl(url),
                };
              })
            );
          }}
          onGoForward={() => {
            setTabs((prev) =>
              prev.map((t) => {
                if (t.id !== activeTab.id || t.historyIndex >= t.history.length - 1) return t;
                const idx = t.historyIndex + 1;
                const url = t.history[idx];
                return {
                  ...t,
                  historyIndex: idx,
                  url,
                  title: isInternalUrl(url) ? getTitleForInternalUrl(url) : getDomainFromUrl(url),
                };
              })
            );
          }}
          onReload={() => {
            setReloadNonceMap((prev) => ({
              ...prev,
              [activeTab.id]: (prev[activeTab.id] || 0) + 1,
            }));
          }}
          onToggleBookmark={() => {
            const exists = bookmarks.find((b) => b.url === activeTab.url);
            if (exists) {
              setBookmarks((prev) => prev.filter((b) => b.id !== exists.id));
            } else {
              setBookmarks((prev) => [
                {
                  id: makeId('bm'),
                  title: activeTab.title,
                  url: activeTab.url,
                  folder: 'Yer İmleri Çubuğu',
                  createdAt: Date.now(),
                },
                ...prev,
              ]);
            }
          }}
          onToggleRenderMode={() => {
            setTabs((prev) =>
              prev.map((t) =>
                t.id === activeTab.id
                  ? { ...t, renderMode: t.renderMode === 'reader' ? 'live' : 'reader' }
                  : t
              )
            );
          }}
          onAdjustZoom={(delta) => {
            setTabs((prev) =>
              prev.map((t) =>
                t.id === activeTab.id
                  ? { ...t, zoom: Math.min(200, Math.max(50, t.zoom + delta)) }
                  : t
              )
            );
          }}
          onResetZoom={() => {
            setTabs((prev) =>
              prev.map((t) => (t.id === activeTab.id ? { ...t, zoom: 100 } : t))
            );
          }}
          onToggleSplitView={handleToggleSplitView}
          onToggleSidePanel={(tab) => {
            if (tab) {
              setSidePanelTab(tab);
              setSidePanelOpen(true);
            } else {
              setSidePanelOpen((o) => !o);
            }
          }}
          onToggleDevTools={() => setDevToolsOpen((o) => !o)}
          onToggleTheme={() =>
            setSettings((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
          }
          onToggleTabLayout={() =>
            setSettings((p) => ({
              ...p,
              tabLayout: p.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
            }))
          }
          onToggleIncognito={() => setIncognito((v) => !v)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onUpdateShield={setShield}
          onSelectTab={(id) => {
            const found = tabs.find((t) => t.id === id);
            if (found) {
              setActiveWorkspaceId(found.workspaceId);
              setActiveTabId(found.id);
            }
          }}
          onOpenInNewTab={(url) => createNewTab(url)}
        />

        {/* Workspace Viewport + Optional Split View + Optional Side Panel */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Primary + Split Pane */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
              <div className="flex-1 min-w-0 h-full overflow-hidden">
                <WebViewport
                  tab={activeTab}
                  reloadNonce={reloadNonceMap[activeTab.id] || 0}
                  pageCache={pageCache}
                  autoReaderFlag={autoReaderFlag}
                  darkReaderEnabled={darkReaderEnabled}
                  internalProps={internalProps}
                  onWakeTab={(id) =>
                    setTabs((prev) =>
                      prev.map((t) => (t.id === id ? { ...t, isSleeping: false } : t))
                    )
                  }
                  onSetTabTitle={(id, title) =>
                    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)))
                  }
                  onSetTabLoading={(id, isLoading) =>
                    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, isLoading } : t)))
                  }
                  onSetRenderMode={(id, renderMode) =>
                    setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, renderMode } : t)))
                  }
                  onPageDataFetched={handlePageDataFetched}
                  onAddToReadingList={(title, url) => {
                    setReadingList((prev) =>
                      prev.some((i) => i.url === url)
                        ? prev
                        : [{ id: makeId('rl'), title, url, read: false, addedAt: Date.now() }, ...prev]
                    );
                    setSidePanelTab('reading_list');
                    setSidePanelOpen(true);
                  }}
                  onSaveReaderSnapshot={(title, url, content) => {
                    const slug = title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'sayfa';
                    triggerTextFileDownload(`${slug}.txt`, content, url);
                  }}
                  onNavigateInTab={navigateInTab}
                  onLogNetwork={handleLogNetwork}
                />
              </div>

              {splitTab && splitTab.id !== activeTab.id && (
                <div className="flex-1 min-w-0 h-full border-l border-slate-300 dark:border-slate-700 flex flex-col overflow-hidden">
                  <div className="h-8 px-3 bg-slate-100 dark:bg-[#161b22] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Columns2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="font-medium truncate">{splitTab.title}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const prevActive = activeTab.id;
                          setActiveTabId(splitTab.id);
                          setSplitTabId(prevActive);
                        }}
                        title="Panelleri yer değiştir"
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSplitTabId(null)}
                        title="Bölünmüş ekranı kapat"
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden">
                    <WebViewport
                      tab={splitTab}
                      reloadNonce={reloadNonceMap[splitTab.id] || 0}
                      pageCache={pageCache}
                      autoReaderFlag={autoReaderFlag}
                      darkReaderEnabled={darkReaderEnabled}
                      internalProps={internalProps}
                      onWakeTab={(id) =>
                        setTabs((prev) =>
                          prev.map((t) => (t.id === id ? { ...t, isSleeping: false } : t))
                        )
                      }
                      onSetTabTitle={(id, title) =>
                        setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)))
                      }
                      onSetTabLoading={(id, isLoading) =>
                        setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, isLoading } : t)))
                      }
                      onSetRenderMode={(id, renderMode) =>
                        setTabs((prev) => prev.map((t) => (t.id === id ? { ...t, renderMode } : t)))
                      }
                      onPageDataFetched={handlePageDataFetched}
                      onAddToReadingList={(title, url) => {
                        setReadingList((prev) =>
                          prev.some((i) => i.url === url)
                            ? prev
                            : [{ id: makeId('rl'), title, url, read: false, addedAt: Date.now() }, ...prev]
                        );
                        setSidePanelTab('reading_list');
                        setSidePanelOpen(true);
                      }}
                      onSaveReaderSnapshot={(title, url, content) => {
                        const slug = title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'sayfa';
                        triggerTextFileDownload(`${slug}.txt`, content, url);
                      }}
                      onNavigateInTab={navigateInTab}
                      onLogNetwork={handleLogNetwork}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Docked DevTools Drawer */}
            {devToolsOpen && (
              <DevToolsPanel
                activeTab={activeTab}
                allTabs={tabs}
                pageData={activePageData}
                networkLogs={networkLogs}
                consoleLogs={consoleLogs}
                onClose={() => setDevToolsOpen(false)}
                onClearNetwork={() => setNetworkLogs([])}
                onClearConsole={() => setConsoleLogs([])}
                onRunConsoleCommand={handleRunConsoleCommand}
              />
            )}
          </div>

          {/* Right Chromium Side Panel */}
          {sidePanelOpen && (
            <SidePanel
              activeTab={sidePanelTab}
              currentUrl={activeTab.url}
              currentTitle={activeTab.title}
              readingList={readingList}
              notes={notes}
              bookmarks={bookmarks}
              extensions={extensions}
              onChangeTab={setSidePanelTab}
              onClose={() => setSidePanelOpen(false)}
              onNavigate={(url) => navigateInTab(activeTab.id, url)}
              onAddReadingItem={(title, url) => {
                setReadingList((prev) =>
                  prev.some((i) => i.url === url)
                    ? prev
                    : [{ id: makeId('rl'), title, url, read: false, addedAt: Date.now() }, ...prev]
                );
              }}
              onToggleReadingItem={(id) => {
                setReadingList((prev) =>
                  prev.map((i) => (i.id === id ? { ...i, read: !i.read } : i))
                );
              }}
              onDeleteReadingItem={(id) => {
                setReadingList((prev) => prev.filter((i) => i.id !== id));
              }}
              onSavePageNote={(domain, url, content) => {
                setNotes((prev) => {
                  const exists = prev.find((n) => n.domain === domain);
                  if (exists) {
                    return prev.map((n) =>
                      n.domain === domain ? { ...n, url, content, updatedAt: Date.now() } : n
                    );
                  }
                  return [
                    { id: makeId('note'), domain, url, content, updatedAt: Date.now() },
                    ...prev,
                  ];
                });
              }}
            />
          )}
        </div>
      </div>

      {/* Quick Command Palette (Ctrl+K) */}
      <CommandPalette
        open={commandOpen}
        tabs={tabs}
        bookmarks={bookmarks}
        theme={settings.theme}
        tabLayout={settings.tabLayout}
        onClose={() => setCommandOpen(false)}
        onSelectTab={(id) => {
          const found = tabs.find((t) => t.id === id);
          if (found) {
            setActiveWorkspaceId(found.workspaceId);
            setActiveTabId(found.id);
          }
        }}
        onNavigate={(input) => navigateInTab(activeTab.id, input)}
        onNewTab={() => createNewTab()}
        onToggleTheme={() =>
          setSettings((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
        }
        onToggleLayout={() =>
          setSettings((p) => ({
            ...p,
            tabLayout: p.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
          }))
        }
        onToggleSplit={handleToggleSplitView}
        onToggleDevTools={() => setDevToolsOpen((o) => !o)}
      />
    </div>
  );
}
