# Hệ thống Quản lý Nhân sự & Công việc QS

Ứng dụng web nội bộ, chạy **hoàn toàn trên trình duyệt** — không cần cài Node.js,
Python hay bất kỳ server nào.

## ⚠ Nơi dùng thực tế: `C:\QuanLyQS\index.html`

Thư mục OneDrive này (`...\1. Tài liệu\he-thong-quan-ly-qs\`) có đường dẫn quá đặc biệt
(chứa `@`, dấu tiếng Việt, khoảng trắng, lồng nhiều cấp) khiến trình duyệt mở ra **trang
trắng** khi nhấp đúp `index.html` trực tiếp từ đây. Bản chạy được đã copy sẵn sang
**`C:\QuanLyQS\index.html`** — dùng shortcut **"Quan Ly Nhan Su QS"** trên Desktop để mở
nhanh.

**Lưu ý quan trọng**: dữ liệu (nhân sự, công việc...) được lưu theo *đúng đường dẫn file*
đang mở (localStorage riêng theo từng đường dẫn). Vì vậy hãy luôn mở từ **`C:\QuanLyQS`**
(qua shortcut Desktop) để dữ liệu nhất quán — đừng mở lẫn lộn cả bản trong OneDrive lẫn bản
ở `C:\QuanLyQS`, vì đó sẽ là 2 kho dữ liệu tách biệt nhau. Bản trong OneDrive chỉ nên coi là
**bản lưu mã nguồn/sao lưu**, không dùng để mở hàng ngày.

## Cách mở

Mở file `index.html` bằng trình duyệt (khuyên dùng Chrome/Edge):
- Cách 1: Dùng shortcut **"Quan Ly Nhan Su QS"** trên Desktop (khuyên dùng).
- Cách 2: Trong File Explorer, nhấp đúp vào `C:\QuanLyQS\index.html`.
- Cách 3: Kéo file `index.html` thả vào cửa sổ trình duyệt.

## Tài khoản mẫu

| Tên đăng nhập | Mật khẩu | Vai trò |
|---|---|---|
| `tnqs` | `tnqs123` | Trưởng nhóm Quản sát (toàn quyền) |
| `cv1` | `cv123` | CV Soạn thảo & Báo cáo |
| `cv2` | `cv123` | CV Nghiên cứu & Tổng hợp |
| `cv3` | `cv123` | CV Rà soát & Kiểm soát |

Bạn nên đổi/xoá các tài khoản mẫu này qua màn hình **Nhân sự** sau khi dùng thử.

## Tính năng

- **Tổng quan**: số nhân sự đang hoạt động, tổng số công việc, việc chờ duyệt, việc quá hạn, biểu đồ công việc theo trạng thái.
- **Nhân sự**: thêm/sửa/xoá hồ sơ nhân sự (chỉ TN QS), tìm kiếm/lọc theo phòng ban & trạng thái, xem chi tiết kèm lịch sử công việc từng người.
- **Công việc**: TN QS giao việc cho nhân sự; người được giao cập nhật tiến độ → "Nộp duyệt"; TN QS "Duyệt" hoặc "Từ chối" (kèm lý do); mọi thay đổi trạng thái đều được ghi lại trong mục **Lịch sử** của từng công việc.

Luồng trạng thái công việc: `Nháp → Đang làm → Chờ duyệt → Đã duyệt` (hoặc `Bị từ chối` rồi quay lại "Đang làm" để làm lại).

### Đính kèm file cho công việc

Trong màn hình chi tiết của mỗi công việc (bấm vào tiêu đề), người phụ trách hoặc TN QS có
thể **đính kèm file** (báo cáo, ảnh, văn bản...) trực tiếp vào công việc đó và xoá khi không
cần nữa. File hiển thị kèm tên, dung lượng, thời gian tải lên; bấm vào tên file để tải về.

Vì không có server, file được lưu ngay trong dữ liệu của trình duyệt (localStorage) dưới
dạng mã hoá — do đó **giới hạn 2MB/file**, và tổng dung lượng toàn bộ ứng dụng (kể cả nhân
sự, công việc, file đính kèm) bị giới hạn theo trình duyệt (thường 5–10MB). Nếu cần đính kèm
nhiều/file lớn, dùng **⬇ Xuất dữ liệu** thường xuyên để sao lưu, và cân nhắc không đính kèm
file quá lớn.

**Tự động sao lưu file đính kèm vào OneDrive**: mỗi khi đính kèm file vào công việc, ứng
dụng tự động tải thêm 1 bản gốc của file đó về thư mục Downloads mặc định của trình duyệt.
Để bản này tự sao lưu lên OneDrive, đặt thư mục Downloads mặc định của trình duyệt là một
thư mục nằm trong OneDrive:
1. Trong Edge/Chrome: **Settings → Downloads → Location → Change** → chọn một thư mục trong
   OneDrive (ví dụ tạo thư mục `...\1. Tài liệu\he-thong-quan-ly-qs\dinh-kem`).
2. Từ đó, mọi file đính kèm sẽ tự tải vào đúng thư mục đó và OneDrive tự đồng bộ lên cloud.

Đây là giải pháp thay thế vì ứng dụng không có server thật để tự lưu file lên OneDrive.

### Báo cáo định kỳ hàng tháng

Trong màn hình **Công việc** (TN QS), có 2 nút riêng cho 13 loại kế hoạch/báo cáo định kỳ
theo lịch cố định hàng tháng (KH Dự trù vật tư, KH MB CNCH, BC tình trạng HS CNCH, Dự chi,
Dự Phòng, BCSL, KH/Đánh giá hiệu quả, Báo cáo tuần, Báo cáo TQT...):

- **⚙ Người phụ trách định kỳ**: chọn người phụ trách cho từng loại báo cáo (mỗi loại có thể
  giao cho một CV khác nhau). Chỉ cần cấu hình một lần, các tháng sau dùng lại.
- **🔁 Tạo báo cáo định kỳ**: chọn tháng, hệ thống tự tạo công việc cho đúng 13 loại theo mốc
  ngày quy định (11 mục có 1 mốc ngày cố định/tháng; 2 mục "Báo cáo tuần" và "Báo cáo TQT"
  tạo 4 công việc/tháng vào các ngày thứ 6 của tháng đó), gán sẵn người phụ trách đã cấu hình,
  và đưa vào đúng luồng duyệt/nộp duyệt như công việc thường. Bấm lại cho cùng một tháng sẽ
  không tạo trùng. Các công việc này có gắn biểu tượng 🔁 trong danh sách để phân biệt với việc giao tự do.

## Dữ liệu lưu ở đâu?

Toàn bộ dữ liệu (nhân sự, công việc, lịch sử) được lưu trong **localStorage của trình
duyệt trên máy đang mở file** — không có server, không có database dùng chung thật sự.

Vì vậy:
- Nếu mở trên máy khác hoặc trình duyệt khác, dữ liệu sẽ là bản dữ liệu mẫu ban đầu, không tự đồng bộ.
- Xoá lịch sử duyệt web / dữ liệu trang web (site data) của trình duyệt sẽ **mất toàn bộ dữ liệu**.
- Mật khẩu chỉ dùng để phân chia giao diện theo vai trò trên máy này, **không phải cơ chế bảo mật thật sự** (không dùng để lưu thông tin nhạy cảm thật).

### Chia sẻ dữ liệu giữa nhiều người / nhiều máy

Dùng 2 nút ở góc dưới thanh menu bên trái:
- **⬇ Xuất dữ liệu**: tải một file `.json` chứa toàn bộ dữ liệu hiện tại.
- **⬆ Nhập dữ liệu**: chọn một file `.json` đã xuất trước đó để nạp vào (sẽ **thay thế** toàn bộ dữ liệu hiện tại trên máy đang mở).

Vì cả thư mục này đã nằm trong OneDrive, cách dùng gợi ý cho nhóm nhỏ (<20 người):
1. Người cập nhật dữ liệu mới nhất bấm **Xuất dữ liệu**, lưu file `.json` vào chính thư mục `he-thong-quan-ly-qs/` (sẽ tự đồng bộ qua OneDrive).
2. Người khác mở `index.html`, bấm **Nhập dữ liệu**, chọn file `.json` đó để cập nhật.

Đây là cách chia sẻ thủ công — không realtime, không tự động hợp nhất nếu 2 người cùng sửa
song song. Phù hợp khi TN QS là người chốt cập nhật cuối cùng.

## Cấu trúc project

```
he-thong-quan-ly-qs/
├── index.html        # khung giao diện
├── css/style.css      # toàn bộ style
└── js/
    ├── data.js         # lớp dữ liệu (localStorage, seed, export/import)
    └── app.js           # điều hướng & giao diện
```

## Ý tưởng mở rộng (chưa xây, TN QS có thể yêu cầu làm tiếp)

- Thông báo (email hoặc trong app) khi có việc mới cần duyệt hoặc sắp tới hạn.
- Theo dõi nghỉ phép / chấm công đơn giản cho từng nhân sự.
- Xuất báo cáo Excel/PDF (danh sách nhân sự, báo cáo công việc theo tháng).
- Thống kê hiệu suất từng CV (số việc hoàn thành đúng hạn, thời gian xử lý trung bình).
- Bảng Kanban kéo-thả cho công việc.
- Nếu sau này cần hệ thống nhiều người dùng thật (đăng nhập server, dữ liệu tự đồng bộ realtime, bảo mật mật khẩu thật sự) thì cần cài Node.js (hoặc runtime tương đương) để chạy backend + database — hiện máy chưa có nên bản này ưu tiên chạy được ngay, không cần cài đặt gì.
