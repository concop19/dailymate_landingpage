export const SITE_URL = 'https://dailymate.blog';

/**
 * 4 nhóm chủ đề xoay vòng cho chiến lược SEO tự động của Daily Mate.
 */
export const CATEGORIES = {
  what_to_eat: {
    id: 'what_to_eat',
    label: 'Hôm nay ăn gì?',
    shortLabel: 'Hôm nay ăn gì',
    emoji: '🍲',
    tone: 'lifestyle',
    pillarUrl: '/bua-an',
    pillarFile: 'bua-an.html',
    pillarTitle: 'Thực đơn Các Bữa Ăn Trong Ngày',
    coverImage: '/assets/images/meals-hero-tray.jpg',
    coverAlt: 'Mâm cơm nhà Việt Nam ấm bụng dễ nấu mỗi ngày',
    midCta: {
      chip: '🐾 Mẹo đỡ đau đầu mỗi chiều',
      title: 'Hôm nay ăn gì? Để Mèo Cam chọn giúp trong 5 giây!',
      body: 'Mở app Daily Mate để gợi ý mâm cơm hợp thời tiết hôm nay, tận dụng đúng đồ sẵn có trong tủ lạnh và tạo sẵn danh sách đi chợ gọn nhẹ.',
      button: 'Mở App Daily Mate miễn phí →',
    },
    endCta: {
      chip: '📱 Đồng hành bếp nhà mỗi ngày',
      title: 'Hết cảnh đứng trước tủ lạnh không biết nấu gì',
      body: 'Daily Mate tự gợi ý thực đơn 3 bữa theo ngân sách, thời gian nấu và khẩu vị từng thành viên trong gia đình Việt.',
      button: 'Khám phá App Daily Mate →',
    },
  },
  appetite_mood: {
    id: 'appetite_mood',
    label: 'Ăn ngon miệng & Đổi vị',
    shortLabel: 'Đổi vị & Ngon miệng',
    emoji: '🍋',
    tone: 'lifestyle',
    pillarUrl: '/bua-an',
    pillarFile: 'bua-an.html',
    pillarTitle: 'Thực đơn Các Bữa Ăn Trong Ngày',
    coverImage: '/assets/images/hero-bowl.png',
    coverAlt: 'Bát cơm nhà thanh vị dễ ăn giúp kích thích vị giác',
    midCta: {
      chip: '🍋 Đổi vị cho bữa ăn đỡ ngán',
      title: 'Đang chán cơm hay ăn không ngon miệng?',
      body: 'Trên Daily Mate, bạn có thể lọc nhanh món chua thanh, món nước dễ nuốt hoặc món ít dầu mỡ đúng gu hôm nay chỉ với vài chạm.',
      button: 'Tìm món hợp miệng trên Daily Mate →',
    },
    endCta: {
      chip: '🐾 Bếp Mèo đồng hành',
      title: 'Tìm lại cảm hứng nấu cơm nhà nhẹ nhàng mỗi ngày',
      body: 'Từ bữa ăn lúc trời nắng nóng, ngày mệt mỏi đến mâm cơm đổi gió cuối tuần — Daily Mate đều có gợi ý vừa miệng, dễ nấu.',
      button: 'Tải App Daily Mate ngay →',
    },
  },
  health_condition: {
    id: 'health_condition',
    label: 'Dinh dưỡng Bệnh lý',
    shortLabel: 'Dinh dưỡng bệnh lý',
    emoji: '🩺',
    tone: 'ymyl',
    pillarUrl: '/benh-gout',
    pillarFile: 'benh-gout.html',
    pillarTitle: '7 Chuyên đề Dinh dưỡng Bệnh lý',
    coverImage: '/assets/images/gout-hero-meal.jpg',
    coverAlt: 'Mâm cơm nhà dinh dưỡng lành mạnh theo từng thể trạng bệnh lý',
    midCta: {
      chip: '🛡️ Lọc món an toàn tự động',
      title: 'Không cần tự nhớ danh sách món nên ăn & cần kiêng',
      body: 'Tạo hồ sơ sức khỏe cho từng thành viên trên app Daily Mate để Mèo tự động lọc món phù hợp, cảnh báo nguyên liệu nên tránh mỗi bữa.',
      button: 'Dùng bộ lọc bệnh lý trên Daily Mate →',
    },
    endCta: {
      chip: '🏡 Hồ sơ sức khỏe cả gia đình',
      title: 'Nấu một mâm cơm — hợp thể trạng cho cả nhà',
      body: 'Nhà có người bị Gout, tiểu đường, cao huyết áp hay đau dạ dày? Daily Mate giúp bạn ghép thực đơn cơm nhà ngon miệng mà vẫn an tâm.',
      button: 'Khám phá App Daily Mate →',
    },
  },
  nutrition_fit: {
    id: 'nutrition_fit',
    label: 'Calo & Giữ dáng',
    shortLabel: 'Calo & Giữ dáng',
    emoji: '🥗',
    tone: 'lifestyle',
    pillarUrl: '/tinh-bmi-calo',
    pillarFile: 'tinh-bmi-calo.html',
    pillarTitle: 'Công cụ Tính BMI & Calo (TDEE)',
    coverImage: '/assets/images/liver-hero-meal.jpg',
    coverAlt: 'Bữa cơm nhà cân đối calo, giàu chất xơ giúp giữ dáng bền vững',
    midCta: {
      chip: '⚖️ Ăn cơm nhà vẫn giữ dáng chuẩn',
      title: 'Bạn cần bao nhiêu calo mỗi ngày để khỏe & gọn?',
      body: 'Kết hợp công cụ tính BMI/TDEE trên web với app Daily Mate để nhận ngay thực đơn cơm Việt đủ chất, không cần ăn kiêng khắc khổ.',
      button: 'Mở App Daily Mate theo dõi bữa ăn →',
    },
    endCta: {
      chip: '🥗 Giữ dáng nhẹ nhàng cùng Mèo Cam',
      title: 'Cân bằng dinh dưỡng mỗi ngày không áp lực',
      body: 'Daily Mate gợi ý khẩu phần cơm nhà Việt Nam giàu rau xanh, đạm lành và tinh bột chậm, phù hợp cả người bận rộn.',
      button: 'Tải App Daily Mate miễn phí →',
    },
  },
};

/**
 * 7 chuyên đề bệnh lý ánh xạ đúng với 7 trang HTML và 7 file JSON trong data/.
 */
export const CONDITION_PILLARS = {
  gout: {
    id: 'gout',
    label: 'Bệnh Gout',
    pageUrl: '/benh-gout',
    pageFile: 'benh-gout.html',
    guideFile: 'data/gout-guide.json',
    coverImage: '/assets/images/gout-hero-meal.jpg',
    coverAlt: 'Mâm cơm Việt ít Purin giàu Vitamin C tốt cho người bệnh Gout',
    sourceCitation: 'Tài liệu giáo dục sức khỏe Viện Dinh Dưỡng Quốc Gia (TR-VDD-0013)',
    healthTag: 'gout',
  },
  diabetes: {
    id: 'diabetes',
    label: 'Đường huyết & Tiểu đường',
    pageUrl: '/duong-huyet',
    pageFile: 'duong-huyet.html',
    guideFile: 'data/diabetes-guide.json',
    coverImage: '/assets/images/diabetes-hero-meal.jpg',
    coverAlt: 'Mâm cơm chỉ số GI thấp giàu rau xanh cho người kiểm soát đường huyết',
    sourceCitation: 'Khuyến nghị dinh dưỡng cho người đái tháo đường (Viện Dinh Dưỡng Quốc Gia)',
    healthTag: 'diabetes',
  },
  hypertension: {
    id: 'hypertension',
    label: 'Cao huyết áp',
    pageUrl: '/cao-huyet-ap',
    pageFile: 'cao-huyet-ap.html',
    guideFile: 'data/hypertension-guide.json',
    coverImage: '/assets/images/hypertension-hero-meal.jpg',
    coverAlt: 'Bữa cơm nhà giảm muối theo nguyên tắc DASH tốt cho huyết áp',
    sourceCitation: 'Khuyến nghị dinh dưỡng giảm muối DASH & Viện Dinh Dưỡng Quốc Gia',
    healthTag: 'hypertension',
  },
  kidney: {
    id: 'kidney',
    label: 'Bệnh Thận',
    pageUrl: '/benh-than',
    pageFile: 'benh-than.html',
    guideFile: 'data/kidney-guide.json',
    coverImage: '/assets/images/kidney-hero-meal.jpg',
    coverAlt: 'Bữa ăn nhạt muối cân đối đạm thân thiện cho người bệnh thận',
    sourceCitation: 'Hướng dẫn dinh dưỡng bệnh thận mạn (Viện Dinh Dưỡng Quốc Gia)',
    healthTag: 'kidney',
  },
  stomach: {
    id: 'stomach',
    label: 'Đau dạ dày & GERD',
    pageUrl: '/da-day',
    pageFile: 'da-day.html',
    guideFile: 'data/stomach-guide.json',
    coverImage: '/assets/images/stomach-hero-meal.jpg',
    coverAlt: 'Món ăn mềm ấm dịu nhẹ bảo vệ niêm mạc dạ dày',
    sourceCitation: 'Khuyến nghị dinh dưỡng bảo vệ niêm mạc dạ dày (Viện Dinh Dưỡng Quốc Gia)',
    healthTag: 'stomach',
  },
  fatty_liver: {
    id: 'fatty_liver',
    label: 'Gan nhiễm mỡ & Mỡ máu',
    pageUrl: '/gan-nhiem-mo',
    pageFile: 'gan-nhiem-mo.html',
    guideFile: 'data/fatty-liver-guide.json',
    coverImage: '/assets/images/liver-hero-meal.jpg',
    coverAlt: 'Thực đơn thanh đạm ít dầu mỡ hỗ trợ phục hồi gan nhiễm mỡ',
    sourceCitation: 'Khuyến nghị dinh dưỡng cho người gan nhiễm mỡ & rối loạn lipid máu',
    healthTag: 'cholesterol',
  },
  heart: {
    id: 'heart',
    label: 'Tim mạch & Mỡ máu',
    pageUrl: '/tim-mach',
    pageFile: 'tim-mach.html',
    guideFile: 'data/heart-guide.json',
    coverImage: '/assets/images/heart-hero-meal.jpg',
    coverAlt: 'Mâm cơm giàu chất béo tốt Omega-3 bảo vệ sức khỏe tim mạch',
    sourceCitation: 'Khuyến nghị dinh dưỡng bảo vệ tim mạch & kiểm soát cholesterol',
    healthTag: 'cholesterol',
  },
};

/**
 * Xoay vòng nhóm chủ đề theo thứ trong tuần (giờ VN):
 * 0=CN, 1=T2, 2=T3, 3=T4, 4=T5, 5=T6, 6=T7
 */
export const WEEKDAY_CATEGORY_ROTATION = {
  1: ['what_to_eat', 'appetite_mood', 'health_condition', 'nutrition_fit'],
  2: ['health_condition', 'what_to_eat', 'appetite_mood', 'nutrition_fit'],
  3: ['appetite_mood', 'what_to_eat', 'health_condition', 'nutrition_fit'],
  4: ['health_condition', 'appetite_mood', 'what_to_eat', 'nutrition_fit'],
  5: ['what_to_eat', 'appetite_mood', 'nutrition_fit', 'health_condition'],
  6: ['nutrition_fit', 'what_to_eat', 'appetite_mood', 'health_condition'],
  0: ['health_condition', 'what_to_eat', 'appetite_mood', 'nutrition_fit'],
};

export function resolvePostMeta(item) {
  const category = CATEGORIES[item.category] || CATEGORIES.what_to_eat;
  const condition = item.condition ? CONDITION_PILLARS[item.condition] || null : null;

  return {
    category,
    condition,
    pillarUrl: condition ? condition.pageUrl : category.pillarUrl,
    pillarFile: condition ? condition.pageFile : category.pillarFile,
    pillarTitle: condition ? `Chuyên đề ${condition.label}` : category.pillarTitle,
    coverImage: condition ? condition.coverImage : category.coverImage,
    coverAlt: condition ? condition.coverAlt : category.coverAlt,
    isYmyl: category.tone === 'ymyl' || Boolean(condition),
    sourceCitation: condition
      ? condition.sourceCitation
      : 'Tổng hợp kinh nghiệm bếp nhà & nguyên tắc dinh dưỡng cân bằng — Nấu Ăn Cùng Mèo',
  };
}
