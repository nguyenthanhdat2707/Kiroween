# W1 — kiểm tra cơ chế / khả năng tái lập

Ngày truy cập: 29/11/2026 ICT. Chỉ GET/HEAD dữ liệu công khai. Không có xác nhận trên thiết bị vật lý.

## 1. Microsoft Store floor

- URL: https://apps.microsoft.com/detail/9p8jq0jjstll?hl=en-US&gl=US
- GET HTML: lưu `microsoft-store-kindle.html`.
- Dùng Python standard library đọc JSON nhúng, không chạy JavaScript.
- Kết quả: `platforms = ["x64"]`; OS minimum/recommended `Windows 11 version 22000.0 or higher`, `level=HardBlock`.
- Snapshot parse: `store-metadata-extract.json`, `captured_at_utc=2026-11-28T18:12:26.744773+00:00`.
- Chứng minh được: metadata distribution floor đang công bố. Không chứng minh: ARM emulation bất khả thi, package mọi phiên bản không thể chạy Win10, app binary bị tắt hoặc sách offline cũ mất quyền.

## 2. Wizard jailbreak

- https://kindlemodding.org/jailbreakFinder.js → `jailbreakFinder.js`.
- https://kindlemodding.org/jailbreaks.json → `jailbreaks.json`.
- https://kindlemodding.org/models.json → `models.json`.
- Đọc comparator `versions()` và `fillResults()`; rule kiểm model, registration, ads, denied/accepted outliers rồi range min/max.
- WinterBreak2 `registration=false`, min 5.6.1.1, max 5.16.3, accepted 5.16.5; WinterBreak `registration=true`, max 5.18.0.2.
- K1 chỉ có route `LEGACY` trong JSON, không có method cụ thể chứng minh đã test.
- Không thực thi wizard hoặc jailbreak. Giá trị rule ≠ ma trận compatibility được W1 thử.

## 3. USB và KOReader

- https://raw.githubusercontent.com/koreader/koreader/master/frontend/device/kindle/device.lua → `koreader-kindle-device.lua`.
- `Kindle:usbPlugIn()` nói không hỗ trợ USBMS vì chương trình nằm trên partition được export; code đề cập dừng `volumd` để tránh tự phá trạng thái.
- `Kindle:setDateTime()` gọi stock `setdate` nếu có, nếu không dùng `date` và `hwclock`. Đây chỉ là source capability; không chạy shell nào từ source.
- https://raw.githubusercontent.com/kovidgoyal/calibre/master/src/calibre/devices/kindle/driver.py → `calibre-kindle-driver.py`: đọc format lists theo device family; không có native EPUB trong stock Kindle families, DX không có AZW3.
- https://raw.githubusercontent.com/koreader/koreader/master/plugins/kosync.koplugin/main.lua → `koreader-kosync.lua`: `updateProgress()` gửi digest, metadata, progress, percentage, device; không lấy đây làm proof mọi plugin khác không sync annotations. Đã có BookFusion/giải pháp khác.

## 4. Bản services update cũ còn tồn tại

- HEAD https://s3.amazonaws.com/G7G_FirmwareUpdates_WebDownloads/update-caupdate-04.bin
- Header quan sát: HTTP/1.1 200 OK; Date Sat, 28 Nov 2026 18:08:40 GMT; Last-Modified Mon, 21 Dec 2015 15:06:32 GMT; Content-Length 33951; Content-Type application/octet-stream.
- Sau HEAD, đã GET gói 33.951 bytes và kiểm dạng dữ liệu, **không chạy** firmware/script/JAR. SHA256 gói: `59d7f8aaec63ed123e04446ad6a426da43afeb5194d3ee9efe7006409db149aa`.
- Header `FC02`; payload ở offset 64. Decode mỗi byte bằng `((((v ^ 0x7a) << 4) | ((v ^ 0x7a) >> 4)) & 255)`; sau đó `gzip.decompress()`, kiểm CRC thành công; archive 61.440 bytes, lưu `caupdate-04-decoded.tar`. Dùng Python `tarfile` chỉ list entries và `extractfile()` hai tên biết trước, không extract-all và không execute.
- Public `certificate.crt` → `caupdate-04-certificate.crt`; source script → `caupdate-04-jks_update.sh.txt` để tránh nhầm executable. JAR chỉ tồn tại trong archive, không chạy.
- `openssl x509 -in caupdate-04-certificate.crt -noout -dates -subject -issuer -fingerprint -sha256` thành công: subject/issuer `O=Amazon.com, OU=Gutenberg Team, CN=Gutenberg Root CA`; notBefore `Mar 24 08:19:02 2006 GMT`; notAfter `Mar 23 08:19:02 2046 GMT`.
- DER MD5 do OpenSSL tính: `00492e7564dc9a403612c41302505702`, khớp `UPDATED_CERT_MD5` trong jks_update.sh; MD5 file PEM khác (đúng vì serialization khác). SHA256 file PEM `cbe2c21ae0ca66af257681101d93dd60316c8478521dec1d27f1bc2b678aa951`; SHA256 fingerprint DER `F837CD407069436F69824AEDA66B3577939F1AC93E1A4945E35C84BEB18153DC`.
- Script source cập nhật alias Amazon trong Java trust store. Không chạy script và không mở keystore trên máy người dùng.
- Chứng minh được: cert public trong gói cụ thể không expire 2026. Chưa chứng minh: máy đã cài gói, live endpoint dùng chain này, cipher/TLS khác tương thích, hay dịch vụ 2026 phục hồi được. Chưa xác minh chữ ký gói bằng vendor public key. Chưa có independent certificate copy; search exact Gutenberg Root CA + 2046 không tìm được nguồn khớp.

## 5. E016 / chuẩn EPUB

- https://www.w3.org/TR/epub-33/ → `epub33-spec.html`.
- Đọc section `sec-opf-dclanguage`: dc:language bắt buộc trong metadata, value BCP47, attribute `id` optional. Xác nhận mệnh đề về `id` của bài Robert Drózd.
- https://github.com/quiris11/epubQTools/commit/53b42f214cd9aaf71766bdaa2fb2d98bf188d9d9: đọc diff `fix_various_opf_problems()` loại attributes nếu ngôn ngữ không thuộc exempt list.
- Không upload EPUB vào Amazon để reproduce (common-rules cấm upload), không chạy epubQTools. Patch credit chính tác giả discovery nên không phải confirmation thực nghiệm độc lập.

## 6. Release tháng 11/2026

- GET https://api.github.com/repos/Satsuoni/DeDRM_tools/releases/tags/v10.0.35 → `dedrm-release-10.0.35.json`.
- Tự parse: published_at `2026-11-08T04:14:11Z`, prerelease true.
- Đã đọc release notes, không tải executable/plugin, không truy cập key/account. Xác minh release tồn tại và claim của nhà phát triển; không kiểm phạm vi sách giải mã được.

## 7. Endpoint khác — không overclaim

- HEAD https://penguins184.xyz/wb2 trả HTTP/2 301, location `/wb2/`, server Cloudflare, Date 18:21:54Z. Chỉ chứng minh URL public phản hồi/redirect trên client nghiên cứu; không phải successful old-Kindle browser exploit.
- HEAD http://kindle-time.amazon.com/ trả 403 ngày 18:22:27Z. Không biết request format gốc cần header/path gì; không coi đây là proof time service đã đóng hay certificate hết hạn.
- HEAD HTTPS của cùng host không hiện header trong tool output; không ghi mã HTTP hoặc cơ chế lỗi vì chưa giữ được exit status lần đó.
- GET canonical Amazon cutoff URL bằng curl trả 503/exit 22. Bản cùng node trên subdomain Amazon mở được qua web tool.


## 8. R2 — chuỗi snapshot và giới hạn tái lập

- E016: GET bài gốc thành công; tự parse publication/modified metadata, không dùng crawl date làm publication date. `e016-publication-metadata.txt` giữ hai timestamp publisher tự khai. Chưa có independent archive/live upload để xác nhận server tháng11.
- E016Fixer/EPUBTweaker/Calibre: đọc source tĩnh, không import/execute, không chạy test suite của repo. Phân biệt conformance EPUB và compatibility engine STK. Commit EPUBTweaker pin trong `epub-tweaker-commit.json`, SHA88091848f93325a2a97a470e98874be8d036e3d3, date20/11/2026; source pin đã mở, không chạy.
- Kindle Lab: GET CC0 showcase51.276bytes, tự dùng Pythonstdlib zipfile/ElementTree để list members, CRC, đọc metadata và kiểm filefont; kết quả `kindle-lab-showcase-inspection.json`. Không mở bằng reader. Ngôn ngữ metadata en nên chỉ kiểm lời glyph/font, không thử vi+id.
- Samuel/fastfinge: GET public ActivityPub với Accept application/activity+json; tự parse published của original/testnote. Hai JSON snapshot cho ngày05/06/2026, bác việc coi thời gian tương đối hiển thị là case tháng11. Không liên hệ tác giả hoặc theo dõi account.
- EPUBTest: mở full result509, source báo tester/date/testbook; lưu HTML. Phân biệt test-case percentages với market count, pass char/word/copy với fail table/math/language, không có Braille/exact build. Không chạy lại reader.
- NVDA: source master có changelog2027 nên pin release-2026.2 và release-2026.3.1, đọc/diff text bằng Pythonstdlib difflib, không import các module. Các thay đổi thấy trong kindle.py chủ yếu typing/lint/super; selector IA2 vẫn còn. Không suy từ một file sang toàn core/UIA. SHA256 của3.1: b35938321132dfe7ed721bec809d86972e07e041dcc40ec6af97fe67263aa7bf.
- MTP: đọc Calibre high-level cache filter và Windows/Unix by-name binding; tách object visibility với cache/exclusive host connection. Không có device raw enumeration, database người dùng hoặc USB capture. Repo tự nhận fw5.19.2/Mac đọc vocab không có exact model/log và chỉ dùng ordinary object listing+GET, chưa xác lập bypass.
- Không có live Amazon account, Windows/NVDA/Braille/Kindle test trong run. Các phép thử tối thiểu trong r2.md là đề xuất kiểm bằng chứng ngoài run, không phải kết quả.
- `r2-artifact-index.json` chỉ hash snapshot trong w1; hash nhận diện snapshot, không chứng nhận nội dung vendor đúng hoặc phần mềm chạy được.

- R2 cuối: GET GitHub commit24f439b API, tự parse author/committer timestamps08/09/2026 12:34:27Z; source patch chỉ xsi:type. Điều chỉnh independent-source chain, không coi đây là live reproduce cho id/Vietnamese.

- R2 cuối: GET official Add-onStore en/all/latest.json,11.287.307bytes; Pythonstdlib json parse809rootrecords, bytes.lower().count(b"kindle")=0. Không tải/cài addon; không suy từ absence trong metadata sang absence toàn bộ giải pháp.
