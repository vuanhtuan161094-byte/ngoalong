# Commercial overhaul · M6 HOLD

Nhánh commercial/total-overhaul-v1; kế thừa bản Codex 463e13d (runtime 0334d03), không merge main, không publish. Giữ Save v5, ECONOMY LOCK, 225 master và P2.

CI 51216641624 tại 3934cec: dữ liệu 38/38, city 22/22, Hero207 26/26, premerge 17/17; quick FAIL do verify_campaign_boundary giữ trang Di sản, C03 dùng oracle ảnh/cơ chế mua cũ. Canonical SHA256 2c98f5f3258462d41e972dbf401cf9c5ce8eb8531e62b2721c6d403d17cec273, không phải release. Native combat RAF 62.5 FPS/p95 18 ms trong mẫu 1.8s trên runner, chưa chứng minh 5v5 ổn định.

Đã sửa route campaign e67d850, C03 kiểm tra HD/retained slots/quote thật 9706239, cache positive validation sprite 3846c42, receipt hệ số đòn QA 75f70c9, beauty route và kiểm thử Loạn Vũ 2ba2885. Đã kế thừa sửa kho 746 và mua bán tại 9ddfa3f. Chưa có PASS runtime cho các thay đổi mới.

Mobile: e5fc895 hiển thị lối tái chiến XP có thật, nhưng first-clear-only dừng Lv14 thiếu 1009 XP tới Lv20. Không sửa ngưỡng hoặc XP/giá/roll; giữ gate i05 và earned Mobile đỏ cho đến khi kiểm chứng đường tiến trình hợp lệ hoặc chủ dự án duyệt thay đổi cân bằng. Ưu tiên đo tái chiến/nhiệm vụ/EXP kiếm được; phân biệt reachability và pacing thương mại.

CI kế tiếp chạy D-final trên canonical input đúng SHA dù quick fail trên nhánh thương mại; không thay publish guard, không bỏ gate. Đọc lỗi thực tế, kiểm tra 43 UI, 221 chứng từ master nguồn còn thiếu và quyền phân phối; M6 chỉ khóa với toàn bộ gate bắt buộc PASS, hash đã xác minh và duyệt chủ dự án.
