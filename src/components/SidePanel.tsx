import { useState } from 'react';
import {
  X,
  BookMarked,
  StickyNote,
  Bookmark,
  Puzzle,
  Check,
  Trash2,
  Plus,
} from 'lucide-react';
import {
  BookmarkItem,
  ExtensionItem,
  PageNote,
  ReadingListItem,
  SidePanelTab,
} from '../types/browser';
import { getDomainFromUrl } from '../data/defaults';

interface SidePanelProps {
  activeTab: SidePanelTab;
  currentUrl: string;
  currentTitle: string;
  readingList: ReadingListItem[];
  notes: PageNote[];
  bookmarks: BookmarkItem[];
  extensions: ExtensionItem[];
  onChangeTab: (tab: SidePanelTab) => void;
  onClose: () => void;
  onNavigate: (url: string) => void;
  onAddReadingItem: (title: string, url: string) => void;
  onToggleReadingItem: (id: string) => void;
  onDeleteReadingItem: (id: string) => void;
  onSavePageNote: (domain: string, url: string, content: string) => void;
}

export function SidePanel({
  activeTab,
  currentUrl,
  currentTitle,
  readingList,
  notes,
  bookmarks,
  extensions,
  onChangeTab,
  onClose,
  onNavigate,
  onAddReadingItem,
  onToggleReadingItem,
  onDeleteReadingItem,
  onSavePageNote,
}: SidePanelProps) {
  const domain = getDomainFromUrl(currentUrl);
  const existingNote = notes.find((n) => n.domain === domain);
  const [noteDraft, setNoteDraft] = useState(existingNote?.content || '');
  const [lastDomain, setLastDomain] = useState(domain);

  if (lastDomain !== domain) {
    setLastDomain(domain);
    setNoteDraft(existingNote?.content || '');
  }

  // Built-in extension tools state
  const [jsonInput, setJsonInput] = useState('{"browser":"Nova","engine":"Chromium","shield":true}');
  const [jsonResult, setJsonResult] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [colorHex, setColorHex] = useState('#2563eb');

  const enabledTools = extensions.filter((e) => e.enabled && e.toolId);

  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return { r: 37, g: 99, b: 235 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  };

  const getContrastRatio = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const toLin = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    const whiteContrast = (1.05 / (lum + 0.05)).toFixed(2);
    const darkContrast = ((lum + 0.05) / 0.05).toFixed(2);
    return { whiteContrast, darkContrast, rgb: `rgb(${r}, ${g}, ${b})` };
  };

  const colorStats = getContrastRatio(colorHex);

  return (
    <aside
      aria-label="Nova Yan Panel"
      className="w-80 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161d] flex flex-col select-none"
    >
      {/* Side Panel Header */}
      <div className="h-11 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'reading_list', label: 'Okuma', icon: BookMarked },
              { id: 'notes', label: 'Notlar', icon: StickyNote },
              { id: 'bookmarks', label: 'Yer İmi', icon: Bookmark },
              { id: 'extensions_tools', label: 'Araçlar', icon: Puzzle },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                title={t.label}
                className={`px-2 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{t.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Yan paneli kapat"
          className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Side Panel Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'reading_list' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Okuma Listesi</h2>
              <button
                type="button"
                onClick={() => onAddReadingItem(currentTitle, currentUrl)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Mevcut Sayfayı Ekle
              </button>
            </div>

            {readingList.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daha sonra okumak istediğiniz sayfaları burada saklayabilirsiniz.
              </p>
            ) : (
              <div className="space-y-2">
                {readingList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#161b22]"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(item.url)}
                      className={`text-xs font-medium text-left hover:text-blue-600 dark:hover:text-blue-400 block truncate w-full cursor-pointer ${
                        item.read
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </button>
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                      {getDomainFromUrl(item.url)}
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => onToggleReadingItem(item.id)}
                        className="text-[11px] text-slate-600 dark:text-slate-300 hover:text-blue-500 flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        {item.read ? 'Okunmadı işaretle' : 'Okundu işaretle'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReadingItem(item.id)}
                        aria-label="Okuma listesinden kaldır"
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Sayfa Notları</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono truncate">
                Alan adı: {domain}
              </p>
            </div>
            <textarea
              rows={8}
              value={noteDraft}
              onChange={(e) => {
                setNoteDraft(e.target.value);
                onSavePageNote(domain, currentUrl, e.target.value);
              }}
              placeholder="Bu siteyle ilgili notlarınız otomatik olarak tarayıcıda saklanır..."
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0d1117] text-xs text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:border-blue-500 resize-none select-text"
            />

            {notes.filter((n) => n.content.trim().length > 0).length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-medium text-slate-500 mb-2">Kayıtlı Alan Notları</div>
                <div className="space-y-1.5">
                  {notes
                    .filter((n) => n.content.trim().length > 0)
                    .map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onNavigate(n.url)}
                        className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 text-left cursor-pointer"
                      >
                        <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 truncate">
                          {n.domain}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {n.content}
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookmarks' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                Yer İmleri ({bookmarks.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('nova://bookmarks')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Yönet
              </button>
            </div>
            <div className="space-y-1">
              {bookmarks.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => onNavigate(bm.url)}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {bm.title}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 truncate">{bm.url}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'extensions_tools' && (
          <div className="space-y-5 select-text">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                Etkin Eklenti Araçları
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('nova://extensions')}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Eklentiler
              </button>
            </div>

            {enabledTools.some((e) => e.toolId === 'json_formatter') && (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#161b22] space-y-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  JSON Biçimlendirici
                </div>
                <textarea
                  rows={4}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  className="w-full p-2 rounded-lg font-mono text-[11px] bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const parsed = JSON.parse(jsonInput);
                      setJsonResult(JSON.stringify(parsed, null, 2));
                      setJsonError(null);
                    } catch (err) {
                      setJsonError(err instanceof Error ? err.message : 'Geçersiz JSON');
                      setJsonResult('');
                    }
                  }}
                  className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  Biçimlendir ve Doğrula
                </button>
                {jsonError && <div className="text-[11px] text-rose-500 font-mono">{jsonError}</div>}
                {jsonResult && (
                  <pre className="p-2 rounded-lg bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800 text-[11px] font-mono overflow-x-auto max-h-40 text-emerald-700 dark:text-emerald-400">
                    {jsonResult}
                  </pre>
                )}
              </div>
            )}

            {enabledTools.some((e) => e.toolId === 'color_picker') && (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#161b22] space-y-2.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Renk Seçici ve WCAG Kontrast
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <div className="font-mono text-xs">
                    <div className="text-slate-900 dark:text-white uppercase">{colorHex}</div>
                    <div className="text-[11px] text-slate-500">{colorStats.rgb}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] tabular-nums">
                  <div className="p-2 rounded bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500">Beyaz Üzeri</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white">
                      {colorStats.whiteContrast}:1
                    </div>
                  </div>
                  <div className="p-2 rounded bg-white dark:bg-[#0d1117] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500">Siyah Üzeri</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white">
                      {colorStats.darkContrast}:1
                    </div>
                  </div>
                </div>
              </div>
            )}

            {enabledTools.length === 0 && (
              <p className="text-xs text-slate-500">
                Etkin eklenti aracı yok. Eklentiler sayfasından araçları açabilirsiniz.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
