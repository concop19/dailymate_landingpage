/**
 * blog-page.js — Navigation drawer, category filter & live search for Cẩm nang Bếp Mèo
 */
(function () {
  function initMenuDrawer() {
    const toggle = document.getElementById('menuToggle');
    const drawer = document.getElementById('mobileDrawer');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', () => {
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      toggle.setAttribute('aria-expanded', String(!isOpen));
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initYear() {
    const el = document.getElementById('currentYear');
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function initBlogHubFilters() {
    const grid = document.getElementById('blogHubGrid');
    if (!grid) return;

    const tabs = Array.from(document.querySelectorAll('[data-blog-filter]'));
    const searchInput = document.getElementById('blogSearchInput');
    const emptyMsg = document.getElementById('blogFilterEmpty');
    const cards = Array.from(grid.querySelectorAll('[data-blog-category]'));

    if (cards.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    let activeCategory = params.get('cat') || 'all';
    if (!tabs.some((t) => t.getAttribute('data-blog-filter') === activeCategory)) {
      activeCategory = 'all';
    }

    function applyFilter() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;

      tabs.forEach((btn) => {
        const isActive = btn.getAttribute('data-blog-filter') === activeCategory;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });

      cards.forEach((card) => {
        const cat = card.getAttribute('data-blog-category') || '';
        const haystack = card.getAttribute('data-blog-search') || '';
        const matchCat = activeCategory === 'all' || cat === activeCategory;
        const matchSearch = !q || haystack.includes(q);
        const show = matchCat && matchSearch;
        card.hidden = !show;
        if (show) visibleCount++;
      });

      if (emptyMsg) {
        emptyMsg.hidden = visibleCount > 0;
      }
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-blog-filter') || 'all';
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
    }

    applyFilter();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMenuDrawer();
    initYear();
    initBlogHubFilters();
  });
})();
