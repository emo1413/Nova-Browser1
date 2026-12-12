// Pure Vanilla JS renderers for nova:// internal pages and Web/Reader viewports

import { el, svgIcon, novaLogoSvg } from './icons.js';
import {
  WALLPAPERS,
  isInternalUrl,
  isSafeHttpUrl,
  extractHostname,
  normalizeShortcutUrl,
  formatBytes,
  formatTimeAgo,
  downloadTextFile,
  uid,
} from './state.js';

/**
 * Renders the appropriate content (sleeping state, nova:// page, Live iframe, or Reader Mode)
 * inside a viewport pane container.
 */
export function renderTabViewport(container, tab, ctx, options = {}) {
  const { isSplit = false } = options;
  container.replaceChildren();

  // Optional Split Pane Header
  if (isSplit) {
    const header = el(
      'div',
      { className: 'split-header' },
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', minWidth: '0', flex: '1' } },
        svgIcon('columns', 14),
        el('span', { className: 'truncate', style: { fontWeight: '600' }, text: tab.title }),
        el('span', {
          className: 'mono truncate',
          style: { fontSize: '11px', color: 'var(--text-muted)' },
          text: extractHostname(tab.url),
        }),
      ),
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0' } },
        el(
          'button',
          {
            type: 'button',
            className: 'inline-icon-btn',
            title: 'Sekmeleri yer değiştir',
            onClick: () => ctx.swapSplitPanes(),
          },
          svgIcon('arrowLeftRight', 13),
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'inline-icon-btn',
            title: 'Bölünmüş ekranı kapat',
            onClick: () => ctx.closeSplitView(),
          },
          svgIcon('x', 14),
        ),
      ),
    );
    container.appendChild(header);
  }

  const bodyWrap = el('div', {
    style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' },
  });
  container.appendChild(bodyWrap);

  // Sleeping tab overlay
  if (tab.sleeping) {
    bodyWrap.appendChild(
      el(
        'div',
        {
          className: 'page-scroll',
          style: { display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' },
        },
        el(
          'div',
          {
            className: 'card card-pad',
            style: { maxWidth: '420px', width: '100%', textAlign: 'center' },
          },
          el(
            'div',
            { style: { marginBottom: '12px', color: 'var(--accent-text)', display: 'flex', justifyContent: 'center' } },
            svgIcon('moon', 28),
          ),
          el('h2', { style: { margin: '0 0 8px', fontSize: '16px', fontWeight: '600' }, text: 'Sekme Bellek Tasarrufu Modunda' }),
          el('p', {
            style: { margin: '0 0 18px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.6' },
            text: `${tab.title} (${extractHostname(tab.url)}) arka planda uyutuldu. Kaldığınız yerden devam etmek için sekmeyi uyandırın.`,
          }),
          el(
            'button',
            {
              type: 'button',
              className: 'btn-primary',
              onClick: () => ctx.wakeTab(tab.id),
            },
            svgIcon('rotateCw', 14),
            'Sekmeyi Uyandır',
          ),
        ),
      ),
    );
    return;
  }

  // Internal nova:// routes
  if (isInternalUrl(tab.url)) {
    const clean = tab.url.slice('nova://'.length);
    const [routeName] = clean.split('?');
    const route = (routeName || 'newtab').toLowerCase();

    switch (route) {
      case 'newtab':
        renderNewTabPage(bodyWrap, tab, ctx);
        break;
      case 'search':
        renderSearchPage(bodyWrap, tab, ctx);
        break;
      case 'settings':
        renderSettingsPage(bodyWrap, ctx);
        break;
      case 'history':
        renderHistoryPage(bodyWrap, tab, ctx);
        break;
      case 'bookmarks':
        renderBookmarksPage(bodyWrap, tab, ctx);
        break;
      case 'extensions':
        renderExtensionsPage(bodyWrap, ctx);
        break;
      case 'flags':
        renderFlagsPage(bodyWrap, ctx);
        break;
      case 'downloads':
        renderDownloadsPage(bodyWrap, ctx);
        break;
      case 'taskmanager':
        renderTaskManagerPage(bodyWrap, ctx);
        break;
      case 'about':
        renderAboutPage(bodyWrap, ctx);
        break;
      default:
        renderNewTabPage(bodyWrap, tab, ctx);
        break;
    }
    return;
  }

  // External web URL -> Hybrid Live Web / Reader Mode
  renderWebViewport(bodyWrap, tab, ctx);
}

/* ============================================================================
 * 1. NOVA://NEWTAB
 * ============================================================================ */
function renderNewTabPage(root, tab, ctx) {
  const { settings, speedDials, shield } = ctx.state;
  const wp = WALLPAPERS.find((w) => w.id === settings.wallpaperId) || WALLPAPERS[0];
  const hasWp = Boolean(wp.url);

  // Local UI state for this new tab instance (persisted per session in ctx.ui)
  const ui = ctx.ui.newTab;

  const wrapper = el('div', { className: `newtab-root${hasWp ? ' on-wallpaper' : ''}` });

  if (hasWp) {
    wrapper.appendChild(
      el(
        'div',
        { className: 'newtab-bg' },
        el('img', { src: wp.url, alt: wp.name }),
        el('div', { className: 'newtab-scrim' }),
      ),
    );
  }

  const scroll = el('div', { className: 'newtab-scroll' });
  const inner = el('div', { className: 'newtab-inner' });

  // Top bar: shield summary & wallpaper customize button
  const wpAnchor = el('div', { className: 'customize-wrap' });
  const customizeBtn = el(
    'button',
    {
      type: 'button',
      className: 'customize-btn',
      onClick: (e) => {
        e.stopPropagation();
        ui.wallpaperMenuOpen = !ui.wallpaperMenuOpen;
        renderNewTabPage(root, tab, ctx);
      },
    },
    svgIcon('image', 14),
    'Arka Planı Özelleştir',
  );
  wpAnchor.appendChild(customizeBtn);

  if (ui.wallpaperMenuOpen) {
    const pop = el(
      'div',
      {
        className: 'popover wallpaper-popover',
        onClick: (e) => e.stopPropagation(),
      },
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: '600' } },
        el('span', { text: 'Yeni Sekme Duvar Kağıdı' }),
        el(
          'button',
          {
            type: 'button',
            className: 'inline-icon-btn',
            onClick: () => {
              ui.wallpaperMenuOpen = false;
              renderNewTabPage(root, tab, ctx);
            },
          },
          svgIcon('x', 14),
        ),
      ),
      el(
        'div',
        { className: 'wallpaper-grid' },
        ...WALLPAPERS.map((item) =>
          el(
            'button',
            {
              type: 'button',
              className: `wp-card${settings.wallpaperId === item.id ? ' selected' : ''}`,
              onClick: () => {
                ctx.updateSettings({ wallpaperId: item.id });
              },
            },
            el('div', { className: 'wp-thumb' }, item.url ? el('img', { src: item.url, alt: item.name }) : null),
            el('div', { className: 'wp-label', text: item.name }),
          ),
        ),
      ),
    );
    wpAnchor.appendChild(pop);
  }

  const topRow = el(
    'div',
    { className: 'newtab-top' },
    el(
      'div',
      { className: 'newtab-meta' },
      svgIcon('shieldCheck', 14),
      el('span', { className: 'tabular', text: `Nova Kalkanı · ${shield.totalBlocked} izleyici engellendi` }),
    ),
    wpAnchor,
  );
  inner.appendChild(topRow);

  // Center block: Clock + Search + Speed Dial
  const center = el('div', { className: 'newtab-center' });

  if (settings.showNewTabClock) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    center.appendChild(
      el(
        'div',
        { className: 'clock-block' },
        el('div', { className: 'clock-time', dataset: { novaClockTime: '1' }, text: timeStr }),
        el('div', { className: 'clock-date', dataset: { novaClockDate: '1' }, text: dateStr }),
      ),
    );
  }

  // Central Search Bar
  const clearBtn = el(
    'button',
    {
      type: 'button',
      className: 'inline-icon-btn hidden',
      title: 'Temizle',
      ariaLabel: 'Aramayı temizle',
    },
    svgIcon('x', 14),
  );
  const searchInput = el('input', {
    type: 'text',
    className: 'hero-search-input',
    placeholder: 'Web’de arayın veya bir adres yazın...',
    ariaLabel: 'Yeni sekme arama çubuğu',
    autocomplete: 'off',
    spellcheck: 'false',
    onInput: () => {
      clearBtn.classList.toggle('hidden', !searchInput.value.trim());
    },
  });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.classList.add('hidden');
    searchInput.focus();
  });

  const searchForm = el(
    'form',
    {
      className: 'hero-search-form',
      onSubmit: (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q) {
          ctx.navigateOmnibox(q, tab.id);
        }
      },
    },
    el(
      'div',
      { className: 'hero-search-box' },
      svgIcon('search', 17),
      searchInput,
      clearBtn,
      el('button', { type: 'submit', className: 'btn-primary', text: 'Ara' }),
    ),
  );
  center.appendChild(searchForm);

  // Speed Dial Shortcuts Section
  const sdSection = el('section', { className: 'speeddial-section' });
  const sdHeader = el(
    'div',
    { className: 'speeddial-header' },
    el('h2', { className: 'speeddial-heading', text: 'Hızlı Erişim' }),
    el(
      'div',
      { className: 'speeddial-controls' },
      el(
        'button',
        {
          type: 'button',
          className: `text-action-btn${ui.editMode ? ' active' : ''}`,
          onClick: () => {
            ui.editMode = !ui.editMode;
            if (!ui.editMode && ui.editingId) {
              ui.editorOpen = false;
              ui.editingId = null;
            }
            renderNewTabPage(root, tab, ctx);
          },
        },
        svgIcon(ui.editMode ? 'check' : 'pencil', 13),
        ui.editMode ? 'Bitti' : 'Düzenle',
      ),
      el(
        'button',
        {
          type: 'button',
          className: 'text-action-btn',
          onClick: () => {
            ui.editorOpen = true;
            ui.editingId = null;
            ui.draftTitle = '';
            ui.draftUrl = '';
            ui.error = '';
            renderNewTabPage(root, tab, ctx);
          },
        },
        svgIcon('plus', 14),
        'Kısayol Ekle',
      ),
    ),
  );
  sdSection.appendChild(sdHeader);

  // Add / Edit Shortcut Form
  if (ui.editorOpen) {
    const isEditing = Boolean(ui.editingId);
    const titleField = el('input', {
      type: 'text',
      className: 'field-input',
      style: { flex: '1', minWidth: '150px' },
      placeholder: 'Kısayol adı (ör. GitHub)',
      value: ui.draftTitle || '',
      onInput: (e) => {
        ui.draftTitle = e.target.value;
      },
    });
    const urlField = el('input', {
      type: 'text',
      className: 'field-input mono',
      style: { flex: '1.4', minWidth: '190px' },
      placeholder: 'https://ornek.com veya nova://settings',
      value: ui.draftUrl || '',
      onInput: (e) => {
        ui.draftUrl = e.target.value;
      },
    });

    const editorForm = el(
      'form',
      {
        className: 'dial-editor-form',
        onSubmit: (e) => {
          e.preventDefault();
          const normalized = normalizeShortcutUrl(urlField.value);
          if (!normalized) {
            ui.error = 'Lütfen geçerli bir web adresi (https://...) veya nova:// yolu girin.';
            renderNewTabPage(root, tab, ctx);
            return;
          }
          const finalTitle = titleField.value.trim() || extractHostname(normalized) || 'Kısayol';
          if (isEditing) {
            ctx.updateSpeedDial(ui.editingId, { title: finalTitle, url: normalized });
          } else {
            ctx.addSpeedDial({ title: finalTitle, url: normalized });
          }
          ui.editorOpen = false;
          ui.editingId = null;
          ui.draftTitle = '';
          ui.draftUrl = '';
          ui.error = '';
        },
      },
      el(
        'div',
        { className: 'dial-editor-top' },
        el('span', { text: isEditing ? 'Kısayolu Düzenle' : 'Yeni Kısayol Ekle' }),
        el(
          'button',
          {
            type: 'button',
            className: 'inline-icon-btn',
            onClick: () => {
              ui.editorOpen = false;
              ui.editingId = null;
              ui.error = '';
              renderNewTabPage(root, tab, ctx);
            },
          },
          svgIcon('x', 14),
        ),
      ),
      el(
        'div',
        { className: 'dial-editor-fields' },
        titleField,
        urlField,
        el('button', { type: 'submit', className: 'btn-primary', text: isEditing ? 'Güncelle' : 'Ekle' }),
        isEditing
          ? el(
              'button',
              {
                type: 'button',
                className: 'btn-danger-soft',
                onClick: () => {
                  const idToDel = ui.editingId;
                  ui.editorOpen = false;
                  ui.editingId = null;
                  ui.error = '';
                  ctx.deleteSpeedDial(idToDel);
                },
              },
              'Sil',
            )
          : null,
      ),
      ui.error
        ? el('div', { style: { fontSize: '11px', color: 'var(--danger)' }, text: ui.error })
        : null,
    );
    sdSection.appendChild(editorForm);
  }

  // Speed Dial Cards Grid
  const grid = el('div', { className: `speeddial-grid${ui.editMode ? ' edit-mode' : ''}` });

  if (speedDials.length === 0) {
    sdSection.appendChild(
      el(
        'div',
        {
          className: 'card card-pad',
          style: { textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' },
        },
        'Henüz kısayol yok. "Kısayol Ekle" düğmesine tıklayarak sık kullandığınız siteleri ekleyebilirsiniz.',
      ),
    );
  } else {
    for (const dial of speedDials) {
      const host = extractHostname(dial.url);
      const letter = (dial.title || host || 'N').trim().charAt(0).toUpperCase();
      const card = el(
        'div',
        {
          className: `dial-card${ui.editingId === dial.id ? ' editing' : ''}`,
          role: 'button',
          tabindex: '0',
          onClick: () => {
            if (ui.editMode) {
              ui.editorOpen = true;
              ui.editingId = dial.id;
              ui.draftTitle = dial.title;
              ui.draftUrl = dial.url;
              ui.error = '';
              renderNewTabPage(root, tab, ctx);
            } else {
              ctx.navigateTab(tab.id, dial.url);
            }
          },
          onKeydown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              ctx.navigateTab(tab.id, dial.url);
            }
          },
        },
        el(
          'div',
          { className: 'dial-card-actions' },
          el(
            'button',
            {
              type: 'button',
              className: 'dial-mini-btn',
              title: 'Kısayolu düzenle',
              ariaLabel: `${dial.title} kısayolunu düzenle`,
              onClick: (e) => {
                e.stopPropagation();
                ui.editorOpen = true;
                ui.editingId = dial.id;
                ui.draftTitle = dial.title;
                ui.draftUrl = dial.url;
                ui.error = '';
                renderNewTabPage(root, tab, ctx);
              },
            },
            svgIcon('pencil', 12),
          ),
          el(
            'button',
            {
              type: 'button',
              className: 'dial-mini-btn del',
              title: 'Kısayolu sil',
              ariaLabel: `${dial.title} kısayolunu sil`,
              onClick: (e) => {
                e.stopPropagation();
                if (ui.editingId === dial.id) {
                  ui.editorOpen = false;
                  ui.editingId = null;
                }
                ctx.deleteSpeedDial(dial.id);
              },
            },
            svgIcon('trash', 12),
          ),
        ),
        el('div', { className: 'dial-avatar', text: letter }),
        el('div', { className: 'dial-title', text: dial.title }),
        el('div', { className: 'dial-domain', text: host }),
      );
      grid.appendChild(card);
    }
    sdSection.appendChild(grid);
  }

  center.appendChild(sdSection);
  inner.appendChild(center);

  // Bottom quick links
  const quickLinks = [
    ['Geçmiş', 'nova://history'],
    ['Yer İmleri', 'nova://bookmarks'],
    ['Uzantılar', 'nova://extensions'],
    ['Deneysel Özellikler', 'nova://flags'],
    ['Görev Yöneticisi', 'nova://taskmanager'],
    ['Ayarlar', 'nova://settings'],
    ['Hakkında', 'nova://about'],
  ];
  inner.appendChild(
    el(
      'footer',
      { className: 'newtab-links' },
      ...quickLinks.map(([label, url]) =>
        el('button', {
          type: 'button',
          className: 'newtab-link',
          text: label,
          onClick: () => ctx.navigateTab(tab.id, url),
        }),
      ),
    ),
  );

  scroll.appendChild(inner);
  wrapper.appendChild(scroll);
  root.replaceChildren(wrapper);
}

/* ============================================================================
 * 2. NOVA://SEARCH (Live /api/search)
 * ============================================================================ */
function renderSearchPage(root, tab, ctx) {
  const qIndex = tab.url.indexOf('?');
  const params = new URLSearchParams(qIndex >= 0 ? tab.url.slice(qIndex + 1) : '');
  const query = (params.get('q') || '').trim();
  const engine = params.get('engine') || 'all';

  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container narrow' });

  const clearBtn = el(
    'button',
    {
      type: 'button',
      className: `inline-icon-btn${query ? '' : ' hidden'}`,
      title: 'Temizle',
    },
    svgIcon('x', 14),
  );
  const input = el('input', {
    type: 'text',
    className: 'hero-search-input',
    value: query,
    placeholder: 'Nova Arama ile web ve Vikipedi’de arayın...',
    onInput: () => {
      clearBtn.classList.toggle('hidden', !input.value.trim());
    },
  });
  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.classList.add('hidden');
    input.focus();
  });

  const form = el(
    'form',
    {
      className: 'search-bar-header',
      onSubmit: (e) => {
        e.preventDefault();
        const nextQ = input.value.trim();
        if (nextQ) {
          ctx.navigateTab(tab.id, `nova://search?q=${encodeURIComponent(nextQ)}&engine=${encodeURIComponent(engine)}`);
        }
      },
    },
    el(
      'div',
      { className: 'search-input-shell' },
      svgIcon('search', 16),
      input,
      clearBtn,
      el('button', { type: 'submit', className: 'btn-primary', style: { height: '32px' }, text: 'Ara' }),
    ),
  );
  container.appendChild(form);

  // Filter tabs: Tümü / Web / Vikipedi
  const filters = [
    ['all', 'Tümü'],
    ['duckduckgo', 'Web'],
    ['wikipedia', 'Vikipedi'],
  ];
  const filterRow = el(
    'div',
    { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginTop: '16px', marginBottom: '12px' } },
    el(
      'div',
      { className: 'segmented' },
      ...filters.map(([id, label]) =>
        el('button', {
          type: 'button',
          className: `seg-btn${engine === id ? ' active' : ''}`,
          text: label,
          onClick: () => {
            ctx.navigateTab(tab.id, `nova://search?q=${encodeURIComponent(query)}&engine=${encodeURIComponent(id)}`);
          },
        }),
      ),
    ),
  );
  const metaSpan = el('span', { className: 'tabular', style: { fontSize: '12px', color: 'var(--text-muted)' } });
  filterRow.appendChild(metaSpan);
  container.appendChild(filterRow);

  const resultsBox = el('div');
  container.appendChild(resultsBox);

  scroll.appendChild(container);
  root.replaceChildren(scroll);

  if (!query) {
    resultsBox.appendChild(
      el('p', {
        style: { fontSize: '13px', color: 'var(--text-muted)', padding: '24px 0' },
        text: 'Arama yapmak için yukarıdaki kutuya bir anahtar kelime yazın.',
      }),
    );
    return;
  }

  resultsBox.appendChild(
    el('p', {
      style: { fontSize: '13px', color: 'var(--text-muted)', padding: '20px 0' },
      text: `"${query}" için canlı sonuçlar getiriliyor...`,
    }),
  );

  const cacheKey = `${engine}::${query}`;
  const renderData = (data) => {
    resultsBox.replaceChildren();
    const list = Array.isArray(data.results) ? data.results : [];
    metaSpan.textContent = `${list.length} sonuç · ${data.durationMs || 0} ms`;
    if (list.length === 0) {
      resultsBox.appendChild(
        el(
          'div',
          { className: 'card card-pad', style: { marginTop: '12px', fontSize: '13px', color: 'var(--text-muted)' } },
          `"${query}" için sonuç bulunamadı. Farklı bir anahtar kelime veya kaynak deneyin.`,
        ),
      );
      return;
    }

    for (const item of list) {
      if (!isSafeHttpUrl(item.url)) continue;
      resultsBox.appendChild(
        el(
          'article',
          { className: 'search-result-item' },
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' } },
            el('span', { className: 'mono', text: item.domain || extractHostname(item.url) }),
            el('span', { text: '·' }),
            el('span', { text: item.source === 'wikipedia' ? 'Vikipedi' : 'Web' }),
          ),
          el('button', {
            type: 'button',
            className: 'search-result-link',
            text: item.title || item.url,
            onClick: () => ctx.navigateTab(tab.id, item.url, 'live'),
          }),
          item.snippet
            ? el('p', {
                style: { margin: '6px 0 10px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.55' },
                text: item.snippet,
              })
            : null,
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
            el(
              'button',
              {
                type: 'button',
                className: 'text-action-btn',
                onClick: () => ctx.navigateTab(tab.id, item.url, 'reader'),
              },
              svgIcon('bookOpen', 13),
              'Okuyucu Modunda Aç',
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'text-action-btn',
                onClick: () => ctx.openNewTab(item.url, { activate: false }),
              },
              svgIcon('plus', 13),
              'Yeni Sekmede Aç',
            ),
          ),
        ),
      );
    }
  };

  if (ctx.session.searchCache.has(cacheKey)) {
    renderData(ctx.session.searchCache.get(cacheKey));
    return;
  }

  const startedAt = performance.now();
  fetch(`/api/search?q=${encodeURIComponent(query)}&engine=${encodeURIComponent(engine)}`)
    .then((res) => res.json())
    .then((data) => {
      const durationMs = Math.round(performance.now() - startedAt);
      ctx.logNetwork({
        method: 'GET',
        url: `/api/search?q=${encodeURIComponent(query)}&engine=${engine}`,
        status: 200,
        type: 'json',
        size: JSON.stringify(data).length,
        durationMs,
      });
      ctx.session.searchCache.set(cacheKey, data);
      if (root.isConnected) renderData(data);
    })
    .catch(() => {
      if (root.isConnected) {
        resultsBox.replaceChildren(
          el(
            'div',
            { className: 'card card-pad', style: { color: 'var(--danger)', fontSize: '13px' } },
            'Arama servisine ulaşılamadı. Lütfen tekrar deneyin.',
          ),
        );
      }
    });
}

/* ============================================================================
 * 3. NOVA://SETTINGS
 * ============================================================================ */
function renderSettingsPage(root, ctx) {
  const { settings, shield, flags } = ctx.state;
  const activeSec = ctx.ui.settingsSection || 'appearance';
  const compactFlag = flags.find((f) => f.id === 'compact-toolbar-density');

  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container' });

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('settings', 20), el('h1', { className: 'page-title', text: 'Nova Ayarları' })),
    ),
  );

  const sections = [
    ['appearance', 'Görünüm ve Düzen', 'palette'],
    ['search', 'Arama Motoru', 'search'],
    ['privacy', 'Gizlilik ve Kalkan', 'shieldCheck'],
    ['performance', 'Performans', 'cpu'],
  ];

  const nav = el(
    'nav',
    { className: 'settings-nav' },
    ...sections.map(([id, label, icon]) =>
      el(
        'button',
        {
          type: 'button',
          className: `settings-nav-btn${activeSec === id ? ' active' : ''}`,
          onClick: () => {
            ctx.ui.settingsSection = id;
            renderSettingsPage(root, ctx);
          },
        },
        svgIcon(icon, 15),
        label,
      ),
    ),
  );

  const content = el('div', { className: 'settings-content' });

  const makeRow = (title, desc, control) =>
    el(
      'div',
      { className: 'setting-row' },
      el(
        'div',
        { style: { minWidth: '0' } },
        el('div', { style: { fontSize: '13px', fontWeight: '600', marginBottom: '3px' }, text: title }),
        el('div', { style: { fontSize: '12px', color: 'var(--text-muted)' }, text: desc }),
      ),
      el('div', { style: { flexShrink: '0' } }, control),
    );

  const makeToggle = (checked, onToggle) =>
    el(
      'button',
      {
        type: 'button',
        className: checked ? 'btn-primary' : 'btn-secondary',
        style: { height: '30px', padding: '0 12px' },
        text: checked ? 'Açık' : 'Kapalı',
        onClick: onToggle,
      },
    );

  const card = el('div', { className: 'card card-divide' });

  if (activeSec === 'appearance') {
    card.appendChild(
      makeRow(
        'Tema',
        'Arayüz renk şemasını koyu veya açık mod olarak değiştirin.',
        el(
          'div',
          { className: 'segmented' },
          el('button', {
            type: 'button',
            className: `seg-btn${settings.theme === 'dark' ? ' active' : ''}`,
            text: 'Koyu',
            onClick: () => ctx.updateSettings({ theme: 'dark' }),
          }),
          el('button', {
            type: 'button',
            className: `seg-btn${settings.theme === 'light' ? ' active' : ''}`,
            text: 'Açık',
            onClick: () => ctx.updateSettings({ theme: 'light' }),
          }),
        ),
      ),
    );
    card.appendChild(
      makeRow(
        'Sekme Çubuğu Düzeni',
        'Sekmeleri üstte yatay şeritte veya solda dikey kenar çubuğunda kullanın.',
        el(
          'div',
          { className: 'segmented' },
          el('button', {
            type: 'button',
            className: `seg-btn${settings.tabLayout === 'horizontal' ? ' active' : ''}`,
            text: 'Yatay',
            onClick: () => ctx.updateSettings({ tabLayout: 'horizontal' }),
          }),
          el('button', {
            type: 'button',
            className: `seg-btn${settings.tabLayout === 'vertical' ? ' active' : ''}`,
            text: 'Dikey',
            onClick: () => ctx.updateSettings({ tabLayout: 'vertical' }),
          }),
        ),
      ),
    );
    card.appendChild(
      makeRow(
        'Yer İmleri Çubuğunu Göster',
        'Adres çubuğunun hemen altında hızlı yer imleri şeridini görüntüler.',
        makeToggle(settings.showBookmarksBar, () =>
          ctx.updateSettings({ showBookmarksBar: !settings.showBookmarksBar }),
        ),
      ),
    );
    card.appendChild(
      makeRow(
        'Yeni Sekme Saati',
        'Yeni sekme ekranında canlı saat ve tarih bilgisini gösterir.',
        makeToggle(settings.showNewTabClock, () =>
          ctx.updateSettings({ showNewTabClock: !settings.showNewTabClock }),
        ),
      ),
    );
    card.appendChild(
      makeRow(
        'Kompakt Araç Çubuğu',
        'Üst sekme ve adres çubuğunu daha ince bir yükseklikte çalıştırır.',
        makeToggle(compactFlag?.value === 'enabled', () =>
          ctx.setFlagValue('compact-toolbar-density', compactFlag?.value === 'enabled' ? 'default' : 'enabled'),
        ),
      ),
    );
  } else if (activeSec === 'search') {
    const sel = el(
      'select',
      {
        className: 'field-select',
        onChange: (e) => ctx.updateSettings({ searchEngine: e.target.value }),
      },
      el('option', { value: 'nova', text: 'Nova Birleşik Arama (Web + Vikipedi)' }),
      el('option', { value: 'duckduckgo', text: 'Web (DuckDuckGo)' }),
      el('option', { value: 'wikipedia', text: 'Vikipedi Türkçe' }),
    );
    sel.value = settings.searchEngine;
    card.appendChild(
      makeRow(
        'Varsayılan Adres Çubuğu Arama Motoru',
        'Adres çubuğuna bir arama terimi yazdığınızda kullanılacak kaynak.',
        sel,
      ),
    );
  } else if (activeSec === 'privacy') {
    card.appendChild(
      makeRow(
        'Nova Gizlilik Kalkanı',
        'Tüm sitelerde reklam ve izleyici engelleme motorunu etkinleştirir.',
        makeToggle(shield.enabled, () => ctx.updateShield({ enabled: !shield.enabled })),
      ),
    );
    card.appendChild(
      makeRow(
        'Üçüncü Taraf İzleyici Engelleme',
        'Analitik ve reklam izleyicilerini sayfa yüklenmeden tespit edip engeller.',
        makeToggle(shield.blockTrackers, () => ctx.updateShield({ blockTrackers: !shield.blockTrackers })),
      ),
    );
    card.appendChild(
      makeRow(
        'Yalnızca HTTPS Modu',
        'Şifresiz HTTP bağlantılarını otomatik olarak güvenli HTTPS’e yükseltir.',
        makeToggle(shield.httpsOnly, () => ctx.updateShield({ httpsOnly: !shield.httpsOnly })),
      ),
    );
    card.appendChild(
      makeRow(
        'Parmak İzi Koruması',
        'Canvas ve tarayıcı parmak izi toplama girişimlerine karşı koruma sağlar.',
        makeToggle(shield.blockFingerprinting, () =>
          ctx.updateShield({ blockFingerprinting: !shield.blockFingerprinting }),
        ),
      ),
    );
    card.appendChild(
      makeRow(
        'Tarama Geçmişini Temizle',
        'Kaydedilen tüm ziyaret geçmişini kalıcı olarak siler.',
        el('button', {
          type: 'button',
          className: 'btn-danger-soft',
          text: 'Geçmişi Temizle',
          onClick: () => ctx.clearHistory(),
        }),
      ),
    );
  } else if (activeSec === 'performance') {
    card.appendChild(
      makeRow(
        'Bellek Tasarrufu (Sekme Uyutma)',
        'Etkin olmayan sekmelerin RAM tüketimini düşürmek için uyutulmasına izin verir.',
        makeToggle(settings.memorySaver, () => ctx.updateSettings({ memorySaver: !settings.memorySaver })),
      ),
    );
    card.appendChild(
      makeRow(
        'Donanım İvmelendirme',
        'Uygun olduğunda grafik ve animasyon işlemleri için GPU hızlandırmasını kullanır.',
        makeToggle(settings.hardwareAcceleration, () =>
          ctx.updateSettings({ hardwareAcceleration: !settings.hardwareAcceleration }),
        ),
      ),
    );
  }

  content.appendChild(card);
  container.appendChild(el('div', { className: 'settings-layout' }, nav, content));
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 4. NOVA://HISTORY
 * ============================================================================ */
function renderHistoryPage(root, tab, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container narrow' });

  const searchInput = el('input', {
    type: 'text',
    className: 'field-input',
    style: { width: '240px' },
    placeholder: 'Geçmişte ara...',
  });

  const listCard = el('div', { className: 'card card-divide' });

  const renderRows = (filterText = '') => {
    listCard.replaceChildren();
    const q = filterText.trim().toLowerCase();
    const items = ctx.state.history.filter(
      (h) => !q || h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q),
    );
    if (items.length === 0) {
      listCard.appendChild(
        el('div', {
          className: 'card-pad',
          style: { textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' },
          text: q ? 'Aramayla eşleşen geçmiş kaydı bulunamadı.' : 'Tarama geçmişiniz temiz.',
        }),
      );
      return;
    }

    for (const item of items) {
      listCard.appendChild(
        el(
          'div',
          { className: 'list-row' },
          el(
            'button',
            {
              type: 'button',
              style: { flex: '1', minWidth: '0', textAlign: 'left' },
              onClick: () => ctx.navigateTab(tab.id, item.url),
            },
            el('div', { className: 'truncate', style: { fontSize: '13px', fontWeight: '500' }, text: item.title }),
            el('div', {
              className: 'mono truncate',
              style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' },
              text: item.url,
            }),
          ),
          el('span', {
            className: 'tabular',
            style: { fontSize: '11px', color: 'var(--text-muted)', flexShrink: '0' },
            text: formatTimeAgo(item.visitedAt),
          }),
          el(
            'button',
            {
              type: 'button',
              className: 'inline-icon-btn',
              title: 'Kaydı sil',
              onClick: () => {
                ctx.deleteHistoryItem(item.id);
              },
            },
            svgIcon('trash', 14),
          ),
        ),
      );
    }
  };

  searchInput.addEventListener('input', () => renderRows(searchInput.value));

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('history', 20), el('h1', { className: 'page-title', text: 'Tarama Geçmişi' })),
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
        searchInput,
        el('button', {
          type: 'button',
          className: 'btn-danger-soft',
          text: 'Tümünü Temizle',
          onClick: () => ctx.clearHistory(),
        }),
      ),
    ),
  );

  renderRows();
  container.appendChild(listCard);
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 5. NOVA://BOOKMARKS (Add, Inline Edit, Delete, Filter, JSON Export)
 * ============================================================================ */
function renderBookmarksPage(root, tab, ctx) {
  const ui = ctx.ui.bookmarks;
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container' });

  const folders = ['Tümü', ...Array.from(new Set(ctx.state.bookmarks.map((b) => b.folder || 'Genel')))];
  if (!folders.includes(ui.folder)) ui.folder = 'Tümü';

  const searchInput = el('input', {
    type: 'text',
    className: 'field-input',
    style: { width: '210px' },
    placeholder: 'Yer imlerinde ara...',
    value: ui.query || '',
  });

  // Add bookmark form
  const addTitle = el('input', {
    type: 'text',
    className: 'field-input',
    style: { flex: '1', minWidth: '140px' },
    placeholder: 'Başlık',
  });
  const addUrl = el('input', {
    type: 'text',
    className: 'field-input mono',
    style: { flex: '1.5', minWidth: '180px' },
    placeholder: 'https://ornek.com',
  });
  const addFolder = el('input', {
    type: 'text',
    className: 'field-input',
    style: { width: '130px' },
    placeholder: 'Klasör (Genel)',
    value: 'Genel',
  });

  const addForm = el(
    'form',
    {
      className: 'card card-pad',
      style: { marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
      onSubmit: (e) => {
        e.preventDefault();
        const normalized = normalizeShortcutUrl(addUrl.value);
        if (!normalized) return;
        ctx.addBookmark({
          title: addTitle.value.trim() || extractHostname(normalized),
          url: normalized,
          folder: addFolder.value.trim() || 'Genel',
        });
        addTitle.value = '';
        addUrl.value = '';
      },
    },
    addTitle,
    addUrl,
    addFolder,
    el('button', { type: 'submit', className: 'btn-primary', text: 'Yer İmi Ekle' }),
  );

  const listCard = el('div', { className: 'card card-divide' });

  const renderRows = () => {
    listCard.replaceChildren();
    const q = (ui.query || '').trim().toLowerCase();
    const items = ctx.state.bookmarks.filter((b) => {
      const folderOk = ui.folder === 'Tümü' || (b.folder || 'Genel') === ui.folder;
      const queryOk = !q || b.title.toLowerCase().includes(q) || b.url.toLowerCase().includes(q);
      return folderOk && queryOk;
    });

    if (items.length === 0) {
      listCard.appendChild(
        el('div', {
          className: 'card-pad',
          style: { textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' },
          text: 'Bu filtrede yer imi bulunamadı.',
        }),
      );
      return;
    }

    for (const bm of items) {
      if (ui.editingId === bm.id) {
        const editTitle = el('input', { type: 'text', className: 'field-input', style: { flex: '1', minWidth: '130px' }, value: bm.title });
        const editUrl = el('input', { type: 'text', className: 'field-input mono', style: { flex: '1.4', minWidth: '180px' }, value: bm.url });
        const editFolder = el('input', { type: 'text', className: 'field-input', style: { width: '120px' }, value: bm.folder || 'Genel' });
        listCard.appendChild(
          el(
            'form',
            {
              className: 'list-row',
              style: { flexWrap: 'wrap', gap: '8px' },
              onSubmit: (e) => {
                e.preventDefault();
                const norm = normalizeShortcutUrl(editUrl.value);
                if (!norm) return;
                ui.editingId = null;
                ctx.updateBookmark(bm.id, {
                  title: editTitle.value.trim() || extractHostname(norm),
                  url: norm,
                  folder: editFolder.value.trim() || 'Genel',
                });
              },
            },
            editTitle,
            editUrl,
            editFolder,
            el('button', { type: 'submit', className: 'btn-primary', style: { height: '32px' }, text: 'Kaydet' }),
            el('button', {
              type: 'button',
              className: 'btn-secondary',
              style: { height: '32px' },
              text: 'İptal',
              onClick: () => {
                ui.editingId = null;
                renderRows();
              },
            }),
          ),
        );
        continue;
      }

      listCard.appendChild(
        el(
          'div',
          { className: 'list-row' },
          el(
            'button',
            {
              type: 'button',
              style: { flex: '1', minWidth: '0', textAlign: 'left' },
              onClick: () => ctx.navigateTab(tab.id, bm.url),
            },
            el('div', { className: 'truncate', style: { fontSize: '13px', fontWeight: '500' }, text: bm.title }),
            el('div', {
              className: 'mono truncate',
              style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' },
              text: `${bm.folder || 'Genel'} · ${bm.url}`,
            }),
          ),
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '4px', flexShrink: '0' } },
            el(
              'button',
              {
                type: 'button',
                className: 'inline-icon-btn',
                title: 'Düzenle',
                onClick: () => {
                  ui.editingId = bm.id;
                  renderRows();
                },
              },
              svgIcon('pencil', 14),
            ),
            el(
              'button',
              {
                type: 'button',
                className: 'inline-icon-btn',
                title: 'Sil',
                onClick: () => ctx.deleteBookmark(bm.id),
              },
              svgIcon('trash', 14),
            ),
          ),
        ),
      );
    }
  };

  searchInput.addEventListener('input', () => {
    ui.query = searchInput.value;
    renderRows();
  });

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('bookmark', 20), el('h1', { className: 'page-title', text: 'Yer İmleri Yöneticisi' })),
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
        searchInput,
        el(
          'button',
          {
            type: 'button',
            className: 'btn-secondary',
            onClick: () => {
              const json = JSON.stringify(ctx.state.bookmarks, null, 2);
              const size = downloadTextFile('nova-yer-imleri.json', json, 'application/json;charset=utf-8');
              ctx.recordDownload({ filename: 'nova-yer-imleri.json', sourceUrl: 'nova://bookmarks', sizeBytes: size });
            },
          },
          svgIcon('download', 14),
          'JSON Dışa Aktar',
        ),
      ),
    ),
  );

  container.appendChild(addForm);

  // Folder filter segmented control
  container.appendChild(
    el(
      'div',
      { style: { marginBottom: '14px' } },
      el(
        'div',
        { className: 'segmented' },
        ...folders.map((folder) =>
          el('button', {
            type: 'button',
            className: `seg-btn${ui.folder === folder ? ' active' : ''}`,
            text: folder,
            onClick: () => {
              ui.folder = folder;
              renderBookmarksPage(root, tab, ctx);
            },
          }),
        ),
      ),
    ),
  );

  renderRows();
  container.appendChild(listCard);
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 6. NOVA://EXTENSIONS (Manifest V3 Manager + Developer Mode)
 * ============================================================================ */
function renderExtensionsPage(root, ctx) {
  const ui = ctx.ui.extensions;
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container' });

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('puzzle', 20), el('h1', { className: 'page-title', text: 'Uzantılar (Manifest V3)' })),
      el('button', {
        type: 'button',
        className: ui.devMode ? 'btn-primary' : 'btn-secondary',
        text: ui.devMode ? 'Geliştirici Modu: Açık' : 'Geliştirici Modu',
        onClick: () => {
          ui.devMode = !ui.devMode;
          renderExtensionsPage(root, ctx);
        },
      }),
    ),
  );

  if (ui.devMode) {
    const nameInput = el('input', { type: 'text', className: 'field-input', style: { flex: '1', minWidth: '160px' }, placeholder: 'Uzantı adı' });
    const descInput = el('input', { type: 'text', className: 'field-input', style: { flex: '1.6', minWidth: '200px' }, placeholder: 'Kısa açıklama' });
    container.appendChild(
      el(
        'form',
        {
          className: 'card card-pad',
          style: { marginBottom: '18px', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' },
          onSubmit: (e) => {
            e.preventDefault();
            if (!nameInput.value.trim()) return;
            ctx.addCustomExtension({
              name: nameInput.value.trim(),
              description: descInput.value.trim() || 'Yerel Manifest V3 paketi.',
            });
          },
        },
        nameInput,
        descInput,
        el('button', { type: 'submit', className: 'btn-primary', text: 'Paketlenmemiş Yükle' }),
      ),
    );
  }

  const grid = el('div', { className: 'ext-grid' });
  for (const ext of ctx.state.extensions) {
    grid.appendChild(
      el(
        'div',
        { className: 'card card-pad', style: { display: 'flex', flexDirection: 'column', gap: '12px' } },
        el(
          'div',
          { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' } },
          el(
            'div',
            null,
            el('div', { style: { fontSize: '14px', fontWeight: '600' }, text: ext.name }),
            el('div', { className: 'mono', style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }, text: `v${ext.version} · Manifest V3` }),
          ),
          el('button', {
            type: 'button',
            className: ext.enabled ? 'btn-primary' : 'btn-secondary',
            style: { height: '28px', padding: '0 10px' },
            text: ext.enabled ? 'Etkin' : 'Kapalı',
            onClick: () => ctx.toggleExtension(ext.id),
          }),
        ),
        el('p', { style: { margin: '0', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.55' }, text: ext.description }),
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--border)' } },
          el('span', { className: 'mono', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: (ext.permissions || []).join(', ') }),
          el(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
            el(
              'button',
              {
                type: 'button',
                className: 'text-action-btn',
                onClick: () => ctx.togglePinExtension(ext.id),
              },
              svgIcon('pin', 12),
              ext.pinned ? 'Sabitlemeyi Kaldır' : 'Araç Çubuğuna Sabitle',
            ),
            ext.custom
              ? el(
                  'button',
                  {
                    type: 'button',
                    className: 'inline-icon-btn',
                    title: 'Uzantıyı kaldır',
                    onClick: () => ctx.deleteExtension(ext.id),
                  },
                  svgIcon('trash', 13),
                )
              : null,
          ),
        ),
      ),
    );
  }

  container.appendChild(grid);
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 7. NOVA://FLAGS
 * ============================================================================ */
function renderFlagsPage(root, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container narrow' });

  const searchInput = el('input', {
    type: 'text',
    className: 'field-input',
    style: { width: '240px' },
    placeholder: 'Bayraklarda ara...',
  });

  const listCard = el('div', { className: 'card card-divide' });

  const renderRows = (q = '') => {
    listCard.replaceChildren();
    const term = q.trim().toLowerCase();
    const flags = ctx.state.flags.filter(
      (f) => !term || f.name.toLowerCase().includes(term) || f.id.toLowerCase().includes(term) || f.description.toLowerCase().includes(term),
    );
    for (const flag of flags) {
      const sel = el(
        'select',
        {
          className: 'field-select',
          onChange: (e) => ctx.setFlagValue(flag.id, e.target.value),
        },
        el('option', { value: 'default', text: 'Varsayılan' }),
        el('option', { value: 'enabled', text: 'Etkin' }),
        el('option', { value: 'disabled', text: 'Devre Dışı' }),
      );
      sel.value = flag.value;

      listCard.appendChild(
        el(
          'div',
          { className: 'setting-row' },
          el(
            'div',
            { style: { minWidth: '0' } },
            el('div', { style: { fontSize: '13px', fontWeight: '600' }, text: flag.name }),
            el('div', { style: { fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }, text: flag.description }),
            el('div', { className: 'mono', style: { fontSize: '11px', color: 'var(--accent-text)', marginTop: '4px' }, text: `#${flag.id}` }),
          ),
          sel,
        ),
      );
    }
  };

  searchInput.addEventListener('input', () => renderRows(searchInput.value));

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('sliders', 20), el('h1', { className: 'page-title', text: 'Deneysel Özellikler (nova://flags)' })),
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
        searchInput,
        el('button', {
          type: 'button',
          className: 'btn-secondary',
          text: 'Tümünü Sıfırla',
          onClick: () => ctx.resetFlags(),
        }),
      ),
    ),
  );

  renderRows();
  container.appendChild(listCard);
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 8. NOVA://DOWNLOADS
 * ============================================================================ */
function renderDownloadsPage(root, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container narrow' });

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('download', 20), el('h1', { className: 'page-title', text: 'İndirilenler' })),
      el('button', {
        type: 'button',
        className: 'btn-danger-soft',
        text: 'Listeyi Temizle',
        onClick: () => ctx.clearDownloads(),
      }),
    ),
  );

  const card = el('div', { className: 'card card-divide' });
  if (ctx.state.downloads.length === 0) {
    card.appendChild(
      el('div', {
        className: 'card-pad',
        style: { textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' },
        text: 'Henüz indirilen dosya yok. Yer imlerini dışa aktarabilir veya Okuyucu Modu makalelerini kaydedebilirsiniz.',
      }),
    );
  } else {
    for (const dl of ctx.state.downloads) {
      card.appendChild(
        el(
          'div',
          { className: 'list-row' },
          el(
            'div',
            { style: { minWidth: '0', flex: '1' } },
            el('div', { className: 'truncate', style: { fontSize: '13px', fontWeight: '600' }, text: dl.filename }),
            el('div', {
              className: 'mono truncate',
              style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' },
              text: `${dl.sourceUrl} · ${formatBytes(dl.sizeBytes)} · ${dl.status}`,
            }),
          ),
          el('span', { className: 'tabular', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: formatTimeAgo(dl.createdAt) }),
        ),
      );
    }
  }

  container.appendChild(card);
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 9. NOVA://TASKMANAGER
 * ============================================================================ */
function renderTaskManagerPage(root, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container' });

  const totalMem = ctx.state.tabs.reduce((acc, t) => acc + (t.sleeping ? 8 : t.memoryMB), 0) + 118;

  container.appendChild(
    el(
      'div',
      { className: 'page-header' },
      el('div', { className: 'page-title-row' }, svgIcon('activity', 20), el('h1', { className: 'page-title', text: 'Görev Yöneticisi' })),
      el('div', {
        className: 'mono tabular',
        style: { fontSize: '12px', color: 'var(--text-secondary)' },
        text: `Toplam Bellek: ${totalMem} MB · ${ctx.state.tabs.length} Sekme İşlemi`,
      }),
    ),
  );

  const table = el('table', { className: 'data-table' });
  table.appendChild(
    el(
      'thead',
      null,
      el(
        'tr',
        null,
        el('th', { text: 'İşlem / Sekme' }),
        el('th', { text: 'Çalışma Alanı' }),
        el('th', { text: 'Durum' }),
        el('th', { className: 'right', text: 'Bellek' }),
        el('th', { className: 'right', text: 'Eylem' }),
      ),
    ),
  );

  const tbody = el('tbody');
  // Core Chromium process row
  tbody.appendChild(
    el(
      'tr',
      null,
      el('td', { style: { fontWeight: '600' }, text: 'Nova Tarayıcı Çekirdeği (Chromium / Blink / V8)' }),
      el('td', { style: { color: 'var(--text-muted)' }, text: 'Sistem' }),
      el('td', { style: { color: 'var(--success)' }, text: 'Çalışıyor' }),
      el('td', { className: 'right mono tabular', text: '118 MB' }),
      el('td', { className: 'right', style: { color: 'var(--text-muted)' }, text: 'Korumalı' }),
    ),
  );

  for (const t of ctx.state.tabs) {
    const ws = ctx.state.workspaces.find((w) => w.id === t.workspaceId);
    const isActive = t.id === ctx.state.activeTabId;
    tbody.appendChild(
      el(
        'tr',
        null,
        el(
          'td',
          null,
          el('div', { style: { fontWeight: '500' }, text: t.title }),
          el('div', { className: 'mono', style: { fontSize: '11px', color: 'var(--text-muted)' }, text: extractHostname(t.url) }),
        ),
        el('td', { text: ws ? ws.name : 'Genel' }),
        el('td', {
          style: { color: t.sleeping ? 'var(--warning)' : isActive ? 'var(--accent-text)' : 'var(--text-secondary)' },
          text: t.sleeping ? 'Uyuyor' : isActive ? 'Aktif' : 'Çalışıyor',
        }),
        el('td', { className: 'right mono tabular', text: `${t.sleeping ? 8 : t.memoryMB} MB` }),
        el(
          'td',
          { className: 'right' },
          el(
            'div',
            { style: { display: 'inline-flex', gap: '6px' } },
            el('button', {
              type: 'button',
              className: 'btn-secondary',
              style: { height: '28px', padding: '0 10px' },
              text: t.sleeping ? 'Uyandır' : 'Uyut',
              disabled: isActive,
              onClick: () => (t.sleeping ? ctx.wakeTab(t.id) : ctx.sleepTab(t.id)),
            }),
            el('button', {
              type: 'button',
              className: 'btn-danger-soft',
              style: { height: '28px', padding: '0 10px' },
              text: 'Sonlandır',
              disabled: ctx.state.tabs.length <= 1,
              onClick: () => ctx.closeTab(t.id),
            }),
          ),
        ),
      ),
    );
  }

  table.appendChild(tbody);
  container.appendChild(el('div', { className: 'card', style: { overflowX: 'auto' } }, table));
  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * 10. NOVA://ABOUT (Developer Credit: Yunus Emre Yıldız)
 * ============================================================================ */
function renderAboutPage(root, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const container = el('div', { className: 'page-container narrow' });

  // Hero identity card
  container.appendChild(
    el(
      'div',
      { className: 'card card-pad', style: { marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' } },
      novaLogoSvg(48),
      el(
        'div',
        { style: { flex: '1', minWidth: '220px' } },
        el('h1', { style: { margin: '0 0 4px', fontSize: '20px', fontWeight: '700' }, text: 'Nova Browser' }),
        el('div', {
          style: { fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' },
          text: 'Chromium Tabanlı Gelişmiş Web Tarayıcı Sistemi · Saf HTML5, CSS3 ve JavaScript Mimari Sürümü',
        }),
        el('div', {
          className: 'mono tabular',
          style: { fontSize: '12px', color: 'var(--text-muted)' },
          text: 'Sürüm 134.0.6998.118 (Resmi Derleme, 64-bit)',
        }),
      ),
      el('button', {
        type: 'button',
        className: 'btn-secondary',
        text: 'Sistem Raporu İndir',
        onClick: () => {
          const report = [
            'Nova Browser Sistem Raporu',
            '==========================',
            'Geliştirici: Yunus Emre Yıldız',
            'Sürüm: 134.0.6998.118 (Chromium / Blink / V8)',
            'Ön Yüz Teknolojisi: Saf HTML5 + CSS3 + Vanilla JavaScript',
            `Açık Sekme Sayısı: ${ctx.state.tabs.length}`,
            `Çalışma Alanı Sayısı: ${ctx.state.workspaces.length}`,
            `Engellenen İzleyici: ${ctx.state.shield.totalBlocked}`,
            `Tarih: ${new Date().toLocaleString('tr-TR')}`,
          ].join('\n');
          const size = downloadTextFile('nova-sistem-raporu.txt', report);
          ctx.recordDownload({ filename: 'nova-sistem-raporu.txt', sourceUrl: 'nova://about', sizeBytes: size });
        },
      }),
    ),
  );

  // Prominent Developer Card
  container.appendChild(
    el(
      'div',
      { className: 'card card-pad', style: { marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '14px' } },
      el(
        'div',
        {
          style: {
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            background: 'var(--accent-soft)',
            color: 'var(--accent-text)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: '0',
          },
        },
        svgIcon('user', 20),
      ),
      el(
        'div',
        null,
        el('div', { style: { fontSize: '11px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }, text: 'Geliştirici' }),
        el('div', { style: { fontSize: '17px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }, text: 'Yunus Emre Yıldız' }),
        el('div', { style: { fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }, text: 'Nova Browser Sistem Mimarisi ve Arayüz Geliştirme' }),
      ),
    ),
  );

  // Architecture Specs Table
  const specs = [
    ['Geliştirici', 'Yunus Emre Yıldız'],
    ['Tarayıcı Motoru', 'Chromium 134 · Blink İşleme Motoru'],
    ['JavaScript Motoru', 'V8 13.4.114 · Saf ES2022 Arayüz'],
    ['Gizlilik Katmanı', 'Nova Shield (İzleyici Engelleme + Yalnızca HTTPS + Parmak İzi Koruması)'],
    ['Öne Çıkan Özellikler', 'Çalışma Alanları, Yatay/Dikey Sekmeler, Bölünmüş Ekran, Okuyucu Modu, DevTools, Yan Panel'],
  ];

  const specCard = el('div', { className: 'card card-divide', style: { marginBottom: '20px' } });
  for (const [k, v] of specs) {
    specCard.appendChild(
      el(
        'div',
        { className: 'list-row' },
        el('span', { style: { fontSize: '12px', color: 'var(--text-muted)', fontWeight: '500' }, text: k }),
        el('span', { style: { fontSize: '12px', fontWeight: '600', textAlign: 'right' }, text: v }),
      ),
    );
  }
  container.appendChild(specCard);

  // Keyboard Shortcuts
  const shortcuts = [
    ['Ctrl + K / Cmd + K', 'Hızlı Komut Paletini Aç'],
    ['Ctrl + L / Cmd + L', 'Adres Çubuğuna Odaklan'],
    ['Ctrl + Shift + T', 'Son Kapatılan Sekmeyi Geri Aç'],
    ['F12', 'Geliştirici Araçlarını Aç / Kapat'],
    ['Esc', 'Açık Menüleri ve Paleti Kapat'],
  ];
  const scCard = el('div', { className: 'card card-divide' });
  scCard.appendChild(
    el('div', { style: { padding: '12px 16px', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }, text: 'Klavye Kısayolları' }),
  );
  for (const [keys, label] of shortcuts) {
    scCard.appendChild(
      el(
        'div',
        { className: 'list-row' },
        el('span', { style: { fontSize: '12px' }, text: label }),
        el('span', { className: 'mono', style: { fontSize: '11px', color: 'var(--accent-text)' }, text: keys }),
      ),
    );
  }
  container.appendChild(scCard);

  scroll.appendChild(container);
  root.replaceChildren(scroll);
}

/* ============================================================================
 * HYBRID WEB VIEWPORT (Live Web <iframe> + Structured Reader Mode)
 * ============================================================================ */
function renderWebViewport(root, tab, ctx) {
  if (!isSafeHttpUrl(tab.url)) {
    root.replaceChildren(
      el(
        'div',
        { className: 'page-scroll', style: { display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' } },
        el('div', { className: 'card card-pad', text: 'Güvenli olmayan veya desteklenmeyen URL engellendi.' }),
      ),
    );
    return;
  }

  // Trigger metadata inspection in background if not cached
  const cached = ctx.session.pageCache.get(tab.url);
  if (!cached && !ctx.session.fetchingUrls.has(tab.url)) {
    ctx.fetchPageMetadata(tab.url, tab.id);
  }

  if (tab.viewMode === 'reader') {
    renderReaderMode(root, tab, cached, ctx);
    return;
  }

  // Live Web Mode
  const wrap = el('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column', overflow: 'hidden' } });

  if (cached && cached.frameAllowed === false) {
    wrap.appendChild(
      el(
        'div',
        { className: 'frame-banner' },
        el(
          'span',
          { style: { color: 'var(--text-primary)' } },
          'Bu site güvenlik politikası (X-Frame-Options / CSP) nedeniyle gömülü çerçeveyi kısıtlayabilir.',
        ),
        el(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
          el(
            'button',
            {
              type: 'button',
              className: 'btn-primary',
              style: { height: '28px', padding: '0 12px' },
              onClick: () => ctx.setTabViewMode(tab.id, 'reader'),
            },
            svgIcon('bookOpen', 13),
            'Okuyucu Moduna Geç',
          ),
        ),
      ),
    );
  }

  const iframeWrap = el('div', { className: 'web-iframe-wrap' });
  const zoomScale = (tab.zoom || 100) / 100;
  const iframe = el('iframe', {
    className: 'web-iframe',
    src: tab.url,
    title: tab.title || extractHostname(tab.url),
    sandbox: 'allow-same-origin allow-scripts allow-forms allow-popups',
    referrerpolicy: 'no-referrer',
    style:
      zoomScale !== 1
        ? {
            transform: `scale(${zoomScale})`,
            transformOrigin: '0 0',
            width: `${100 / zoomScale}%`,
            height: `${100 / zoomScale}%`,
          }
        : undefined,
  });
  iframeWrap.appendChild(iframe);
  wrap.appendChild(iframeWrap);
  root.replaceChildren(wrap);
}

function renderReaderMode(root, tab, pageData, ctx) {
  const scroll = el('div', { className: 'page-scroll' });
  const fontSize = ctx.state.settings.readerFontSize || 17;

  // Sticky Reader Toolbar
  const toolbar = el(
    'div',
    { className: 'reader-toolbar' },
    el(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: '8px', minWidth: '0' } },
      svgIcon('bookOpen', 15),
      el('span', { style: { fontWeight: '600' }, text: 'Nova Okuyucu Modu' }),
      el('span', { className: 'mono truncate', style: { color: 'var(--text-muted)' }, text: extractHostname(tab.url) }),
    ),
    el(
      'div',
      { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
      el('button', {
        type: 'button',
        className: 'btn-secondary',
        style: { height: '28px', padding: '0 9px' },
        text: 'A-',
        onClick: () => ctx.updateSettings({ readerFontSize: Math.max(13, fontSize - 2) }),
      }),
      el('button', {
        type: 'button',
        className: 'btn-secondary',
        style: { height: '28px', padding: '0 9px' },
        text: 'A+',
        onClick: () => ctx.updateSettings({ readerFontSize: Math.min(26, fontSize + 2) }),
      }),
      el(
        'button',
        {
          type: 'button',
          className: 'btn-secondary',
          style: { height: '28px', padding: '0 10px' },
          onClick: () => ctx.addToReadingList({ title: (pageData && pageData.title) || tab.title, url: tab.url }),
        },
        svgIcon('bookmark', 13),
        'Okuma Listesi',
      ),
      pageData && !pageData.error
        ? el(
            'button',
            {
              type: 'button',
              className: 'btn-secondary',
              style: { height: '28px', padding: '0 10px' },
              onClick: () => {
                const textContent = [
                  pageData.title || tab.title,
                  pageData.finalUrl || tab.url,
                  '',
                  pageData.description || '',
                  '',
                  ...(pageData.paragraphs || []),
                ].join('\n\n');
                const safeName = `${extractHostname(tab.url).replace(/[^a-z0-9.-]/gi, '_')}.txt`;
                const size = downloadTextFile(safeName, textContent);
                ctx.recordDownload({ filename: safeName, sourceUrl: tab.url, sizeBytes: size });
              },
            },
            svgIcon('download', 13),
            'Kaydet (.txt)',
          )
        : null,
      el(
        'button',
        {
          type: 'button',
          className: 'btn-primary',
          style: { height: '28px', padding: '0 12px' },
          onClick: () => ctx.setTabViewMode(tab.id, 'live'),
        },
        svgIcon('globe', 13),
        'Canlı Görünüm',
      ),
    ),
  );
  scroll.appendChild(toolbar);

  const article = el('article', { className: 'reader-article', style: { fontSize: `${fontSize}px` } });

  if (!pageData) {
    article.appendChild(
      el('p', {
        style: { color: 'var(--text-muted)', fontSize: '14px' },
        text: 'Sayfa içeriği ayrıştırılıyor ve dikkat dağıtıcı öğelerden temizleniyor...',
      }),
    );
  } else if (pageData.error) {
    article.appendChild(
      el(
        'div',
        { className: 'card card-pad' },
        el('h2', { style: { margin: '0 0 8px', fontSize: '16px', color: 'var(--danger)' }, text: 'Sayfa Okuyucu Modunda Yüklenemedi' }),
        el('p', { style: { margin: '0 0 14px', fontSize: '13px', color: 'var(--text-secondary)' }, text: pageData.error }),
        el('button', {
          type: 'button',
          className: 'btn-primary',
          text: 'Tekrar Dene',
          onClick: () => {
            ctx.session.pageCache.delete(tab.url);
            ctx.fetchPageMetadata(tab.url, tab.id, true);
          },
        }),
      ),
    );
  } else {
    article.appendChild(
      el('div', {
        className: 'mono tabular',
        style: { fontSize: '12px', color: 'var(--text-muted)' },
        text: `${pageData.hostname || extractHostname(tab.url)} · HTTP ${pageData.status || 200} · ${pageData.durationMs || 0} ms · ${formatBytes(pageData.bytes || 0)}`,
      }),
    );
    article.appendChild(el('h1', { text: pageData.title || tab.title }));

    if (pageData.description) {
      article.appendChild(
        el('p', {
          style: { color: 'var(--text-secondary)', fontSize: `${Math.max(14, fontSize - 1)}px`, marginBottom: '20px' },
          text: pageData.description,
        }),
      );
    }

    if (pageData.ogImage && isSafeHttpUrl(pageData.ogImage)) {
      article.appendChild(
        el('img', {
          src: pageData.ogImage,
          alt: pageData.title || 'Kapak görseli',
          style: {
            width: '100%',
            maxHeight: '360px',
            objectFit: 'cover',
            borderRadius: '12px',
            marginBottom: '24px',
            border: '1px solid var(--border)',
          },
        }),
      );
    }

    const headings = Array.isArray(pageData.headings) ? pageData.headings : [];
    const paragraphs = Array.isArray(pageData.paragraphs) ? pageData.paragraphs : [];

    if (paragraphs.length === 0 && headings.length === 0) {
      article.appendChild(
        el('p', {
          style: { color: 'var(--text-muted)', fontSize: '14px' },
          text: 'Bu sayfada çıkarılabilir uzun metin bulunamadı. Canlı Görünüm ile inceleyebilirsiniz.',
        }),
      );
    } else {
      for (const p of paragraphs) {
        article.appendChild(el('p', { style: { marginBottom: '16px' }, text: p }));
      }
      if (headings.length > 0) {
        article.appendChild(
          el('h2', { style: { fontSize: '16px', marginTop: '28px', marginBottom: '10px', color: 'var(--text-primary)' }, text: 'Sayfa Başlıkları' }),
        );
        const ul = el('ul', { style: { paddingLeft: '18px', margin: '0 0 24px', fontSize: '14px', color: 'var(--text-secondary)' } });
        for (const h of headings.slice(0, 15)) {
          ul.appendChild(el('li', { style: { marginBottom: '6px' }, text: typeof h === 'string' ? h : h.text || '' }));
        }
        article.appendChild(ul);
      }
    }

    const links = Array.isArray(pageData.links) ? pageData.links.filter((l) => l && isSafeHttpUrl(l.href)).slice(0, 12) : [];
    if (links.length > 0) {
      article.appendChild(
        el('h2', { style: { fontSize: '15px', marginTop: '28px', marginBottom: '12px' }, text: 'Sayfadaki Bağlantılar' }),
      );
      const grid = el('div', { className: 'reader-links-grid' });
      for (const lnk of links) {
        grid.appendChild(
          el(
            'button',
            {
              type: 'button',
              className: 'card',
              style: { padding: '10px 12px', textAlign: 'left', fontSize: '12px' },
              onClick: () => ctx.navigateTab(tab.id, lnk.href, 'reader'),
            },
            el('div', { className: 'truncate', style: { fontWeight: '500', color: 'var(--accent-text)' }, text: lnk.text || lnk.href }),
            el('div', { className: 'mono truncate', style: { fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }, text: extractHostname(lnk.href) }),
          ),
        );
      }
      article.appendChild(grid);
    }
  }

  scroll.appendChild(article);
  root.replaceChildren(scroll);
}
