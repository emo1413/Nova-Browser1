import { Shield, ShieldAlert, ShieldCheck, Lock, Cookie, Fingerprint, Globe } from 'lucide-react';
import { CookiePolicy, ShieldSettings } from '../types/browser';
import { getDomainFromUrl, isInternalUrl } from '../data/defaults';

interface ShieldPopoverProps {
  url: string;
  shield: ShieldSettings;
  detectedTrackers: string[];
  onUpdateShield: (updater: (prev: ShieldSettings) => ShieldSettings) => void;
  onClose: () => void;
  onOpenPrivacySettings: () => void;
}

export function ShieldPopover({
  url,
  shield,
  detectedTrackers,
  onUpdateShield,
  onClose,
  onOpenPrivacySettings,
}: ShieldPopoverProps) {
  const internal = isInternalUrl(url);
  const domain = getDomainFromUrl(url);
  const siteEnabled = shield.siteOverrides[domain] !== undefined ? shield.siteOverrides[domain] : shield.enabled;
  const isHttps = url.startsWith('https://') || internal;

  const toggleSiteShield = () => {
    onUpdateShield((prev) => ({
      ...prev,
      siteOverrides: {
        ...prev.siteOverrides,
        [domain]: !siteEnabled,
      },
    }));
  };

  const setCookiePolicy = (cookiePolicy: CookiePolicy) => {
    onUpdateShield((prev) => ({ ...prev, cookiePolicy }));
  };

  return (
    <div
      className="absolute left-0 top-full mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#161b22] shadow-xl z-50 overflow-hidden"
      role="dialog"
      aria-label="Nova Gizlilik Kalkanı"
    >
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {internal ? (
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
          ) : siteEnabled ? (
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {internal ? 'Nova Dahili Sayfası' : domain}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3 h-3 shrink-0" />
              <span>{isHttps ? 'Güvenli bağlantı (TLS)' : 'Şifrelenmemiş HTTP'}</span>
            </div>
          </div>
        </div>
        {!internal && (
          <button
            type="button"
            onClick={toggleSiteShield}
            aria-pressed={siteEnabled}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              siteEnabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            {siteEnabled ? 'Kalkan Açık' : 'Duraklatıldı'}
          </button>
        )}
      </div>

      <div className="p-4 space-y-3.5">
        <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Bu sayfada engellenen</div>
            <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {siteEnabled && shield.blockTrackers ? detectedTrackers.length : 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Toplam koruma</div>
            <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {shield.totalBlocked.toLocaleString('tr-TR')}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              Reklam ve izleyici engelleme
            </span>
            <input
              type="checkbox"
              checked={shield.blockTrackers}
              onChange={(e) => onUpdateShield((p) => ({ ...p, blockTrackers: e.target.checked }))}
              className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              Yalnızca HTTPS zorlama
            </span>
            <input
              type="checkbox"
              checked={shield.httpsOnly}
              onChange={(e) => onUpdateShield((p) => ({ ...p, httpsOnly: e.target.checked }))}
              className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <span className="flex items-center gap-2">
              <Fingerprint className="w-3.5 h-3.5 text-slate-400" />
              Parmak izi koruması
            </span>
            <input
              type="checkbox"
              checked={shield.fingerprintProtection}
              onChange={(e) => onUpdateShield((p) => ({ ...p, fingerprintProtection: e.target.checked }))}
              className="accent-blue-600 w-4 h-4 rounded cursor-pointer"
            />
          </label>

          <div className="pt-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              <Cookie className="w-3.5 h-3.5" />
              <span>Çerez politikası</span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
              {(
                [
                  { id: 'allow_all', label: 'Tümü' },
                  { id: 'block_third_party', label: '3. Taraf' },
                  { id: 'block_all', label: 'Engelle' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCookiePolicy(opt.id)}
                  className={`py-1 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    shield.cookiePolicy === opt.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {detectedTrackers.length > 0 && (
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Tespit edilen izleyiciler
            </div>
            <ul className="max-h-24 overflow-y-auto space-y-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
              {detectedTrackers.map((tracker) => (
                <li key={tracker} className="truncate">
                  {tracker}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#0d1117] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onOpenPrivacySettings();
            onClose();
          }}
          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
        >
          Gizlilik ayarlarını aç
        </button>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
        >
          Kapat
        </button>
      </div>
    </div>
  );
}
