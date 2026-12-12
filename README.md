# Hiệp Nguyện

Ứng dụng cầu nguyện nhóm nhỏ bằng Next.js App Router, TypeScript, Tailwind CSS, Lucide và Supabase. Giao diện tiếng Việt, phông chữ được phục vụ cùng ứng dụng.

## Chạy tại máy

1. Cài Node.js 24 và chạy `npm ci`.
2. Trong dự án Supabase mới, chạy `supabase/schema.sql` một lần. Dự án đã triển khai đã có schema này.
3. Sao chép `.env.example` thành `.env.local`. Điền URL, khóa publishable vào `NEXT_PUBLIC_SUPABASE_ANON_KEY` và khóa secret vào `SUPABASE_SERVICE_ROLE_KEY`. Khóa secret chỉ dùng ở máy chủ và trong kiểm thử tích hợp.
4. Chạy `npm run dev`. Để kiểm thử tự động, khởi chạy bằng `npm run dev -- -p 3135` rồi chạy `npm test` ở cửa sổ khác. Bài thử tạo và dọn dữ liệu riêng trên Supabase. Có thể đặt `TEST_ORIGIN` khi kiểm tra bản triển khai dùng cùng cơ sở dữ liệu.
5. Chạy `npm run lint` và `npm run build`. Với Vercel, đặt cả ba biến cho Production và Preview trước khi triển khai.

## Đèn lồng tương tác

- Kéo ngang đèn hoặc dùng phím mũi tên trái, phải khi đèn được chọn để xoay. Ở trang đăng nhập, bấm đèn để xem thử hiệu ứng. Ở trang chủ, bấm đèn để vào phòng. Trong phòng, bấm đèn hoặc nhấn Enter trên đèn để thắp nến.
- Nút mặt trăng chuyển giữa hoàng hôn và đêm sao. Chế độ tĩnh tâm thêm dải sáng, ẩn các bảng hoạt động và hỗ trợ phím Esc. Bản **Bình an** được phát mặc định bằng Web Audio. Nếu trình duyệt yêu cầu tương tác, nhạc bắt đầu sau lần chạm, bấm hoặc nhấn Enter hay phím cách đầu tiên trên trang. Lựa chọn bài, âm lượng và trạng thái tạm dừng được giữ trên trình duyệt. Dải sáng và mặt nước phản ứng với tín hiệu này. Nhạc Mưa đêm có hiệu ứng mưa.
- Three.js được tải riêng trong trình duyệt. Cảnh dùng một WebGL 2 context cho các trang, ngừng vẽ khi ra khỏi tầm nhìn, giảm độ phân giải nếu máy chậm. Trình duyệt thiếu WebGL 2 dùng hình kết xuất tĩnh và hiệu ứng GSAP nhẹ hơn. Công tắc **Hiệu ứng** mặc định theo cài đặt giảm chuyển động của thiết bị. Bật công tắc để xem chuyển động riêng trên Hiệp Nguyện. Trình duyệt ghi nhớ lựa chọn cho trang. Gạt về trạng thái trùng thiết bị để theo thiết bị trở lại. Khi tắt hiệu ứng, cảnh chỉ vẽ lại khi có tương tác hoặc nội dung đổi.
- Để kiểm tra cơ chế kéo, chạm, bàn phím và chế độ dự phòng, khởi chạy ứng dụng ở cổng 3135 rồi chạy `npm run test:sky` trên máy đã cài Chrome. Bài thử dùng dữ liệu mô phỏng. `npm test` vẫn kiểm tra Supabase thật với dữ liệu tạm riêng.

## Quyền truy cập

Đăng ký với tên đăng nhập, tên hiển thị và mật khẩu riêng. Tên đăng nhập gồm 1–40 chữ cái ASCII hoặc chữ số, tự bỏ khoảng trắng hai đầu và lưu bằng chữ thường. Tên hiển thị dài tối đa 40 ký tự, hỗ trợ tiếng Việt và dùng cho cả bảng thành viên lẫn lịch sử cầu nguyện.

Mật khẩu tài khoản dài tối thiểu 8 ký tự, được băm bằng scrypt với salt ngẫu nhiên riêng. Mật khẩu phòng được kiểm tra độc lập. Trên máy dùng chung, chọn **Đổi tài khoản** khi rời đi.

Phiên trong localStorage có chữ ký máy chủ và hết hạn sau 90 ngày. Đổi khóa máy chủ cũng làm mất hiệu lực phiên cũ. API kiểm tra mật khẩu phòng đã băm scrypt, kiểm tra thành viên và giới hạn tần suất. Giới hạn thử mật khẩu áp dụng theo tiến trình. Khoảng nghỉ 3 giây giữa các lượt được thực thi trong PostgreSQL bằng khóa hàng.

Không cấp quyền đọc bảng cho trình duyệt. Hai bảng hoạt động được thêm vào publication Realtime. Trigger chỉ gửi tín hiệu trống qua Broadcast để ứng dụng tải lại dữ liệu qua API. Khi mất kết nối Realtime, ứng dụng kiểm tra lại sau mỗi 8 giây. Thống kê dùng nửa đêm ở Asia/Ho_Chi_Minh. Bảng được sắp theo tổng lượt giảm dần, sau đó đến lượt hôm nay.

Đường dẫn mời có dạng `/join/ABC123`. Chia sẻ mật khẩu riêng. Preview và Production dùng chung cơ sở dữ liệu, chỉ chạy mã Preview từ người có quyền tin cậy.

## Kiểm tra Supabase hằng ngày

Vercel Cron gọi `GET /api/cron/supabase` trên Production mỗi ngày lúc 00:00 UTC (khoảng 07:00 giờ Việt Nam). Đặt `CRON_SECRET` riêng cho Production bằng một chuỗi ngẫu nhiên dài tối thiểu 32 ký tự và triển khai lại sau mỗi lần thay khóa. Vercel tự gửi khóa qua tiêu đề Authorization.

Mỗi lượt kiểm tra thực hiện bốn truy vấn chỉ đọc, giới hạn một dòng mỗi bảng, không lấy nội dung bản ghi. HTTP 200 với `passed: 4` báo thành công, 401 báo sai hoặc thiếu khóa và 503 báo lỗi truy vấn. Có thể chạy thử và xem nhật ký trong mục Cron Jobs trên Vercel. Lịch này giúp giảm nguy cơ tạm dừng do ít hoạt động trên [gói Free của Supabase](https://supabase.com/docs/guides/platform/free-project-pausing).
