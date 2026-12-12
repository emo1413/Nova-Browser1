export type SearchEngineId = 'duckduckgo' | 'wikipedia' | 'google' | 'github';

export type TabLayoutMode = 'horizontal' | 'vertical';

export type RenderMode = 'live' | 'reader';

export type CookiePolicy = 'allow_all' | 'block_third_party' | 'block_all';

export type FlagState = 'default' | 'enabled' | 'disabled';

export type SidePanelTab = 'reading_list' | 'notes' | 'bookmarks' | 'extensions_tools';

export interface Workspace {
  id: string;
  name: string;
  accent: 'blue' | 'emerald' | 'amber' | 'slate';
}

export interface TabGroup {
  id: string;
  workspaceId: string;
  title: string;
  color: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  collapsed: boolean;
}

export interface BrowserTab {
  id: string;
  workspaceId: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
  isPinned: boolean;
  isMuted: boolean;
  isSleeping: boolean;
  isLoading: boolean;
  groupId: string | null;
  renderMode: RenderMode;
  zoom: number;
  lastActiveAt: number;
  estimatedMemoryMb: number;
  faviconText?: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface SpeedDialItem {
  id: string;
  title: string;
  url: string;
  domain: string;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  sizeBytes: number;
  status: 'completed' | 'in_progress' | 'cancelled';
  createdAt: number;
}

export interface ExtensionItem {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  enabled: boolean;
  pinned: boolean;
  permissions: string[];
  toolId?: 'json_formatter' | 'color_picker' | 'dark_reader' | 'cookie_inspector' | 'quick_calc';
}

export interface NovaFlag {
  id: string;
  title: string;
  description: string;
  category: 'Arayüz' | 'Performans' | 'Güvenlik' | 'Web Motoru';
  state: FlagState;
}

export interface ShieldSettings {
  enabled: boolean;
  blockTrackers: boolean;
  httpsOnly: boolean;
  fingerprintProtection: boolean;
  cookiePolicy: CookiePolicy;
  totalBlocked: number;
  siteOverrides: Record<string, boolean>;
}

export interface ReadingListItem {
  id: string;
  title: string;
  url: string;
  read: boolean;
  addedAt: number;
}

export interface PageNote {
  id: string;
  domain: string;
  url: string;
  content: string;
  updatedAt: number;
}

export interface NetworkLogEntry {
  id: string;
  method: string;
  url: string;
  status: number;
  type: string;
  bytes: number;
  durationMs: number;
  timestamp: number;
}

export interface ConsoleLogEntry {
  id: string;
  level: 'info' | 'warn' | 'error' | 'result';
  message: string;
  timestamp: number;
}

export interface FetchedPageData {
  title: string;
  description: string;
  ogImage?: string;
  finalUrl: string;
  hostname: string;
  protocol: string;
  headings: { level: number; text: string }[];
  paragraphs: string[];
  links: { text: string; url: string }[];
  metaTags: { name: string; content: string }[];
  detectedTrackers: string[];
  frameAllowed: boolean;
  headers: Record<string, string>;
  status: number;
  statusText: string;
  bytes: number;
  durationMs: number;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  domain: string;
  source: string;
}

export interface BrowserSettings {
  theme: 'dark' | 'light';
  tabLayout: TabLayoutMode;
  showBookmarksBar: boolean;
  searchEngine: SearchEngineId;
  wallpaperId: string;
  memorySaverEnabled: boolean;
  memorySaverMinutes: number;
  hardwareAcceleration: boolean;
  showClockOnNewTab: boolean;
  compactDensity: boolean;
  homepageUrl: string;
}
