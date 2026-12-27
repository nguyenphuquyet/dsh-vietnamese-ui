# Giao diện tiếng Việt cho DeepSeek Harness

Plugin bản địa hóa giao diện **DeepSeek Harness** sang tiếng Việt. Plugin đăng ký ngôn ngữ `Tiếng Việt` (`vi`) với dịch vụ locale của DSH, rồi bổ sung bản dịch cho toàn bộ các namespace giao diện có trong bản phát hành.

- **Yêu cầu:** DSH `0.4.x` (`engines.dsh: ^0.4.0-rc.1`); đã kiểm chứng trên DSH Desktop `0.4.0-rc.1` (Windows)
- **Độ phủ:** 88 namespace, 5.494 chuỗi giao diện và 71 nhãn/mô tả bổ sung (plugin chính thức, tác vụ phụ trợ, quyền điều khiển máy tính, nhà cung cấp web)
- **Không cần cài thêm gói npm**, không chạy mã từ xa, không thu thập dữ liệu
- **Thay đổi tức thì:** đổi ngôn ngữ trong Cài đặt, không cần khởi động lại

## Cài đặt

1. Mở **Plugin → Thêm plugin**.
2. Chọn **Cài đặt plugin bên thứ ba**.
3. Nhập địa chỉ kho `https://github.com/nguyenphuquyet/dsh-vietnamese-ui` hoặc đường dẫn tới thư mục đã clone, rồi chọn **Cài đặt**.
4. Khi cài xong, bật **Giao diện tiếng Việt** nếu DSH chưa tự bật.

Plugin được phân phối qua kho Git này, không phải gói npm. Tên `@local/dsh-vietnamese-ui` là định danh nội bộ; `client.js` đã được build sẵn nên không cần chạy `npm install`.

## Sử dụng

1. Mở **Cài đặt → Chung → Ngôn ngữ**.
2. Chọn **Tiếng Việt**.

Để quay lại ngôn ngữ khác, chọn ngôn ngữ đó trong cùng mục. Nếu tắt hoặc gỡ plugin khi đang dùng tiếng Việt, giao diện sẽ quay về ngôn ngữ dự phòng khả dụng (tiếng Anh hoặc ngôn ngữ trình duyệt). Khi bật lại plugin, lựa chọn **Tiếng Việt** đã lưu thường được tự khôi phục; nếu bạn muốn giữ tiếng Anh, hãy chọn lại **English** trong cùng mục.

## Nội dung bản địa hóa

Bản dịch bao gồm các phần chính của giao diện:

- Thanh bên, không gian làm việc, phiên và toàn bộ khung trò chuyện
- Soạn tin, đính kèm tệp, chọn mô hình, quyền, phê duyệt và mục tiêu
- Cài đặt chung, giao diện, mô hình, công cụ tìm kiếm web, shell, tác nhân con
- Trang Plugin, cửa hàng plugin, trình kết nối, tài khoản và đăng nhập
- Bảng điều khiển phiên, dòng thời gian, lộ trình thực thi, tệp, terminal, trình xem tài liệu
- Lịch, tác vụ nền, phản hồi, thông báo, phím tắt và các gói mở rộng đi kèm
- Các giao diện thử nghiệm như Forge, Voice Input, Live Share, Stats, CoT Translation
- Tiêu đề và mô tả của 27 gói plugin chính thức trong danh sách Plugin, trang chi tiết và hộp thoại thêm plugin
- Nhãn tác vụ phụ trợ (Tiêu đề phiên, Báo cáo dòng thời gian, Tự động đánh giá, Dịch thuật), thông báo quyền điều khiển máy tính và mô tả nhà cung cấp tìm kiếm/tải web

Phần 71 nhãn/mô tả bổ sung được bật qua cầu nối `resolveText` (chỉ hoạt động khi ngôn ngữ hiện tại là tiếng Việt): DSH gửi các đối tượng văn bản đa ngôn ngữ cho trình duyệt, nhưng bản phát hành hiện tại chưa có bản tiếng Việt cho các đối tượng đó. Plugin chỉ điền vào chỗ trống, không ghi đè bản dịch có sẵn và tự động trả lại phương thức gốc khi bị gỡ.

Các tên riêng và mã kỹ thuật được giữ nguyên có chủ đích: DeepSeek, DeepSeek Harness, DSH, Cordis, tên công cụ, tên trường API, URL, đường dẫn, lệnh gạch chéo và tổ hợp phím.

## Giới hạn cần biết

- Nội dung **do mô hình, công cụ hoặc máy chủ tạo ra** (câu trả lời, suy nghĩ, đầu ra công cụ, tiêu đề phiên, mô tả plugin bên thứ ba…) không phải chuỗi giao diện và không được dịch.
- Một số thành phần do DSH, Electron hoặc thư viện nhúng cung cấp vẫn có thể còn tiếng Anh: menu ứng dụng gốc của Electron/Windows (`Application`, `Edit`); câu mẫu khi nghe thử giọng đọc (Host `0.4.0-rc.1` chỉ có câu mẫu `zh`, `en`, `ja`); chuỗi nội bộ của FortuneSheet trong bản xem trước Excel (thư viện chưa có gói tiếng Việt); và ảnh minh họa onboarding (chỉ có bản `zh`/`en`). Plugin đã truyền `vi` cho các API locale tương ứng để tự dùng khi DSH hoặc thư viện bổ sung tiếng Việt.
- Một vài chuỗi được đăng ký một lần lúc khởi tạo (ví dụ mô tả lệnh trong sổ đăng ký lệnh) có thể giữ ngôn ngữ cũ cho tới khi tải lại trang. Đây là giới hạn của dịch vụ locale trong DSH.
- Khi DSH cập nhật và thêm khóa giao diện mới, khóa chưa có bản dịch sẽ tự động hiển thị bằng tiếng Anh cho tới khi bản dịch được bổ sung.
- Tên và mô tả của plugin bên thứ ba do chính plugin đó cung cấp nên có thể vẫn ở ngôn ngữ gốc. Cầu nối siêu dữ liệu cũng phụ thuộc vào `resolveText` của DSH; nếu API này thay đổi, phần nhãn/mô tả chính thức sẽ quay về tiếng Anh nhưng toàn bộ từ điển giao diện chính vẫn hoạt động.
- Không nên bật đồng thời nhiều gói tiếng Việt. Nếu ngôn ngữ `vi` đã được DSH hoặc gói khác đăng ký, plugin không đăng ký trùng, giữ nguyên từ điển của gói kia và chỉ bổ sung các namespace còn thiếu.
- Plugin không gọi `setLocale` cưỡng bức. Trình duyệt đã đặt sẵn tiếng Việt có thể tự chọn ngôn ngữ mới; nếu chưa, hãy chọn **Tiếng Việt** trong Cài đặt.

## Cấu trúc gói

```text
dsh-vietnamese-ui/
├─ package.json          Khai báo bundle, manifest client và engines.dsh
├─ cordis.patch.yml      Chèn dòng Host plugin vào hồ sơ DSH
├─ index.js              Nửa Host tối giản (chỉ để plugin có thể bật/tắt)
├─ client.js             Artifact trình duyệt tự chứa toàn bộ bản dịch
├─ i18n/en.json          Chuỗi tiếng Anh gốc dùng để đối chiếu
├─ i18n/vi.json          Nguồn bản dịch tiếng Việt
├─ i18n/meta.en.json     Nhãn/mô tả plugin chính thức (tiếng Anh gốc)
├─ i18n/meta.vi.json     Bản dịch nhãn/mô tả plugin chính thức
├─ locale/en.json        Tiêu đề, mô tả cho trình quản lý plugin (tiếng Anh)
├─ locale/vi.json        Tiêu đề, mô tả cho trình quản lý plugin (tiếng Việt)
├─ icon.svg              Biểu tượng gốc 36×36
├─ LICENSE               Giấy phép MIT
└─ scripts/
   ├─ build-client.cjs   Sinh client.js từ i18n/vi.json
   └─ validate.cjs       Kiểm tra độ phủ, placeholder, artifact và vòng đời
```

## Giấy phép

Phát hành theo giấy phép [MIT](LICENSE), bản quyền © 2026 Nguyễn Phú Quyết.

## Dành cho người bảo trì

Sau khi sửa `i18n/vi.json`, chạy:

```powershell
node scripts/build-client.cjs
node scripts/validate.cjs
```

`build-client.cjs` nhúng bản dịch vào `client.js` theo định dạng module của DSH. `validate.cjs` kiểm tra:

- đủ namespace và khóa so với `i18n/en.json`
- placeholder, mã nội tuyến, URL, lệnh gạch chéo và thẻ HTML được giữ nguyên
- không có chuỗi rỗng, ký tự vô hình hoặc ký tự điều khiển
- giá trị định dạng theo tiếng Việt: dấu phân cách hàng nghìn, thứ tự ngày, locale cho `Intl`, câu mẫu TTS và locale truyền cho trình xem trước
- độ phủ của bản đồ nhãn/mô tả plugin chính thức
- manifest, tệp xuất, bản vá Cordis và biểu tượng hợp lệ
- `client.js` thực sự thêm ngôn ngữ `vi`, đăng ký đủ từ điển, bọc `resolveText` đúng cách, không can thiệp khi chọn ngôn ngữ khác và khôi phục nguyên trạng khi gỡ plugin
- trường hợp `vi` hoặc namespace đã tồn tại: không đăng ký trùng, giữ từ điển của gói khác và chỉ gỡ những gì plugin đã thêm

Khi nâng cấp DSH, hãy đối chiếu lại các khóa gốc và chạy lại bước kiểm tra. Plugin khai báo `engines.dsh` theo phiên bản đã kiểm chứng; nếu DSH từ chối do không tương thích, hãy kiểm tra thay đổi API locale trước khi nới rộng khoảng phiên bản.
