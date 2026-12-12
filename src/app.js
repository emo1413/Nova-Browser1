// Nova Browser — Pure Vanilla JS Controller & UI Engine

import { el, svgIcon, novaLogoSvg } from './icons.js';
import {
  INTERNAL_ROUTES,
  loadPersistedState,
  savePersistedState,
  createTab,
  uid,
  isInternalUrl,
  isSafeHttpUrl,
  extractHostname,
  getInternalTitle,
  resolveOmniboxInput,
  formatBytes,
  formatTimeAgo,
  computeContrastRatio,
} from './state.js';
import { renderTabViewport } from './internalPages.js';

const persisted = loadPersistedState();

const session = {
  incognito: false,
  closedTabs: [],
  splitTabId: null,
  sidePanelOpen: false,
  sidePanelTab: 'reading', // 'reading' | 'notes' | 'bookmarks' | 'tools'
  devToolsOpen: false,
  devToolsTab: 'elements', // 'elements' | 'console' | 'network' | 'storage'
  commandOpen: false,
  workspaceMenuOpen: false,
  shieldMenuOpen: false,
  browserMenuOpen: false,
  omniboxFocused: false,
  omniboxQuery: '',
  contextMenu: null, // { tabId, x, y }
  pageCache: new Map(),
  fetchingUrls: new Set(),
  searchCache: new Map(),
  networkLogs: [],
  consoleLogs: [
    { type: 'info', text: 'Nova DevTools Konsolu hazır. Kullanılabilir komutlar için "help" yazın.' },
  ],
  reloadNonce: 0,
  viewportKeyPrimary: '',
  viewportKeySplit: '',
  toolsState: {
    jsonInput: '{\n  "browser": "Nova Browser",\n  "engine": "Chromium / Blink / V8",\n  "developer": "Yunus Emre Yıldız",\n  "stack": ["HTML5", "CSS3", "Vanilla JS"]\n}',
    jsonOutput: '',
    jsonError: '',
    fgColor: '#f1f5f9',
    bgColor: '#0d1117',
  },
};

const ui = {
  newTab: {
    wallpaperMenuOpen: false,
    editMode: false,
    editorOpen: false,
    editingId: null,
    draftTitle: '',
    draftUrl: '',
    error: '',
  },
  settingsSection: 'appearance',
  bookmarks: {
    folder: 'Tümü',
    query: '',
    editingId: null,
  },
  extensions: {
    devMode: false,
  },
};

// Cached static DOM references
const dom = {
  verticalSidebar: document.getElementById('vertical-sidebar'),
  horizontalTabstrip: document.getElementById('horizontal-tabstrip'),
  btnBack: document.getElementById('btn-back'),
  btnForward: document.getElementById('btn-forward'),
  btnReload: document.getElementById('btn-reload'),
  btnHome: document.getElementById('btn-home'),
  omniboxForm: document.getElementById('omnibox-form'),
  btnShield: document.getElementById('btn-shield'),
  omniboxInput: document.getElementById('omnibox-input'),
  omniboxInlineActions: document.getElementById('omnibox-inline-actions'),
  shieldPopover: document.getElementById('shield-popover'),
  omniboxDropdown: document.getElementById('omnibox-dropdown'),
  pinnedExtCluster: document.getElementById('pinned-ext-cluster'),
  btnCmd: document.getElementById('btn-cmd'),
  btnSplit: document.getElementById('btn-split'),
  btnSidepanel: document.getElementById('btn-sidepanel'),
  btnDevtools: document.getElementById('btn-devtools'),
  btnMenu: document.getElementById('btn-menu'),
  browserMenu: document.getElementById('browser-menu'),
  bookmarksBar: document.getElementById('bookmarks-bar'),
  primaryViewport: document.getElementById('primary-viewport'),
  splitViewport: document.getElementById('split-viewport'),
  devtoolsPanel: document.getElementById('devtools-panel'),
  sidePanel: document.getElementById('side-panel'),
  cmdOverlay: document.getElementById('command-palette-overlay'),
  cmdDialog: document.getElementById('command-palette-dialog'),
  tabContextMenu: document.getElementById('tab-context-menu'),
  popoverBackdrop: document.getElementById('popover-backdrop'),
};

function persist() {
  savePersistedState(persisted);
}

function getActiveTab() {
  return persisted.tabs.find((t) => t.id === persisted.activeTabId) || persisted.tabs[0];
}

function getWorkspaceTabs(workspaceId = persisted.activeWorkspaceId) {
  const wsTabs = persisted.tabs.filter((t) => t.workspaceId === workspaceId);
  const pinned = wsTabs.filter((t) => t.pinned);
  const unpinned = wsTabs.filter((t) => !t.pinned);
  return [...pinned, ...unpinned];
}

function isHostShieldPaused(hostname) {
  return Boolean(hostname && persisted.shield.pausedHosts.includes(hostname));
}

function closeAllPopovers() {
  session.workspaceMenuOpen = false;
  session.shieldMenuOpen = false;
  session.browserMenuOpen = false;
  session.contextMenu = null;
  session.omniboxFocused = false;
  ui.newTab.wallpaperMenuOpen = false;
  if (dom.omniboxForm) dom.omniboxForm.classList.remove('focused');
  renderPopovers();
  renderOmniboxDropdown();
}

function applyThemeAndFlags() {
  document.documentElement.classList.toggle('dark', persisted.settings.theme === 'dark');
  document.body.classList.toggle('incognito', session.incognito);
  const compactFlag = persisted.flags.find((f) => f.id === 'compact-toolbar-density');
  document.body.classList.toggle('compact', compactFlag?.value === 'enabled');
}

/* ============================================================================
 * ACTIONS & CONTEXT PASSED TO INTERNAL PAGES
 * ============================================================================ */
const ctx = {
  state: persisted,
  session,
  ui,

  logNetwork(entry) {
    session.networkLogs.unshift({
      id: uid('net'),
      timestamp: Date.now(),
      ...entry,
    });
    if (session.networkLogs.length > 60) session.networkLogs.length = 60;
    if (session.devToolsOpen && session.devToolsTab === 'network') {
      renderDevTools();
    }
  },

  async fetchPageMetadata(url, tabId, force = false) {
    if (!isSafeHttpUrl(url)) return;
    if (!force && (session.pageCache.has(url) || session.fetchingUrls.has(url))) return;
    session.fetchingUrls.add(url);
    const started = performance.now();
    try {
      const res = await fetch(`/api/fetch-page?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      const durationMs = Math.round(performance.now() - started);

      if (!res.ok) {
        session.pageCache.set(url, { error: data.error || 'Sayfa alınamadı.', status: res.status });
      } else {
        session.pageCache.set(url, data);
        const tab = persisted.tabs.find((t) => t.id === tabId);
        if (tab && tab.url === url && data.title) {
          tab.title = data.title;
        }
        const host = extractHostname(url);
        const trackers = Array.isArray(data.detectedTrackers) ? data.detectedTrackers.length : 0;
        if (trackers > 0 && persisted.shield.enabled && persisted.shield.blockTrackers && !isHostShieldPaused(host)) {
          persisted.shield.totalBlocked += trackers;
        }
        persist();
      }

      ctx.logNetwork({
        method: 'GET',
        url,
        status: data.status || res.status,
        type: 'document',
        size: data.bytes || 0,
        durationMs: data.durationMs || durationMs,
      });
    } catch {
      session.pageCache.set(url, { error: 'Sunucu bağlantısı kurulamadı.' });
    } finally {
      session.fetchingUrls.delete(url);
      renderAll({ forceViewport: true });
    }
  },

  openNewTab(url = 'nova://newtab', { activate = true, workspaceId = persisted.activeWorkspaceId, viewMode = 'live' } = {}) {
    const newTab = createTab({ url, workspaceId, viewMode });
    persisted.tabs.push(newTab);
    if (activate) {
      persisted.activeWorkspaceId = workspaceId;
      persisted.activeTabId = newTab.id;
    }
    persist();
    renderAll({ forceViewport: true });
    if (activate && url === 'nova://newtab' && dom.omniboxInput) {
      dom.omniboxInput.value = '';
    }
    return newTab;
  },

  activateTab(tabId) {
    const target = persisted.tabs.find((t) => t.id === tabId);
    if (!target) return;
    target.lastActiveAt = Date.now();
    if (target.sleeping) target.sleeping = false;
    persisted.activeWorkspaceId = target.workspaceId;
    persisted.activeTabId = target.id;
    if (session.splitTabId === target.id) {
      session.splitTabId = null;
    }
    persist();
    renderAll({ forceViewport: true });
  },

  closeTab(tabId) {
    const idx = persisted.tabs.findIndex((t) => t.id === tabId);
    if (idx < 0) return;
    const [removed] = persisted.tabs.splice(idx, 1);
    session.closedTabs.unshift(removed);
    if (session.closedTabs.length > 25) session.closedTabs.length = 25;

    if (session.splitTabId === tabId) session.splitTabId = null;

    const remainingInWs = persisted.tabs.filter((t) => t.workspaceId === removed.workspaceId);
    if (remainingInWs.length === 0) {
      const replacement = createTab({ url: 'nova://newtab', workspaceId: removed.workspaceId });
      persisted.tabs.push(replacement);
      persisted.activeTabId = replacement.id;
    } else if (persisted.activeTabId === tabId) {
      persisted.activeTabId = remainingInWs[Math.max(0, remainingInWs.length - 1)].id;
    }
    persist();
    renderAll({ forceViewport: true });
  },

  reopenClosedTab() {
    const last = session.closedTabs.shift();
    if (!last) return;
    const restored = { ...last, id: uid('tab'), sleeping: false, lastActiveAt: Date.now() };
    persisted.tabs.push(restored);
    persisted.activeWorkspaceId = restored.workspaceId;
    persisted.activeTabId = restored.id;
    persist();
    renderAll({ forceViewport: true });
  },

  duplicateTab(tabId) {
    const orig = persisted.tabs.find((t) => t.id === tabId);
    if (!orig) return;
    const copy = createTab({
      url: orig.url,
      title: orig.title,
      workspaceId: orig.workspaceId,
      viewMode: orig.viewMode,
      groupId: orig.groupId,
    });
    persisted.tabs.push(copy);
    persisted.activeTabId = copy.id;
    persist();
    renderAll({ forceViewport: true });
  },

  togglePinTab(tabId) {
    const t = persisted.tabs.find((x) => x.id === tabId);
    if (!t) return;
    t.pinned = !t.pinned;
    persist();
    renderTabStrips();
  },

  toggleMuteTab(tabId) {
    const t = persisted.tabs.find((x) => x.id === tabId);
    if (!t) return;
    t.muted = !t.muted;
    persist();
    renderTabStrips();
  },

  sleepTab(tabId) {
    const t = persisted.tabs.find((x) => x.id === tabId);
    if (!t || t.id === persisted.activeTabId) return;
    t.sleeping = true;
    persist();
    renderAll({ forceViewport: true });
  },

  wakeTab(tabId) {
    const t = persisted.tabs.find((x) => x.id === tabId);
    if (!t) return;
    t.sleeping = false;
    t.lastActiveAt = Date.now();
    persist();
    renderAll({ forceViewport: true });
  },

  setTabGroup(tabId, groupId) {
    const t = persisted.tabs.find((x) => x.id === tabId);
    if (!t) return;
    t.groupId = groupId || null;
    persist();
    renderTabStrips();
  },

  navigateTab(tabId, url, preferredViewMode = null) {
    const tab = persisted.tabs.find((t) => t.id === tabId) || getActiveTab();
    if (!tab) return;

    let finalUrl = url;
    if (!isInternalUrl(finalUrl) && !isSafeHttpUrl(finalUrl)) {
      finalUrl = resolveOmniboxInput(finalUrl, persisted.settings.searchEngine);
    }

    // Upgrade HTTP to HTTPS when httpsOnly is enabled
    if (
      !isInternalUrl(finalUrl) &&
      persisted.shield.enabled &&
      persisted.shield.httpsOnly &&
      finalUrl.startsWith('http://')
    ) {
      finalUrl = `https://${finalUrl.slice('http://'.length)}`;
    }

    const nextHistory = tab.history.slice(0, tab.historyIndex + 1);
    if (nextHistory[nextHistory.length - 1] !== finalUrl) {
      nextHistory.push(finalUrl);
    }
    tab.history = nextHistory;
    tab.historyIndex = nextHistory.length - 1;
    tab.url = finalUrl;
    tab.sleeping = false;
    tab.title = isInternalUrl(finalUrl)
      ? getInternalTitle(finalUrl)
      : (session.pageCache.get(finalUrl)?.title || extractHostname(finalUrl));
    if (preferredViewMode) {
      tab.viewMode = preferredViewMode;
    } else if (isInternalUrl(finalUrl)) {
      tab.viewMode = 'live';
    }

    // Record history unless Incognito or internal newtab
    if (!session.incognito && finalUrl !== 'nova://newtab') {
      persisted.history.unshift({
        id: uid('hist'),
        title: tab.title,
        url: finalUrl,
        visitedAt: Date.now(),
      });
      if (persisted.history.length > 200) persisted.history.length = 200;
    }

    persist();
    closeAllPopovers();
    renderAll({ forceViewport: true });
  },

  navigateOmnibox(rawInput, tabId = persisted.activeTabId) {
    const resolved = resolveOmniboxInput(rawInput, persisted.settings.searchEngine);
    ctx.navigateTab(tabId, resolved);
  },

  goBack() {
    const tab = getActiveTab();
    if (!tab || tab.historyIndex <= 0) return;
    tab.historyIndex -= 1;
    tab.url = tab.history[tab.historyIndex];
    tab.title = isInternalUrl(tab.url)
      ? getInternalTitle(tab.url)
      : (session.pageCache.get(tab.url)?.title || extractHostname(tab.url));
    persist();
    renderAll({ forceViewport: true });
  },

  goForward() {
    const tab = getActiveTab();
    if (!tab || tab.historyIndex >= tab.history.length - 1) return;
    tab.historyIndex += 1;
    tab.url = tab.history[tab.historyIndex];
    tab.title = isInternalUrl(tab.url)
      ? getInternalTitle(tab.url)
      : (session.pageCache.get(tab.url)?.title || extractHostname(tab.url));
    persist();
    renderAll({ forceViewport: true });
  },

  reloadTab(tabId = persisted.activeTabId) {
    const tab = persisted.tabs.find((t) => t.id === tabId) || getActiveTab();
    if (!tab) return;
    tab.sleeping = false;
    session.reloadNonce += 1;
    if (!isInternalUrl(tab.url)) {
      session.pageCache.delete(tab.url);
    } else if (tab.url.startsWith('nova://search')) {
      session.searchCache.clear();
    }
    renderAll({ forceViewport: true });
  },

  setTabViewMode(tabId, mode) {
    const tab = persisted.tabs.find((t) => t.id === tabId);
    if (!tab) return;
    tab.viewMode = mode;
    persist();
    renderAll({ forceViewport: true });
  },

  setTabZoom(tabId, nextZoom) {
    const tab = persisted.tabs.find((t) => t.id === tabId);
    if (!tab) return;
    tab.zoom = Math.max(50, Math.min(200, nextZoom));
    persist();
    renderAll({ forceViewport: true });
  },

  toggleSplitView(targetTabId = null) {
    const active = getActiveTab();
    if (targetTabId && targetTabId !== active.id) {
      session.splitTabId = targetTabId;
      renderAll({ forceViewport: true });
      return;
    }
    if (session.splitTabId) {
      session.splitTabId = null;
      renderAll({ forceViewport: true });
      return;
    }
    const other = persisted.tabs.find((t) => t.id !== active.id && t.workspaceId === persisted.activeWorkspaceId)
      || persisted.tabs.find((t) => t.id !== active.id);
    if (other) {
      session.splitTabId = other.id;
    } else {
      const created = createTab({ url: 'nova://newtab', workspaceId: persisted.activeWorkspaceId });
      persisted.tabs.push(created);
      session.splitTabId = created.id;
      persist();
    }
    renderAll({ forceViewport: true });
  },

  swapSplitPanes() {
    if (!session.splitTabId) return;
    const prevActive = persisted.activeTabId;
    persisted.activeTabId = session.splitTabId;
    session.splitTabId = prevActive;
    persist();
    renderAll({ forceViewport: true });
  },

  closeSplitView() {
    session.splitTabId = null;
    renderAll({ forceViewport: true });
  },

  switchWorkspace(wsId) {
    persisted.activeWorkspaceId = wsId;
    const wsTabs = persisted.tabs.filter((t) => t.workspaceId === wsId);
    if (wsTabs.length === 0) {
      const t = createTab({ url: 'nova://newtab', workspaceId: wsId });
      persisted.tabs.push(t);
      persisted.activeTabId = t.id;
    } else {
      persisted.activeTabId = wsTabs[0].id;
    }
    session.workspaceMenuOpen = false;
    persist();
    renderAll({ forceViewport: true });
  },

  createWorkspace(name) {
    const clean = (name || '').trim();
    if (!clean) return;
    const ws = { id: uid('ws'), name: clean };
    persisted.workspaces.push(ws);
    const t = createTab({ url: 'nova://newtab', workspaceId: ws.id });
    persisted.tabs.push(t);
    persisted.activeWorkspaceId = ws.id;
    persisted.activeTabId = t.id;
    session.workspaceMenuOpen = false;
    persist();
    renderAll({ forceViewport: true });
  },

  // Speed Dials CRUD
  addSpeedDial({ title, url }) {
    persisted.speedDials.push({ id: uid('sd'), title, url });
    persist();
    renderAll({ forceViewport: true });
  },

  updateSpeedDial(id, { title, url }) {
    const item = persisted.speedDials.find((d) => d.id === id);
    if (!item) return;
    item.title = title;
    item.url = url;
    persist();
    renderAll({ forceViewport: true });
  },

  deleteSpeedDial(id) {
    persisted.speedDials = persisted.speedDials.filter((d) => d.id !== id);
    persist();
    renderAll({ forceViewport: true });
  },

  // Bookmarks CRUD
  addBookmark({ title, url, folder = 'Genel' }) {
    if (persisted.bookmarks.some((b) => b.url === url)) return;
    persisted.bookmarks.unshift({ id: uid('bm'), title, url, folder, createdAt: Date.now() });
    persist();
    renderAll({ forceViewport: true });
  },

  updateBookmark(id, updates) {
    const item = persisted.bookmarks.find((b) => b.id === id);
    if (!item) return;
    Object.assign(item, updates);
    persist();
    renderAll({ forceViewport: true });
  },

  deleteBookmark(id) {
    persisted.bookmarks = persisted.bookmarks.filter((b) => b.id !== id);
    persist();
    renderAll({ forceViewport: true });
  },

  toggleCurrentBookmark() {
    const tab = getActiveTab();
    if (!tab || isInternalUrl(tab.url)) return;
    const existing = persisted.bookmarks.find((b) => b.url === tab.url);
    if (existing) {
      ctx.deleteBookmark(existing.id);
    } else {
      ctx.addBookmark({ title: tab.title || extractHostname(tab.url), url: tab.url, folder: 'Genel' });
    }
  },

  // History
  deleteHistoryItem(id) {
    persisted.history = persisted.history.filter((h) => h.id !== id);
    persist();
    renderAll({ forceViewport: true });
  },

  clearHistory() {
    persisted.history = [];
    persist();
    renderAll({ forceViewport: true });
  },

  // Downloads
  recordDownload({ filename, sourceUrl, sizeBytes }) {
    persisted.downloads.unshift({
      id: uid('dl'),
      filename,
      sourceUrl,
      sizeBytes: sizeBytes || 0,
      status: 'Tamamlandı',
      createdAt: Date.now(),
    });
    persist();
    if (getActiveTab()?.url === 'nova://downloads') {
      renderAll({ forceViewport: true });
    }
  },

  clearDownloads() {
    persisted.downloads = [];
    persist();
    renderAll({ forceViewport: true });
  },

  // Extensions
  toggleExtension(id) {
    const ext = persisted.extensions.find((e) => e.id === id);
    if (!ext) return;
    ext.enabled = !ext.enabled;
    persist();
    renderAll({ forceViewport: true });
  },

  togglePinExtension(id) {
    const ext = persisted.extensions.find((e) => e.id === id);
    if (!ext) return;
    ext.pinned = !ext.pinned;
    persist();
    renderAll({ forceViewport: true });
  },

  addCustomExtension({ name, description }) {
    persisted.extensions.push({
      id: uid('ext'),
      name,
      version: '1.0.0',
      description,
      enabled: true,
      pinned: true,
      custom: true,
      action: 'tools',
      permissions: ['activeTab', 'storage'],
    });
    persist();
    renderAll({ forceViewport: true });
  },

  deleteExtension(id) {
    persisted.extensions = persisted.extensions.filter((e) => e.id !== id);
    persist();
    renderAll({ forceViewport: true });
  },

  // Flags
  setFlagValue(id, value) {
    const f = persisted.flags.find((x) => x.id === id);
    if (!f) return;
    f.value = value;
    applyThemeAndFlags();
    persist();
    renderAll({ forceViewport: true });
  },

  resetFlags() {
    for (const f of persisted.flags) f.value = 'default';
    applyThemeAndFlags();
    persist();
    renderAll({ forceViewport: true });
  },

  // Settings & Shield
  updateSettings(patch) {
    Object.assign(persisted.settings, patch);
    applyThemeAndFlags();
    persist();
    renderAll({ forceViewport: true });
  },

  updateShield(patch) {
    Object.assign(persisted.shield, patch);
    persist();
    renderAll({ forceViewport: true });
  },

  toggleShieldForHost(hostname) {
    if (!hostname) return;
    if (persisted.shield.pausedHosts.includes(hostname)) {
      persisted.shield.pausedHosts = persisted.shield.pausedHosts.filter((h) => h !== hostname);
    } else {
      persisted.shield.pausedHosts.push(hostname);
    }
    persist();
    renderToolbar();
    renderPopovers();
  },

  // Reading List
  addToReadingList({ title, url }) {
    if (!url || isInternalUrl(url)) return;
    if (!persisted.readingList.some((r) => r.url === url)) {
      persisted.readingList.unshift({
        id: uid('rl'),
        title: title || extractHostname(url),
        url,
        addedAt: Date.now(),
        read: false,
      });
      persist();
    }
    session.sidePanelOpen = true;
    session.sidePanelTab = 'reading';
    renderSidePanel();
    renderToolbar();
  },

  toggleSidePanel(tabName = null) {
    if (tabName && session.sidePanelOpen && session.sidePanelTab === tabName) {
      session.sidePanelOpen = false;
    } else if (tabName) {
      session.sidePanelOpen = true;
      session.sidePanelTab = tabName;
    } else {
      session.sidePanelOpen = !session.sidePanelOpen;
    }
    renderToolbar();
    renderSidePanel();
  },

  toggleDevTools(tabName = null) {
    if (tabName) {
      session.devToolsOpen = true;
      session.devToolsTab = tabName;
    } else {
      session.devToolsOpen = !session.devToolsOpen;
    }
    renderToolbar();
    renderDevTools();
  },

  toggleIncognito() {
    session.incognito = !session.incognito;
    applyThemeAndFlags();
    renderAll();
  },
};

/* ============================================================================
 * RENDER: HORIZONTAL TAB STRIP & VERTICAL SIDEBAR
 * ============================================================================ */
function renderTabStrips() {
  const isVertical = persisted.settings.tabLayout === 'vertical';
  const activeWs = persisted.workspaces.find((w) => w.id === persisted.activeWorkspaceId) || persisted.workspaces[0];
  const wsTabs = getWorkspaceTabs(activeWs.id);

  dom.horizontalTabstrip.classList.toggle('hidden', isVertical);
  dom.verticalSidebar.classList.toggle('hidden', !isVertical);

  if (!isVertical) {
    dom.horizontalTabstrip.replaceChildren();

    // Workspace Switcher Anchor
    const wsAnchor = el('div', { className: 'ws-anchor' });
    wsAnchor.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'ws-trigger',
          title: 'Çalışma Alanını Değiştir',
          onClick: (e) => {
            e.stopPropagation();
            const next = !session.workspaceMenuOpen;
            closeAllPopovers();
            session.workspaceMenuOpen = next;
            renderTabStrips();
            renderPopovers();
          },
        },
        novaLogoSvg(15),
        el('span', { text: activeWs.name }),
        svgIcon('chevronDown', 13),
      ),
    );

    if (session.workspaceMenuOpen) {
      const wsInput = el('input', {
        type: 'text',
        className: 'field-input',
        style: { height: '30px', flex: '1', minWidth: '0' },
        placeholder: 'Yeni alan adı...',
      });
      wsAnchor.appendChild(
        el(
          'div',
          {
            className: 'popover',
            style: { left: '0', top: 'calc(100% + 4px)', width: '236px', padding: '6px' },
            onClick: (e) => e.stopPropagation(),
          },
          el('div', { className: 'cmd-section-title', text: 'Çalışma Alanları' }),
          ...persisted.workspaces.map((ws) => {
            const count = persisted.tabs.filter((t) => t.workspaceId === ws.id).length;
            return el(
              'button',
              {
                type: 'button',
                className: 'menu-item',
                onClick: () => ctx.switchWorkspace(ws.id),
              },
              el(
                'span',
                { className: 'menu-item-left' },
                svgIcon('layers', 14),
                el('span', { style: { fontWeight: ws.id === activeWs.id ? '600' : '400' }, text: ws.name }),
              ),
              el('span', { className: 'mono tabular', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: String(count) }),
            );
          }),
          el('div', { className: 'menu-sep' }),
          el(
            'form',
            {
              style: { display: 'flex', gap: '6px', padding: '4px' },
              onSubmit: (e) => {
                e.preventDefault();
                ctx.createWorkspace(wsInput.value);
              },
            },
            wsInput,
            el('button', { type: 'submit', className: 'btn-primary', style: { height: '30px', padding: '0 10px' }, text: 'Ekle' }),
          ),
        ),
      );
    }

    dom.horizontalTabstrip.appendChild(wsAnchor);
    dom.horizontalTabstrip.appendChild(el('span', { className: 'tabstrip-sep', style: { marginBottom: '12px' } }));

    // Tabs Scroll Area
    const scroll = el('div', { className: 'tabs-scroll' });
    for (const tab of wsTabs) {
      const isActive = tab.id === persisted.activeTabId;
      const isSplit = tab.id === session.splitTabId;
      const grp = tab.groupId ? persisted.tabGroups.find((g) => g.id === tab.groupId) : null;
      const host = extractHostname(tab.url);
      const favLetter = isInternalUrl(tab.url) ? 'N' : (host.charAt(0) || 'W').toUpperCase();

      const tabEl = el(
        'div',
        {
          className: `tab-item${isActive ? ' active' : ''}${isSplit ? ' in-split' : ''}${tab.pinned ? ' pinned' : ''}`,
          role: 'tab',
          title: `${tab.title} — ${tab.url}`,
          onClick: () => ctx.activateTab(tab.id),
          onContextmenu: (e) => {
            e.preventDefault();
            openTabContextMenu(tab.id, e.clientX, e.clientY);
          },
        },
        grp ? el('span', { className: `group-dot group-${grp.color}`, title: grp.name }) : null,
        el('span', { className: 'tab-favicon', text: favLetter }),
        !tab.pinned
          ? el('span', { className: `tab-title${tab.sleeping ? ' sleeping' : ''}`, text: tab.title })
          : null,
        !tab.pinned && tab.muted ? svgIcon('volumeX', 12) : null,
        !tab.pinned && tab.sleeping ? svgIcon('moon', 12) : null,
        !tab.pinned
          ? el(
              'button',
              {
                type: 'button',
                className: 'tab-close',
                title: 'Sekmeyi kapat',
                ariaLabel: `${tab.title} sekmesini kapat`,
                onClick: (e) => {
                  e.stopPropagation();
                  ctx.closeTab(tab.id);
                },
              },
              svgIcon('x', 12),
            )
          : null,
      );
      scroll.appendChild(tabEl);
    }
    dom.horizontalTabstrip.appendChild(scroll);

    // Right Tabstrip Actions
    if (session.incognito) {
      dom.horizontalTabstrip.appendChild(
        el('div', { className: 'incognito-label' }, svgIcon('eyeOff', 14), el('span', { text: 'Gizli Mod' })),
      );
    }

    const actions = el(
      'div',
      { className: 'tabstrip-actions' },
      el(
        'button',
        {
          type: 'button',
          className: 'tabstrip-icon-btn',
          title: 'Yeni Sekme',
          ariaLabel: 'Yeni Sekme',
          onClick: () => ctx.openNewTab('nova://newtab'),
        },
        svgIcon('plus', 16),
      ),
      session.closedTabs.length > 0
        ? el(
            'button',
            {
              type: 'button',
              className: 'tabstrip-icon-btn hide-xs',
              title: 'Kapatılan Sekmeyi Geri Aç (Ctrl+Shift+T)',
              onClick: () => ctx.reopenClosedTab(),
            },
            svgIcon('rotateCcw', 14),
          )
        : null,
      el(
        'button',
        {
          type: 'button',
          className: 'tabstrip-icon-btn hide-sm',
          title: 'Dikey Sekme Görünümüne Geç',
          onClick: () => ctx.updateSettings({ tabLayout: 'vertical' }),
        },
        svgIcon('panelLeft', 15),
      ),
    );
    dom.horizontalTabstrip.appendChild(actions);
    return;
  }

  // Vertical Sidebar Mode
  dom.verticalSidebar.replaceChildren();
  dom.verticalSidebar.appendChild(
    el(
      'div',
      { className: 'vs-header' },
      el('div', { className: 'vs-brand' }, novaLogoSvg(20), el('span', { text: 'Nova Browser' })),
      el(
        'button',
        {
          type: 'button',
          className: 'icon-btn',
          title: 'Yatay Sekmelere Geç',
          onClick: () => ctx.updateSettings({ tabLayout: 'horizontal' }),
        },
        svgIcon('panelLeft', 15),
      ),
    ),
  );

  dom.verticalSidebar.appendChild(
    el(
      'div',
      { className: 'vs-workspaces' },
      ...persisted.workspaces.map((ws) =>
        el('button', {
          type: 'button',
          className: `vs-ws-btn${ws.id === activeWs.id ? ' active' : ''}`,
          text: ws.name,
          onClick: () => ctx.switchWorkspace(ws.id),
        }),
      ),
    ),
  );

  dom.verticalSidebar.appendChild(
    el(
      'div',
      { className: 'vs-actions' },
      el(
        'button',
        {
          type: 'button',
          className: 'vs-newtab-btn',
          onClick: () => ctx.openNewTab('nova://newtab'),
        },
        svgIcon('plus', 14),
        'Yeni Sekme',
      ),
      session.closedTabs.length > 0
        ? el(
            'button',
            {
              type: 'button',
              className: 'icon-btn',
              title: 'Kapatılanı Geri Aç',
              onClick: () => ctx.reopenClosedTab(),
            },
            svgIcon('rotateCcw', 14),
          )
        : null,
    ),
  );

  const list = el('div', { className: 'vs-list' });
  for (const tab of wsTabs) {
    const isActive = tab.id === persisted.activeTabId;
    const grp = tab.groupId ? persisted.tabGroups.find((g) => g.id === tab.groupId) : null;
    const host = extractHostname(tab.url);
    const favLetter = isInternalUrl(tab.url) ? 'N' : (host.charAt(0) || 'W').toUpperCase();

    list.appendChild(
      el(
        'div',
        {
          className: `vs-tab${isActive ? ' active' : ''}`,
          onClick: () => ctx.activateTab(tab.id),
          onContextmenu: (e) => {
            e.preventDefault();
            openTabContextMenu(tab.id, e.clientX, e.clientY);
          },
        },
        grp ? el('span', { className: `group-dot group-${grp.color}` }) : null,
        el('span', { className: 'tab-favicon', text: favLetter }),
        el('span', { className: `tab-title${tab.sleeping ? ' sleeping' : ''}`, text: tab.title }),
        tab.pinned ? svgIcon('pin', 12) : null,
        el(
          'button',
          {
            type: 'button',
            className: 'tab-close',
            onClick: (e) => {
              e.stopPropagation();
              ctx.closeTab(tab.id);
            },
          },
          svgIcon('x', 12),
        ),
      ),
    );
  }
  dom.verticalSidebar.appendChild(list);

  dom.verticalSidebar.appendChild(
    el(
      'div',
      { className: 'vs-footer' },
      el('button', { type: 'button', className: 'icon-btn', title: 'Geçmiş', onClick: () => ctx.navigateTab(persisted.activeTabId, 'nova://history') }, svgIcon('history', 15)),
      el('button', { type: 'button', className: 'icon-btn', title: 'Yer İmleri', onClick: () => ctx.navigateTab(persisted.activeTabId, 'nova://bookmarks') }, svgIcon('bookmark', 15)),
      el('button', { type: 'button', className: 'icon-btn', title: 'Uzantılar', onClick: () => ctx.navigateTab(persisted.activeTabId, 'nova://extensions') }, svgIcon('puzzle', 15)),
      el('button', { type: 'button', className: 'icon-btn', title: 'Ayarlar', onClick: () => ctx.navigateTab(persisted.activeTabId, 'nova://settings') }, svgIcon('settings', 15)),
    ),
  );
}

/* ============================================================================
 * RENDER: TOOLBAR, OMNIBOX, INLINE ACTIONS & BOOKMARKS BAR
 * ============================================================================ */
function renderToolbar() {
  const tab = getActiveTab();
  if (!tab) return;
  const isInternal = isInternalUrl(tab.url);
  const host = extractHostname(tab.url);
  const paused = isHostShieldPaused(host);
  const pageData = session.pageCache.get(tab.url);
  const pageTrackers = pageData && Array.isArray(pageData.detectedTrackers) ? pageData.detectedTrackers.length : 0;

  // Navigation buttons state
  dom.btnBack.disabled = tab.historyIndex <= 0;
  dom.btnForward.disabled = tab.historyIndex >= tab.history.length - 1;

  // Shield button state
  dom.btnShield.className = `shield-btn${!isInternal && persisted.shield.enabled && !paused ? ' protected' : ''}${paused ? ' paused' : ''}`;
  dom.btnShield.replaceChildren(
    svgIcon(isInternal ? 'lock' : paused ? 'shieldAlert' : 'shieldCheck', 15),
    !isInternal && pageTrackers > 0
      ? el('span', { className: 'shield-count', text: String(pageTrackers) })
      : null,
  );

  // Sync Omnibox value ONLY when not actively editing it
  if (document.activeElement !== dom.omniboxInput) {
    dom.omniboxInput.value = tab.url === 'nova://newtab' ? '' : tab.url;
  }

  // Omnibox inline actions
  dom.omniboxInlineActions.replaceChildren();
  if (session.omniboxFocused && dom.omniboxInput.value.trim()) {
    dom.omniboxInlineActions.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'inline-icon-btn',
          title: 'Temizle',
          onMousedown: (e) => {
            e.preventDefault();
            dom.omniboxInput.value = '';
            session.omniboxQuery = '';
            renderOmniboxDropdown();
            renderToolbar();
          },
        },
        svgIcon('x', 13),
      ),
    );
  }

  if (tab.zoom && tab.zoom !== 100) {
    dom.omniboxInlineActions.appendChild(
      el('button', {
        type: 'button',
        className: 'inline-mode-btn tabular',
        title: 'Yakınlaştırmayı %100 yap',
        text: `${tab.zoom}%`,
        onClick: () => ctx.setTabZoom(tab.id, 100),
      }),
    );
  }

  if (!isInternal) {
    const isReader = tab.viewMode === 'reader';
    dom.omniboxInlineActions.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: `inline-mode-btn hide-xs${isReader ? ' reader' : ''}`,
          title: isReader ? 'Canlı Görünüme Geç' : 'Okuyucu Moduna Geç',
          onClick: () => ctx.setTabViewMode(tab.id, isReader ? 'live' : 'reader'),
        },
        svgIcon(isReader ? 'globe' : 'bookOpen', 13),
        el('span', { className: 'hide-md', text: isReader ? 'Canlı' : 'Okuyucu' }),
      ),
    );

    const isBookmarked = persisted.bookmarks.some((b) => b.url === tab.url);
    dom.omniboxInlineActions.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: `inline-icon-btn hide-xs${isBookmarked ? ' starred' : ''}`,
          title: isBookmarked ? 'Yer imlerinden kaldır' : 'Yer imlerine ekle',
          onClick: () => ctx.toggleCurrentBookmark(),
        },
        svgIcon('star', 14, isBookmarked ? { fill: 'currentColor' } : {}),
      ),
    );
  }

  // Pinned Extensions Cluster
  dom.pinnedExtCluster.replaceChildren();
  const pinnedExts = persisted.extensions.filter((e) => e.enabled && e.pinned);
  for (const ext of pinnedExts) {
    const iconName = ext.action === 'shield' ? 'shieldCheck' : ext.action === 'notes' ? 'stickyNote' : 'code';
    dom.pinnedExtCluster.appendChild(
      el(
        'button',
        {
          type: 'button',
          className: 'icon-btn',
          title: ext.name,
          onClick: () => {
            if (ext.action === 'shield') {
              const next = !session.shieldMenuOpen;
              closeAllPopovers();
              session.shieldMenuOpen = next;
              renderPopovers();
            } else if (ext.action === 'notes') {
              ctx.toggleSidePanel('notes');
            } else {
              ctx.toggleSidePanel('tools');
            }
          },
        },
        svgIcon(iconName, 15),
      ),
    );
  }

  // Utility active highlights
  dom.btnSplit.classList.toggle('active', Boolean(session.splitTabId));
  dom.btnSidepanel.classList.toggle('active', session.sidePanelOpen);
  dom.btnDevtools.classList.toggle('active', session.devToolsOpen);

  // Bookmarks Bar
  dom.bookmarksBar.classList.toggle('hidden', !persisted.settings.showBookmarksBar);
  if (persisted.settings.showBookmarksBar) {
    const left = el(
      'div',
      { className: 'bm-left' },
      ...persisted.bookmarks.slice(0, 12).map((bm) =>
        el('button', {
          type: 'button',
          className: 'bm-link',
          title: bm.url,
          text: bm.title,
          onClick: () => ctx.navigateTab(tab.id, bm.url),
        }),
      ),
    );
    const right = el(
      'div',
      { className: 'bm-right' },
      el('button', { type: 'button', className: 'bm-link muted', text: 'Yer İmleri', onClick: () => ctx.navigateTab(tab.id, 'nova://bookmarks') }),
      el('button', { type: 'button', className: 'bm-link muted', text: 'Görev Yöneticisi', onClick: () => ctx.navigateTab(tab.id, 'nova://taskmanager') }),
      el('button', { type: 'button', className: 'bm-link muted', text: 'Hakkında', onClick: () => ctx.navigateTab(tab.id, 'nova://about') }),
    );
    dom.bookmarksBar.replaceChildren(left, right);
  }
}

/* ============================================================================
 * RENDER: OMNIBOX AUTOCOMPLETE DROPDOWN
 * ============================================================================ */
function renderOmniboxDropdown() {
  if (!session.omniboxFocused) {
    dom.omniboxDropdown.classList.add('hidden');
    return;
  }
  const q = (session.omniboxQuery || '').trim();
  const qLower = q.toLowerCase();
  const items = [];

  if (q) {
    items.push({
      icon: 'search',
      title: `"${q}" için Nova ile ara`,
      url: 'Nova Arama',
      action: () => ctx.navigateOmnibox(q),
    });
  }

  for (const r of INTERNAL_ROUTES) {
    if (!qLower || r.url.includes(qLower) || r.title.toLowerCase().includes(qLower)) {
      items.push({
        icon: 'command',
        title: r.title,
        url: r.url,
        action: () => ctx.navigateTab(persisted.activeTabId, r.url),
      });
    }
    if (items.length >= 4) break;
  }

  for (const bm of persisted.bookmarks) {
    if (!qLower || bm.title.toLowerCase().includes(qLower) || bm.url.toLowerCase().includes(qLower)) {
      items.push({
        icon: 'star',
        title: bm.title,
        url: bm.url,
        action: () => ctx.navigateTab(persisted.activeTabId, bm.url),
      });
    }
    if (items.length >= 7) break;
  }

  for (const h of persisted.history) {
    if (qLower && (h.title.toLowerCase().includes(qLower) || h.url.toLowerCase().includes(qLower))) {
      if (!items.some((x) => x.url === h.url)) {
        items.push({
          icon: 'history',
          title: h.title,
          url: h.url,
          action: () => ctx.navigateTab(persisted.activeTabId, h.url),
        });
      }
    }
    if (items.length >= 9) break;
  }

  if (items.length === 0) {
    dom.omniboxDropdown.classList.add('hidden');
    return;
  }

  dom.omniboxDropdown.classList.remove('hidden');
  dom.omniboxDropdown.replaceChildren(
    ...items.map((item) =>
      el(
        'button',
        {
          type: 'button',
          className: 'suggestion-row',
          onMousedown: (e) => {
            e.preventDefault();
            item.action();
          },
        },
        svgIcon(item.icon, 14),
        el('span', { className: 'truncate', text: item.title }),
        el('span', { className: 'suggestion-url', text: item.url }),
      ),
    ),
  );
}

/* ============================================================================
 * RENDER: POPOVERS (SHIELD, BROWSER MENU, TAB CONTEXT MENU, BACKDROP)
 * ============================================================================ */
function renderPopovers() {
  const anyOpen =
    session.shieldMenuOpen ||
    session.browserMenuOpen ||
    session.workspaceMenuOpen ||
    Boolean(session.contextMenu);

  dom.popoverBackdrop.classList.toggle('hidden', !anyOpen);

  // 1. Shield Popover
  dom.shieldPopover.classList.toggle('hidden', !session.shieldMenuOpen);
  if (session.shieldMenuOpen) {
    const tab = getActiveTab();
    const isInternal = isInternalUrl(tab.url);
    const host = extractHostname(tab.url);
    const paused = isHostShieldPaused(host);
    const pageData = session.pageCache.get(tab.url);
    const trackers = pageData && Array.isArray(pageData.detectedTrackers) ? pageData.detectedTrackers : [];

    dom.shieldPopover.replaceChildren(
      el(
        'div',
        { style: { padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' } },
        el(
          'div',
          { style: { minWidth: '0' } },
          el('div', { style: { fontSize: '13px', fontWeight: '700' }, text: 'Nova Gizlilik Kalkanı' }),
          el('div', { className: 'mono truncate', style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }, text: host }),
        ),
        !isInternal
          ? el('button', {
              type: 'button',
              className: paused ? 'btn-secondary' : 'btn-primary',
              style: { height: '28px', padding: '0 10px' },
              text: paused ? 'Duraklatıldı' : 'Korunuyor',
              onClick: () => ctx.toggleShieldForHost(host),
            })
          : null,
      ),
      el(
        'div',
        { style: { padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' } },
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          el('span', { style: { color: 'var(--text-muted)' }, text: 'Bağlantı Güvenliği' }),
          el('span', {
            style: { fontWeight: '600', color: isInternal || tab.url.startsWith('https://') ? 'var(--success)' : 'var(--warning)' },
            text: isInternal ? 'Dahili Nova Sayfası' : tab.url.startsWith('https://') ? 'HTTPS Şifreli' : 'HTTP (Şifresiz)',
          }),
        ),
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          el('span', { style: { color: 'var(--text-muted)' }, text: 'Bu sayfada tespit edilen izleyici' }),
          el('span', { className: 'mono tabular', style: { fontWeight: '600' }, text: String(trackers.length) }),
        ),
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          el('span', { style: { color: 'var(--text-muted)' }, text: 'Toplam engellenen izleyici' }),
          el('span', { className: 'mono tabular', style: { fontWeight: '600', color: 'var(--accent-text)' }, text: String(persisted.shield.totalBlocked) }),
        ),
        el('div', { className: 'menu-sep' }),
        ...[
          ['İzleyici Engelleme', 'blockTrackers'],
          ['Yalnızca HTTPS', 'httpsOnly'],
          ['Parmak İzi Koruması', 'blockFingerprinting'],
        ].map(([label, key]) =>
          el(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            el('span', { text: label }),
            el('button', {
              type: 'button',
              className: persisted.shield[key] ? 'btn-primary' : 'btn-secondary',
              style: { height: '24px', padding: '0 9px', fontSize: '11px' },
              text: persisted.shield[key] ? 'Açık' : 'Kapalı',
              onClick: () => ctx.updateShield({ [key]: !persisted.shield[key] }),
            }),
          ),
        ),
      ),
    );
  }

  // 2. Browser Overflow Menu (⋮)
  dom.browserMenu.classList.toggle('hidden', !session.browserMenuOpen);
  if (session.browserMenuOpen) {
    const tab = getActiveTab();
    const isInternal = isInternalUrl(tab.url);

    const makeMenuItem = (iconName, label, rightText, onClick) =>
      el(
        'button',
        {
          type: 'button',
          className: 'menu-item',
          onClick: () => {
            closeAllPopovers();
            onClick();
          },
        },
        el('span', { className: 'menu-item-left' }, svgIcon(iconName, 14), el('span', { text: label })),
        rightText ? el('span', { className: 'mono', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: rightText }) : null,
      );

    // Mobile Quick Actions Grid (visible on <= 767px)
    const mobileGrid = el(
      'div',
      { className: 'mobile-menu-grid' },
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'İleri', disabled: tab.historyIndex >= tab.history.length - 1, onClick: () => { closeAllPopovers(); ctx.goForward(); } }, svgIcon('arrowRight', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Ana Sayfa', onClick: () => { closeAllPopovers(); ctx.navigateTab(tab.id, 'nova://newtab'); } }, svgIcon('home', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Komut Paleti', onClick: () => { closeAllPopovers(); openCommandPalette(); } }, svgIcon('command', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Bölünmüş Ekran', onClick: () => { closeAllPopovers(); ctx.toggleSplitView(); } }, svgIcon('columns', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Yan Panel', onClick: () => { closeAllPopovers(); ctx.toggleSidePanel(); } }, svgIcon('panelRight', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Geliştirici Araçları', onClick: () => { closeAllPopovers(); ctx.toggleDevTools(); } }, svgIcon('terminal', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Okuyucu / Canlı', disabled: isInternal, onClick: () => { closeAllPopovers(); ctx.setTabViewMode(tab.id, tab.viewMode === 'reader' ? 'live' : 'reader'); } }, svgIcon(tab.viewMode === 'reader' ? 'globe' : 'bookOpen', 16)),
      el('button', { type: 'button', className: 'mobile-menu-tile', title: 'Yer İmi', disabled: isInternal, onClick: () => { closeAllPopovers(); ctx.toggleCurrentBookmark(); } }, svgIcon('star', 16)),
    );

    const zoomRow = el(
      'div',
      { className: 'menu-zoom-row' },
      el('span', { text: 'Yakınlaştırma' }),
      el(
        'div',
        { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
        el('button', { type: 'button', className: 'inline-icon-btn', title: 'Uzaklaştır', onClick: () => ctx.setTabZoom(tab.id, (tab.zoom || 100) - 10) }, svgIcon('zoomOut', 14)),
        el('button', { type: 'button', className: 'mono tabular', style: { fontSize: '11px', padding: '0 6px' }, text: `${tab.zoom || 100}%`, onClick: () => ctx.setTabZoom(tab.id, 100) }),
        el('button', { type: 'button', className: 'inline-icon-btn', title: 'Yakınlaştır', onClick: () => ctx.setTabZoom(tab.id, (tab.zoom || 100) + 10) }, svgIcon('zoomIn', 14)),
      ),
    );

    dom.browserMenu.replaceChildren(
      mobileGrid,
      makeMenuItem('plus', 'Yeni Sekme', 'Ctrl+T', () => ctx.openNewTab('nova://newtab')),
      makeMenuItem('eyeOff', session.incognito ? 'Gizli Moddan Çık' : 'Gizli Mod', '', () => ctx.toggleIncognito()),
      makeMenuItem('panelLeft', persisted.settings.tabLayout === 'horizontal' ? 'Dikey Sekmeler' : 'Yatay Sekmeler', '', () =>
        ctx.updateSettings({ tabLayout: persisted.settings.tabLayout === 'horizontal' ? 'vertical' : 'horizontal' }),
      ),
      makeMenuItem(
        persisted.settings.theme === 'dark' ? 'sun' : 'moon',
        persisted.settings.theme === 'dark' ? 'Açık Tema' : 'Koyu Tema',
        '',
        () => ctx.updateSettings({ theme: persisted.settings.theme === 'dark' ? 'light' : 'dark' }),
      ),
      el('div', { className: 'menu-sep' }),
      zoomRow,
      el('div', { className: 'menu-sep' }),
      makeMenuItem('history', 'Geçmiş', '', () => ctx.navigateTab(tab.id, 'nova://history')),
      makeMenuItem('bookmark', 'Yer İmleri', '', () => ctx.navigateTab(tab.id, 'nova://bookmarks')),
      makeMenuItem('download', 'İndirilenler', '', () => ctx.navigateTab(tab.id, 'nova://downloads')),
      makeMenuItem('puzzle', 'Uzantılar', '', () => ctx.navigateTab(tab.id, 'nova://extensions')),
      makeMenuItem('sliders', 'Deneysel Özellikler', '', () => ctx.navigateTab(tab.id, 'nova://flags')),
      makeMenuItem('activity', 'Görev Yöneticisi', '', () => ctx.navigateTab(tab.id, 'nova://taskmanager')),
      el('div', { className: 'menu-sep' }),
      makeMenuItem('settings', 'Ayarlar', '', () => ctx.navigateTab(tab.id, 'nova://settings')),
      makeMenuItem('info', 'Nova Hakkında', '', () => ctx.navigateTab(tab.id, 'nova://about')),
    );
  }

  // 3. Tab Right-Click Context Menu
  dom.tabContextMenu.classList.toggle('hidden', !session.contextMenu);
  if (session.contextMenu) {
    const { tabId, x, y } = session.contextMenu;
    const tab = persisted.tabs.find((t) => t.id === tabId);
    if (!tab) {
      dom.tabContextMenu.classList.add('hidden');
      return;
    }

    const left = Math.min(x, window.innerWidth - 240);
    const top = Math.min(y, window.innerHeight - 310);
    dom.tabContextMenu.style.left = `${Math.max(8, left)}px`;
    dom.tabContextMenu.style.top = `${Math.max(8, top)}px`;

    const mk = (iconName, label, fn, danger = false) =>
      el(
        'button',
        {
          type: 'button',
          className: `menu-item${danger ? ' danger' : ''}`,
          onClick: () => {
            closeAllPopovers();
            fn();
          },
        },
        el('span', { className: 'menu-item-left' }, svgIcon(iconName, 14), el('span', { text: label })),
      );

    dom.tabContextMenu.replaceChildren(
      mk('rotateCw', 'Sekmeyi Yenile', () => ctx.reloadTab(tab.id)),
      mk('copy', 'Sekmeyi Çoğalt', () => ctx.duplicateTab(tab.id)),
      mk('pin', tab.pinned ? 'Sabitlemeyi Kaldır' : 'Sekmeyi Sabitle', () => ctx.togglePinTab(tab.id)),
      mk(tab.muted ? 'volume2' : 'volumeX', tab.muted ? 'Sesi Aç' : 'Sesi Kapat', () => ctx.toggleMuteTab(tab.id)),
      tab.id !== persisted.activeTabId
        ? mk('moon', tab.sleeping ? 'Sekmeyi Uyandır' : 'Bellek İçin Uyut', () => (tab.sleeping ? ctx.wakeTab(tab.id) : ctx.sleepTab(tab.id)))
        : null,
      tab.id !== persisted.activeTabId
        ? mk('columns', 'Bölünmüş Ekranda Aç', () => ctx.toggleSplitView(tab.id))
        : null,
      el('div', { className: 'menu-sep' }),
      ...persisted.tabGroups.map((g) =>
        el(
          'button',
          {
            type: 'button',
            className: 'menu-item',
            onClick: () => {
              closeAllPopovers();
              ctx.setTabGroup(tab.id, tab.groupId === g.id ? null : g.id);
            },
          },
          el(
            'span',
            { className: 'menu-item-left' },
            el('span', { className: `group-dot group-${g.color}` }),
            el('span', { text: tab.groupId === g.id ? `${g.name} grubundan çıkar` : `${g.name} grubuna ekle` }),
          ),
        ),
      ),
      el('div', { className: 'menu-sep' }),
      mk('x', 'Sekmeyi Kapat', () => ctx.closeTab(tab.id), true),
    );
  }
}

function openTabContextMenu(tabId, x, y) {
  closeAllPopovers();
  session.contextMenu = { tabId, x, y };
  renderPopovers();
}

/* ============================================================================
 * RENDER: VIEWPORTS (PRIMARY + OPTIONAL SPLIT)
 * ============================================================================ */
function renderViewports(force = false) {
  const activeTab = getActiveTab();
  if (!activeTab) return;

  const primaryKey = `${activeTab.id}|${activeTab.url}|${activeTab.viewMode}|${activeTab.sleeping}|${activeTab.zoom}|${session.reloadNonce}`;
  if (force || session.viewportKeyPrimary !== primaryKey) {
    session.viewportKeyPrimary = primaryKey;
    renderTabViewport(dom.primaryViewport, activeTab, ctx, { isSplit: false });
  }

  const splitTab = session.splitTabId ? persisted.tabs.find((t) => t.id === session.splitTabId) : null;
  dom.splitViewport.classList.toggle('hidden', !splitTab);
  if (splitTab) {
    const splitKey = `${splitTab.id}|${splitTab.url}|${splitTab.viewMode}|${splitTab.sleeping}|${splitTab.zoom}|${session.reloadNonce}`;
    if (force || session.viewportKeySplit !== splitKey) {
      session.viewportKeySplit = splitKey;
      renderTabViewport(dom.splitViewport, splitTab, ctx, { isSplit: true });
    }
  } else {
    session.viewportKeySplit = '';
  }
}

/* ============================================================================
 * RENDER: DEVTOOLS DRAWER (F12)
 * ============================================================================ */
function runSafeConsoleCommand(raw) {
  const cmd = raw.trim();
  if (!cmd) return;
  session.consoleLogs.push({ type: 'cmd', text: `> ${cmd}` });

  const lower = cmd.toLowerCase();
  if (lower === 'clear') {
    session.consoleLogs = [];
    return;
  }
  if (lower === 'help') {
    session.consoleLogs.push({
      type: 'info',
      text: 'Komutlar: help | clear | nova.tabs() | nova.url | nova.memory() | nova.shield() | date',
    });
    return;
  }
  if (lower === 'nova.url') {
    session.consoleLogs.push({ type: 'out', text: getActiveTab()?.url || '' });
    return;
  }
  if (lower === 'nova.tabs()') {
    const summary = persisted.tabs.map((t, i) => `[${i}] ${t.title} (${t.url})`).join('\n');
    session.consoleLogs.push({ type: 'out', text: summary });
    return;
  }
  if (lower === 'nova.memory()') {
    const total = persisted.tabs.reduce((a, t) => a + (t.sleeping ? 8 : t.memoryMB), 118);
    session.consoleLogs.push({ type: 'out', text: `Toplam Tahmini Bellek: ${total} MB (${persisted.tabs.length} sekme)` });
    return;
  }
  if (lower === 'nova.shield()') {
    session.consoleLogs.push({
      type: 'out',
      text: JSON.stringify(persisted.shield, null, 2),
    });
    return;
  }
  if (lower === 'date') {
    session.consoleLogs.push({ type: 'out', text: new Date().toLocaleString('tr-TR') });
    return;
  }

  session.consoleLogs.push({
    type: 'warn',
    text: `Bilinmeyen komut: "${cmd}". Güvenli komut listesi için "help" yazın.`,
  });
}

function renderDevTools() {
  dom.devtoolsPanel.classList.toggle('hidden', !session.devToolsOpen);
  if (!session.devToolsOpen) return;

  const tab = getActiveTab();
  const pageData = tab ? session.pageCache.get(tab.url) : null;

  const tabs = [
    ['elements', 'Öğeler ve Başlıklar', 'code'],
    ['console', 'Konsol', 'terminal'],
    ['network', `Ağ (${session.networkLogs.length})`, 'network'],
    ['storage', 'Depolama', 'database'],
  ];

  const header = el(
    'div',
    { className: 'devtools-header' },
    el(
      'div',
      { className: 'devtools-tabs' },
      ...tabs.map(([id, label, icon]) =>
        el(
          'button',
          {
            type: 'button',
            className: `seg-btn${session.devToolsTab === id ? ' active' : ''}`,
            style: { display: 'inline-flex', alignItems: 'center', gap: '6px' },
            onClick: () => {
              session.devToolsTab = id;
              renderDevTools();
            },
          },
          svgIcon(icon, 13),
          label,
        ),
      ),
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'inline-icon-btn',
        title: 'Geliştirici Araçlarını Kapat',
        onClick: () => ctx.toggleDevTools(),
      },
      svgIcon('x', 14),
    ),
  );

  const body = el('div', { className: 'devtools-body' });

  if (session.devToolsTab === 'elements') {
    const pad = el('div', { style: { padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' } });
    pad.appendChild(el('div', { style: { color: 'var(--accent-text)' }, text: `URL: ${tab.url}` }));
    if (pageData && !pageData.error) {
      pad.appendChild(el('div', { text: `<title>${pageData.title || ''}</title>` }));
      if (pageData.description) {
        pad.appendChild(el('div', { style: { color: 'var(--text-muted)' }, text: `<meta name="description" content="${pageData.description}">` }));
      }
      if (pageData.headers && Object.keys(pageData.headers).length > 0) {
        pad.appendChild(el('div', { style: { marginTop: '6px', fontWeight: '600' }, text: 'HTTP Yanıt Başlıkları:' }));
        for (const [k, v] of Object.entries(pageData.headers)) {
          pad.appendChild(el('div', { style: { color: 'var(--text-secondary)' }, text: `  ${k}: ${v}` }));
        }
      }
      const headings = Array.isArray(pageData.headings) ? pageData.headings : [];
      if (headings.length > 0) {
        pad.appendChild(el('div', { style: { marginTop: '6px', fontWeight: '600' }, text: `Başlık Ağacı (${headings.length}):` }));
        for (const h of headings.slice(0, 12)) {
          const tag = typeof h === 'string' ? 'h2' : (h.tag || 'h2');
          const txt = typeof h === 'string' ? h : (h.text || '');
          pad.appendChild(el('div', { style: { color: 'var(--text-secondary)' }, text: `  <${tag}>${txt}</${tag}>` }));
        }
      }
    } else {
      pad.appendChild(
        el('div', {
          style: { color: 'var(--text-muted)' },
          text: isInternalUrl(tab.url)
            ? 'Dahili Nova HTML5 bileşeni aktif. Harici bir web sayfasına gittiğinizde HTTP başlıkları ve DOM özeti burada listelenir.'
            : 'Sayfa üst verileri henüz yüklenmedi.',
        }),
      );
    }
    body.appendChild(pad);
  } else if (session.devToolsTab === 'console') {
    const lines = el(
      'div',
      { className: 'console-lines' },
      ...session.consoleLogs.map((l) =>
        el('div', {
          className: 'console-line',
          style: {
            color:
              l.type === 'warn'
                ? 'var(--warning)'
                : l.type === 'cmd'
                  ? 'var(--accent-text)'
                  : l.type === 'info'
                    ? 'var(--text-muted)'
                    : 'var(--text-primary)',
          },
          text: l.text,
        }),
      ),
    );
    const consoleInput = el('input', {
      type: 'text',
      className: 'omnibox-input',
      placeholder: 'Komut yazın (ör. nova.tabs(), nova.memory(), help)...',
    });
    const form = el(
      'form',
      {
        className: 'console-input-row',
        onSubmit: (e) => {
          e.preventDefault();
          runSafeConsoleCommand(consoleInput.value);
          renderDevTools();
          const nextInput = dom.devtoolsPanel.querySelector('input');
          if (nextInput) nextInput.focus();
        },
      },
      el('span', { style: { color: 'var(--accent-text)' }, text: '>' }),
      consoleInput,
    );
    body.appendChild(el('div', { className: 'console-wrap' }, lines, form));
  } else if (session.devToolsTab === 'network') {
    if (session.networkLogs.length === 0) {
      body.appendChild(
        el('div', { style: { padding: '16px', color: 'var(--text-muted)' }, text: 'Henüz kaydedilmiş ağ isteği yok. Bir sayfa açın veya arama yapın.' }),
      );
    } else {
      const table = el('table', { className: 'data-table' });
      table.appendChild(
        el(
          'thead',
          null,
          el(
            'tr',
            null,
            el('th', { text: 'Metot' }),
            el('th', { text: 'Durum' }),
            el('th', { text: 'URL' }),
            el('th', { className: 'right', text: 'Boyut' }),
            el('th', { className: 'right', text: 'Süre' }),
          ),
        ),
      );
      const tbody = el('tbody');
      for (const n of session.networkLogs) {
        tbody.appendChild(
          el(
            'tr',
            null,
            el('td', { text: n.method }),
            el('td', { style: { color: n.status >= 400 ? 'var(--danger)' : 'var(--success)' }, text: String(n.status) }),
            el('td', { className: 'truncate', style: { maxWidth: '340px' }, text: n.url }),
            el('td', { className: 'right tabular', text: formatBytes(n.size) }),
            el('td', { className: 'right tabular', text: `${n.durationMs} ms` }),
          ),
        );
      }
      table.appendChild(tbody);
      body.appendChild(table);
    }
  } else if (session.devToolsTab === 'storage') {
    const pad = el('div', { style: { padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' } });
    let totalBytes = 0;
    const rows = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      const v = localStorage.getItem(k) || '';
      totalBytes += v.length * 2;
      rows.push([k, v.length * 2]);
    }
    pad.appendChild(
      el(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        el('span', { className: 'tabular', text: `LocalStorage Kullanımı: ${formatBytes(totalBytes)}` }),
        el('button', {
          type: 'button',
          className: 'btn-secondary',
          style: { height: '26px', padding: '0 10px' },
          text: 'Sayfa Önbelleğini Temizle',
          onClick: () => {
            session.pageCache.clear();
            session.searchCache.clear();
            renderDevTools();
          },
        }),
      ),
    );
    for (const [k, sz] of rows) {
      pad.appendChild(
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '6px' } },
          el('span', { text: k }),
          el('span', { className: 'tabular', style: { color: 'var(--text-muted)' }, text: formatBytes(sz) }),
        ),
      );
    }
    body.appendChild(pad);
  }

  dom.devtoolsPanel.replaceChildren(header, body);
}

/* ============================================================================
 * RENDER: RIGHT SIDE PANEL (Reading List, Domain Notes, Bookmarks, Tools)
 * ============================================================================ */
function renderSidePanel() {
  dom.sidePanel.classList.toggle('hidden', !session.sidePanelOpen);
  if (!session.sidePanelOpen) return;

  const activeTab = getActiveTab();
  const host = extractHostname(activeTab.url);

  const tabs = [
    ['reading', 'Okuma'],
    ['notes', 'Notlar'],
    ['bookmarks', 'Yer İmleri'],
    ['tools', 'Araçlar'],
  ];

  const header = el(
    'div',
    { className: 'side-panel-header' },
    el(
      'div',
      { className: 'segmented', style: { padding: '2px' } },
      ...tabs.map(([id, label]) =>
        el('button', {
          type: 'button',
          className: `seg-btn${session.sidePanelTab === id ? ' active' : ''}`,
          style: { padding: '5px 8px', fontSize: '11px' },
          text: label,
          onClick: () => {
            session.sidePanelTab = id;
            renderSidePanel();
          },
        }),
      ),
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'inline-icon-btn',
        title: 'Yan Paneli Kapat',
        onClick: () => ctx.toggleSidePanel(),
      },
      svgIcon('x', 14),
    ),
  );

  const body = el('div', { className: 'side-panel-body' });

  if (session.sidePanelTab === 'reading') {
    if (!isInternalUrl(activeTab.url)) {
      body.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'btn-primary',
            style: { width: '100%', marginBottom: '14px' },
            onClick: () => ctx.addToReadingList({ title: activeTab.title, url: activeTab.url }),
          },
          svgIcon('plus', 14),
          'Mevcut Sayfayı Ekle',
        ),
      );
    }

    if (persisted.readingList.length === 0) {
      body.appendChild(el('p', { style: { fontSize: '12px', color: 'var(--text-muted)' }, text: 'Okuma listeniz boş.' }));
    } else {
      const list = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
      for (const item of persisted.readingList) {
        list.appendChild(
          el(
            'div',
            { className: 'card', style: { padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' } },
            el('button', {
              type: 'button',
              style: { textAlign: 'left', fontSize: '12px', fontWeight: '600', textDecoration: item.read ? 'line-through' : 'none', opacity: item.read ? '0.6' : '1' },
              text: item.title,
              onClick: () => ctx.navigateTab(activeTab.id, item.url, 'reader'),
            }),
            el(
              'div',
              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' } },
              el('span', { className: 'mono truncate', text: extractHostname(item.url) }),
              el(
                'div',
                { style: { display: 'flex', gap: '6px' } },
                el('button', {
                  type: 'button',
                  className: 'text-action-btn',
                  style: { fontSize: '11px' },
                  text: item.read ? 'Okunmadı' : 'Okundu',
                  onClick: () => {
                    item.read = !item.read;
                    persist();
                    renderSidePanel();
                  },
                }),
                el('button', {
                  type: 'button',
                  className: 'inline-icon-btn',
                  onClick: () => {
                    persisted.readingList = persisted.readingList.filter((r) => r.id !== item.id);
                    persist();
                    renderSidePanel();
                  },
                }, svgIcon('trash', 12)),
              ),
            ),
          ),
        );
      }
      body.appendChild(list);
    }
  } else if (session.sidePanelTab === 'notes') {
    body.appendChild(
      el('div', { style: { fontSize: '12px', fontWeight: '600', marginBottom: '4px' }, text: 'Alana Bağlı Sayfa Notları' }),
    );
    body.appendChild(
      el('div', { className: 'mono', style: { fontSize: '11px', color: 'var(--accent-text)', marginBottom: '10px' }, text: host }),
    );
    const savedHint = el('div', { style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }, text: 'Notlar bu alan adı için yerel olarak otomatik kaydedilir.' });
    const textarea = el('textarea', {
      className: 'field-input',
      style: { width: '100%', height: '240px', padding: '10px', resize: 'vertical', lineHeight: '1.55' },
      placeholder: `${host} için notlarınızı buraya yazın...`,
      value: persisted.notes[host] || '',
      onInput: (e) => {
        persisted.notes[host] = e.target.value;
        persist();
        savedHint.textContent = 'Kaydedildi.';
      },
    });
    body.appendChild(textarea);
    body.appendChild(savedHint);
  } else if (session.sidePanelTab === 'bookmarks') {
    const list = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } });
    for (const bm of persisted.bookmarks) {
      list.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'card',
            style: { padding: '9px 11px', textAlign: 'left' },
            onClick: () => ctx.navigateTab(activeTab.id, bm.url),
          },
          el('div', { className: 'truncate', style: { fontSize: '12px', fontWeight: '600' }, text: bm.title }),
          el('div', { className: 'mono truncate', style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }, text: bm.url }),
        ),
      );
    }
    body.appendChild(list);
  } else if (session.sidePanelTab === 'tools') {
    // Tool 1: JSON Formatter
    const ts = session.toolsState;
    const jsonArea = el('textarea', {
      className: 'field-input mono',
      style: { width: '100%', height: '120px', padding: '8px', fontSize: '11px', resize: 'vertical' },
      value: ts.jsonInput,
      onInput: (e) => {
        ts.jsonInput = e.target.value;
      },
    });
    const jsonResult = el('pre', {
      className: 'mono',
      style: {
        margin: '8px 0 0',
        padding: '8px',
        borderRadius: '8px',
        background: 'var(--bg-canvas)',
        border: '1px solid var(--border)',
        fontSize: '11px',
        maxHeight: '130px',
        overflow: 'auto',
        whiteSpace: 'pre-wrap',
        color: ts.jsonError ? 'var(--danger)' : 'var(--text-secondary)',
      },
      text: ts.jsonError || ts.jsonOutput || 'Biçimlendirmek için düğmeye basın.',
    });

    body.appendChild(
      el(
        'div',
        { className: 'card', style: { padding: '12px', marginBottom: '14px' } },
        el('div', { style: { fontSize: '12px', fontWeight: '600', marginBottom: '8px' }, text: 'JSON Biçimlendirici' }),
        jsonArea,
        el(
          'div',
          { style: { display: 'flex', gap: '6px', marginTop: '8px' } },
          el('button', {
            type: 'button',
            className: 'btn-primary',
            style: { height: '28px', padding: '0 10px' },
            text: 'Biçimlendir',
            onClick: () => {
              try {
                const parsed = JSON.parse(ts.jsonInput);
                ts.jsonOutput = JSON.stringify(parsed, null, 2);
                ts.jsonError = '';
              } catch (err) {
                ts.jsonError = `Geçersiz JSON: ${err.message}`;
              }
              jsonResult.style.color = ts.jsonError ? 'var(--danger)' : 'var(--text-secondary)';
              jsonResult.textContent = ts.jsonError || ts.jsonOutput;
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn-secondary',
            style: { height: '28px', padding: '0 10px' },
            text: 'Sıkıştır',
            onClick: () => {
              try {
                const parsed = JSON.parse(ts.jsonInput);
                ts.jsonOutput = JSON.stringify(parsed);
                ts.jsonError = '';
              } catch (err) {
                ts.jsonError = `Geçersiz JSON: ${err.message}`;
              }
              jsonResult.style.color = ts.jsonError ? 'var(--danger)' : 'var(--text-secondary)';
              jsonResult.textContent = ts.jsonError || ts.jsonOutput;
            },
          }),
        ),
        jsonResult,
      ),
    );

    // Tool 2: Color Picker & WCAG Contrast Checker
    const previewBox = el('div', {
      style: {
        padding: '12px',
        borderRadius: '9px',
        background: ts.bgColor,
        color: ts.fgColor,
        border: '1px solid var(--border)',
        marginBottom: '10px',
        fontSize: '13px',
        fontWeight: '600',
        textAlign: 'center',
      },
      text: 'Nova WCAG Kontrast Önizleme',
    });
    const ratioLine = el('div', { className: 'mono tabular', style: { fontSize: '12px', fontWeight: '600' } });

    const updateContrast = () => {
      const ratio = computeContrastRatio(ts.fgColor, ts.bgColor);
      const aa = ratio >= 4.5 ? 'AA Geçti' : 'AA Kaldı';
      const aaa = ratio >= 7 ? 'AAA Geçti' : 'AAA Kaldı';
      previewBox.style.background = ts.bgColor;
      previewBox.style.color = ts.fgColor;
      ratioLine.textContent = `Oran: ${ratio.toFixed(2)}:1 · ${aa} · ${aaa}`;
    };
    updateContrast();

    const fgInput = el('input', {
      type: 'color',
      value: ts.fgColor,
      style: { width: '36px', height: '28px', border: '0', background: 'none', cursor: 'pointer' },
      onInput: (e) => {
        ts.fgColor = e.target.value;
        updateContrast();
      },
    });
    const bgInput = el('input', {
      type: 'color',
      value: ts.bgColor,
      style: { width: '36px', height: '28px', border: '0', background: 'none', cursor: 'pointer' },
      onInput: (e) => {
        ts.bgColor = e.target.value;
        updateContrast();
      },
    });

    body.appendChild(
      el(
        'div',
        { className: 'card', style: { padding: '12px' } },
        el('div', { style: { fontSize: '12px', fontWeight: '600', marginBottom: '8px' }, text: 'Renk Seçici & WCAG Kontrast' }),
        previewBox,
        el(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '12px' } },
          el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, 'Metin', fgInput),
          el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, 'Arka Plan', bgInput),
        ),
        ratioLine,
      ),
    );
  }

  dom.sidePanel.replaceChildren(header, body);
}

/* ============================================================================
 * COMMAND PALETTE (Ctrl+K / Cmd+K)
 * ============================================================================ */
function openCommandPalette() {
  closeAllPopovers();
  session.commandOpen = true;
  renderCommandPalette();
  const input = dom.cmdDialog.querySelector('input');
  if (input) input.focus();
}

function closeCommandPalette() {
  session.commandOpen = false;
  dom.cmdOverlay.classList.add('hidden');
}

function renderCommandPalette() {
  dom.cmdOverlay.classList.toggle('hidden', !session.commandOpen);
  if (!session.commandOpen) return;

  const listWrap = el('div', { className: 'cmd-list' });
  const input = el('input', {
    type: 'text',
    className: 'omnibox-input',
    placeholder: 'Komut, sekme, yer imi veya nova:// sayfası arayın...',
  });

  const renderMatches = (query = '') => {
    listWrap.replaceChildren();
    const q = query.trim().toLowerCase();

    const commands = [
      { label: 'Yeni Sekme Aç', icon: 'plus', run: () => ctx.openNewTab('nova://newtab') },
      { label: 'Bölünmüş Ekranı Aç / Kapat', icon: 'columns', run: () => ctx.toggleSplitView() },
      { label: 'Yan Paneli Aç / Kapat', icon: 'panelRight', run: () => ctx.toggleSidePanel() },
      { label: 'Geliştirici Araçları (F12)', icon: 'terminal', run: () => ctx.toggleDevTools() },
      { label: persisted.settings.theme === 'dark' ? 'Açık Temaya Geç' : 'Koyu Temaya Geç', icon: persisted.settings.theme === 'dark' ? 'sun' : 'moon', run: () => ctx.updateSettings({ theme: persisted.settings.theme === 'dark' ? 'light' : 'dark' }) },
      { label: persisted.settings.tabLayout === 'horizontal' ? 'Dikey Sekme Çubuğuna Geç' : 'Yatay Sekme Çubuğuna Geç', icon: 'panelLeft', run: () => ctx.updateSettings({ tabLayout: persisted.settings.tabLayout === 'horizontal' ? 'vertical' : 'horizontal' }) },
      { label: session.incognito ? 'Gizli Moddan Çık' : 'Gizli Moda Geç', icon: 'eyeOff', run: () => ctx.toggleIncognito() },
    ].filter((c) => !q || c.label.toLowerCase().includes(q));

    if (commands.length > 0) {
      listWrap.appendChild(el('div', { className: 'cmd-section-title', text: 'Eylemler' }));
      for (const c of commands) {
        listWrap.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'suggestion-row',
              onClick: () => {
                closeCommandPalette();
                c.run();
              },
            },
            svgIcon(c.icon, 14),
            el('span', { text: c.label }),
          ),
        );
      }
    }

    const matchedTabs = persisted.tabs.filter(
      (t) => !q || t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q),
    );
    if (matchedTabs.length > 0) {
      listWrap.appendChild(el('div', { className: 'cmd-section-title', text: 'Açık Sekmeler' }));
      for (const t of matchedTabs.slice(0, 6)) {
        listWrap.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'suggestion-row',
              onClick: () => {
                closeCommandPalette();
                ctx.activateTab(t.id);
              },
            },
            svgIcon('globe', 14),
            el('span', { className: 'truncate', text: t.title }),
            el('span', { className: 'suggestion-url', text: extractHostname(t.url) }),
          ),
        );
      }
    }

    const matchedRoutes = INTERNAL_ROUTES.filter(
      (r) => !q || r.title.toLowerCase().includes(q) || r.url.includes(q),
    );
    if (matchedRoutes.length > 0) {
      listWrap.appendChild(el('div', { className: 'cmd-section-title', text: 'Nova Dahili Sayfaları' }));
      for (const r of matchedRoutes) {
        listWrap.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'suggestion-row',
              onClick: () => {
                closeCommandPalette();
                ctx.navigateTab(persisted.activeTabId, r.url);
              },
            },
            svgIcon('command', 14),
            el('span', { text: r.title }),
            el('span', { className: 'suggestion-url', text: r.url }),
          ),
        );
      }
    }
  };

  input.addEventListener('input', () => renderMatches(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCommandPalette();
    if (e.key === 'Enter' && input.value.trim()) {
      const first = listWrap.querySelector('button.suggestion-row');
      if (first) {
        first.click();
      } else {
        const q = input.value.trim();
        closeCommandPalette();
        ctx.navigateOmnibox(q);
      }
    }
  });

  renderMatches('');

  dom.cmdDialog.replaceChildren(
    el(
      'div',
      { className: 'cmd-input-row' },
      svgIcon('search', 16),
      input,
      el('span', { className: 'mono', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: 'ESC' }),
    ),
    listWrap,
  );
}

/* ============================================================================
 * MASTER RENDER & BOOTSTRAP
 * ============================================================================ */
function renderAll({ forceViewport = false } = {}) {
  applyThemeAndFlags();
  renderTabStrips();
  renderToolbar();
  renderPopovers();
  renderViewports(forceViewport);
  renderDevTools();
  renderSidePanel();
}

function wireStaticChromeEvents() {
  // Mount static SVG icons into index.html buttons
  dom.btnBack.replaceChildren(svgIcon('arrowLeft', 16));
  dom.btnForward.replaceChildren(svgIcon('arrowRight', 16));
  dom.btnReload.replaceChildren(svgIcon('rotateCw', 15));
  dom.btnHome.replaceChildren(svgIcon('home', 15));
  dom.btnCmd.replaceChildren(svgIcon('command', 15));
  dom.btnSplit.replaceChildren(svgIcon('columns', 15));
  dom.btnSidepanel.replaceChildren(svgIcon('panelRight', 15));
  dom.btnDevtools.replaceChildren(svgIcon('terminal', 15));
  dom.btnMenu.replaceChildren(svgIcon('moreVertical', 16));

  dom.btnBack.addEventListener('click', () => ctx.goBack());
  dom.btnForward.addEventListener('click', () => ctx.goForward());
  dom.btnReload.addEventListener('click', () => ctx.reloadTab());
  dom.btnHome.addEventListener('click', () => ctx.navigateTab(persisted.activeTabId, 'nova://newtab'));

  dom.btnShield.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !session.shieldMenuOpen;
    closeAllPopovers();
    session.shieldMenuOpen = next;
    renderPopovers();
  });

  dom.btnCmd.addEventListener('click', () => openCommandPalette());
  dom.btnSplit.addEventListener('click', () => ctx.toggleSplitView());
  dom.btnSidepanel.addEventListener('click', () => ctx.toggleSidePanel());
  dom.btnDevtools.addEventListener('click', () => ctx.toggleDevTools());

  dom.btnMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !session.browserMenuOpen;
    closeAllPopovers();
    session.browserMenuOpen = next;
    renderPopovers();
  });

  // Omnibox Events
  dom.omniboxForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = dom.omniboxInput.value;
    dom.omniboxInput.blur();
    ctx.navigateOmnibox(val);
  });

  dom.omniboxInput.addEventListener('focus', () => {
    session.omniboxFocused = true;
    session.omniboxQuery = dom.omniboxInput.value;
    dom.omniboxForm.classList.add('focused');
    dom.omniboxInput.select();
    renderOmniboxDropdown();
    renderToolbar();
  });

  dom.omniboxInput.addEventListener('input', () => {
    session.omniboxQuery = dom.omniboxInput.value;
    renderOmniboxDropdown();
    renderToolbar();
  });

  dom.omniboxInput.addEventListener('blur', () => {
    setTimeout(() => {
      session.omniboxFocused = false;
      dom.omniboxForm.classList.remove('focused');
      renderOmniboxDropdown();
      renderToolbar();
    }, 120);
  });

  // Backdrop & Modal click-away
  dom.popoverBackdrop.addEventListener('click', () => closeAllPopovers());
  dom.cmdOverlay.addEventListener('click', (e) => {
    if (e.target === dom.cmdOverlay) closeCommandPalette();
  });

  // Global Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (session.commandOpen) closeCommandPalette();
      else openCommandPalette();
    } else if (mod && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      dom.omniboxInput.focus();
      dom.omniboxInput.select();
    } else if (mod && e.shiftKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      ctx.reopenClosedTab();
    } else if (e.key === 'F12') {
      e.preventDefault();
      ctx.toggleDevTools();
    } else if (e.key === 'Escape') {
      if (session.commandOpen) closeCommandPalette();
      else closeAllPopovers();
    }
  });

  // Live Clock updater for New Tab pages (no DOM rebuild)
  setInterval(() => {
    const timeNodes = document.querySelectorAll('[data-nova-clock-time]');
    const dateNodes = document.querySelectorAll('[data-nova-clock-date]');
    if (timeNodes.length === 0 && dateNodes.length === 0) return;
    const now = new Date();
    const tStr = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const dStr = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    timeNodes.forEach((n) => { n.textContent = tStr; });
    dateNodes.forEach((n) => { n.textContent = dStr; });
  }, 10000);
}

// Initialize Nova Browser
wireStaticChromeEvents();
renderAll({ forceViewport: true });
