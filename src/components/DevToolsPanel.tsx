import React, { useState } from 'react';
import { X, Trash2, Terminal, Network, Code2, Database } from 'lucide-react';
import {
  BrowserTab,
  ConsoleLogEntry,
  FetchedPageData,
  NetworkLogEntry,
} from '../types/browser';
import { formatBytes } from '../data/defaults';

interface DevToolsPanelProps {
  activeTab: BrowserTab;
  allTabs: BrowserTab[];
  pageData?: FetchedPageData;
  networkLogs: NetworkLogEntry[];
  consoleLogs: ConsoleLogEntry[];
  onClose: () => void;
  onClearNetwork: () => void;
  onClearConsole: () => void;
  onRunConsoleCommand: (cmd: string) => void;
}

export function DevToolsPanel({
  activeTab,
  allTabs,
  pageData,
  networkLogs,
  consoleLogs,
  onClose,
  onClearNetwork,
  onClearConsole,
  onRunConsoleCommand,
}: DevToolsPanelProps) {
  const [panelTab, setPanelTab] = useState<'elements' | 'console' | 'network' | 'storage'>('elements');
  const [commandInput, setCommandInput] = useState('');
  const [storageRefresh, setStorageRefresh] = useState(0);

  const storageEntries = (() => {
    void storageRefresh;
    const rows: { key: string; bytes: number; preview: string }[] = [];
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        const val = window.localStorage.getItem(key) || '';
        rows.push({
          key,
          bytes: new Blob([val]).size,
          preview: val.slice(0, 120),
        });
      }
    } catch {
      // ignore restricted storage
    }
    return rows.sort((a, b) => a.key.localeCompare(b.key));
  })();

  const handleConsoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    onRunConsoleCommand(commandInput.trim());
    setCommandInput('');
  };

  return (
    <section
      aria-label="Nova Geliştirici Araçları"
      className="h-64 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f141a] text-slate-800 dark:text-slate-200 flex flex-col"
    >
      {/* DevTools Tab Header */}
      <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#161b22] select-none">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'elements', label: 'Öğeler ve Başlıklar', icon: Code2 },
              { id: 'console', label: `Konsol (${consoleLogs.length})`, icon: Terminal },
              { id: 'network', label: `Ağ (${networkLogs.length})`, icon: Network },
              { id: 'storage', label: 'Depolama', icon: Database },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = panelTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPanelTab(t.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {panelTab === 'network' && (
            <button
              type="button"
              onClick={onClearNetwork}
              title="Ağ günlüklerini temizle"
              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {panelTab === 'console' && (
            <button
              type="button"
              onClick={onClearConsole}
              title="Konsolu temizle"
              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Geliştirici araçlarını kapat"
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* DevTools Content */}
      <div className="flex-1 overflow-y-auto font-mono text-xs">
        {panelTab === 'elements' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Belge Özeti
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div>
                  <span className="text-slate-500">URL:</span>{' '}
                  <span className="text-blue-600 dark:text-blue-400 break-all">{activeTab.url}</span>
                </div>
                <div>
                  <span className="text-slate-500">Başlık:</span> {activeTab.title}
                </div>
                <div>
                  <span className="text-slate-500">Görünüm:</span> {activeTab.renderMode} · Yakınlaştırma{' '}
                  <span className="tabular-nums">{activeTab.zoom}%</span>
                </div>
                {pageData && (
                  <>
                    <div>
                      <span className="text-slate-500">HTTP Durumu:</span>{' '}
                      <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {pageData.status} {pageData.statusText}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Iframe İzni:</span>{' '}
                      {pageData.frameAllowed ? 'Evet' : 'Hayır (Kısıtlı)'}
                    </div>
                  </>
                )}
              </div>

              {pageData && pageData.headings.length > 0 && (
                <div className="mt-4">
                  <div className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    DOM Başlık Ağacı ({pageData.headings.length})
                  </div>
                  <div className="space-y-1 text-[11px]">
                    {pageData.headings.slice(0, 12).map((h, i) => (
                      <div key={i} className="truncate">
                        <span className="text-blue-500">&lt;h{h.level}&gt;</span> {h.text}
                        <span className="text-blue-500">&lt;/h{h.level}&gt;</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400 mb-2">
                HTTP Yanıt Başlıkları ve Meta Etiketleri
              </div>
              {pageData ? (
                <div className="space-y-1 text-[11px]">
                  {Object.entries(pageData.headers).map(([k, v]) => (
                    <div key={k} className="break-all">
                      <span className="text-emerald-600 dark:text-emerald-400">{k}:</span>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{v}</span>
                    </div>
                  ))}
                  {pageData.metaTags.slice(0, 8).map((m, idx) => (
                    <div key={idx} className="break-all">
                      <span className="text-amber-600 dark:text-amber-400">meta[{m.name}]:</span>{' '}
                      <span className="text-slate-600 dark:text-slate-300">{m.content}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 font-sans">
                  Bir web sitesi ziyaret ettiğinizde gerçek HTTP başlıkları ve belge yapısı burada incelenebilir. Toplam açık sekme: {allTabs.length}.
                </div>
              )}
            </div>
          </div>
        )}

        {panelTab === 'console' && (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {consoleLogs.length === 0 ? (
                <div className="text-slate-500 font-sans text-xs">
                  Komut örnekleri: <code className="text-blue-500">help</code>,{' '}
                  <code className="text-blue-500">nova.tabs()</code>,{' '}
                  <code className="text-blue-500">nova.url</code>,{' '}
                  <code className="text-blue-500">nova.memory()</code>
                </div>
              ) : (
                consoleLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className={`py-1 border-b border-slate-100 dark:border-slate-800/60 whitespace-pre-wrap break-all ${
                      entry.level === 'error'
                        ? 'text-rose-600 dark:text-rose-400'
                        : entry.level === 'warn'
                        ? 'text-amber-600 dark:text-amber-400'
                        : entry.level === 'result'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {entry.message}
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={handleConsoleSubmit}
              className="border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center gap-2 bg-slate-50 dark:bg-[#161b22]"
            >
              <span className="text-blue-500 font-semibold">&gt;</span>
              <input
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder="Komut yazın (ör. help, nova.tabs(), nova.memory())"
                className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </form>
          </div>
        )}

        {panelTab === 'network' && (
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 px-3 font-medium">Yöntem</th>
                <th className="py-2 px-3 font-medium">Adres</th>
                <th className="py-2 px-3 font-medium">Durum</th>
                <th className="py-2 px-3 font-medium">Tür</th>
                <th className="py-2 px-3 font-medium text-right">Boyut</th>
                <th className="py-2 px-3 font-medium text-right">Süre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {networkLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center font-sans text-slate-500">
                    Henüz kaydedilmiş ağ isteği yok. Bir sayfa açtığınızda veya arama yaptığınızda istekler burada listelenir.
                  </td>
                </tr>
              ) : (
                networkLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-1.5 px-3 font-medium text-slate-700 dark:text-slate-300">
                      {log.method}
                    </td>
                    <td className="py-1.5 px-3 max-w-md truncate text-slate-800 dark:text-slate-200">
                      {log.url}
                    </td>
                    <td
                      className={`py-1.5 px-3 tabular-nums ${
                        log.status >= 200 && log.status < 300
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {log.status}
                    </td>
                    <td className="py-1.5 px-3 text-slate-500">{log.type}</td>
                    <td className="py-1.5 px-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {formatBytes(log.bytes)}
                    </td>
                    <td className="py-1.5 px-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {log.durationMs} ms
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {panelTab === 'storage' && (
          <div className="p-3">
            <div className="flex items-center justify-between mb-2 font-sans">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                localStorage Anahtarları ({storageEntries.length})
              </span>
              <button
                type="button"
                onClick={() => setStorageRefresh((n) => n + 1)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Yenile
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {storageEntries.map((row) => (
                <div key={row.key} className="py-2 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-blue-600 dark:text-blue-400 truncate">{row.key}</div>
                    <div className="text-[11px] text-slate-500 truncate">{row.preview}</div>
                  </div>
                  <span className="tabular-nums text-slate-500 shrink-0">
                    {formatBytes(row.bytes)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
