/**
 * meals-page.js — Thực Đơn Các Bữa Ăn Trong Ngày (Bilingual VI / EN)
 */
(function () {
  const state = {
    config: null,
    data: null,
    mealTime: 'all',
    healthFilter: 'all',
    quoteIndex: 0,
  };

  const els = {
    mascotBox: document.getElementById('mealsMascotBox'),
    mascotQuote: document.getElementById('mealsMascotQuote'),
    mealTimeTabs: document.getElementById('mealTimeTabs'),
    mealHealthChips: document.getElementById('mealHealthChips'),
    mealCountText: document.getElementById('mealCountText'),
    traysGrid: document.getElementById('mealTraysGrid'),
    emptyState: document.getElementById('mealsEmptyState'),
    resetBtn: document.getElementById('resetMealsBtn'),
    modal: document.getElementById('shoppingModal'),
    modalBody: document.getElementById('shoppingModalBody'),
    closeModalBtn: document.getElementById('closeShoppingModal'),
    menuToggle: document.getElementById('menuToggle'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    currentYear: document.getElementById('currentYear'),
  };

  const tr = (key, fallback) => (window.I18n ? window.I18n.t(key, fallback) : fallback);
  const dUrl = (p) => (window.I18n ? window.I18n.dataUrl(p) : p);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function loadJson(path) {
    const res = await fetch(dUrl(path));
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
    return res.json();
  }

  function applyConfig(config) {
    if (!config) return;
    document.querySelectorAll('[data-brand-name]').forEach((el) => {
      el.textContent = config.brandName;
    });
    if (config.facebookPageUrl) {
      document.querySelectorAll('[data-fb-link]').forEach((el) => el.setAttribute('href', config.facebookPageUrl));
    }
  }

  function getFilteredTrays() {
    const trays = state.data?.mealTrays || [];
    return trays.filter((tray) => {
      if (state.mealTime !== 'all' && tray.mealTime !== state.mealTime) return false;
      if (state.healthFilter !== 'all' && !tray.healthTags.includes(state.healthFilter)) return false;
      return true;
    });
  }

  function renderTrays() {
    const filtered = getFilteredTrays();
    if (els.mealCountText) {
      els.mealCountText.textContent =
        filtered.length > 0
          ? tr('common.foundTrays', 'Mèo gợi ý {count} mâm cơm tròn vị cho bạn!').replace('{count}', String(filtered.length))
          : tr('common.noTrays', 'Chưa có mâm cơm khớp bộ lọc này');
    }

    if (!filtered.length) {
      els.traysGrid.innerHTML = '';
      if (els.emptyState) els.emptyState.hidden = false;
      return;
    }

    const whyPrefix = tr('common.whyGoodPrefix', '🐾 Điểm cộng dinh dưỡng:');
    const chkBtn = tr('common.shoppingChecklist', '🛒 Checklist đi chợ');
    const lblMin = tr('common.minutes', 'phút');

    if (els.emptyState) els.emptyState.hidden = true;
    els.traysGrid.innerHTML = filtered
      .map(
        (tray) => `
        <article class="tray-card parchment-card">
          <div class="dish-meta-top">
            <span class="wood-chip">${escapeHtml(tray.mealTimeLabel)}</span>
            <span class="dish-type-pill">🔥 ~${escapeHtml(tray.totalKcal)} kcal</span>
          </div>
          <h3 class="dish-title">${escapeHtml(tray.title)}</h3>
          <div class="dish-health-badges">
            ${tray.healthLabels.map((lbl) => `<span class="health-pill">✦ ${escapeHtml(lbl)}</span>`).join('')}
          </div>
          <ul class="tray-courses">
            ${tray.courses
              .map((c) => `<li><span class="course-role">${escapeHtml(c.role)}:</span> <span>${escapeHtml(c.name)}</span></li>`)
              .join('')}
          </ul>
          <p class="tray-why"><strong>${escapeHtml(whyPrefix)}</strong> ${escapeHtml(tray.whyGood)}</p>
          <div class="dish-footer">
            <span>⏱ ${escapeHtml(tray.prepTime)} ${escapeHtml(lblMin)} · ${escapeHtml(tray.cost)}</span>
            <button type="button" class="btn btn-sky btn-sm" data-open-shopping="${escapeHtml(tray.id)}">${escapeHtml(chkBtn)}</button>
          </div>
        </article>`
      )
      .join('');

    els.traysGrid.querySelectorAll('[data-open-shopping]').forEach((btn) => {
      btn.addEventListener('click', () => openShoppingModal(btn.getAttribute('data-open-shopping')));
    });
  }

  function openShoppingModal(trayId) {
    const tray = state.data?.mealTrays?.find((t) => t.id === trayId);
    if (!tray || !els.modal || !els.modalBody) return;

    els.modalBody.innerHTML = `
      <span class="wood-chip">${escapeHtml(tray.mealTimeLabel)} · 🔥 ~${escapeHtml(tray.totalKcal)} kcal</span>
      <h3 class="modal-title" id="shoppingModalTitle">${escapeHtml(tray.title)}</h3>
      <p style="margin:0 0 14px;font-size:0.9rem;color:#5D4037;">${escapeHtml(tr('common.shoppingHint', 'Chạm vào từng nguyên liệu để đánh dấu đã mua khi đi chợ nhé!'))}</p>
      <div class="checklist-box">
        ${tray.shoppingList
          .map((item, idx) => `<label class="check-item"><input type="checkbox" id="chk-${idx}" /><span>${escapeHtml(item)}</span></label>`)
          .join('')}
      </div>
      <div class="modal-cat-note"><strong>${escapeHtml(tr('common.catSays', '🐾 Bếp Mèo nhắn:'))}</strong> ${escapeHtml(tray.whyGood)}</div>
      <div class="modal-actions"><button type="button" class="btn btn-cloud btn-sm" id="closeShoppingBottom">${escapeHtml(tr('common.closeChecklist', 'Đóng danh sách'))}</button></div>
    `;

    els.modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const closeBtn = document.getElementById('closeShoppingBottom');
    if (closeBtn) closeBtn.addEventListener('click', closeShoppingModal);
  }

  function closeShoppingModal() {
    if (!els.modal) return;
    els.modal.hidden = true;
    document.body.style.overflow = '';
  }

  function syncButtons(container, attr, value, isBtnStyle) {
    if (!container) return;
    container.querySelectorAll(`[${attr}]`).forEach((btn) => {
      const active = btn.getAttribute(attr) === value;
      btn.classList.toggle('active', active);
      if (isBtnStyle) {
        btn.classList.toggle('btn-sky', active);
        btn.classList.toggle('btn-cloud', !active);
      }
    });
  }

  function bindEvents() {
    if (els.mascotBox) {
      const cycle = () => {
        const quotes = state.data?.mascotQuotes || [];
        if (!quotes.length) return;
        state.quoteIndex = (state.quoteIndex + 1) % quotes.length;
        els.mascotQuote.textContent = quotes[state.quoteIndex];
      };
      els.mascotBox.addEventListener('click', cycle);
      els.mascotBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cycle();
        }
      });
    }

    if (els.mealTimeTabs) {
      els.mealTimeTabs.querySelectorAll('[data-meal-time]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.mealTime = btn.getAttribute('data-meal-time');
          syncButtons(els.mealTimeTabs, 'data-meal-time', state.mealTime, true);
          renderTrays();
        });
      });
    }

    if (els.mealHealthChips) {
      els.mealHealthChips.querySelectorAll('[data-meal-health]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.healthFilter = btn.getAttribute('data-meal-health');
          syncButtons(els.mealHealthChips, 'data-meal-health', state.healthFilter, false);
          renderTrays();
        });
      });
    }

    if (els.resetBtn) {
      els.resetBtn.addEventListener('click', () => {
        state.mealTime = 'all';
        state.healthFilter = 'all';
        syncButtons(els.mealTimeTabs, 'data-meal-time', 'all', true);
        syncButtons(els.mealHealthChips, 'data-meal-health', 'all', false);
        renderTrays();
      });
    }

    if (els.closeModalBtn) els.closeModalBtn.addEventListener('click', closeShoppingModal);
    if (els.modal) els.modal.addEventListener('click', (e) => { if (e.target === els.modal) closeShoppingModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && els.modal && !els.modal.hidden) closeShoppingModal(); });

    if (els.menuToggle && els.mobileDrawer) {
      els.menuToggle.addEventListener('click', () => {
        const isHidden = els.mobileDrawer.hidden;
        els.mobileDrawer.hidden = !isHidden;
        els.menuToggle.setAttribute('aria-expanded', String(isHidden));
      });
      els.mobileDrawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          els.mobileDrawer.hidden = true;
          els.menuToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
    if (els.currentYear) els.currentYear.textContent = String(new Date().getFullYear());
  }

  async function loadAndRender() {
    try {
      const [config, data] = await Promise.all([
        loadJson('data/site-config.json'),
        loadJson('data/meals-guide.json'),
      ]);
      state.config = config;
      state.data = data;
      applyConfig(config);
      if (data.mascotQuotes?.length && els.mascotQuote) {
        els.mascotQuote.textContent = data.mascotQuotes[state.quoteIndex % data.mascotQuotes.length];
      }
      renderTrays();
      if (window.LottieManager) window.LottieManager.initLottieElements(document);
    } catch (err) {
      console.error('[MealsPage] Failed to load:', err);
    }
  }

  async function init() {
    bindEvents();
    if (window.I18n) await window.I18n.ready();
    await loadAndRender();
    window.addEventListener('langchange', loadAndRender);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
