# Mưu Định Tam Quốc · bản thử nội bộ

**Chặn phát hành.** Nhánh `commercial/total-overhaul-v1`. Mã tạo game `0334d0382eecf8cafdbae001b0b3115792ab2ad2`. Các thay đổi QA và tài liệu sau mốc này không tham gia lúc chơi. Thư mục bàn giao của phiên là `/workspace/commercial/candidate`. HTML sinh ra trong kho chỉ là đầu vào quy trình đóng gói. Dùng bản đã kiểm tra mã băm.

| Tệp | Byte | SHA-256 |
| --- | ---: | --- |
| index.html | 320767723 | `8fc266a91362aa7f2ac29a30cd164ca1a01e0d7312bf8d4273bb893e733c56c8` |
| game.zip | 215774017 | `e6d82ae03d517425a99f9cebf4f6a08ccd660a696a7dd0bcd7020a5007af5291` |

## Chơi và khôi phục

Giải nén, mở index.html trong Chromium trên máy tính, ưu tiên 1280×720. Không cần mạng sau khi tải tệp. Trình duyệt có thể tách localStorage theo đường dẫn file. Xuất Save trước khi đổi tệp hoặc trình duyệt. Giữ nguyên bản xuất, thư mục cũ và hồ sơ trình duyệt cũ. Khi cần quay lại, dùng bản CI931 khớp mã băm bên dưới cùng Save đã xuất trước khi thử trong hồ sơ riêng. Chưa chứng nhận đọc ngược mọi Save mới bằng mã cũ. Không xóa kho dữ liệu nếu game báo lỗi đọc.

## Quyết định và kiểm chứng

- **M0** · Đối chiếu mã gốc `3ee37b15` và mốc giao việc `46ea54b`. CI932 `50993067098` thất bại tại quick. Các bước game, D-final, publish bị bỏ qua. Bốn dấu hiệu đã truy được gồm đường vào nhóm tướng con, chồng hình STR01, kiểm tra ảnh Doanh Trại lệch đồng hồ vẽ, phép đo thanh tướng B03 khi còn đóng. Đã sửa điều hướng, bố trí và phép đo tương ứng. 15 màn chính cùng 65 ảnh Save dựng trên `8161882` chỉ xác nhận lấy được ảnh. Chưa duyệt thẩm mỹ đủ 43 hợp đồng.
- **M1** · CI931 `f569534766b40963039b9f417582beae2e1c53fdc6c292efc4a8f5fd775d44cc`, 334825319 byte. Tách các chuỗi media khỏi mô-đun Unicode, dùng chung đoạn dữ liệu giống nhau trong HTML. Giảm 14057596 byte (4,20%). Không nén lại tranh gốc. Dọn trình xử lý HUD khi tháo, chỉ ghi lại nội dung khi đổi. Đối chiếu đa tập SHA của 4458 chuỗi media lớn, 4110 giá trị riêng, 488 khối.
- **M2** · Trên bản cũ, mô phỏng cố chiêu mộ Hoàng Trung dù cần 700000 Uy danh. Tửu Quán giờ đưa tướng sẵn sàng lên trước, vẫn giữ tìm kiếm theo ID. Kịch bản dùng Triệu Vân miễn phí, sau đó mua Tôn Lượng đúng giá. Bày trận cảnh báo thiếu người, hàng mỏng và rủi ro trúng đòn theo tuyến. Khi hết NPC mở, hiện đích cấp, EXP còn thiếu và lối vào Di sản. Không tự chuyển trận hoặc cấp tài nguyên.
- **M3** · Cùng hành trình Lưu Bị, dòng kỹ năng trước lấn khoảng 14 px vào bảng chỉ số, nay cách 5 px. Đã đưa nút đổi tướng vào hàng tiêu đề để đọc được tiến độ EXP, hiển thị giá thật, tác dụng kỹ năng và thông báo chờ xây dựng. Kiểm tra ảnh trong `before/` và ảnh cùng tên ở bản thử.
- **M4** · HUD dùng cùng sự kiện có thứ tự với replay, phân biệt sát thương, hỗ trợ, hồi phục. Dàn lại chín lính STR01–03. Trên `8161882` tỷ lệ chồng lớn nhất giảm từ 15,16% xuống 6,49%. Premium48 và Doanh Trại đạt ở độ rộng 1280 và 390, kiểm tra 225 lính thường và 20 tinh nhuệ. Chưa duyệt hết 1v1–5v5, âm thanh và tải GPU trên thiết bị thật.
- **M5** · Chặn khóa đối tượng nguy hiểm, độ sâu bất thường, số tràn và nhập đội vượt năm tướng. Không đổi schema v5, chủ quyết toán P2, tỷ lệ roll, giá hoặc tiền tệ. Các phép thử phân biệt chiến báo tóm tắt trên đĩa và replay trong phiên. Đã kiểm tra thêm đường chuyển dòng quân giữ lại, kỹ năng Mobile và ảo hóa đã sở hữu trên Save cũ. 374 chân dung không đồng nghĩa 374 bộ kỹ năng đã xác minh. Còn 392 hiệu ứng phụ chưa giải quyết trong kiểm toán nguồn.
- **M6** · Đóng gói nội bộ, chưa đạt nghiệm thu. Chưa gộp main hoặc triển khai công khai.

## Tái tạo từ checkout sạch

Dùng Python 3.11, Pillow 11.3.0, Playwright 1.58 và Chromium tương ứng cho kiểm thử. Cần mạng khi lấy các gói nguồn đã ghim. Chạy trong checkout riêng vì build ghi index.html.

```bash
python tools/build_wly2_source_pack.py --cache /tmp/wly2-original --out /tmp/wly2-pack.json
python tools/acquire_wly2_environment.py --out /tmp/wly2-environment
export NL_CANONICAL_RELEASE=1
export NL_WLY2_PACK=/tmp/wly2-pack.json
export NL_WLY2_ENV_PACK=/tmp/wly2-environment/runtime-pack.json
python tools/luna/final/production.py selftest
python tools/luna/final/production.py build
sha256sum index.html
zip -X -6 game.zip index.html
unzip -t game.zip
```

Mã băm ZIP áp dụng cho gói bàn giao. Dấu thời gian đóng gói có thể thay đổi khi tạo lại. Đối chiếu mã băm HTML sau giải nén.

## Tồn đọng ưu tiên

1. **P1 · Nhịp tăng cấp**. Hành trình Mobile chỉ đánh mục tiêu mới hết trận ở cấp 14 sau 5 NPC. Bản đồ 2 yêu cầu cấp 20. Phép kiểm đồ thị 249 bản đồ, 5063 NPC dừng ở bản đồ 1. Tuyến chơi kết hợp có thể đi tiếp. Giữ phép thử Mobile độc lập ở trạng thái lỗi tới khi có đường hợp lệ. Khuyến nghị đo số ngày và lệnh khi tái chiến, làm nhiệm vụ và dùng vật phẩm kiếm được. Phương án khác là thay đường EXP. Cần phê duyệt cân bằng, mô phỏng độ nhạy và kế hoạch bảo toàn phần EXP đã tích lũy trước khi đổi.
2. **P1 · Giao dịch và chiến đấu**. Tái hiện riêng tra cứu 746 vật phẩm, hoàn quà mỹ nhân, mua và bán Thiết Kiếm bằng kho mới. Xác định lỗi màn hình hay trừ tiền trước khi sửa. Loạn Vũ ghi 5 lần trúng cùng mục tiêu nhưng sát thương thực không tăng đều. Đối chiếu hệ số từng đòn, trần sát thương và ngẫu nhiên với P2. Không bỏ điều kiện để lấy kết quả xanh.
3. **P1 · Hiệu năng**. Chưa đạt 60 FPS ổn định. Ưu tiên đo riêng chi phí dựng lại màn sau thao tác, tải ảnh, thời gian xử lý từng khung 5v5 và bộ nhớ texture trên thiết bị thật. Đo lại trước và sau với cùng cấu hình không ghi hình. Không ngoại suy từ VM sang máy người chơi.
4. **M5–M6**. Hoàn tất kiểm tra Save cũ, giao dịch, dịch thuật, bàn phím, 43 hợp đồng và trình duyệt đích. Xác minh nguồn, giấy phép, thông báo phân phối, 221 bản gốc binh chủng còn thiếu bằng chứng lưu trữ. Chạy toàn bộ quick, game, D-final trên cùng SHA qua ngoalong-qa.yml trước khi xem xét phát hành. Cần chủ dự án duyệt hình ảnh, quyền và phát hành. Không kích hoạt publish.

## Nhật ký kiểm thử

Bản 0334d03 được tạo bằng production.py trong môi trường Linux x86-64, CPU Xeon Platinum 8573C, hạn mức 4 CPU, 32 GiB, Chromium headless 145.0.7632.6. Kết quả local, không thay kết quả CI.

| Phạm vi | Bằng chứng trong thư mục bàn giao | Kết luận |
| --- | --- | --- |
| Đóng gói | qa/build.txt, qa/zip.txt, SHA256SUMS, qa/media.audit | Kiểm tra lại HTML không phát sinh thay đổi. Tệp giải nén cùng SHA. Không thiếu hoặc thừa media lớn. |
| Logic | qa/node.txt, qa/selftest.txt | 202 kiểm tra Node, 2 kiểm tra MediaBank và selftest đạt. |
| Thành trì, chuyển Save | qa/city.txt, qa/nl_save_transfer.log | 55 và 14 phép thử đạt, gồm hủy ghi đè, tệp lỗi và tải lại. |
| Thao tác chuột và bàn phím | play.py, qa/video.txt, heroes.png, skill.png, reward.png, replay.png | file:// ngoại tuyến, không bật cầu nối QA. Chọn Thục, thắng ải 1, 85 Uy danh. Phát lại, bước và đặt lại giữ nguyên ải, tướng, Uy danh và EXP. Huấn luyện Lưu Bị từ 17 lên 124 EXP. |
| Huấn luyện | qa/c01.log | Đo trực tiếp ba thẻ ×1, ×5, ×10 trên Save mới. Chưa chứng nhận lại toàn bộ bộ ảnh UI. |
| Điểm nghẽn | qa/earned/d-mobile-chain.json, qa/earned/campaign-legacy.png, qa/focused_earned.log | Đường chơi trả chi phí, không ép thắng. Hết 5 NPC cấp 14, còn thiếu 1009 EXP. Nhấn Di sản mở đúng màn và giữ nguyên dữ liệu. Cổng độc lập Mobile vẫn lỗi. |
| Nội dung | qa/content.json | 320/326 đạt. Sáu lỗi nêu ở trên. Không ghi nhận lỗi JavaScript ngoài dự kiến trong lượt này. |

So sánh các hợp đồng theo hành trình. A01–08 có phép thử thành và ảnh Tửu Quán. B01–06 có ảnh hồ sơ, chiêu mộ và kỹ năng. C01–05 có phép đo C01 và kiểm tra các tab. D01–07 còn vướng giao dịch kho. E01–05 đã đi qua bày trận, giao chiến và replay. F01–05 có đường đánh thật, ảnh dựng Tháp và Đấu trường, chưa có hành trình kiếm thưởng cuối game đầy đủ. G01–07 có hành trình hướng dẫn, kiểm tra âm thanh và ảnh menu trên các bản trước. Còn cần đối chiếu trực quan từng trạng thái ở cùng mã băm.

Nguyên tắc thiết kế tham khảo từ Into the Breach là diễn giải mối đe dọa ngay trên bàn cờ. Với Ngọa Long, vùng nguy hiểm phản ánh hàng và cột đang xếp, không tiên đoán mục tiêu chưa được P2 quyết định. Từ Fire Emblem, chi phí và hệ quả cần thấy trước khi xác nhận. Thẻ huấn luyện dùng ví hiện tại và giới hạn cấp. Không nhập dữ liệu, hình hoặc luật từ hai trò chơi.

**Mở màn và đường dài.** `qa/onboarding.json` đạt 37/37 cho ba lối chơi trong 30 phút mô phỏng, bao gồm ải 5, áp dụng đội hình và tải lại. Hai lần chạy đầu dừng ở chuyển trang hoặc đặt lại bố cục. Lần cuối đã chờ dựng trang và chọn đúng chương. `qa/progression.json` ghi 539 trận trong 90 ngày tăng tốc. Ngày 4 đủ năm tướng. Lưu và tải lại ngày 30, 60, 90 khớp dữ liệu kiểm tra, sổ thu chi không lệch. Ngày 90 đã qua 28 ải Di sản, 460 NPC Mobile, Tháp 18, cấp chỉ huy 179, còn 10823109 Bạc và 1503074 Lương. Cả năm tướng đều cấp 40 từ ngày 60. Ưu tiên kiểm chứng nguyên nhân dừng ở Tháp và việc tích lũy Bạc qua nhiều chiến lược trước khi đề xuất tăng chi phí.

**Đo hiệu năng.** Một lượt cho mỗi tệp, hồ sơ Chromium mới, không ghi hình, 90 khoảng requestAnimationFrame mỗi cảnh. CI931 mở trong 109,47 giây, heap lúc mở 694,8 MB, trận đầu 40,6 FPS, p95 66,6 ms. 0334d03 mở trong 13,98 giây, heap lúc mở 381,4 MB, đỉnh lấy mẫu 399,6 MB. Trận đầu 37,5 FPS, p95 66,7 ms. Replay 51,9 FPS, p95 49,9 ms. 20 sự kiện nhấp được Event Timing ghi nhận từ ngưỡng 16 ms, p95 424 ms. Tải nền khác nhau. Không đủ cơ sở kết luận khung hình nhanh hơn. Khi vừa quay vừa chạy nhiều bộ kiểm thử, trận đầu chỉ đạt 5,85 FPS. Xem `qa/baseline.txt`, `qa/single/run` và `qa/video.txt`. Video `combat.mp4` là 15 giây cắt từ lượt ghi nhẹ tải hơn trong `qa/isolated`, không có âm thanh. Mọi số liệu là của máy ảo.

Bộ QA được lưu ở 7629f7c. Hai ảnh trong qa/earned ghi bước chuyển từ màn bị khóa sang Di sản, ảnh đầu có thể chứa khung chuyển trang. Quy trình sau đó đã thêm bước chờ màn cũ ẩn hẳn khi chụp. Chưa chạy lại toàn bộ sau thay đổi đồng bộ ảnh này.
