/**
 * lottie-manager.js
 * Quản lý nạp và phát hoạt ảnh Lottie (.json) nhẹ nhàng bằng IntersectionObserver
 * để tiết kiệm pin và giữ 60fps trên Facebook In-App Browser (mobile).
 */
(function () {
  const loadedAnimations = new WeakMap();

  function mountLottie(el) {
    if (!el || loadedAnimations.has(el) || !window.lottie) return;
    const path = el.getAttribute('data-lottie');
    if (!path) return;

    try {
      const anim = window.lottie.loadAnimation({
        container: el,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        path,
        rendererSettings: {
          preserveAspectRatio: 'xMidYMid meet',
        },
      });
      loadedAnimations.set(el, anim);
    } catch (err) {
      console.warn('[LottieManager] Could not load animation:', path, err);
    }
  }

  function initLottieElements(root = document) {
    const nodes = root.querySelectorAll('[data-lottie]');
    if (!nodes.length) return;

    if (!('IntersectionObserver' in window)) {
      nodes.forEach(mountLottie);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            mountLottie(el);
            const anim = loadedAnimations.get(el);
            if (anim) anim.play();
          } else {
            const anim = loadedAnimations.get(el);
            if (anim) anim.pause();
          }
        });
      },
      { rootMargin: '120px 0px' }
    );

    nodes.forEach((el) => observer.observe(el));
  }

  window.LottieManager = { initLottieElements };
})();
