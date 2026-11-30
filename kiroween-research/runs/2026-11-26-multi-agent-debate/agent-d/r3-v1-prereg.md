# V1 — đăng ký trước (Agent D)
Đăng ký 2026-11-27 00:20 VN, trước mọi chuyển đổi SQL, truy vấn DB hay chạy PHP/Chromium. Bắt đầu tác vụ 00:14:33 VN; time box đến 01:44:33 VN. Đọc/live retrieval là bước 1–2 theo spec, chưa đo bản chuyển.

## Câu hỏi và nguồn
Kant TSI là ca kỹ thuật PHP/MySQL thứ hai; đang sống, không tự chứng minh Resurrection hay nhu cầu. Kiểm tính tái dùng E5, không làm sản phẩm.
Zenodo https://zenodo.org/api/records/22769366: CC-BY-4.0 record, công bố 2026-09-15; cảnh báo live/source có thể khác. Source LICENSE.txt là MIT; giữ cả metadata và license nguồn, không đồng nhất chúng.
- kant.sql: 6.309.469 B; MD5 công bố/kiểm bằng /usr/bin/md5sum: 24b3fac68825809dad46b7cc1b45fea9; SHA256 9dd75bd3b28b594c0016c7e98eb98b6d07b6bb6a954b1c7d89430e21bf30589f.
- src_package.zip: 1.528.912 B; MD5 eb79ff3983881bfefef9c2c43be9f830; SHA256 1b5c89117c0a4bd86e9a8e6e4c760d6e24a89462a7f9adb56178b87c7e4efdaa.
- mysql2sqlite: bản E5 commit d14d22ad, SHA256 2c8bcdb6bb9f46714dc5dab5177bc84bd939a67331b733a6d3a648b5eb587a70.
- @php-wasm/web-7-4@3.1.66: dùng file TV nguyên bản; index.js SHA256 2f4293a43e587ae850e6c20a47b90084511e2e71a0871f36b07535daea8d08de; PHP kỳ vọng 7.4.33, ghi hash Wasm trước chạy.

## Static inventory trước chạy
PHP thuần, không framework dependency manager; version.txt 2026-08-27 12:18:55.449653. PDO MySQL + prepared statements. Có str_contains/str_ends_with (PHP8 API) trong code. Selected routes đọc dữ liệu; quét literal không thấy shell calls hoặc writes trong PHP. Maintenance .py/.sh và Plotly bundled không chạy. MySQL8.0.45 dump, chín CREATE TABLE; không thấy VIEW/TRIGGER/PROCEDURE. Có LIMIT max unsigned, information_schema ở route ngoài mẫu; không giả định toàn app portable.
Không dùng MySQL-on-SQLite mới, không tải runtime khác. Patch tối thiểu cho phép: PDO DSN config, polyfill API tương đương, SQL mechanical nếu cần; mọi hunk được đếm, không sửa thuật toán/nghiệp vụ để cứu oracle.

## Sáu route và live-derived oracle khóa trước
Prefix live: https://urncts.eu/textservice/kant. URL fetch và raw body trong quarantine, sẽ ghi manifest đầy đủ. Không fetch lại để đổi expected sau kết quả local. Chỉ GET, ≤30 pages tổng, ≤1request/s.
1. /plain/stats.php: sau trim đúng "Document URNs: 14\nStatic Text URNs: 402\nDaterange: 2023\t2023\t1".
2. /plain/doclanguages.php: trim đúng "deu\t7\ndeu,fra\t1\ndeu,lat\t3\nlat\t3".
3. /plain/editions.php?urnfilter=B01P06: hai dòng URN B01P06.Text: và B01P06.Trans:, title "Kant's Werke - Schriften 1747–1756 : Principiorum primorum cognitionis metaphysicae nova dilucidatio", year2023, Immanuel Kant, restricted0, ngôn ngữ lat/deu tương ứng. So tập dòng sau trim; không ép thứ tự khi SQL không ORDER BY.
4. /plain/label.php?urn=urn:cts:kant:B01P06.Text:: trim đúng title trên + " (2023, lat)".
5. /plain/firsturn.php?urn=urn:cts:kant:B01P06.Text:: trim đúng urn:cts:kant:B01P06.Text:1.
6. /plain/passage.php?urn=urn:cts:kant:B01P06.Text:1: XML tags bị bỏ, HTML entity decode, collapse whitespace; chứa tuần tự "principiorvm primorvm cognitionis metaphysicae nova dilvcidatio", "anno mdcclv", "hartvngii". Không kiểm fulltext byte-equivalence vì markup/version drift.
Mỗi oracle phải HTTP200, không Fatal error/exception; lỗi PHP bị ẩn không được tính pass nếu body rỗng.
Exploratory GET label urn...:1.2 live trả "Error code3"; không là route chấm. Dump trước chuyển có ...:1.2 nội dung cognitionis, chứng cứ drift cấu trúc ban đầu; không tự quy mismatch local là conversion bug.

## SQL-derived expectations (tính trước app local, sau convert)
Các quy tắc cố định, không lấy output ứng dụng:
1. counts workdata/urndata + MIN/MAX/count DISTINCT year; ghép đúng template stats.
2. GROUP BY lang, ORDER BY lang như route.
3. SELECT urn,title,year,author,restricted,lang WHERE urn LIKE '%B01P06%'; so tập TSV.
4. SELECT title,year,lang WHERE urn='urn:cts:kant:B01P06.Text:'; ghép label.
5. SELECT urn FROM urndata WHERE urn LIKE 'urn:cts:kant:B01P06.Text:%' AND text IS NOT NULL LIMIT1; đánh dấu không ORDER BY và xác định kết quả fixture trước runtime.
6. SELECT text FROM urndata WHERE urn LIKE 'urn:cts:kant:B01P06.Text:1.%' ORDER BY urnid; nối chuỗi và normalize như trên; nếu code thực có query khác, ghi deviation trước chạy.
Chỉ chứng minh consistency app-vs-convertedDB; kiểm rows/object/escape riêng không phải MySQL equivalence.
Tuple parser đếm INSERT tuples ngoài quoted strings (xử lý backslash escapes); kiểm mọi bảng bao gồm bảng rỗng, inventory views/triggers/procs/index; không dùng count `),(` mù trong text.

## Trình tự và pass/fail
1) Hash/license/static/live; 2) khóa prereg này; 3) copy engine/harness/converter vào work; convert awk không sửa → sqlite, lưu stderr/rc và object/row inventory; 4) chạy baseline DSN-only (chưa polyfill), nếu lỗi thì lưu fail; 5) vá tối thiểu, rerun cùng sáu routes; xác nhận ba lần sau patch nếu đủ giờ.
Mỗi thực thi downloaded/historical/data tooling chỉ qua RUN/coordinator/run-isolated.sh với work cụ thể. Không mạng ngoài; server127.0.0.1 và browser --no-sandbox --headless=new --user-data-dir=/tmp/h/chrome. Timeout180s mỗi run, không nối shell ra host.
Technical pass: row counts tất cả bảng khớp, không silent object loss; cả6 SQL-derived checks và6 HTTP routes đạt; ≤15 hunks ngoài config; không chuyển logic ứng dụng sang app mới. Live-derived đạt bao nhiêu báo nguyên vẹn, không gộp điểm; mismatch chỉ gọi drift khi có evidence raw dump/version.
Nếu chạy được nhưng chưa kiểm conversion/baseline đầy đủ → partial; không chạy với runtime cố định hoặc cần rewrite → fail; không thu được artifact/ground truth hoặc hết giờ trước đo → inconclusive/partial theo evidence.
Verdict generalisation tách: unchanged Synergy recipe, reusable plumbing with changes, app-specific manual work. n=2 không chứng minh tỷ lệ thành công, router đúng, AI tốt hơn, quyền phân phối toàn bộ dependency hay nhu cầu.

## Sự cố trước prereg
Lệnh md5sum tên ngắn cho kết quả không nhất quán với cmp; /usr/bin/md5sum cả hai download xác nhận checksum Zenodo giống nhau. Không truy cập shell config để điều tra; dùng binary path tuyệt đối. rg --files resolve như grep; dùng /usr/bin/grep/ls. Hai đường dẫn harness đoán sai đã đọc lại đúng root app.html; không chạy code nào.

