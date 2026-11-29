/**
 * bmi-calculator.js — Bilingual (VI / EN) BMI, TDEE & Water Calculator
 */
(function () {
  const form = document.getElementById('bmiForm');
  const resultBox = document.getElementById('bmiResultBox');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const currentYear = document.getElementById('currentYear');

  const tr = (key, fallback) => (window.I18n ? window.I18n.t(key, fallback) : fallback);
  const dUrl = (p) => (window.I18n ? window.I18n.dataUrl(p) : p);

  function calculateAndRender() {
    const gender = document.querySelector('input[name="gender"]:checked')?.value || 'female';
    const age = Math.min(100, Math.max(12, Number(document.getElementById('inputAge').value) || 28));
    const height = Math.min(230, Math.max(120, Number(document.getElementById('inputHeight').value) || 162));
    const weight = Math.min(220, Math.max(30, Number(document.getElementById('inputWeight').value) || 56));
    const activity = Number(document.getElementById('inputActivity').value) || 1.375;

    const hMeter = height / 100;
    const bmi = weight / (hMeter * hMeter);
    const bmiRounded = bmi.toFixed(1);

    let category = tr('bmi.catNormal', 'Cân đối (Chuẩn châu Á)');
    let badgeClass = 'tag-fresh';
    let catAdvice = tr('bmi.advNormal', 'Cơ thể bạn đang ở ngưỡng BMI lý tưởng theo chuẩn châu Á! Hãy giữ thực đơn cân bằng 4 nhóm chất và vận động đều nhé~ 🐾');
    let recLink = { href: 'bua-an.html', label: tr('bmi.recNormal', 'Xem 12 mâm cơm cân bằng mỗi ngày →') };
    let markerPct = 42;

    if (bmi < 18.5) {
      category = tr('bmi.catUnder', 'Thiếu cân (Hơi gầy)');
      badgeClass = 'tag-sky';
      catAdvice = tr('bmi.advUnder', 'Bạn đang hơi gầy một chút! Hãy bổ sung thêm 250–350 kcal/ngày từ đạm lành (cá, trứng, sữa hạt) và tinh bột tốt để tăng cân khỏe mạnh nha! 🍲');
      recLink = { href: 'bua-an.html', label: tr('bmi.recUnder', 'Chọn mâm cơm đủ năng lượng →') };
      markerPct = Math.max(8, (bmi / 18.5) * 24);
    } else if (bmi < 23) {
      markerPct = 25 + ((bmi - 18.5) / 4.5) * 28;
    } else if (bmi < 25) {
      category = tr('bmi.catOver', 'Thừa cân nhẹ');
      badgeClass = 'tag-warn';
      catAdvice = tr('bmi.advOver', 'Chỉ số BMI nhỉnh nhẹ một chút! Áp dụng quy tắc Đĩa Ăn 1/2 Rau xanh + thâm hụt nhẹ 300 kcal/ngày là dáng gọn lại rất êm nha~ 🥦');
      recLink = { href: 'gan-nhiem-mo.html', label: tr('bmi.recOver', 'Xem thực đơn Giảm cân & Sạch gan →') };
      markerPct = 55 + ((bmi - 23) / 2) * 18;
    } else {
      category = tr('bmi.catObese', 'Béo phì (Cần giảm cân bền vững)');
      badgeClass = 'tag-danger';
      catAdvice = tr('bmi.advObese', 'Mèo khuyên bạn nên giảm cân bền vững 0.5kg/tuần bằng cách cắt nước ngọt/đồ chiên, tăng rau xanh và kiểm tra thêm đường huyết – mỡ máu định kỳ nha! 💛');
      recLink = { href: 'gan-nhiem-mo.html', label: tr('bmi.recObese', 'Xem Cẩm nang Giảm cân & Gan nhiễm mỡ →') };
      markerPct = Math.min(95, 74 + ((bmi - 25) / 10) * 20);
    }

    const bmr = gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const tdee = Math.round(bmr * activity);
    const loseCal = Math.max(1200, tdee - 350);
    const gainCal = tdee + 300;

    const waterLiters = ((weight * 35) / 1000).toFixed(1);
    const waterCups = Math.round((weight * 35) / 250);
    const idealMin = Math.round(18.5 * hMeter * hMeter);
    const idealMax = Math.round(22.9 * hMeter * hMeter);
    const locale = window.I18n && window.I18n.getLang() === 'en' ? 'en-US' : 'vi-VN';

    resultBox.innerHTML = `
      <div class="bmi-result-top">
        <div>
          <span class="wood-chip">${tr('bmi.resChip', 'Kết quả phân tích theo chuẩn Châu Á')}</span>
          <div class="bmi-big-row">
            <span class="bmi-big-num">${bmiRounded}</span>
            <span class="bmi-badge ${badgeClass}">${category}</span>
          </div>
          <p class="bmi-ideal-note">${tr('bmi.resIdeal', 'Cân nặng lý tưởng với chiều cao {height}cm:').replace('{height}', String(height))} <strong>${idealMin} – ${idealMax} kg</strong></p>
        </div>
      </div>

      <div class="bmi-bar-wrap" aria-label="BMI Gauge">
        <div class="bmi-bar-track">
          <div class="bmi-seg seg-under"></div>
          <div class="bmi-seg seg-normal"></div>
          <div class="bmi-seg seg-over"></div>
          <div class="bmi-seg seg-obese"></div>
          <div class="bmi-marker" style="left: ${markerPct.toFixed(1)}%"></div>
        </div>
        <div class="bmi-bar-labels">
          <span>${tr('bmi.barUnder', '<18.5 Gầy')}</span>
          <span>${tr('bmi.barNormal', '18.5–22.9 Chuẩn')}</span>
          <span>${tr('bmi.barOver', '23–24.9 Thừa cân')}</span>
          <span>${tr('bmi.barObese', '≥25 Béo phì')}</span>
        </div>
      </div>

      <div class="tdee-grid">
        <div class="tdee-card">
          <span class="tdee-lbl">${tr('bmi.lblLose', '🔻 Giảm cân êm')}</span>
          <strong class="tdee-val">${loseCal.toLocaleString(locale)} kcal</strong>
          <span class="tdee-sub">${tr('bmi.subLose', 'Giảm ~0.3–0.5kg/tuần')}</span>
        </div>
        <div class="tdee-card tdee-card-main">
          <span class="tdee-lbl">${tr('bmi.lblMaintain', '⚖️ Duy trì cân nặng')}</span>
          <strong class="tdee-val">${tdee.toLocaleString(locale)} kcal</strong>
          <span class="tdee-sub">${tr('bmi.subMaintain', 'Nhu cầu TDEE / ngày')}</span>
        </div>
        <div class="tdee-card">
          <span class="tdee-lbl">${tr('bmi.lblGain', '🔺 Tăng cân khỏe')}</span>
          <strong class="tdee-val">${gainCal.toLocaleString(locale)} kcal</strong>
          <span class="tdee-sub">${tr('bmi.subGain', 'Tăng đạm & tập nhẹ')}</span>
        </div>
        <div class="tdee-card">
          <span class="tdee-lbl">${tr('bmi.lblWater', '💧 Nước mỗi ngày')}</span>
          <strong class="tdee-val">${waterLiters} ${tr('bmi.liters', 'lít')}</strong>
          <span class="tdee-sub">${tr('bmi.subWater', 'Khoảng {cups} cốc (250ml)').replace('{cups}', String(waterCups))}</span>
        </div>
      </div>

      <div class="modal-cat-note" style="margin-top:16px;">
        <strong>${tr('bmi.catCommentPrefix', '🐾 Mèo Cam nhận xét:')}</strong> ${catAdvice}
      </div>

      <div class="modal-actions">
        <a href="${recLink.href}" class="btn btn-wood btn-sm">${recLink.label}</a>
        <a href="duong-huyet.html" class="btn btn-cloud btn-sm">${tr('bmi.secondaryBtn', 'Xem quy tắc Đĩa Ăn 1/2 Rau')}</a>
      </div>
    `;
  }

  async function loadConfig() {
    try {
      const res = await fetch(dUrl('data/site-config.json'));
      if (!res.ok) return;
      const cfg = await res.json();
      document.querySelectorAll('[data-brand-name]').forEach((el) => (el.textContent = cfg.brandName));
      if (cfg.facebookPageUrl) {
        document.querySelectorAll('[data-fb-link]').forEach((el) => el.setAttribute('href', cfg.facebookPageUrl));
      }
    } catch (_) {}
  }

  async function init() {
    if (window.I18n) await window.I18n.ready();
    await loadConfig();
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateAndRender();
      });
      form.addEventListener('input', calculateAndRender);
      form.addEventListener('change', calculateAndRender);
      calculateAndRender();
    }

    window.addEventListener('langchange', async () => {
      await loadConfig();
      if (form) calculateAndRender();
    });

    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener('click', () => {
        const isHidden = mobileDrawer.hidden;
        mobileDrawer.hidden = !isHidden;
        menuToggle.setAttribute('aria-expanded', String(isHidden));
      });
    }
    if (currentYear) currentYear.textContent = String(new Date().getFullYear());
    if (window.LottieManager) window.LottieManager.initLottieElements(document);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
