import { useEffect, useState } from 'react';
import {
  BookOpen,
  Globe,
  Moon,
  AlertCircle,
  BookmarkPlus,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { BrowserTab, FetchedPageData } from '../types/browser';
import { formatBytes, isInternalUrl, isSafeHttpUrl } from '../data/defaults';
import { InternalPages, InternalPagesProps } from './InternalPages';

interface WebViewportProps {
  tab: BrowserTab;
  reloadNonce: number;
  pageCache: Record<string, FetchedPageData>;
  autoReaderFlag: boolean;
  darkReaderEnabled: boolean;
  internalProps: Omit<InternalPagesProps, 'url'>;
  onWakeTab: (tabId: string) => void;
  onSetTabTitle: (tabId: string, title: string) => void;
  onSetTabLoading: (tabId: string, loading: boolean) => void;
  onSetRenderMode: (tabId: string, mode: 'live' | 'reader') => void;
  onPageDataFetched: (url: string, data: FetchedPageData) => void;
  onAddToReadingList: (title: string, url: string) => void;
  onSaveReaderSnapshot: (title: string, url: string, content: string) => void;
  onNavigateInTab: (tabId: string, url: string) => void;
  onLogNetwork: (entry: {
    method: string;
    url: string;
    status: number;
    type: string;
    bytes: number;
    durationMs: number;
  }) => void;
}

export function WebViewport({
  tab,
  reloadNonce,
  pageCache,
  autoReaderFlag,
  darkReaderEnabled,
  internalProps,
  onWakeTab,
  onSetTabTitle,
  onSetTabLoading,
  onSetRenderMode,
  onPageDataFetched,
  onAddToReadingList,
  onSaveReaderSnapshot,
  onNavigateInTab,
  onLogNetwork,
}: WebViewportProps) {
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [readerFontSize, setReaderFontSize] = useState<number>(16);

  const isInternal = isInternalUrl(tab.url);
  const safeExternal = !isInternal && isSafeHttpUrl(tab.url);
  const cachedPage = pageCache[tab.url];

  useEffect(() => {
    if (tab.isSleeping || !safeExternal) return;

    let cancelled = false;
    setFetching(true);
    setFetchError(null);
    onSetTabLoading(tab.id, true);

    const endpoint = `/api/fetch-page?url=${encodeURIComponent(tab.url)}`;
    fetch(endpoint)
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        onLogNetwork({
          method: 'GET',
          url: tab.url,
          status: data.status || res.status,
          type: data.headers?.['content-type']?.split(';')[0] || 'text/html',
          bytes: data.bytes || 0,
          durationMs: data.durationMs || 0,
        });

        if (!res.ok) {
          setFetchError(data.error || 'Sayfa yüklenemedi.');
          return;
        }

        const pageData = data as FetchedPageData;
        onPageDataFetched(tab.url, pageData);
        if (pageData.title) {
          onSetTabTitle(tab.id, pageData.title);
        }
        if (autoReaderFlag && !pageData.frameAllowed && tab.renderMode === 'live') {
          onSetRenderMode(tab.id, 'reader');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchError('Ağ bağlantısı veya uzak sunucu yanıt vermedi.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setFetching(false);
          onSetTabLoading(tab.id, false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tab.url, tab.isSleeping, reloadNonce]);

  if (tab.isSleeping) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0d1117] px-6 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center mb-4">
          <Moon className="w-5 h-5 text-slate-500 dark:text-slate-300" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Sekme Bellek Tasarrufunda
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md">
          “{tab.title}” sekmesi sistem belleğini korumak için askıya alındı. Devam etmek istediğinizde yeniden etkinleştirebilirsiniz.
        </p>
        <button
          type="button"
          onClick={() => onWakeTab(tab.id)}
          className="mt-5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
        >
          Sekmeyi Uyandır
        </button>
      </div>
    );
  }

  if (isInternal) {
    return (
      <InternalPages
        {...internalProps}
        url={tab.url}
        onNavigate={(nextUrl) => onNavigateInTab(tab.id, nextUrl)}
      />
    );
  }

  if (!safeExternal) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-slate-50 dark:bg-[#0d1117] px-6 text-center">
        <AlertCircle className="w-8 h-8 text-amber-500 mb-3" />
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Desteklenmeyen Adres Protokolü
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md">
          Nova güvenlik politikası yalnızca <span className="font-mono">https://</span>,{' '}
          <span className="font-mono">http://</span> ve <span className="font-mono">nova://</span>{' '}
          adreslerini yükler.
        </p>
      </div>
    );
  }

  const zoomScale = tab.zoom / 100;

  // Reader View (Safe structured content from server fetch)
  if (tab.renderMode === 'reader') {
    return (
      <div
        className={`h-full w-full overflow-y-auto ${
          darkReaderEnabled
            ? 'bg-[#0c1016] text-slate-200'
            : 'bg-white dark:bg-[#0d1117] text-slate-900 dark:text-slate-100'
        }`}
      >
        {/* Subtle reader top bar */}
        <div className="sticky top-0 z-10 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#11161d]/95 backdrop-blur-sm px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="font-medium text-slate-800 dark:text-slate-200">Nova Okuyucu Modu</span>
            {cachedPage && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{cachedPage.hostname}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{cachedPage.durationMs} ms</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setReaderFontSize((s) => Math.max(13, s - 1))}
                className="px-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                A-
              </button>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {readerFontSize}
              </span>
              <button
                type="button"
                onClick={() => setReaderFontSize((s) => Math.min(22, s + 1))}
                className="px-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAddToReadingList(cachedPage?.title || tab.title, tab.url)}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Okuma Listesi
            </button>

            {cachedPage && (
              <button
                type="button"
                onClick={() => {
                  const text = [
                    cachedPage.title,
                    cachedPage.finalUrl,
                    '',
                    cachedPage.description,
                    '',
                    ...cachedPage.paragraphs,
                  ]
                    .filter(Boolean)
                    .join('\n\n');
                  onSaveReaderSnapshot(cachedPage.title, cachedPage.finalUrl, text);
                }}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Kaydet
              </button>
            )}

            <button
              type="button"
              onClick={() => onSetRenderMode(tab.id, 'live')}
              className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              Canlı Web
            </button>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-10">
          {fetching && !cachedPage && (
            <div className="space-y-4 animate-pulse">
              <div className="h-8 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-4 w-full bg-slate-200/80 dark:bg-slate-800/80 rounded" />
              <div className="h-4 w-5/6 bg-slate-200/80 dark:bg-slate-800/80 rounded" />
              <div className="h-4 w-2/3 bg-slate-200/80 dark:bg-slate-800/80 rounded" />
            </div>
          )}

          {fetchError && !cachedPage && (
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22]">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4" />
                Sayfa okunamadı
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{fetchError}</p>
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSetRenderMode(tab.id, 'live')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Canlı Web Çerçevesinde Dene
                </button>
                <a
                  href={tab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  Harici sekmede aç
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {cachedPage && (
            <article style={{ fontSize: `${readerFontSize}px` }}>
              <header className="pb-6 border-b border-slate-200 dark:border-slate-800 mb-8">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 mb-3">
                  <span className="font-mono">{cachedPage.hostname}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">HTTP {cachedPage.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatBytes(cachedPage.bytes)}</span>
                  {cachedPage.detectedTrackers.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {cachedPage.detectedTrackers.length} izleyici filtrelendi
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                  {cachedPage.title}
                </h1>
                {cachedPage.description && (
                  <p className="text-base text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                    {cachedPage.description}
                  </p>
                )}
              </header>

              {cachedPage.headings.length > 0 && (
                <div className="mb-8 p-4 rounded-xl bg-slate-50 dark:bg-[#161b22] border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Sayfa Bölümleri
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {cachedPage.headings.slice(0, 8).map((h, i) => (
                      <li key={i} className={h.level > 1 ? 'pl-3 text-slate-500 dark:text-slate-400' : 'font-medium'}>
                        {h.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-4 leading-relaxed text-slate-800 dark:text-slate-200">
                {cachedPage.paragraphs.length > 0 ? (
                  cachedPage.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Bu sayfa çoğunlukla dinamik istemci kodu içeriyor. Tam etkileşimli görünüm için Canlı Web moduna geçebilir veya harici pencerede açabilirsiniz.
                  </p>
                )}
              </div>

              {cachedPage.links.length > 0 && (
                <section className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800">
                  <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    Sayfa Bağlantıları ({cachedPage.links.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {cachedPage.links.slice(0, 14).map((lnk, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onNavigateInTab(tab.id, lnk.url)}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 text-left transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-medium text-blue-600 dark:text-blue-400 truncate">
                          {lnk.text}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                          {lnk.url}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </article>
          )}
        </div>
      </div>
    );
  }

  // Live Web View (Iframe with X-Frame-Options awareness bar)
  const frameBlockedByHeader = cachedPage && !cachedPage.frameAllowed;

  return (
    <div className="relative h-full w-full flex flex-col bg-white dark:bg-[#0d1117] overflow-hidden">
      {frameBlockedByHeader && (
        <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-amber-900 dark:text-amber-200">
            Bu site güvenlik başlığı (<span className="font-mono">X-Frame-Options / CSP</span>) nedeniyle çerçeve içinde yüklenmeyi kısıtlıyor.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSetRenderMode(tab.id, 'reader')}
              className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium cursor-pointer"
            >
              Okuyucu Modunda Aç
            </button>
            <a
              href={tab.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 flex items-center gap-1"
            >
              Yeni Pencerede Aç
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {fetching && (
        <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
          <div className="h-full w-1/3 bg-blue-500 animate-pulse" />
        </div>
      )}

      <div className="relative flex-1 overflow-auto bg-white">
        <iframe
          key={`${tab.id}-${tab.url}-${reloadNonce}`}
          src={tab.url}
          title={tab.title}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          referrerPolicy="no-referrer"
          style={
            zoomScale !== 1
              ? {
                  transform: `scale(${zoomScale})`,
                  transformOrigin: '0 0',
                  width: `${100 / zoomScale}%`,
                  height: `${100 / zoomScale}%`,
                }
              : undefined
          }
          className="w-full h-full border-0 bg-white"
        />

        {fetching && !cachedPage && (
          <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/85 text-white text-xs flex items-center gap-2 backdrop-blur-sm pointer-events-none">
            <RefreshCw className="w-3 h-3 animate-spin" />
            Sayfa yükleniyor...
          </div>
        )}
      </div>
    </div>
  );
}
