import React, { useState } from 'react';
import {
  Plus,
  X,
  Pin,
  Volume2,
  VolumeX,
  Moon,
  Layers,
  FolderPlus,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  History,
  Bookmark,
  Download,
  Puzzle,
  Settings,
  PanelLeftClose,
  Globe,
  Shield,
  Copy,
  Columns2,
} from 'lucide-react';
import { BrowserTab, TabGroup, Workspace } from '../types/browser';
import { getDomainFromUrl, isInternalUrl } from '../data/defaults';
import { NovaLogo } from './NovaLogo';

interface TabStripProps {
  mode: 'horizontal' | 'vertical';
  workspaces: Workspace[];
  activeWorkspaceId: string;
  tabs: BrowserTab[];
  tabGroups: TabGroup[];
  activeTabId: string;
  splitTabId: string | null;
  incognito: boolean;
  canReopenClosed: boolean;
  compact: boolean;
  onSelectWorkspace: (id: string) => void;
  onCreateWorkspace: (name: string) => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: (url?: string) => void;
  onDuplicateTab: (id: string) => void;
  onTogglePinTab: (id: string) => void;
  onToggleMuteTab: (id: string) => void;
  onToggleSleepTab: (id: string) => void;
  onAssignTabGroup: (tabId: string, groupId: string | null) => void;
  onCreateTabGroup: (title: string, tabId?: string) => void;
  onToggleGroupCollapse: (groupId: string) => void;
  onOpenInSplit: (tabId: string) => void;
  onReopenClosedTab: () => void;
  onToggleLayout: () => void;
  onOpenInternal: (url: string) => void;
}

const GROUP_DOT_CLASSES: Record<TabGroup['color'], string> = {
  blue: 'bg-blue-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-400',
};

export function TabStrip({
  mode,
  workspaces,
  activeWorkspaceId,
  tabs,
  tabGroups,
  activeTabId,
  splitTabId,
  incognito,
  canReopenClosed,
  compact,
  onSelectWorkspace,
  onCreateWorkspace,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onDuplicateTab,
  onTogglePinTab,
  onToggleMuteTab,
  onToggleSleepTab,
  onAssignTabGroup,
  onCreateTabGroup,
  onToggleGroupCollapse,
  onOpenInSplit,
  onReopenClosedTab,
  onToggleLayout,
  onOpenInternal,
}: TabStripProps) {
  const [contextTabId, setContextTabId] = useState<string | null>(null);
  const [contextPos, setContextPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [newGroupInput, setNewGroupInput] = useState('');
  const [showGroupInput, setShowGroupInput] = useState(false);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const workspaceTabs = tabs.filter((t) => t.workspaceId === activeWorkspaceId);
  const pinnedTabs = workspaceTabs.filter((t) => t.isPinned);
  const regularTabs = workspaceTabs.filter((t) => !t.isPinned);
  const workspaceGroups = tabGroups.filter((g) => g.workspaceId === activeWorkspaceId);

  const contextTab = contextTabId ? tabs.find((t) => t.id === contextTabId) || null : null;

  const openContextMenu = (e: React.MouseEvent, tabId: string) => {
    e.preventDefault();
    const x = Math.min(e.clientX, window.innerWidth - 230);
    const y = Math.min(e.clientY, window.innerHeight - 280);
    setContextPos({ x, y });
    setContextTabId(tabId);
  };

  const renderTabIcon = (tab: BrowserTab) => {
    if (tab.isSleeping) {
      return <Moon className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
    if (isInternalUrl(tab.url)) {
      return <NovaLogo className="w-3.5 h-3.5 shrink-0" />;
    }
    const domain = getDomainFromUrl(tab.url);
    return (
      <span className="w-4 h-4 rounded-sm bg-slate-200 dark:bg-slate-700/80 text-[10px] font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 uppercase">
        {domain.slice(0, 1) || <Globe className="w-3 h-3" />}
      </span>
    );
  };

  const renderContextMenu = () => {
    if (!contextTab) return null;
    return (
      <>
        <div className="fixed inset-0 z-40" onClick={() => setContextTabId(null)} />
        <div
          style={{ left: contextPos.x, top: contextPos.y }}
          className="fixed z-50 w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-xl py-1.5 text-xs text-slate-700 dark:text-slate-200"
        >
          <button
            type="button"
            onClick={() => {
              onDuplicateTab(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            Sekmeyi çoğalt
          </button>
          <button
            type="button"
            onClick={() => {
              onTogglePinTab(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-slate-400" />
            {contextTab.isPinned ? 'Sabitlemeyi kaldır' : 'Sekmeyi sabitle'}
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleMuteTab(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {contextTab.isMuted ? (
              <Volume2 className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
            {contextTab.isMuted ? 'Sesi aç' : 'Sekmeyi sessize al'}
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleSleepTab(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Moon className="w-3.5 h-3.5 text-slate-400" />
            {contextTab.isSleeping ? 'Sekmeyi uyandır' : 'Sekmeyi uyut (RAM koru)'}
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenInSplit(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Columns2 className="w-3.5 h-3.5 text-slate-400" />
            Bölünmüş ekranda göster
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

          {workspaceGroups.length > 0 && (
            <div className="px-3 py-1 text-[11px] text-slate-500">Sekme grubuna ekle</div>
          )}
          {workspaceGroups.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => {
                onAssignTabGroup(contextTab.id, contextTab.groupId === grp.id ? null : grp.id);
                setContextTabId(null);
              }}
              className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <span className={`w-2 h-2 rounded-full ${GROUP_DOT_CLASSES[grp.color]}`} />
                {grp.title}
              </span>
              {contextTab.groupId === grp.id && <span className="text-blue-500">Seçili</span>}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const title = `Grup ${workspaceGroups.length + 1}`;
              onCreateTabGroup(title, contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
            Yeni sekme grubu oluştur
          </button>

          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              onCloseTab(contextTab.id);
              setContextTabId(null);
            }}
            className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Sekmeyi kapat
          </button>
        </div>
      </>
    );
  };

  if (mode === 'vertical') {
    const ungroupedTabs = regularTabs.filter((t) => !t.groupId);
    return (
      <aside
        className={`w-64 shrink-0 flex flex-col border-r select-none ${
          incognito
            ? 'bg-[#12131a] border-slate-800 text-slate-200'
            : 'bg-slate-100 dark:bg-[#11161d] border-slate-200 dark:border-slate-800/90 text-slate-800 dark:text-slate-200'
        }`}
      >
        {/* Top brand + workspace header */}
        <div className="h-11 px-3 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onOpenInternal('nova://newtab')}
            className="flex items-center gap-2 font-semibold text-sm tracking-tight whitespace-nowrap cursor-pointer"
          >
            <NovaLogo className="w-4 h-4" />
            <span>Nova</span>
          </button>
          <div className="flex items-center gap-1">
            {canReopenClosed && (
              <button
                type="button"
                onClick={onReopenClosedTab}
                title="Kapatılan sekmeyi geri aç (Ctrl+Shift+T)"
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleLayout}
              title="Yatay sekmelere geç"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Workspaces switcher */}
        <div className="px-2.5 pt-2.5 pb-2 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {workspaces.map((ws) => {
              const active = ws.id === activeWorkspaceId;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => onSelectWorkspace(ws.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {ws.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* New tab + New group action row */}
        <div className="px-2.5 py-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onNewTab()}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Sekme
          </button>
          <button
            type="button"
            onClick={() => setShowGroupInput((v) => !v)}
            title="Yeni sekme grubu"
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>

        {showGroupInput && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newGroupInput.trim()) {
                onCreateTabGroup(newGroupInput.trim());
                setNewGroupInput('');
                setShowGroupInput(false);
              }
            }}
            className="px-2.5 pb-2 flex gap-1"
          >
            <input
              type="text"
              value={newGroupInput}
              onChange={(e) => setNewGroupInput(e.target.value)}
              placeholder="Grup adı..."
              className="flex-1 min-w-0 px-2 py-1 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-2 py-1 text-xs font-medium rounded-md bg-slate-900 dark:bg-slate-700 text-white cursor-pointer"
            >
              Ekle
            </button>
          </form>
        )}

        {/* Pinned tabs grid */}
        {pinnedTabs.length > 0 && (
          <div className="px-2.5 pb-2 grid grid-cols-4 gap-1.5">
            {pinnedTabs.map((tab) => {
              const active = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  onContextMenu={(e) => openContextMenu(e, tab.id)}
                  title={tab.title}
                  className={`h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#1c232d] border-blue-500/70 shadow-xs'
                      : 'bg-slate-200/50 dark:bg-slate-800/40 border-transparent hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {renderTabIcon(tab)}
                </button>
              );
            })}
          </div>
        )}

        {/* Tab list & groups */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1 pb-3">
          {workspaceGroups.map((grp) => {
            const grpTabs = regularTabs.filter((t) => t.groupId === grp.id);
            return (
              <div key={grp.id} className="pt-1">
                <button
                  type="button"
                  onClick={() => onToggleGroupCollapse(grp.id)}
                  className="w-full px-2 py-1 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    {grp.collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    <span className={`w-2 h-2 rounded-full ${GROUP_DOT_CLASSES[grp.color]}`} />
                    <span className="truncate">{grp.title}</span>
                  </span>
                  <span className="tabular-nums">{grpTabs.length}</span>
                </button>
                {!grp.collapsed && (
                  <div className="space-y-0.5 pl-2 mt-0.5">
                    {grpTabs.map((tab) => {
                      const active = tab.id === activeTabId;
                      const inSplit = tab.id === splitTabId;
                      return (
                        <div
                          key={tab.id}
                          onClick={() => onSelectTab(tab.id)}
                          onContextMenu={(e) => openContextMenu(e, tab.id)}
                          className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                            active
                              ? 'bg-white dark:bg-[#1c232d] text-slate-900 dark:text-white font-medium shadow-xs'
                              : inSplit
                              ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          {renderTabIcon(tab)}
                          <span className={`flex-1 truncate ${tab.isSleeping ? 'opacity-60' : ''}`}>
                            {tab.title}
                          </span>
                          {tab.isMuted && <VolumeX className="w-3 h-3 text-slate-400 shrink-0" />}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCloseTab(tab.id);
                            }}
                            aria-label="Sekmeyi kapat"
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-300/70 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {ungroupedTabs.map((tab) => {
            const active = tab.id === activeTabId;
            const inSplit = tab.id === splitTabId;
            return (
              <div
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                onContextMenu={(e) => openContextMenu(e, tab.id)}
                className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#1c232d] text-slate-900 dark:text-white font-medium shadow-xs'
                    : inSplit
                    ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
                }`}
              >
                {renderTabIcon(tab)}
                <span className={`flex-1 truncate ${tab.isSleeping ? 'opacity-60' : ''}`}>
                  {tab.title}
                </span>
                {tab.isMuted && <VolumeX className="w-3 h-3 text-slate-400 shrink-0" />}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label="Sekmeyi kapat"
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-300/70 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom Chromium utility rail */}
        <div className="p-2 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-around">
          <button
            type="button"
            onClick={() => onOpenInternal('nova://history')}
            title="Geçmiş"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInternal('nova://bookmarks')}
            title="Yer İmleri"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInternal('nova://downloads')}
            title="İndirilenler"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInternal('nova://extensions')}
            title="Eklentiler"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Puzzle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenInternal('nova://settings')}
            title="Ayarlar"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {renderContextMenu()}
      </aside>
    );
  }

  // Horizontal Chromium Tab Strip
  return (
    <div
      className={`flex items-end gap-2 px-3 pt-1.5 select-none border-b ${
        compact ? 'h-9' : 'h-10'
      } ${
        incognito
          ? 'bg-[#101219] border-slate-800 text-slate-200'
          : 'bg-slate-200/75 dark:bg-[#0b0f14] border-slate-200 dark:border-slate-800/90 text-slate-800 dark:text-slate-200'
      }`}
    >
      {/* Workspace dropdown */}
      <div className="relative pb-1.5 shrink-0 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setWsMenuOpen((o) => !o)}
          className="h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium bg-white/80 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700/80 border border-slate-300/60 dark:border-slate-700/60 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          title="Çalışma Alanları"
        >
          <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>{activeWorkspace.name}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>

        <span className="h-4 w-px bg-slate-300 dark:bg-slate-800" aria-hidden="true" />

        {wsMenuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setWsMenuOpen(false)} />
            <div className="absolute left-0 top-full mt-1.5 w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#161b22] shadow-xl z-50 p-1.5">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Çalışma Alanları
              </div>
              {workspaces.map((ws) => {
                const count = tabs.filter((t) => t.workspaceId === ws.id).length;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      onSelectWorkspace(ws.id);
                      setWsMenuOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                      ws.id === activeWorkspaceId
                        ? 'bg-blue-600/10 text-blue-700 dark:text-blue-300 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{ws.name}</span>
                    <span className="tabular-nums text-slate-400">{count}</span>
                  </button>
                );
              })}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newWsName.trim()) {
                    onCreateWorkspace(newWsName.trim());
                    setNewWsName('');
                    setWsMenuOpen(false);
                  }
                }}
                className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800 flex gap-1 px-1"
              >
                <input
                  type="text"
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="Yeni alan adı..."
                  className="flex-1 min-w-0 px-2 py-1 text-xs rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-2 py-1 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Ekle
                </button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* Tabs scrollable container */}
      <div className="flex-1 flex items-end gap-1 overflow-x-auto min-w-0 no-scrollbar">
        {pinnedTabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => openContextMenu(e, tab.id)}
              title={`${tab.title} (Sabitli)`}
              className={`h-8 w-10 shrink-0 rounded-t-lg flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? incognito
                    ? 'bg-[#1a1d26] text-white border-t border-x border-slate-700/80 -mb-px pb-px z-10'
                    : 'bg-white dark:bg-[#161b22] text-slate-900 dark:text-white border-t border-x border-slate-200 dark:border-slate-800/90 -mb-px pb-px z-10'
                  : 'mb-1 h-7 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-300/60 dark:hover:bg-slate-800/70'
              }`}
            >
              {renderTabIcon(tab)}
            </button>
          );
        })}

        {regularTabs.map((tab) => {
          const active = tab.id === activeTabId;
          const inSplit = tab.id === splitTabId;
          const group = tab.groupId ? workspaceGroups.find((g) => g.id === tab.groupId) : null;
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => openContextMenu(e, tab.id)}
              className={`group relative min-w-[132px] max-w-[224px] flex-1 px-3 flex items-center gap-2 text-xs transition-colors cursor-pointer ${
                active
                  ? incognito
                    ? 'h-8 rounded-t-lg bg-[#1a1d26] text-white font-medium border-t border-x border-slate-700/80 -mb-px pb-px z-10'
                    : 'h-8 rounded-t-lg bg-white dark:bg-[#161b22] text-slate-900 dark:text-white font-medium border-t border-x border-slate-200 dark:border-slate-800/90 -mb-px pb-px z-10'
                  : inSplit
                  ? 'h-7 mb-1 rounded-lg bg-blue-600/15 text-blue-700 dark:text-blue-300 border border-blue-500/30'
                  : 'h-7 mb-1 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-300/60 dark:hover:bg-slate-800/70'
              }`}
            >
              {group && (
                <span
                  title={`Grup: ${group.title}`}
                  className={`w-2 h-2 rounded-full shrink-0 ${GROUP_DOT_CLASSES[group.color]}`}
                />
              )}
              {renderTabIcon(tab)}
              <span className={`flex-1 truncate ${tab.isSleeping ? 'opacity-60' : ''}`}>
                {tab.title}
              </span>
              {tab.isMuted && <VolumeX className="w-3 h-3 text-slate-400 shrink-0" />}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                aria-label={`${tab.title} sekmesini kapat`}
                className="p-0.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white opacity-60 group-hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        <div className="pb-1.5 flex items-center gap-1 shrink-0 pl-1">
          <button
            type="button"
            onClick={() => onNewTab()}
            title="Yeni sekme (Ctrl+T)"
            aria-label="Yeni sekme"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-300/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          {canReopenClosed && (
            <button
              type="button"
              onClick={onReopenClosedTab}
              title="Kapatılan sekmeyi geri aç"
              aria-label="Kapatılan sekmeyi geri aç"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-300/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right side mode indicator */}
      {incognito && (
        <div className="pb-1.5 flex items-center gap-1.5 shrink-0 pl-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300 whitespace-nowrap">
            <Shield className="w-3.5 h-3.5 text-slate-300" />
            Gizli Mod
          </span>
        </div>
      )}

      {renderContextMenu()}
    </div>
  );
}
