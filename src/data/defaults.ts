import {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  ExtensionItem,
  HistoryEntry,
  NovaFlag,
  ReadingListItem,
  SearchEngineId,
  ShieldSettings,
  SpeedDialItem,
  TabGroup,
  Workspace,
} from '../types/browser';

export interface WallpaperOption {
  id: string;
  name: string;
  url: string | null;
  caption: string;
}

export const NOVA_WALLPAPERS: WallpaperOption[] = [
  {
    id: 'nordic',
    name: 'Kuzey Fiyordu',
    url: '/src/assets/images/nova_wallpaper_nordic_1797090445881.jpg',
    caption: 'Sisli fiyort gölü ve bazalt kayalıklar',
  },
  {
    id: 'orbital',
    name: 'Yörünge Ufku',
    url: '/src/assets/images/nova_wallpaper_orbital_1797090445944.jpg',
    caption: 'Alçak yörüngeden alacakaranlık atmosfer yayı',
  },
  {
    id: 'architecture',
    name: 'Brütalist Galeri',
    url: '/src/assets/images/nova_wallpaper_architecture_1797090445148.jpg',
    caption: 'Doğal gün ışığı alan beton kemerli mimari',
  },
  {
    id: 'minimal',
    name: 'Sade Tuval',
    url: null,
    caption: 'Dikkati dağıtmayan düz tema yüzeyi',
  },
];

export const SEARCH_ENGINES: { id: SearchEngineId; name: string; domain: string; description: string }[] = [
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo + Vikipedi',
    domain: 'duckduckgo.com',
    description: 'İzleyici barındırmayan birleşik web ve ansiklopedi araması',
  },
  {
    id: 'wikipedia',
    name: 'Vikipedi Türkçe',
    domain: 'tr.wikipedia.org',
    description: 'Doğrudan özgür ansiklopedi maddeleri içinde arama',
  },
  {
    id: 'google',
    name: 'Google Web Araması',
    domain: 'google.com',
    description: 'Nova birleşik arama sonuçları ve harici Google bağlantısı',
  },
  {
    id: 'github',
    name: 'GitHub Kod & Depo',
    domain: 'github.com',
    description: 'Açık kaynak depolar ve teknik dokümantasyon odaklı arama',
  },
];

export const DEFAULT_WORKSPACES: Workspace[] = [
  { id: 'ws-general', name: 'Genel', accent: 'blue' },
  { id: 'ws-dev', name: 'Geliştirme', accent: 'emerald' },
  { id: 'ws-research', name: 'Araştırma', accent: 'amber' },
];

export const DEFAULT_TAB_GROUPS: TabGroup[] = [
  {
    id: 'grp-docs',
    workspaceId: 'ws-dev',
    title: 'Dokümantasyon',
    color: 'blue',
    collapsed: false,
  },
];

export const DEFAULT_SPEED_DIALS: SpeedDialItem[] = [
  { id: 'sd-1', title: 'Vikipedi', url: 'https://tr.wikipedia.org/wiki/Anasayfa', domain: 'tr.wikipedia.org' },
  { id: 'sd-2', title: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/', domain: 'developer.mozilla.org' },
  { id: 'sd-3', title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/', domain: 'openstreetmap.org' },
  { id: 'sd-4', title: 'Chromium Projesi', url: 'https://www.chromium.org/Home/', domain: 'chromium.org' },
  { id: 'sd-5', title: 'Internet Archive', url: 'https://archive.org/', domain: 'archive.org' },
  { id: 'sd-6', title: 'Example Domain', url: 'https://example.com/', domain: 'example.com' },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-1',
    title: 'Vikipedi Türkçe',
    url: 'https://tr.wikipedia.org/wiki/Anasayfa',
    folder: 'Yer İmleri Çubuğu',
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: 'bm-2',
    title: 'Chromium Mimari',
    url: 'https://www.chromium.org/developers/design-documents/',
    folder: 'Yer İmleri Çubuğu',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'bm-3',
    title: 'MDN Web API Referansı',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API',
    folder: 'Yer İmleri Çubuğu',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'bm-4',
    title: 'Example Domain',
    url: 'https://example.com/',
    folder: 'Yer İmleri Çubuğu',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'bm-5',
    title: 'W3C Web Standartları',
    url: 'https://www.w3.org/standards/',
    folder: 'Geliştirme',
    createdAt: Date.now() - 3600000 * 12,
  },
  {
    id: 'bm-6',
    title: 'Nova Deneysel Özellikler',
    url: 'nova://flags',
    folder: 'Geliştirme',
    createdAt: Date.now() - 3600000 * 5,
  },
];

export const DEFAULT_HISTORY: HistoryEntry[] = [
  {
    id: 'hist-1',
    title: 'Chromium Tasarım Belgeleri',
    url: 'https://www.chromium.org/developers/design-documents/',
    visitedAt: Date.now() - 1000 * 60 * 18,
  },
  {
    id: 'hist-2',
    title: 'Vikipedi — Özgür Ansiklopedi',
    url: 'https://tr.wikipedia.org/wiki/Anasayfa',
    visitedAt: Date.now() - 1000 * 60 * 55,
  },
  {
    id: 'hist-3',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/',
    visitedAt: Date.now() - 1000 * 60 * 140,
  },
];

export const DEFAULT_DOWNLOADS: DownloadItem[] = [
  {
    id: 'dl-1',
    filename: 'nova-chromium-build-notlari.txt',
    url: 'nova://about',
    sizeBytes: 18432,
    status: 'completed',
    createdAt: Date.now() - 1000 * 60 * 42,
  },
];

export const DEFAULT_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'ext-json',
    name: 'JSON Biçimlendirici',
    description: 'Ham JSON verilerini sözdizimi doğrulamasıyla okunaklı biçime dönüştürür.',
    version: '2.4.1',
    author: 'Nova Web Araçları',
    enabled: true,
    pinned: true,
    permissions: ['Aktif sekme içeriğini okuma', 'Pano kopyalama'],
    toolId: 'json_formatter',
  },
  {
    id: 'ext-color',
    name: 'Renk Seçici ve Kontrast Ölçer',
    description: 'HEX, RGB ve WCAG kontrast oranlarını yan panelde anında hesaplar.',
    version: '1.8.0',
    author: 'Nova Tasarım Ekibi',
    enabled: true,
    pinned: true,
    permissions: ['Arayüz yer paylaşımı'],
    toolId: 'color_picker',
  },
  {
    id: 'ext-dark',
    name: 'Karanlık Okuyucu Filtresi',
    description: 'Okuyucu modundaki uzun makaleler için düşük göz yorgunluğu kontrastı uygular.',
    version: '4.9.3',
    author: 'OpenWeb Collective',
    enabled: true,
    pinned: false,
    permissions: ['Okuyucu görünümü stili'],
    toolId: 'dark_reader',
  },
  {
    id: 'ext-cookie',
    name: 'Depolama ve Çerez Denetçisi',
    description: 'Aktif oturumun yerel depolama anahtarlarını ve güvenlik başlıklarını inceler.',
    version: '1.3.2',
    author: 'Nova Güvenlik',
    enabled: true,
    pinned: false,
    permissions: ['Tarayıcı depolama erişimi'],
    toolId: 'cookie_inspector',
  },
  {
    id: 'ext-calc',
    name: 'Hızlı Birim ve İfade Hesaplayıcı',
    description: 'Yan panelden çıkmadan matematiksel ifadeleri ve piksel/rem dönüşümlerini hesaplar.',
    version: '1.1.0',
    author: 'Nova Web Araçları',
    enabled: false,
    pinned: false,
    permissions: ['Yan panel aracı'],
    toolId: 'quick_calc',
  },
];

export const DEFAULT_FLAGS: NovaFlag[] = [
  {
    id: 'smooth-tab-transitions',
    title: 'Akıcı Sekme Geçişleri',
    description: 'Sekme açma, kapatma ve bölünmüş ekran geçişlerinde GPU hızlandırmalı geçiş eğrilerini etkinleştirir.',
    category: 'Arayüz',
    state: 'enabled',
  },
  {
    id: 'memory-saver-badges',
    title: 'Bellek Tasarrufu Göstergeleri',
    description: 'Uyku moduna alınan sekmelerde bellek tasarrufu simgesini ve kurtarılan RAM bilgisini gösterir.',
    category: 'Performans',
    state: 'enabled',
  },
  {
    id: 'reader-mode-auto-detect',
    title: 'Otomatik Okuyucu Modu Önerisi',
    description: 'Iframe yerleştirmesini engelleyen sitelerde otomatik olarak güvenli okuyucu moduna geçiş yapar.',
    category: 'Web Motoru',
    state: 'enabled',
  },
  {
    id: 'strict-referrer-policy',
    title: 'Sıkı Yönlendiren (Referrer) Politikası',
    description: 'Siteler arası gezinmede tam yol bilgisini gizleyerek yalnızca kök alan adını gönderir.',
    category: 'Güvenlik',
    state: 'default',
  },
  {
    id: 'parallel-downloading',
    title: 'Paralel İndirme Akışları',
    description: 'Büyük dosyaları birden fazla eşzamanlı bağlantı üzerinden indirerek hızı artırır.',
    category: 'Performans',
    state: 'default',
  },
  {
    id: 'compact-toolbar-density',
    title: 'Kompakt Üst Araç Çubuğu',
    description: 'Yüksek çözünürlüklü ekranlarda adres çubuğu ve sekme yüksekliğini daha verimli hale getirir.',
    category: 'Arayüz',
    state: 'default',
  },
];

export const DEFAULT_SETTINGS: BrowserSettings = {
  theme: 'dark',
  tabLayout: 'horizontal',
  showBookmarksBar: true,
  searchEngine: 'duckduckgo',
  wallpaperId: 'nordic',
  memorySaverEnabled: true,
  memorySaverMinutes: 30,
  hardwareAcceleration: true,
  showClockOnNewTab: true,
  compactDensity: false,
  homepageUrl: 'nova://newtab',
};

export const DEFAULT_SHIELD: ShieldSettings = {
  enabled: true,
  blockTrackers: true,
  httpsOnly: true,
  fingerprintProtection: true,
  cookiePolicy: 'block_third_party',
  totalBlocked: 148,
  siteOverrides: {},
};

export const DEFAULT_READING_LIST: ReadingListItem[] = [
  {
    id: 'rl-1',
    title: 'Chromium Çoklu İşlem Mimarisi',
    url: 'https://www.chromium.org/developers/design-documents/multi-process-architecture/',
    read: false,
    addedAt: Date.now() - 3600000 * 6,
  },
  {
    id: 'rl-2',
    title: 'HTTP Güvenlik Başlıkları Rehberi',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP',
    read: false,
    addedAt: Date.now() - 3600000 * 20,
  },
];

export const INITIAL_TABS: BrowserTab[] = [
  {
    id: 'tab-welcome',
    workspaceId: 'ws-general',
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
    estimatedMemoryMb: 42,
  },
  {
    id: 'tab-wiki',
    workspaceId: 'ws-general',
    title: 'Vikipedi Türkçe',
    url: 'https://tr.wikipedia.org/wiki/Chromium',
    history: ['https://tr.wikipedia.org/wiki/Chromium'],
    historyIndex: 0,
    isPinned: false,
    isMuted: false,
    isSleeping: false,
    isLoading: false,
    groupId: null,
    renderMode: 'reader',
    zoom: 100,
    lastActiveAt: Date.now() - 60000,
    estimatedMemoryMb: 78,
  },
  {
    id: 'tab-dev-docs',
    workspaceId: 'ws-dev',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/',
    history: ['https://developer.mozilla.org/en-US/'],
    historyIndex: 0,
    isPinned: false,
    isMuted: false,
    isSleeping: false,
    isLoading: false,
    groupId: 'grp-docs',
    renderMode: 'reader',
    zoom: 100,
    lastActiveAt: Date.now() - 120000,
    estimatedMemoryMb: 64,
  },
  {
    id: 'tab-research-1',
    workspaceId: 'ws-research',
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
    lastActiveAt: Date.now() - 180000,
    estimatedMemoryMb: 38,
  },
];

export const INTERNAL_ROUTES: { url: string; title: string; description: string }[] = [
  { url: 'nova://newtab', title: 'Yeni Sekme', description: 'Başlangıç ekranı ve hızlı erişim' },
  { url: 'nova://settings', title: 'Ayarlar', description: 'Görünüm, arama motoru, gizlilik ve performans' },
  { url: 'nova://history', title: 'Geçmiş', description: 'Ziyaret edilen sayfalar ve arama geçmişi' },
  { url: 'nova://bookmarks', title: 'Yer İmleri', description: 'Klasörler ve kayıtlı web adresleri' },
  { url: 'nova://extensions', title: 'Eklentiler', description: 'Yüklü Chromium eklentileri ve araçları' },
  { url: 'nova://flags', title: 'Deneysel Özellikler', description: 'Gelişmiş tarayıcı bayrakları ve test ayarları' },
  { url: 'nova://downloads', title: 'İndirilenler', description: 'Kaydedilen dosyalar ve dışa aktarımlar' },
  { url: 'nova://taskmanager', title: 'Görev Yöneticisi', description: 'Sekme ve eklenti bellek kullanımı' },
  { url: 'nova://about', title: 'Nova Hakkında', description: 'Chromium çekirdek bilgileri ve kısayollar' },
];

export function isInternalUrl(url: string): boolean {
  return url.trim().toLowerCase().startsWith('nova://');
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getDomainFromUrl(url: string): string {
  if (isInternalUrl(url)) return 'nova';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getTitleForInternalUrl(url: string): string {
  const lower = url.toLowerCase();
  if (lower.startsWith('nova://search')) {
    try {
      const parsed = new URL(url.replace(/^nova:\/\//i, 'https://nova.local/'));
      const q = parsed.searchParams.get('q');
      return q ? `${q} — Nova Arama` : 'Nova Arama';
    } catch {
      return 'Nova Arama';
    }
  }
  const found = INTERNAL_ROUTES.find((r) => r.url === lower.split('?')[0]);
  return found ? found.title : 'Nova Sayfası';
}

export function normalizeInputToUrl(rawInput: string, httpsOnly = true): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return 'nova://newtab';

  // Block dangerous schemes explicitly
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return `nova://search?q=${encodeURIComponent(trimmed)}`;
  }

  if (trimmed.toLowerCase().startsWith('nova://')) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (httpsOnly && parsed.protocol === 'http:') {
        parsed.protocol = 'https:';
      }
      return parsed.toString();
    } catch {
      return `nova://search?q=${encodeURIComponent(trimmed)}`;
    }
  }

  // Domain-like pattern (no spaces, has dot with TLD)
  const domainPattern = /^([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/;
  if (!trimmed.includes(' ') && domainPattern.test(trimmed)) {
    return `${httpsOnly ? 'https' : 'http'}://${trimmed}`;
  }

  return `nova://search?q=${encodeURIComponent(trimmed)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Az önce';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} sa önce`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} gün önce`;
}
