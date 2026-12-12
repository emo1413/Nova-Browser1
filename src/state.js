// Nova Browser State, Defaults, Persistence & Safe URL Utilities (Pure JS)

export const STORAGE_KEY = 'nova_browser_vanilla_v1';

export const WALLPAPERS = [
  {
    id: 'nordic',
    name: 'Kuzey Fiyordu',
    url: '/src/assets/images/nova_wallpaper_nordic_1797090445881.jpg',
  },
  {
    id: 'architecture',
    name: 'Brütalist Galeri',
    url: '/src/assets/images/nova_wallpaper_architecture_1797090445148.jpg',
  },
  {
    id: 'orbital',
    name: 'Yörünge Ufku',
    url: '/src/assets/images/nova_wallpaper_orbital_1797090445944.jpg',
  },
  {
    id: 'minimal',
    name: 'Sade Tuval',
    url: '',
  },
];

export const INTERNAL_ROUTES = [
  { url: 'nova://newtab', title: 'Yeni Sekme', desc: 'Hızlı erişim ve arama ekranı' },
  { url: 'nova://settings', title: 'Ayarlar', desc: 'Görünüm, gizlilik ve performans ayarları' },
  { url: 'nova://history', title: 'Geçmiş', desc: 'Ziyaret edilen sayfalar' },
  { url: 'nova://bookmarks', title: 'Yer İmleri', desc: 'Kaydedilmiş bağlantıları düzenleyin' },
  { url: 'nova://extensions', title: 'Uzantılar', desc: 'Manifest V3 eklenti yöneticisi' },
  { url: 'nova://flags', title: 'Deneysel Özellikler', desc: 'Chromium / Nova çekirdek bayrakları' },
  { url: 'nova://downloads', title: 'İndirilenler', desc: 'İndirilen dosyalar ve dışa aktarımlar' },
  { url: 'nova://taskmanager', title: 'Görev Yöneticisi', desc: 'Sekme bellek kullanımı ve uyutma kontrolü' },
  { url: 'nova://about', title: 'Nova Hakkında', desc: 'Sürüm, motor bilgisi ve geliştirici' },
];

export const GROUP_COLORS = [
  { id: 'blue', label: 'Mavi' },
  { id: 'emerald', label: 'Zümrüt' },
  { id: 'amber', label: 'Kehribar' },
  { id: 'rose', label: 'Gül' },
  { id: 'slate', label: 'Kurşuni' },
];

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isInternalUrl(url) {
  return typeof url === 'string' && url.trim().toLowerCase().startsWith('nova://');
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractHostname(url) {
  if (!url) return '';
  if (isInternalUrl(url)) {
    const path = url.slice('nova://'.length).split('?')[0];
    return `nova://${path || 'newtab'}`;
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getInternalTitle(url) {
  const lower = (url || '').toLowerCase();
  if (lower.startsWith('nova://search')) {
    try {
      const qIndex = url.indexOf('?');
      if (qIndex >= 0) {
        const params = new URLSearchParams(url.slice(qIndex + 1));
        const q = params.get('q');
        if (q) return `${q} — Nova Arama`;
      }
    } catch {
      // ignore
    }
    return 'Nova Arama';
  }
  const route = INTERNAL_ROUTES.find((r) => lower === r.url || lower.startsWith(`${r.url}?`));
  return route ? route.title : 'Nova';
}

export function resolveOmniboxInput(raw, defaultEngine = 'nova') {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'nova://newtab';
  if (trimmed.toLowerCase().startsWith('nova://')) return trimmed;

  // Check if explicit http/https
  if (/^https?:\/\//i.test(trimmed)) {
    return isSafeHttpUrl(trimmed) ? trimmed : `nova://search?q=${encodeURIComponent(trimmed)}`;
  }

  // Block dangerous schemes (javascript:, data:, vbscript:, file:) -> treat as search query
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return `nova://search?q=${encodeURIComponent(trimmed)}`;
  }

  // Domain-like check (no spaces, valid dot TLD)
  const looksLikeDomain =
    !/\s/.test(trimmed) &&
    /^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(:\d+)?(\/.*)?$/.test(trimmed);

  if (looksLikeDomain) {
    return `https://${trimmed}`;
  }

  if (defaultEngine === 'wikipedia') {
    return `nova://search?q=${encodeURIComponent(trimmed)}&engine=wikipedia`;
  }
  if (defaultEngine === 'duckduckgo') {
    return `nova://search?q=${encodeURIComponent(trimmed)}&engine=duckduckgo`;
  }
  return `nova://search?q=${encodeURIComponent(trimmed)}`;
}

export function normalizeShortcutUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase().startsWith('nova://')) return trimmed;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(candidate) ? candidate : null;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTimeAgo(ts) {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Az önce';
  if (diff < 3600) return `${Math.floor(diff / 60)} dk önce`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} sa önce`;
  return new Date(ts).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

export function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return blob.size;
}

export function createTab({
  url = 'nova://newtab',
  title = '',
  workspaceId = 'ws_general',
  pinned = false,
  groupId = null,
  viewMode = 'live',
} = {}) {
  const resolvedTitle =
    title || (isInternalUrl(url) ? getInternalTitle(url) : extractHostname(url) || 'Yeni Sekme');
  return {
    id: uid('tab'),
    workspaceId,
    url,
    title: resolvedTitle,
    history: [url],
    historyIndex: 0,
    pinned,
    muted: false,
    sleeping: false,
    groupId,
    viewMode,
    zoom: 100,
    memoryMB: isInternalUrl(url) ? 38 : Math.floor(68 + Math.random() * 72),
    lastActiveAt: Date.now(),
  };
}

export function getDefaultPersistedState() {
  const t1 = createTab({
    url: 'nova://newtab',
    title: 'Yeni Sekme',
    workspaceId: 'ws_general',
  });
  const t2 = createTab({
    url: 'https://tr.wikipedia.org/wiki/Chromium',
    title: 'Chromium — Vikipedi',
    workspaceId: 'ws_general',
    viewMode: 'reader',
    groupId: 'grp_research',
  });
  const t3 = createTab({
    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    title: 'JavaScript — MDN',
    workspaceId: 'ws_dev',
    viewMode: 'reader',
  });

  return {
    workspaces: [
      { id: 'ws_general', name: 'Genel' },
      { id: 'ws_dev', name: 'Geliştirme' },
      { id: 'ws_research', name: 'Araştırma' },
    ],
    activeWorkspaceId: 'ws_general',
    tabs: [t1, t2, t3],
    tabGroups: [
      { id: 'grp_research', name: 'Araştırma', color: 'blue' },
      { id: 'grp_work', name: 'Proje', color: 'emerald' },
    ],
    activeTabId: t1.id,
    bookmarks: [
      {
        id: 'bm_1',
        title: 'Vikipedi Türkçe',
        url: 'https://tr.wikipedia.org/wiki/Anasayfa',
        folder: 'Genel',
        createdAt: Date.now() - 86400000 * 5,
      },
      {
        id: 'bm_2',
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/',
        folder: 'Geliştirme',
        createdAt: Date.now() - 86400000 * 4,
      },
      {
        id: 'bm_3',
        title: 'Chromium Blog',
        url: 'https://blog.chromium.org/',
        folder: 'Geliştirme',
        createdAt: Date.now() - 86400000 * 3,
      },
      {
        id: 'bm_4',
        title: 'Hacker News',
        url: 'https://news.ycombinator.com/',
        folder: 'Okuma',
        createdAt: Date.now() - 86400000 * 2,
      },
      {
        id: 'bm_5',
        title: 'Example.com',
        url: 'https://example.com',
        folder: 'Genel',
        createdAt: Date.now() - 86400000,
      },
    ],
    speedDials: [
      { id: 'sd_1', title: 'Vikipedi', url: 'https://tr.wikipedia.org/wiki/Anasayfa' },
      { id: 'sd_2', title: 'MDN Docs', url: 'https://developer.mozilla.org/en-US/' },
      { id: 'sd_3', title: 'Chromium', url: 'https://tr.wikipedia.org/wiki/Chromium' },
      { id: 'sd_4', title: 'Hacker News', url: 'https://news.ycombinator.com/' },
      { id: 'sd_5', title: 'Example', url: 'https://example.com' },
      { id: 'sd_6', title: 'Ayarlar', url: 'nova://settings' },
    ],
    history: [
      {
        id: 'hist_1',
        title: 'Chromium — Vikipedi',
        url: 'https://tr.wikipedia.org/wiki/Chromium',
        visitedAt: Date.now() - 1000 * 60 * 18,
      },
      {
        id: 'hist_2',
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/',
        visitedAt: Date.now() - 1000 * 60 * 54,
      },
    ],
    downloads: [
      {
        id: 'dl_1',
        filename: 'nova-sistem-raporu.txt',
        sourceUrl: 'nova://about',
        sizeBytes: 2480,
        status: 'Tamamlandı',
        createdAt: Date.now() - 1000 * 60 * 90,
      },
    ],
    extensions: [
      {
        id: 'ext_shield',
        name: 'Nova İzleyici Kalkanı',
        version: '3.2.0',
        description: 'Üçüncü taraf reklam ve telemetri betiklerini çekirdek seviyesinde engeller.',
        enabled: true,
        pinned: true,
        action: 'shield',
        permissions: ['declarativeNetRequest', 'storage'],
      },
      {
        id: 'ext_json',
        name: 'JSON Biçimlendirici',
        version: '1.8.4',
        description: 'Ham JSON verilerini yan panelde doğrular ve düzenli biçimde görüntüler.',
        enabled: true,
        pinned: true,
        action: 'tools',
        permissions: ['sidePanel'],
      },
      {
        id: 'ext_color',
        name: 'Renk & WCAG Kontrast',
        version: '2.1.0',
        description: 'Web arayüzleri için renk seçici ve AA/AAA erişilebilirlik kontrast denetleyicisi.',
        enabled: true,
        pinned: false,
        action: 'tools',
        permissions: ['sidePanel'],
      },
      {
        id: 'ext_notes',
        name: 'Sayfa Notları',
        version: '1.4.2',
        description: 'Ziyaret ettiğiniz her alan adı için kalıcı yerel notlar tutmanızı sağlar.',
        enabled: true,
        pinned: true,
        action: 'notes',
        permissions: ['storage', 'activeTab'],
      },
    ],
    flags: [
      {
        id: 'compact-toolbar-density',
        name: 'Kompakt Araç Çubuğu Yoğunluğu',
        description: 'Sekme ve adres çubuğu yüksekliğini daraltarak içerik alanını genişletir.',
        value: 'default',
      },
      {
        id: 'gpu-rasterization',
        name: 'GPU Rasterleştirme ve Skia Hızlandırma',
        description: 'Sayfa bileşenlerinin donanım ivmeli katmanlarda işlenmesini önceliklendirir.',
        value: 'enabled',
      },
      {
        id: 'strict-https-upgrades',
        name: 'Katı HTTPS Yükseltmesi',
        description: 'Tüm düz HTTP adreslerini otomatik olarak güvenli HTTPS bağlantısına yönlendirir.',
        value: 'enabled',
      },
      {
        id: 'auto-tab-discarding',
        name: 'Akıllı Sekme Uyutma',
        description: 'Arka planda uzun süre kullanılmayan sekmelerin bellek ayak izini düşürür.',
        value: 'default',
      },
      {
        id: 'parallel-downloading',
        name: 'Paralel İndirme Motoru',
        description: 'Büyük dosya indirmelerini eşzamanlı parçalara bölerek hızlandırır.',
        value: 'enabled',
      },
    ],
    settings: {
      theme: 'dark',
      tabLayout: 'horizontal',
      showBookmarksBar: true,
      showNewTabClock: true,
      wallpaperId: 'nordic',
      searchEngine: 'nova',
      memorySaver: true,
      hardwareAcceleration: true,
      readerFontSize: 17,
    },
    shield: {
      enabled: true,
      blockTrackers: true,
      httpsOnly: true,
      blockFingerprinting: true,
      totalBlocked: 142,
      pausedHosts: [],
    },
    readingList: [
      {
        id: 'rl_1',
        title: 'Chromium — Vikipedi',
        url: 'https://tr.wikipedia.org/wiki/Chromium',
        addedAt: Date.now() - 1000 * 60 * 120,
        read: false,
      },
    ],
    notes: {
      'tr.wikipedia.org': 'Chromium açık kaynak tarayıcı mimarisi ve Blink motoru notları.',
    },
  };
}

export function loadPersistedState() {
  const defaults = getDefaultPersistedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const merged = {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      shield: { ...defaults.shield, ...(parsed.shield || {}) },
      notes: { ...defaults.notes, ...(parsed.notes || {}) },
    };

    if (!Array.isArray(merged.workspaces) || merged.workspaces.length === 0) {
      merged.workspaces = defaults.workspaces;
    }
    if (!Array.isArray(merged.tabs) || merged.tabs.length === 0) {
      merged.tabs = defaults.tabs;
    }
    if (!merged.tabs.some((t) => t.id === merged.activeTabId)) {
      merged.activeTabId = merged.tabs[0].id;
    }
    return merged;
  } catch {
    return defaults;
  }
}

export function savePersistedState(persisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // quota or private storage error ignored safely
  }
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (#rrggbb).
 */
export function computeContrastRatio(hexA, hexB) {
  const toRgb = (hex) => {
    const clean = (hex || '#000000').replace('#', '');
    if (clean.length !== 6) return [0, 0, 0];
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  };
  const lum = (hex) => {
    const [r, g, b] = toRgb(hex).map((c) =>
      c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
