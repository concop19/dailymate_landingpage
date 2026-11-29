/**
 * app.js — Nấu Ăn Cùng Mèo / Cooking With Cat Home Hub (Bilingual VI / EN)
 */
(function () {
  const state = {
    config: null,
    healthGuides: [],
    dishes: [],
    activeHealthId: 'diabetes',
    filterHealth: 'all',
    filterRegion: 'all',
    filterType: 'all',
    searchQuery: '',
    quoteIndex: 0,
  };

  const els = {
    heroStats: document.getElementById('heroStats'),
    heroMascotBox: document.getElementById('heroMascotBox'),
    mascotQuoteText: document.getElementById('mascotQuoteText'),
    healthCardsGrid: document.getElementById('healthCardsGrid'),
    healthDetailPanel: document.getElementById('healthDetailPanel'),
    healthFilterChips: document.getElementById('healthFilterChips'),
    regionFilterChips: document.getElementById('regionFilterChips'),
    typeFilterChips: document.getElementById('typeFilterChips'),
    dishSearchInput: document.getElementById('dishSearchInput'),
    dishResultCount: document.getElementById('dishResultCount'),
    dishesGrid: document.getElementById('dishesGrid'),
    emptyState: document.getElementById('emptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    familyGrid: document.getElementById('familyGrid'),
    allergyGrid: document.getElementById('allergyGrid'),
    recipeModal: document.getElementById('recipeModal'),
    modalBody: document.getElementById('modalBody'),
    closeModalBtn: document.getElementById('closeModalBtn'),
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

  function normalizeText(str) {
    return String(str ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  async function loadJson(path) {
    const res = await fetch(dUrl(path));
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
    return res.json();
  }

  function applySiteConfig(config) {
    if (!config) return;
    document.querySelectorAll('[data-brand-name]').forEach((el) => {
      el.textContent = config.brandName;
    });
    if (config.facebookPageUrl) {
      document.querySelectorAll('[data-fb-link]').forEach((el) => el.setAttribute('href', config.facebookPageUrl));
    }
    if (config.messengerUrl) {
      document.querySelectorAll('[data-messenger-link]').forEach((el) => el.setAttribute('href', config.messengerUrl));
    }
    if (Array.isArray(config.stats) && els.heroStats) {
      els.heroStats.innerHTML = config.stats
        .map(
          (item) => `
          <div class="stat-item">
            <span class="stat-value">${escapeHtml(item.value)}</span>
            <span class="stat-label">${escapeHtml(item.label)}</span>
          </div>`
        )
        .join('');
    }
    if (Array.isArray(config.mascotQuotes) && config.mascotQuotes.length && els.mascotQuoteText) {
      els.mascotQuoteText.textContent = config.mascotQuotes[state.quoteIndex % config.mascotQuotes.length];
    }
  }

  function renderHealthTabs() {
    if (!els.healthCardsGrid) return;
    els.healthCardsGrid.innerHTML = state.healthGuides
      .map((item) => {
        const isActive = item.id === state.activeHealthId;
        return `
          <button
            type="button"
            class="health-tab ${isActive ? 'active' : ''}"
            role="tab"
            aria-selected="${isActive}"
            data-health-tab="${escapeHtml(item.id)}"
          >
            <img src="${escapeHtml(item.icon)}" alt="" class="health-tab-icon" width="52" height="52" />
            <span>
              <span class="health-tab-title">${escapeHtml(item.name)}</span>
              <span class="health-tab-sub">${escapeHtml(item.summary)}</span>
            </span>
          </button>`;
      })
      .join('');

    els.healthCardsGrid.querySelectorAll('[data-health-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeHealthId = btn.getAttribute('data-health-tab');
        renderHealthTabs();
        renderHealthDetail();
      });
    });
  }

  function renderHealthDetail() {
    const guide = state.healthGuides.find((g) => g.id === state.activeHealthId);
    if (!guide || !els.healthDetailPanel) return;

    const matchingCount = state.dishes.filter((d) => d.healthTags.includes(guide.id)).length;
    const ctaText = tr('common.seeMatchingDishes', 'Xem {count} món hợp cho {name} ↓')
      .replace('{count}', String(matchingCount))
      .replace('{name}', guide.shortName);

    els.healthDetailPanel.innerHTML = `
      <div class="hd-header">
        <div class="hd-title-wrap">
          <img src="${escapeHtml(guide.icon)}" alt="" class="hd-icon" width="60" height="60" />
          <div>
            <h3 class="hd-title">${escapeHtml(guide.name)}</h3>
            <p class="hd-summary">${escapeHtml(guide.summary)}</p>
          </div>
        </div>
        <button type="button" class="btn btn-sky btn-sm" id="jumpToFilteredDishes">
          ${escapeHtml(ctaText)}
        </button>
      </div>

      <div class="hd-columns">
        <div class="hd-box hd-box-eat">
          <h4>${escapeHtml(tr('common.eatMoreTitle', '✓ Nên ưu tiên trong bữa cơm'))}</h4>
          <ul class="hd-list">
            ${guide.eatMore.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>
        <div class="hd-box hd-box-limit">
          <h4>${escapeHtml(tr('common.limitTitle', '✕ Cần hạn chế / tránh'))}</h4>
          <ul class="hd-list">
            ${guide.limit.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="hd-footer-notes">
        <div class="hd-tip">
          <strong>${escapeHtml(tr('common.catCookTip', '🐾 Mẹo nấu từ Bếp Mèo:'))}</strong> ${escapeHtml(guide.cookingTips)}
        </div>
        <div class="hd-disclaimer">
          <strong>${escapeHtml(tr('common.safetyNote', '⚕️ Lưu ý an toàn:'))}</strong> ${escapeHtml(guide.disclaimer)}
        </div>
      </div>
    `;

    const jumpBtn = document.getElementById('jumpToFilteredDishes');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => applyHealthFilterAndScroll(guide.id));
    }
  }

  function renderHealthFilterChips() {
    if (!els.healthFilterChips) return;
    const chips = [
      { id: 'all', label: tr('common.all', 'Tất cả') },
      ...state.healthGuides.map((g) => ({ id: g.id, label: g.shortName })),
    ];

    els.healthFilterChips.innerHTML = chips
      .map(
        (c) => `
        <button
          type="button"
          class="chip ${state.filterHealth === c.id ? 'active' : ''}"
          data-health-filter="${escapeHtml(c.id)}"
        >${escapeHtml(c.label)}</button>`
      )
      .join('');

    els.healthFilterChips.querySelectorAll('[data-health-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filterHealth = btn.getAttribute('data-health-filter');
        renderHealthFilterChips();
        renderDishes();
      });
    });
  }

  function getFilteredDishes() {
    const q = normalizeText(state.searchQuery.trim());
    return state.dishes.filter((dish) => {
      if (state.filterHealth !== 'all' && !dish.healthTags.includes(state.filterHealth)) return false;
      if (state.filterRegion !== 'all' && dish.region !== state.filterRegion) return false;
      if (state.filterType !== 'all' && dish.type !== state.filterType) return false;
      if (q) {
        const haystack = normalizeText(
          [
            dish.title, dish.summary, dish.regionLabel, dish.typeLabel,
            ...(dish.badges || []), ...(dish.ingredientsMain || []), ...(dish.ingredientsSide || []),
          ].join(' ')
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDishes() {
    const filtered = getFilteredDishes();
    if (els.dishResultCount) {
      els.dishResultCount.textContent =
        filtered.length > 0
          ? tr('common.foundDishes', 'Mèo tìm thấy {count} món hợp gu nhà mình!').replace('{count}', String(filtered.length))
          : tr('common.noDishes', 'Chưa thấy món nào khớp bộ lọc');
    }

    if (!filtered.length) {
      els.dishesGrid.innerHTML = '';
      els.emptyState.hidden = false;
      return;
    }

    const lblEnergy = tr('common.energy', 'Năng lượng');
    const lblProtein = tr('common.protein', 'Đạm');
    const lblFiber = tr('common.fiber', 'Chất xơ');
    const lblMin = tr('common.minutes', 'phút');
    const lblView = tr('common.viewRecipe', 'Xem công thức →');

    els.emptyState.hidden = true;
    els.dishesGrid.innerHTML = filtered
      .map(
        (dish) => `
        <article class="dish-card parchment-card" tabindex="0" role="button" data-dish-id="${escapeHtml(dish.id)}" aria-label="${escapeHtml(dish.title)}">
          <div class="dish-meta-top">
            <span class="wood-chip">📍 ${escapeHtml(dish.regionLabel)}</span>
            <span class="dish-type-pill">${escapeHtml(dish.typeLabel)}</span>
          </div>

          <h3 class="dish-title">${escapeHtml(dish.title)}</h3>
          <p class="dish-summary">${escapeHtml(dish.summary)}</p>

          <div class="dish-health-badges">
            ${dish.badges.map((b) => `<span class="health-pill">✦ ${escapeHtml(b)}</span>`).join('')}
          </div>

          <div class="dish-nutrition-row">
            <div><span class="nutri-val">${escapeHtml(dish.calories)} kcal</span><span class="nutri-lbl">${escapeHtml(lblEnergy)}</span></div>
            <div><span class="nutri-val">${escapeHtml(dish.protein)}</span><span class="nutri-lbl">${escapeHtml(lblProtein)}</span></div>
            <div><span class="nutri-val">${escapeHtml(dish.fiber)}</span><span class="nutri-lbl">${escapeHtml(lblFiber)}</span></div>
          </div>

          <div class="dish-footer">
            <span>⏱ ${escapeHtml(dish.cookTime)} ${escapeHtml(lblMin)} · ${escapeHtml(dish.costLabel)}</span>
            <span class="dish-open-link">${escapeHtml(lblView)}</span>
          </div>
        </article>`
      )
      .join('');

    els.dishesGrid.querySelectorAll('[data-dish-id]').forEach((card) => {
      const open = () => openRecipeModal(card.getAttribute('data-dish-id'));
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function openRecipeModal(dishId) {
    const dish = state.dishes.find((d) => d.id === dishId);
    if (!dish || !els.recipeModal || !els.modalBody) return;

    const healthNames = dish.healthTags
      .map((id) => state.healthGuides.find((g) => g.id === id)?.shortName)
      .filter(Boolean);
    const fbUrl = dish.fbPostUrl || state.config?.facebookPageUrl || 'https://www.facebook.com/profile.php?id=61597077290276';

    els.modalBody.innerHTML = `
      <span class="wood-chip">📍 ${escapeHtml(dish.regionLabel)} · ${escapeHtml(dish.typeLabel)}</span>
      <h3 class="modal-title" id="modalDishTitle">${escapeHtml(dish.title)}</h3>

      <div class="modal-meta-strip">
        <span class="health-pill">⏱ ${escapeHtml(dish.cookTime)} ${escapeHtml(tr('common.minutes', 'phút'))}</span>
        <span class="health-pill">💰 ${escapeHtml(dish.costLabel)}</span>
        <span class="health-pill">🔥 ${escapeHtml(dish.calories)} kcal</span>
        <span class="health-pill">💪 ${escapeHtml(tr('common.protein', 'Đạm'))} ${escapeHtml(dish.protein)}</span>
        <span class="health-pill">🥬 ${escapeHtml(tr('common.fiber', 'Xơ'))} ${escapeHtml(dish.fiber)}</span>
      </div>

      ${
        healthNames.length
          ? `<p style="margin:0 0 12px;font-size:0.88rem;color:#24563F;"><strong>${escapeHtml(tr('common.suitableFor', 'Phù hợp cho:'))}</strong> ${healthNames
              .map((n) => escapeHtml(n))
              .join(' · ')}</p>`
          : ''
      }

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalMainIng', '🧺 Nguyên liệu chính'))}</h4>
        <ul class="modal-list">${dish.ingredientsMain.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      </div>

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalSideIng', '🧂 Gia vị & Phụ liệu'))}</h4>
        <ul class="modal-list">${dish.ingredientsSide.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      </div>

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalSteps', '🍳 Các bước chế biến nhanh'))}</h4>
        <ol class="modal-list">${dish.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      </div>

      <div class="modal-cat-note">
        <strong>${escapeHtml(tr('common.modalCatNote', '🐾 Ghi chú từ Bếp Mèo:'))}</strong> ${escapeHtml(dish.catNote)}
      </div>

      <div class="modal-actions">
        <a href="${escapeHtml(fbUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-wood btn-sm">
          ${escapeHtml(tr('common.modalFbBtn', 'Xem & thảo luận trên Fanpage Facebook ↗'))}
        </a>
        <button type="button" class="btn btn-cloud btn-sm" id="modalCloseBottomBtn">${escapeHtml(tr('common.modalCloseBtn', 'Đóng sổ tay'))}</button>
      </div>
    `;

    els.recipeModal.hidden = false;
    document.body.style.overflow = 'hidden';

    const closeBottom = document.getElementById('modalCloseBottomBtn');
    if (closeBottom) closeBottom.addEventListener('click', closeRecipeModal);
  }

  function closeRecipeModal() {
    if (!els.recipeModal) return;
    els.recipeModal.hidden = true;
    document.body.style.overflow = '';
  }

  function renderFamilyPersonas() {
    const personas = state.config?.familyPersonas || [];
    if (!els.familyGrid || !personas.length) return;
    const btnText = tr('common.viewSuggested', 'Xem món gợi ý ↓');

    els.familyGrid.innerHTML = personas
      .map(
        (p) => `
        <div class="family-card parchment-card">
          <div class="family-lottie" data-lottie="${escapeHtml(p.animation)}" aria-hidden="true"></div>
          <h3 class="family-name">${escapeHtml(p.name)}</h3>
          <span class="family-role">${escapeHtml(p.role)}</span>
          <p class="family-tip">${escapeHtml(p.tip)}</p>
          <button type="button" class="btn btn-cloud btn-sm" data-persona-filter="${escapeHtml(p.recommendedFilter)}">
            ${escapeHtml(btnText)}
          </button>
        </div>`
      )
      .join('');

    els.familyGrid.querySelectorAll('[data-persona-filter]').forEach((btn) => {
      btn.addEventListener('click', () => applyHealthFilterAndScroll(btn.getAttribute('data-persona-filter')));
    });

    if (window.LottieManager) window.LottieManager.initLottieElements(els.familyGrid);
  }

  function renderAllergyGroups() {
    const groups = state.config?.allergyGroups || [];
    if (!els.allergyGrid || !groups.length) return;
    const exPrefix = tr('common.commonExamples', 'Thường gặp:');

    els.allergyGrid.innerHTML = groups
      .map(
        (g) => `
        <div class="allergy-card parchment-card">
          <div class="allergy-head">
            <span class="allergy-emoji" aria-hidden="true">${escapeHtml(g.emoji)}</span>
            <h3>${escapeHtml(g.name)}</h3>
          </div>
          <p class="allergy-examples">${escapeHtml(exPrefix)} ${escapeHtml(g.examples)}</p>
          <p class="allergy-note">${escapeHtml(g.note)}</p>
        </div>`
      )
      .join('');
  }

  function applyHealthFilterAndScroll(healthId) {
    state.filterHealth = healthId;
    state.filterRegion = 'all';
    state.filterType = 'all';
    state.searchQuery = '';
    if (els.dishSearchInput) els.dishSearchInput.value = '';
    syncStaticChipGroup(els.regionFilterChips, 'data-region', 'all');
    syncStaticChipGroup(els.typeFilterChips, 'data-type', 'all');
    renderHealthFilterChips();
    renderDishes();

    const target = document.getElementById('mon-an');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncStaticChipGroup(container, attr, value) {
    if (!container) return;
    container.querySelectorAll(`[${attr}]`).forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute(attr) === value);
    });
  }

  function bindEvents() {
    if (els.heroMascotBox) {
      const cycleQuote = () => {
        const quotes = state.config?.mascotQuotes || [];
        if (!quotes.length) return;
        state.quoteIndex = (state.quoteIndex + 1) % quotes.length;
        els.mascotQuoteText.textContent = quotes[state.quoteIndex];
      };
      els.heroMascotBox.addEventListener('click', cycleQuote);
      els.heroMascotBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cycleQuote();
        }
      });
    }

    if (els.dishSearchInput) {
      els.dishSearchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderDishes();
      });
    }

    if (els.regionFilterChips) {
      els.regionFilterChips.querySelectorAll('[data-region]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.filterRegion = btn.getAttribute('data-region');
          syncStaticChipGroup(els.regionFilterChips, 'data-region', state.filterRegion);
          renderDishes();
        });
      });
    }

    if (els.typeFilterChips) {
      els.typeFilterChips.querySelectorAll('[data-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.filterType = btn.getAttribute('data-type');
          syncStaticChipGroup(els.typeFilterChips, 'data-type', state.filterType);
          renderDishes();
        });
      });
    }

    if (els.resetFiltersBtn) {
      els.resetFiltersBtn.addEventListener('click', () => {
        state.filterHealth = 'all';
        state.filterRegion = 'all';
        state.filterType = 'all';
        state.searchQuery = '';
        if (els.dishSearchInput) els.dishSearchInput.value = '';
        syncStaticChipGroup(els.regionFilterChips, 'data-region', 'all');
        syncStaticChipGroup(els.typeFilterChips, 'data-type', 'all');
        renderHealthFilterChips();
        renderDishes();
      });
    }

    if (els.closeModalBtn) els.closeModalBtn.addEventListener('click', closeRecipeModal);
    if (els.recipeModal) {
      els.recipeModal.addEventListener('click', (e) => {
        if (e.target === els.recipeModal) closeRecipeModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.recipeModal && !els.recipeModal.hidden) closeRecipeModal();
    });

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

  async function loadAndRenderAll() {
    try {
      const [config, healthGuides, dishes] = await Promise.all([
        loadJson('data/site-config.json'),
        loadJson('data/health-guides.json'),
        loadJson('data/dishes.json'),
      ]);
      state.config = config;
      state.healthGuides = healthGuides;
      state.dishes = dishes;

      applySiteConfig(config);
      renderHealthTabs();
      renderHealthDetail();
      renderHealthFilterChips();
      renderDishes();
      renderFamilyPersonas();
      renderAllergyGroups();

      if (window.LottieManager) window.LottieManager.initLottieElements(document);
    } catch (err) {
      console.error('[App] Failed to load data:', err);
    }
  }

  async function init() {
    bindEvents();
    if (window.I18n) await window.I18n.ready();
    await loadAndRenderAll();
    window.addEventListener('langchange', loadAndRenderAll);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
