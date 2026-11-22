# Nấu Ăn Cùng Mèo — Landing Page

Landing page tĩnh (HTML/CSS/JS + JSON + Lottie) cho Fanpage Facebook **Nấu Ăn Cùng Mèo**, đồng bộ phong cách **Studio Ghibli × Storybook Handcrafted** từ app Daily Mate.

## 1. Cập nhật link Fanpage Facebook của bạn
Mở file `data/site-config.json` và thay 3 trường sau:
- `facebookPageUrl`: Link Fanpage Facebook thật của bạn
- `messengerUrl`: Link Messenger (`https://m.me/...`)
- `siteUrl`: URL sau khi deploy lên Vercel

Ngoài ra, mở `index.html` và cập nhật đường dẫn tuyệt đối cho `og:image` (ví dụ `https://ten-mien-cua-ban.vercel.app/assets/images/hero-bowl.png`) để Facebook hiển thị ảnh xem trước chuẩn nhất khi chia sẻ URL.

## 2. Thêm món ăn hoặc chỉnh sửa thông tin bệnh lý
- **Thêm món mới**: Mở `data/dishes.json` và thêm 1 object món mới (gắn `healthTags` trong 6 mã: `diabetes`, `hypertension`, `gout`, `stomach`, `cholesterol`, `allergy_healthy`).
- **Chỉnh cẩm nang bệnh lý**: Mở `data/health-guides.json`.

## 3. Deploy nhanh lên Vercel
### Cách 1: Dùng Vercel CLI (nhanh nhất — 30 giây)
```bash
cd landing-page
npx vercel --prod
```

### Cách 2: Import từ GitHub trên Vercel Dashboard
1. Đăng nhập [vercel.com](https://vercel.com) → **Add New Project** → chọn repo chứa thư mục `landing-page`.
2. Ở mục **Root Directory**, chọn `landing-page`.
3. **Framework Preset**: chọn `Other` (không cần Build Command, Output Directory để trống).
4. Bấm **Deploy** và lấy URL gắn lên phần Website/Bio của Fanpage Facebook!

## 4. Kiểm tra thẻ hiển thị khi dán link lên Facebook
Sau khi deploy xong, dán URL Vercel của bạn vào **Meta Sharing Debugger**:
`https://developers.facebook.com/tools/debug/` → bấm **Scrape Again** để Facebook cập nhật ảnh bìa và mô tả.
