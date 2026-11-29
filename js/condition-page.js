/**
 * condition-page.js — Engine song ngữ VI / EN tái sử dụng cho 6 chuyên đề bệnh lý
 */
(function () {
  const state = {
    config: null,
    guide: null,
    activeFoodTab: 'limit',
    quoteIndex: 0,
  };

  const els = {
    mascotBox: document.getElementById('condMascotBox'),
    mascotQuote: document.getElementById('condMascotQuote'),
    quickPills: document.getElementById('condQuickPills'),
    qaGrid: document.getElementById('condQaGrid'),
    prepImage: document.getElementById('condPrepImage'),
    prepChip: document.getElementById('condPrepChip'),
    prepTitle: document.getElementById('condPrepTitle'),
    prepList: document.getElementById('condPrepList'),
    actionGrid: document.getElementById('condActionGrid'),
    tabLimitBtn: document.getElementById('tabLimitBtn'),
    tabPreferBtn: document.getElementById('tabPreferBtn'),
    foodTableNote: document.getElementById('foodTableNote'),
    foodMetricGrid: document.getElementById('foodMetricGrid'),
    sampleMenuTitle: document.getElementById('sampleMenuTitle'),
    sampleMenuMeta: document.getElementById('sampleMenuMeta'),
    sampleMenuBody: document.getElementById('sampleMenuBody'),
    stageCallout: document.getElementById('stageCallout'),
    dishesGrid: document.getElementById('condDishesGrid'),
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

  function renderQuickPills(pills) {
    if (!els.quickPills || !Array.isArray(pills)) return;
    els.quickPills.innerHTML = pills.map((p) => `<span class="wood-chip">${escapeHtml(p)}</span>`).join('');
  }

  function renderQa(items) {
    if (!els.qaGrid) return;
    els.qaGrid.innerHTML = items
      .map(
        (qa, idx) => `
        <article class="qa-card parchment-card">
          <span class="qa-num">0${idx + 1}</span>
          <h3 class="qa-question">${escapeHtml(qa.question)}</h3>
          <p class="qa-answer">${escapeHtml(qa.answer)}</p>
        </article>`
      )
      .join('');
  }

  function renderPrepHighlight(prep) {
    if (!prep) return;
    if (els.prepImage && prep.image) {
      els.prepImage.setAttribute('src', prep.image);
      els.prepImage.setAttribute('alt', prep.imageAlt || '');
    }
    if (els.prepChip && prep.chip) els.prepChip.textContent = prep.chip;
    if (els.prepTitle && prep.title) els.prepTitle.textContent = prep.title;
    if (els.prepList && Array.isArray(prep.steps)) {
      els.prepList.innerHTML = prep.steps
        .map(
          (s) => `
          <div class="prep-step-item">
            <span class="prep-step-badge">${escapeHtml(s.step)}</span>
            <div><strong>${escapeHtml(s.title)}</strong><p>${escapeHtml(s.desc)}</p></div>
          </div>`
        )
        .join('');
    }
  }

  function renderActions(actions) {
    if (!els.actionGrid) return;
    els.actionGrid.innerHTML = actions
      .map(
        (a) => `
        <article class="action-card parchment-card">
          <img src="${escapeHtml(a.icon)}" alt="" class="action-icon" width="54" height="54" />
          <div>
            <h3 class="action-title">${escapeHtml(a.title)}</h3>
            <p class="action-desc">${escapeHtml(a.desc)}</p>
          </div>
        </article>`
      )
      .join('');
  }

  function renderFoodTable() {
    if (!state.guide || !els.foodMetricGrid) return;
    const tables = state.guide.foodTables;
    if (els.tabLimitBtn && tables.limit?.label) els.tabLimitBtn.textContent = tables.limit.label;
    if (els.tabPreferBtn && tables.prefer?.label) els.tabPreferBtn.textContent = tables.prefer.label;

    const group = tables[state.activeFoodTab];
    if (!group) return;
    if (els.foodTableNote) els.foodTableNote.textContent = group.note;

    const isLimit = state.activeFoodTab === 'limit';
    els.foodMetricGrid.innerHTML = group.items
      .map(
        (item) => `
        <article class="food-metric-card parchment-card ${isLimit ? 'metric-limit' : 'metric-prefer'}">
          <div class="food-metric-head">
            <h3 class="food-metric-name">${escapeHtml(item.name)}</h3>
            <span class="food-metric-tag ${isLimit ? 'tag-danger' : 'tag-fresh'}">${escapeHtml(item.tag)}</span>
          </div>
          <div class="food-metric-value">${escapeHtml(item.metric)}</div>
          <p class="food-metric-tip">${escapeHtml(item.tip)}</p>
        </article>`
      )
      .join('');
  }

  function renderSampleMenu(menu) {
    if (!menu || !els.sampleMenuBody) return;
    if (els.sampleMenuTitle) els.sampleMenuTitle.textContent = menu.title;
    if (els.sampleMenuMeta) els.sampleMenuMeta.textContent = menu.meta;

    els.sampleMenuBody.innerHTML = menu.rows
      .map((section) => {
        const head = `<tr class="meal-group-row"><td colspan="2">${escapeHtml(section.meal)}</td></tr>`;
        const rows = section.items
          .map((it) => `<tr><td>${escapeHtml(it.food)}</td><td>${escapeHtml(it.unit)}</td></tr>`)
          .join('');
        return head + rows;
      })
      .join('');

    if (els.stageCallout) {
      els.stageCallout.innerHTML = `<strong>${escapeHtml(tr('common.stageNotePrefix', '⚕️ Lưu ý quan trọng:'))}</strong> ${escapeHtml(menu.stageNote)}`;
    }
  }

  function renderDishes(dishes) {
    if (!els.dishesGrid) return;
    const lblEnergy = tr('common.energy', 'Năng lượng');
    const lblProtein = tr('common.protein', 'Đạm');
    const lblMin = tr('common.minutes', 'phút');
    const lblView = tr('common.viewRecipe', 'Xem công thức →');

    els.dishesGrid.innerHTML = dishes
      .map(
        (dish) => `
        <article class="dish-card parchment-card" tabindex="0" role="button" data-cond-dish="${escapeHtml(dish.id)}" aria-label="${escapeHtml(dish.title)}">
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
            <div><span class="nutri-val">${escapeHtml(dish.thirdVal)}</span><span class="nutri-lbl">${escapeHtml(dish.thirdLabel)}</span></div>
          </div>

          <div class="dish-footer">
            <span>⏱ ${escapeHtml(dish.cookTime)} ${escapeHtml(lblMin)} · ${escapeHtml(dish.costLabel)}</span>
            <span class="dish-open-link">${escapeHtml(lblView)}</span>
          </div>
        </article>`
      )
      .join('');

    els.dishesGrid.querySelectorAll('[data-cond-dish]').forEach((card) => {
      const open = () => openRecipeModal(card.getAttribute('data-cond-dish'));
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
    const dish = state.guide?.dishes?.find((d) => d.id === dishId);
    if (!dish || !els.recipeModal || !els.modalBody) return;
    const fbUrl = state.config?.facebookPageUrl || 'https://www.facebook.com/profile.php?id=61597077290276';

    els.modalBody.innerHTML = `
      <span class="wood-chip">📍 ${escapeHtml(dish.regionLabel)} · ${escapeHtml(dish.typeLabel)}</span>
      <h3 class="modal-title" id="modalDishTitle">${escapeHtml(dish.title)}</h3>

      <div class="modal-meta-strip">
        <span class="health-pill">⏱ ${escapeHtml(dish.cookTime)} ${escapeHtml(tr('common.minutes', 'phút'))}</span>
        <span class="health-pill">💰 ${escapeHtml(dish.costLabel)}</span>
        <span class="health-pill">🔥 ${escapeHtml(dish.calories)} kcal</span>
        <span class="health-pill">💪 ${escapeHtml(tr('common.protein', 'Đạm'))} ${escapeHtml(dish.protein)}</span>
        <span class="health-pill">✦ ${escapeHtml(dish.thirdLabel)}: ${escapeHtml(dish.thirdVal)}</span>
      </div>

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalMainIng', '🧺 Nguyên liệu chính'))}</h4>
        <ul class="modal-list">${dish.ingredientsMain.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      </div>

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalSideIng', '🧂 Gia vị & Phụ liệu'))}</h4>
        <ul class="modal-list">${dish.ingredientsSide.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      </div>

      <div class="modal-section">
        <h4>${escapeHtml(tr('common.modalSteps', '🍳 Các bước chế biến'))}</h4>
        <ol class="modal-list">${dish.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
      </div>

      <div class="modal-cat-note">
        <strong>${escapeHtml(tr('common.modalCatNote', '🐾 Ghi chú từ Bếp Mèo:'))}</strong> ${escapeHtml(dish.catNote)}
      </div>

      <div class="modal-actions">
        <a href="${escapeHtml(fbUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-wood btn-sm">${escapeHtml(tr('common.modalFbBtn', 'Thảo luận món ăn trên Fanpage ↗'))}</a>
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

  function bindEvents() {
    if (els.mascotBox) {
      const cycle = () => {
        const quotes = state.guide?.mascotQuotes || [];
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

    document.querySelectorAll('[data-food-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeFoodTab = btn.getAttribute('data-food-tab');
        document.querySelectorAll('[data-food-tab]').forEach((other) => {
          const active = other === btn;
          other.classList.toggle('active', active);
          other.classList.toggle('btn-sky', active);
          other.classList.toggle('btn-cloud', !active);
          other.setAttribute('aria-selected', String(active));
        });
        renderFoodTable();
      });
    });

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

  async function loadAndRender() {
    const guidePath = document.body.getAttribute('data-guide');
    if (!guidePath) return;
    try {
      const [config, guide] = await Promise.all([
        loadJson('data/site-config.json'),
        loadJson(guidePath),
      ]);
      state.config = config;
      state.guide = guide;

      applyConfig(config);
      if (guide.mascotQuotes?.length && els.mascotQuote) {
        els.mascotQuote.textContent = guide.mascotQuotes[state.quoteIndex % guide.mascotQuotes.length];
      }
      renderQuickPills(guide.quickPills);
      renderQa(guide.overviewQa || []);
      renderPrepHighlight(guide.prepHighlight);
      renderActions(guide.actionSteps || []);
      renderFoodTable();
      renderSampleMenu(guide.sampleMenu1600);
      renderDishes(guide.dishes || []);

      if (window.LottieManager) window.LottieManager.initLottieElements(document);
    } catch (err) {
      console.error('[ConditionPage] Failed to load:', guidePath, err);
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
