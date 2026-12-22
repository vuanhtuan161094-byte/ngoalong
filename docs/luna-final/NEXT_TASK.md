# Commercial overhaul · bản nội bộ, chưa phát hành

Đọc AGENTS.md, docs/commercial/CODEX_MASTER_MISSION.md và docs/commercial/COMMERCIAL_LEDGER.md. Nhánh commercial/total-overhaul-v1. Giữ mốc gốc 3ee37b15, CI931 và dữ liệu người chơi. Không gộp main, công khai hay mua tài nguyên.

Runtime 0334d0382eecf8cafdbae001b0b3115792ab2ad2. HTML 8fc266a91362aa7f2ac29a30cd164ca1a01e0d7312bf8d4273bb893e733c56c8. Tạo lại bằng production.py build với WLY2 theo sổ quyết định. Trong phiên này bản đã kiểm tra ở /workspace/commercial/candidate. Không dùng index.html đầu vào trong checkout làm bản phát hành.

Đã xử lý media, bày trận, chiến đấu, chiêu mộ, huấn luyện, cảnh báo xây dựng, kiểm soát Save và chỉ đường sang Di sản. Save v5, chủ quyết toán P2, giá và roll giữ nguyên. Đã đi qua 5 NPC bằng chi phí thật, có ảnh và video. Mô phỏng kết hợp 90 ngày đủ 5 tướng và tải lại 30/60/90.

Tiếp theo ưu tiên đường Mobile sau 5 NPC cấp 14, còn thiếu 1009 EXP tới Quảng Tông. Nút Di sản mở được, bài Mobile độc lập vẫn lỗi. Kiểm tra 6 mục đỏ nl_content_c_browser.py trong qa/content.json của bản thử, nhất là giao dịch kho và Loạn Vũ. Đo lại giật khung hình 5v5, đối chiếu 43 hợp đồng A–G, hoàn tất kiểm tra nguồn, quyền và Save. Chỉ chốt M6 khi toàn bộ cổng bắt buộc cùng SHA đạt và chủ dự án duyệt.
