# 🚀 AUTO-SEO PLAYBOOK — Hệ thống Content SEO Tự Động Khép Kín (GSC + Serper + DeepSeek + GitHub Actions + Vercel)

> **Bản đóng gói tái sử dụng** từ kiến trúc đang chạy production trên `dailymate.blog` — kèm hướng dẫn triển khai chi tiết cho **`numelyra.online`** (và mọi landing page / web tool tĩnh hoặc SSR khác).
>
> **Đặc điểm nổi bật:**
> - **0 thư viện npm ngoài** (Node.js 22 thuần: dùng `fetch`, `node:crypto` ký JWT RS256, `node:fs`).
> - **Chi phí siêu rẻ:** ~\$0.002–\$0.004 / bài DeepSeek (`~9.000–10.000 tokens`), GitHub Actions + Vercel miễn phí, Serper gói free 2.500 queries (hết tự fallback Google Suggest miễn phí 100%).
> - **Vòng lặp dữ liệu thật (SEO Flywheel):** Tự đọc từ khóa đang có hiển thị nhưng chưa lên Top từ **Google Search Console** → ưu tiên đẩy lên đầu hàng đợi → soi Top 5 đối thủ thực tế trên Google → viết bài HTML tĩnh chuẩn Schema → tự bơm Internal Links vào toàn bộ trang chủ & trang trụ cột → tự cập nhật `sitemap.xml` → push thẳng lên nhánh chính để Vercel auto-deploy.

---

## 1. Kiến trúc tổng thể (SEO Flywheel)

```mermaid
flowchart TD
    A["GitHub Actions Cron<br/>2 lần/ngày (lệch phút :00)"] --> B["1. sync-gsc-keywords.mjs<br/>Đọc GSC 28 ngày (JWT RS256)"]
    B -->|"Từ khóa imp >= 5, pos 5..55, CTR thấp"| C["data/seo-queue.json<br/>(Ưu tiên GSC lên đầu)"]
    C --> D["2. generate-daily-post.mjs<br/>Check định mức ngày + Xoay chuyên mục"]
    D --> E["3. serp.mjs<br/>Serper Top 5 + PAA + Related<br/>(Fallback: Google Suggest free)"]
    E --> F["4. deepseek.mjs<br/>Sinh JSON nghiêm ngặt + Grounding kho dữ liệu thật"]
    F --> G["5. validator.mjs<br/>Kiểm duyệt độ dài, H2, FAQ, Slug, Guardrails"]
    G -->|"Lỗi lần 1"| F2["Auto-Fix 1 vòng<br/>Gửi lại danh sách lỗi cụ thể"]
    F2 --> G
    G -->|"Đạt chuẩn"| H["6. template.mjs<br/>Render HTML tĩnh + Schema Article/Breadcrumb/FAQ + CTA"]
    H --> I["7. rebuild-blog-links.mjs<br/>Cập nhật blog.html + trang chủ + trang trụ cột + sitemap.xml"]
    I --> J["8. Git Commit & Push nhánh chính<br/>(direct hoặc PR)"]
    J --> K["Vercel Auto-Deploy (~30s)<br/>URL sạch cleanUrls: true"]
    K -.->|"Google index & phát sinh truy vấn mới"| B
```

---

## 2. Cấu trúc thư mục chuẩn (Portable)

```text
<project-root>/
├── .github/
│   └── workflows/
│       └── daily-seo.yml            # Lịch chạy tự động 2 lần/ngày + chạy tay workflow_dispatch
├── blog/
│   └── <slug>.html                  # Bài HTML tĩnh tự sinh (hoặc MDX/JSON nếu dùng Next.js/Astro)
├── blog.html                        # Trang Hub liệt kê toàn bộ bài viết + bộ lọc + search
├── data/
│   ├── seo-queue.json               # Hàng đợi từ khóa (seed tay + tự bơm từ GSC)
│   └── blog-posts.json              # Metadata toàn bộ bài đã xuất bản (nguồn sự thật)
├── scripts/
│   ├── sync-gsc-keywords.mjs        # Đồng bộ từ khóa cơ hội từ Google Search Console
│   ├── generate-daily-post.mjs      # Orchestrator chính: chọn từ khóa → SERP → AI → validate → render
│   ├── rebuild-blog-links.mjs       # Đồng bộ blog.html, internal links trang trụ cột & sitemap.xml
│   └── lib/
│       ├── env.mjs                  # Đọc .env, slugify, timezone helper
│       ├── gsc.mjs                  # Ký JWT RS256 thuần (0 deps) + gọi GSC Search Analytics API
│       ├── serp.mjs                 # Gọi Serper.dev (Top 5, PAA, Related) + fallback Google Suggest
│       ├── deepseek.mjs             # Gọi DeepSeek JSON mode + retry tự động (429/5xx)
│       ├── categories.mjs           # Định nghĩa Topic Clusters, Pillar URLs, xoay vòng theo thứ
│       ├── knowledge.mjs            # Dữ liệu nền thật (grounding) chống AI bịa đặt
│       ├── validator.mjs            # Guardrails SEO + nội dung an toàn trước khi xuất bản
│       └── template.mjs             # Render HTML tĩnh chuẩn SEO + JSON-LD + CTA chuyển đổi
├── sitemap.xml                      # Tự động cập nhật mỗi khi có bài mới
└── vercel.json                      # Bật cleanUrls: true, trailingSlash: false
```

---

## 3. Cơ chế cốt lõi tạo sức mạnh SEO (tại sao cách này lên Top tốt)

### 3.1. Vòng lặp GSC Opportunity Mining (`sync-gsc-keywords.mjs`)
- Truy vấn GSC 28 ngày gần nhất (`dimensions: ['query']`, `rowLimit: 250`).
- Lọc **từ khóa cơ hội vàng**:
  - Có tối thiểu 2 từ trở lên, không phải từ khóa thương hiệu (brand query).
  - `impressions >= 5` và (`position >= 5` hoặc `ctr < 0.05`).
- Xếp hạng theo công thức:
  $$\text{score} = \text{impressions} \times (1 - \text{ctr}) \times \begin{cases} 1.5 & \text{nếu } 8 \le \text{position} \le 55 \\ 1.0 & \text{ngược lại} \end{cases}$$
- Chống trùng lặp với bài đã viết và queue hiện tại, rồi đẩy vào **đầu `data/seo-queue.json`** với `source: "gsc"` để được ưu tiên viết trước.

### 3.2. Định mức & Xoay chuyên mục tự động (`generate-daily-post.mjs`)
- Hỗ trợ chạy **N bài/ngày** (`SEO_MAX_POSTS_PER_DAY`, mặc định `2`).
- Nếu trong ngày đã đăng 1 bài ở nhóm chủ đề A (ca sáng), ca tối tự động dịch vòng xoay (`shift = postsTodayCount % baseOrder.length`) sang nhóm chủ đề B → **2 bài trong ngày luôn khác chủ đề**, tránh Google thấy spam 1 ngách lặp đi lặp lại.
- Tránh lặp cùng 1 thực thể/ngách con (vd: cùng 1 bệnh lý hoặc cùng 1 con số) trong 2 bài liên tiếp.

### 3.3. Chống AI viết chung chung (SERP + Grounding + Self-Heal Validator)
1. **SERP Insights (`serp.mjs`):** Đọc Top 5 đối thủ, `peopleAlsoAsk`, `relatedSearches` → AI phủ đủ ý định tìm kiếm (Search Intent) thực tế thay vì đoán mò.
2. **Grounding (`knowledge.mjs`):** Nhồi dữ liệu thật của chính sản phẩm (công thức tính, danh sách công cụ/món ăn, link nội bộ thật đang tồn tại) vào prompt để bài viết mang dấu ấn riêng của web.
3. **JSON Schema chặt + Validator 2 vòng (`validator.mjs`):**
   - Kiểm tra độ dài `title` (25–90 ký tự), `metaDescription` (80–220 ký tự), `quickAnswer` (tối ưu Featured Snippet / AI Overview), tối thiểu 4 mục H2, tối thiểu 3 FAQ, tối thiểu 700–1.000 từ, slug duy nhất, không chứa cụm từ cấm.
   - Nếu vòng 1 trượt → tự gửi lại danh sách lỗi cụ thể cho DeepSeek sửa 1 vòng nữa. Nếu vẫn trượt → dừng job, **tuyệt đối không push bài rác lên production**.

### 3.4. Tự động bơm Internal Linking bằng HTML Markers (`rebuild-blog-links.mjs`)
- Đặt 2 cặp comment marker cố định trong các trang tĩnh:
  - Trong `blog.html`: `<!-- AUTO_BLOG_HUB_START --> ... <!-- AUTO_BLOG_HUB_END -->` và `<!-- AUTO_BLOG_COUNT_START --> ... <!-- AUTO_BLOG_COUNT_END -->`
  - Trong `index.html` và mỗi trang trụ cột (pillar/calculator page): `<!-- AUTO_BLOG_LINKS_START --> ... <!-- AUTO_BLOG_LINKS_END -->`
- Mỗi khi có bài mới, script tự động cập nhật:
  1. `blog.html` (toàn bộ bài)
  2. `index.html` (3 bài mới nhất)
  3. Các trang trụ cột (3 bài liên quan nhất đúng chủ đề)
  4. `sitemap.xml` (cập nhật `lastmod` của trang chủ, `/blog` và thêm URL bài mới)
- Nhờ đó **mọi bài mới đều có ít nhất 3–5 internal link từ các trang mạnh nhất ngay giây đầu tiên xuất bản**, giúp Googlebot phát hiện và index cực nhanh.

---

## 4. Checklist cấu hình GitHub Actions & Các lỗi thực chiến cần tránh

### 4.1. Secrets & Variables cần khai báo (GitHub Repo → Settings → Secrets and variables → Actions)
| Tên | Loại | Giá trị | Ghi chú |
|---|---|---|---|
| `DEEPSEEK_API_KEY` | Secret | `sk-...` | Dùng chung được giữa nhiều dự án |
| `SERPER_API_KEY` | Secret | `...` | Dùng chung được giữa nhiều dự án (tùy chọn, thiếu tự fallback Google Suggest) |
| `GSC_SERVICE_ACCOUNT_JSON` | Secret | Nội dung JSON (hoặc base64) của Google Service Account | Dùng chung 1 Service Account cho nhiều domain, chỉ cần add email SA vào từng property trong GSC |
| `GSC_SITE_URL` | Variable | `sc-domain:yourdomain.com` | Khớp đúng Domain Property trong GSC |
| `SEO_PUBLISH_MODE` | Variable | `direct` (hoặc `pr`) | Khuyên dùng `direct` khi chạy 2 bài/ngày |
| `SEO_MAX_POSTS_PER_DAY` | Variable | `2` | Số bài tối đa/ngày |

### 4.2. 5 lỗi thực chiến đã kiểm chứng & cách né
1. **KHÔNG đặt cron vào phút `:00` (đặc biệt `0 0 * * *`):** Đây là giờ tắc nghẽn nặng nhất toàn cầu trên GitHub Actions, rất hay bị trễ hàng tiếng hoặc bị GitHub bỏ qua (drop) luôn job. **Luôn dùng phút lẻ** như `'13 1 * * *'` và `'13 12 * * *'`.
2. **Đừng dùng `pr` cho lịch 2 bài/ngày nếu không merge kịp:** Nếu ca sáng tạo PR mà đến ca tối bạn chưa merge, `master` chưa cập nhật `seo-queue.json` → ca tối sẽ viết trùng lại đúng từ khóa sáng. Dùng `direct` giải quyết triệt để và kết hợp `validator.mjs` để giữ chất lượng.
3. **Nếu vẫn muốn dùng chế độ `pr`:** Phải vào *Settings → Actions → General → Workflow permissions* tích **"Allow GitHub Actions to create and approve pull requests"**, nếu không lệnh `gh pr create` sẽ lỗi 403.
4. **Đồng bộ Clean URLs (`vercel.json`):** Bật `"cleanUrls": true` và `"trailingSlash": false`, đồng thời **mọi link nội bộ (`href`), `canonical`, `sitemap.xml` đều dùng URL sạch không đuôi `.html`** (`/`, `/blog`, `/blog/ten-bai`) để tránh Google Search Console báo *"Trang có lệnh chuyển hướng"*.
5. **Nhớ kiểm tra nhánh mặc định (`main` hay `master`):** Workflow `schedule` chỉ chạy theo file nằm trên **default branch** của repo.

---

## 5. Bản áp dụng chuyên biệt cho `numelyra.online` (Numerology — Thị trường Tiếng Anh)

### 5.1. Chẩn đoán hiện trạng `numelyra.online` (từ GSC 3 tháng)
- **Tín hiệu tốt:** Web đã qua giai đoạn sandbox, có **419 hiển thị** và đang được Google nhận diện đúng chủ đề Numerology.
- **Điểm nghẽn:** Vị trí trung bình **50.2** (trang 5) và mới có **4 clicks** vì 2 từ khóa hiển thị nhiều nhất (`life path number calculator`, `expression number calculator`) là **head keywords tiếng Anh cạnh tranh siêu gắt**.
- **Chiến lược bứt phá với Auto-SEO:**
  - Dùng hệ thống Auto-SEO viết **2 bài/ngày đánh thẳng vào từ khóa đuôi dài (Long-Tail Informational + Compatibility + Year Forecast)** có độ cạnh tranh thấp hơn 10–20 lần.
  - **100% bài viết đều trỏ internal link & CTA tương tác về đúng trang Calculator trụ cột** (Life Path Calculator, Expression Calculator, Soul Urge Calculator, Compatibility Calculator...) để vừa kéo traffic thật ngay, vừa dồn Topical Authority đẩy dần các trang Calculator chính lên trang 1!

### 5.2. Các thông số cần đổi từ `dailymate.blog` sang `numelyra.online`

| Thành phần | `dailymate.blog` (VN) | `numelyra.online` (EN / Global) |
|---|---|---|
| `SITE_URL` | `https://dailymate.blog` | `https://numelyra.online` |
| `GSC_SITE_URL` | `sc-domain:dailymate.blog` | `sc-domain:numelyra.online` *(dùng lại luôn Service Account `numelyra-513003`, nhớ cấp quyền đọc trong GSC của `numelyra.online`)* |
| Ngôn ngữ & Locale | `vi`, `vi_VN`, `gl: 'vn'`, `hl: 'vi'` | `en`, `en_US`, `gl: 'us'`, `hl: 'en'` |
| Thời điểm chạy (Cron) | 08:13 & 19:13 VN (`13 1 * * *`, `13 12 * * *`) | Giờ Mỹ buổi sáng & tối: `17 13 * * *` (8:17 AM EST) và `23 23 * * *` (6:23 PM EST) — hoặc giữ `13 1 * * *` & `13 12 * * *` đều được |
| Slugify | `slugifyVi` (bỏ dấu tiếng Việt) | Standard ASCII kebab-case slug |
| Branded Query Filter | `daily mate`, `dailymate`, `nấu ăn cùng mèo` | `numelyra`, `numelyra online` |
| Tone & E-E-A-T | Ấm áp cơm nhà + YMYL dinh dưỡng an toàn | Sâu sắc, hiện đại, thực tế (self-reflection & personal growth); **cấm** hứa hẹn mê tín cực đoan (*guaranteed wealth, win the lottery, cures depression/anxiety, replaces medical/financial advice*) |
| CTA chuyển đổi | Tải App Daily Mate trên Google Play | **Trải nghiệm Calculator miễn phí ngay trên `numelyra.online`** (nút deep-link + **Mini Calculator Widget nhúng ngay giữa/cuối bài** để tăng tương tác & Time on Site!) |

### 5.3. 5 Topic Clusters (Chuyên mục xoay vòng) cho `numelyra.online`

1. **`life_path`** — *Life Path Numbers (1–9 & Master 11, 22, 33)*
   - Ý nghĩa chuyên sâu theo tình yêu, sự nghiệp, điểm yếu, tiền bạc, tính cách nam/nữ.
   - Pillar URL: `/life-path-calculator` (hoặc URL calculator tương ứng trên web).
2. **`compatibility`** — *Numerology Compatibility (Cặp đôi & Tình duyên)* — **Mỏ vàng traffic & tương tác cao nhất!**
   - Có tới $12 \times 12$ tổ hợp cặp số (vd: `life path 3 and 7 compatibility`, `life path 1 and 5 marriage`, `life path 11 and 2 soulmate`). Độ cạnh tranh rất dễ thở!
3. **`core_numbers`** — *Expression / Destiny, Soul Urge, Personality & Birthday Numbers*
   - Đẩy trực tiếp sức mạnh cho từ khóa `expression number calculator` bạn đang có hiển thị trong GSC!
   - Ví dụ: `expression number 7 career and strengths`, `soul urge number 9 in love`, `difference between life path and expression number`.
4. **`yearly_cycles`** — *Personal Year, Personal Month & Universal Year 2026 / 2027*
   - Từ khóa theo năm luôn có đột biến tìm kiếm và cực ít bài cũ cạnh tranh (vd: `personal year 5 meaning 2026`, `personal year 1 love and career 2027`, `universal year 1 numerology 2026`).
5. **`angel_master`** — *Master Numbers & Angel Numbers / Daily Guidance*
   - Traffic cực lớn, dễ viral qua Pinterest/Google Discover (vd: `master number 11 challenges and purpose`, `why do i keep seeing 444 in love`, `chaldean vs pythagorean numerology explained`).

### 5.4. Bộ 20 từ khóa mở đầu gợi ý cho `data/seo-queue.json` của `numelyra.online`
- `difference between life path number and expression number` (`core_numbers`)
- `life path 11 and 2 compatibility in love and marriage` (`compatibility`)
- `expression number 7 career paths and hidden talents` (`core_numbers`)
- `personal year 1 meaning 2026 love career and finances` (`yearly_cycles`)
- `life path 7 and 3 compatibility communication tips` (`compatibility`)
- `how to calculate expression number with middle name` (`core_numbers`)
- `life path 8 money habits and career success` (`life_path`)
- `soul urge number 6 relationships and emotional needs` (`core_numbers`)
- `master number 22 vs life path 4 key differences` (`angel_master`)
- `life path 5 and 9 compatibility strengths and challenges` (`compatibility`)
- `personal year 9 meaning letting go and new chapters` (`yearly_cycles`)
- `expression number 11 meaning purpose and struggles` (`core_numbers`)
- `life path 3 career best jobs for creative thinkers` (`life_path`)
- `life path 6 and 6 compatibility marriage outlook` (`compatibility`)
- `pythagorean vs chaldean numerology which is more accurate` (`angel_master`)
- `birthday number 19 karmic debt meaning explained` (`core_numbers`)
- `life path 4 and 8 compatibility business and love` (`compatibility`)
- `personal year 5 career changes and travel opportunities` (`yearly_cycles`)
- `master number 33 signs you are walking your path` (`angel_master`)
- `how to find your soul urge number from full birth name` (`core_numbers`)

### 5.5. Bí quyết tăng gấp đôi tương tác riêng cho `numelyra.online`
Khác với blog đọc thuần túy, `numelyra.online` là **web công cụ tương tác**. Trong `template.mjs` của Numelyra, hãy chèn thêm **1 khối Interactive Mini-Widget** ngay sau phần *Quick Answer* hoặc giữa bài:
- Ví dụ bài thuộc nhóm `life_path` / `yearly_cycles`: nhúng sẵn ô chọn **Ngày sinh (Date of Birth)** → bấm *"Calculate My Number"* → tính nhanh ngay tại chỗ hoặc chuyển thẳng sang trang Calculator chính kèm query param `?dob=YYYY-MM-DD` để ra kết quả chi tiết luôn!
- **Lợi ích SEO kép:** Người đọc tương tác trực tiếp ngay trong bài blog → **Time on Page tăng vọt, Bounce Rate giảm mạnh** → Google đánh giá tín hiệu trải nghiệm người dùng (Helpful Content) cực cao và đẩy thứ hạng toàn site lên nhanh hơn.

---

## 6. Prompt 1-Shot để triển khai nhanh sang dự án `numelyra.online`

Copy nguyên đoạn dưới đây cùng file `AUTO-SEO-PLAYBOOK.md` vào workspace của dự án `numelyra.online`:

```text
Hãy đọc kỹ file AUTO-SEO-PLAYBOOK.md và khảo sát cấu trúc hiện tại của dự án numelyra.online (framework, routing, các trang calculator hiện có, thiết kế CSS/UI, sitemap, vercel.json).

Sau đó triển khai trọn bộ hệ thống Auto-SEO khép kín (GSC + Serper + DeepSeek + GitHub Actions + Vercel) tương thích 100% với cấu trúc hiện tại của numelyra.online:
1. Tạo scripts/lib/{env,gsc,serp,deepseek,categories,knowledge,validator,template}.mjs (Node 22 thuần, 0 dependencies ngoài) cấu hình tiếng Anh (gl='us', hl='en', GSC sc-domain:numelyra.online).
2. Tạo scripts/sync-gsc-keywords.mjs lọc từ khóa cơ hội từ GSC (impressions >= 5, pos >= 5 hoặc CTR < 5%, bỏ branded query 'numelyra').
3. Tạo scripts/generate-daily-post.mjs hỗ trợ tối đa 2 bài/ngày (SEO_MAX_POSTS_PER_DAY=2), xoay vòng 5 topic clusters (life_path, compatibility, core_numbers, yearly_cycles, angel_master) không trùng nhóm trong cùng ngày, tự kiểm duyệt chất lượng & auto-fix 1 vòng.
4. Tạo trang Blog Hub (/blog) + chèn khối Interactive Mini-Calculator CTA trong mỗi bài viết dẫn thẳng về đúng công cụ Calculator của numelyra.online + tự đồng bộ internal links vào trang chủ, các trang calculator trụ cột và sitemap.xml.
5. Tạo data/seo-queue.json với ít nhất 40 từ khóa long-tail chất lượng cao chia đều 5 clusters.
6. Tạo .github/workflows/daily-seo.yml chạy tự động 2 lần/ngày (dùng phút lẻ né giờ :00), mặc định publish_mode = direct để tự commit & push nhánh chính cho Vercel auto-deploy.
7. Chạy kiểm thử cú pháp (--check) và --dry-run (nếu có key) rồi hướng dẫn mình bước cấu hình Secrets cuối cùng trên GitHub.
```
