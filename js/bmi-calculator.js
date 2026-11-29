/**
 * bmi-calculator.js — Công cụ tính BMI, TDEE (Calo/ngày) & Lượng nước uống cùng Mèo Cam
 * Công thức Mifflin-St Jeor chuẩn dinh dưỡng, chạy 100% client-side.
 */
(function () {
  const form = document.getElementById('bmiForm');
  const resultBox = document.getElementById('bmiResultBox');
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const currentYear = document.getElementById('currentYear');

  function calculateAndRender() {
    const gender = document.querySelector('input[name="gender"]:checked')?.value || 'female';
    const age = Math.min(100, Math.max(12, Number(document.getElementById('inputAge').value) || 28));
    const height = Math.min(230, Math.max(120, Number(document.getElementById('inputHeight').value) || 162));
    const weight = Math.min(220, Math.max(30, Number(document.getElementById('inputWeight').value) || 56));
    const activity = Number(document.getElementById('inputActivity').value) || 1.375;

    // 1. BMI (chuẩn châu Á IDI & WPRO)
    const hMeter = height / 100;
    const bmi = weight / (hMeter * hMeter);
    const bmiRounded = bmi.toFixed(1);

    let category = 'Cân đối khỏe mạnh';
    let badgeClass = 'tag-fresh';
    let catAdvice = 'Cơ thể bạn đang ở ngưỡng BMI lý tưởng theo chuẩn châu Á! Hãy giữ thực đơn cân bằng 4 nhóm chất và vận động đều nhé~ 🐾';
    let recLink = { href: 'bua-an.html', label: 'Xem 12 mâm cơm cân bằng mỗi ngày →' };
    let markerPct = 42;

    if (bmi < 18.5) {
      category = 'Thiếu cân (Hơi gầy)';
      badgeClass = 'tag-sky';
      catAdvice = 'Bạn đang hơi gầy một chút! Hãy bổ sung thêm 250–350 kcal/ngày từ đạm lành (cá, trứng, sữa hạt) và tinh bột tốt để tăng cân khỏe mạnh nha! 🍲';
      recLink = { href: 'bua-an.html', label: 'Chọn mâm cơm đủ năng lượng →' };
      markerPct = Math.max(8, (bmi / 18.5) * 24);
    } else if (bmi < 23) {
      category = 'Cân đối (Chuẩn châu Á)';
      badgeClass = 'tag-fresh';
      markerPct = 25 + ((bmi - 18.5) / 4.5) * 28;
    } else if (bmi < 25) {
      category = 'Thừa cân nhẹ';
      badgeClass = 'tag-warn';
      catAdvice = 'Chỉ số BMI nhỉnh nhẹ một chút! Áp dụng quy tắc Đĩa Ăn 1/2 Rau xanh + thâm hụt nhẹ 300 kcal/ngày là dáng gọn lại rất êm nha~ 🥦';
      recLink = { href: 'gan-nhiem-mo.html', label: 'Xem thực đơn Giảm cân & Sạch gan →' };
      markerPct = 55 + ((bmi - 23) / 2) * 18;
    } else {
      category = 'Béo phì (Cần giảm cân bền vững)';
      badgeClass = 'tag-danger';
      catAdvice = 'Mèo khuyên bạn nên giảm cân bền vững 0.5kg/tuần bằng cách cắt nước ngọt/đồ chiên, tăng rau xanh và kiểm tra thêm đường huyết – mỡ máu định kỳ nha! 💛';
      recLink = { href: 'gan-nhiem-mo.html', label: 'Xem Cẩm nang Giảm cân & Gan nhiễm mỡ →' };
      markerPct = Math.min(95, 74 + ((bmi - 25) / 10) * 20);
    }

    // 2. BMR (Mifflin-St Jeor) & TDEE
    const bmr = gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
    const tdee = Math.round(bmr * activity);
    const loseCal = Math.max(1200, tdee - 350);
    const gainCal = tdee + 300;

    // 3. Water recommendation (~35ml / kg)
    const waterLiters = ((weight * 35) / 1000).toFixed(1);
    const waterCups = Math.round((weight * 35) / 250);

    // 4. Ideal weight range (BMI 18.5 - 22.9)
    const idealMin = Math.round(18.5 * hMeter * hMeter);
    const idealMax = Math.round(22.9 * hMeter * hMeter);

    resultBox.innerHTML = `
      <div class="bmi-result-top">
        <div>
          <span class="wood-chip">Kết quả phân tích theo chuẩn Châu Á</span>
          <div class="bmi-big-row">
            <span class="bmi-big-num">${bmiRounded}</span>
            <span class="bmi-badge ${badgeClass}">${category}</span>
          </div>
          <p class="bmi-ideal-note">Cân nặng lý tưởng với chiều cao ${height}cm: <strong>${idealMin} – ${idealMax} kg</strong></p>
        </div>
      </div>

      <div class="bmi-bar-wrap" aria-label="Thang đo chỉ số BMI">
        <div class="bmi-bar-track">
          <div class="bmi-seg seg-under" title="Thiếu cân <18.5"></div>
          <div class="bmi-seg seg-normal" title="Cân đối 18.5-22.9"></div>
          <div class="bmi-seg seg-over" title="Thừa cân 23-24.9"></div>
          <div class="bmi-seg seg-obese" title="Béo phì >=25"></div>
          <div class="bmi-marker" style="left: ${markerPct.toFixed(1)}%"></div>
        </div>
        <div class="bmi-bar-labels">
          <span>&lt;18.5 Gầy</span>
          <span>18.5–22.9 Chuẩn</span>
          <span>23–24.9 Thừa cân</span>
          <span>≥25 Béo phì</span>
        </div>
      </div>

      <div class="tdee-grid">
        <div class="tdee-card">
          <span class="tdee-lbl">🔻 Giảm cân êm</span>
          <strong class="tdee-val">${loseCal.toLocaleString('vi-VN')} kcal</strong>
          <span class="tdee-sub">Giảm ~0.3–0.5kg/tuần</span>
        </div>
        <div class="tdee-card tdee-card-main">
          <span class="tdee-lbl">⚖️ Duy trì cân nặng</span>
          <strong class="tdee-val">${tdee.toLocaleString('vi-VN')} kcal</strong>
          <span class="tdee-sub">Nhu cầu TDEE / ngày</span>
        </div>
        <div class="tdee-card">
          <span class="tdee-lbl">🔺 Tăng cân khỏe</span>
          <strong class="tdee-val">${gainCal.toLocaleString('vi-VN')} kcal</strong>
          <span class="tdee-sub">Tăng đạm &amp; tập nhẹ</span>
        </div>
        <div class="tdee-card">
          <span class="tdee-lbl">💧 Nước mỗi ngày</span>
          <strong class="tdee-val">${waterLiters} lít</strong>
          <span class="tdee-sub">Khoảng ${waterCups} cốc (250ml)</span>
        </div>
      </div>

      <div class="modal-cat-note" style="margin-top:16px;">
        <strong>🐾 Mèo Cam nhận xét:</strong> ${catAdvice}
      </div>

      <div class="modal-actions">
        <a href="${recLink.href}" class="btn btn-wood btn-sm">${recLink.label}</a>
        <a href="duong-huyet.html" class="btn btn-cloud btn-sm">Xem quy tắc Đĩa Ăn 1/2 Rau</a>
      </div>
    `;
  }

  async function loadConfig() {
    try {
      const res = await fetch('data/site-config.json');
      if (!res.ok) return;
      const cfg = await res.json();
      document.querySelectorAll('[data-brand-name]').forEach((el) => (el.textContent = cfg.brandName));
      if (cfg.facebookPageUrl) {
        document.querySelectorAll('[data-fb-link]').forEach((el) => el.setAttribute('href', cfg.facebookPageUrl));
      }
    } catch (_) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadConfig();
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        calculateAndRender();
      });
      form.addEventListener('input', calculateAndRender);
      form.addEventListener('change', calculateAndRender);
      calculateAndRender();
    }

    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener('click', () => {
        const isHidden = mobileDrawer.hidden;
        mobileDrawer.hidden = !isHidden;
        menuToggle.setAttribute('aria-expanded', String(isHidden));
      });
    }
    if (currentYear) currentYear.textContent = String(new Date().getFullYear());
    if (window.LottieManager) window.LottieManager.initLottieElements(document);
  });
})();
