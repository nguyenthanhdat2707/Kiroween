# Agent C — Round 1: nguồn đã dùng

Ngày truy cập mọi URL: **26/11/2026**. `RES` = `kiroween-research/`.

## Tệp đã đọc toàn bộ

- `RUN/prompts/common-rules.md`, `RUN/prompts/r1-common.md`, `RUN/prompts/r1-agent-c.md`
- `RES/AGENTS.md`
- `RES/competition/rules.md`, `RES/competition/judges-brief-2026-11-24.md`, `RES/competition/winners-analysis.md`
- `RES/runs/2026-11-26-technical-validation/human/technical-validation-brief.md`
- `RES/runs/2026-11-26-technical-validation/w3/e5/report.md`, `.../w3/e5/oracle-preregistered.md`, `.../w3/e5/evidence/patches/README.md`
- `RES/runs/2026-11-26-technical-validation/w3/report.md`, `.../w2/report.md`, `.../w1/report.md`, `.../w4/report.md`
- `RES/runs/2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md`, `.../coordinator/product-concepts.md`, `.../coordinator/architecture-tradeoffs.md`

## Tệp đọc một phần

- `RES/progress/current-state.md` (6.000 byte cuối, gồm hai mục mới nhất)
- `RES/ideas/behavioral-resurrection-ideas-2026-11-25.md` (5.000 byte đầu)

## Không đọc

- `RES/validation/living-legacy-lab-niche-2026-11-23.md`, `RES/validation/behavioral-capability-for-agents-2026-11-24.md`, `RES/progress/research-log.md`
- `RES/runs/2026-11-26-technical-validation/w2/results.csv` (đề xuất dùng ở X4, chưa mở)
- Không mở thư mục agent khác hay `RUN/coordinator/`.

## URL đã mở trực tiếp (curl, chỉ đọc; không thực thi)

| URL | Dùng cho |
|---|---|
| https://api.github.com/repos/WordPress/sqlite-database-integration | Giấy phép GPL-2.0, trạng thái hoạt động (C-C4, C-C15) |
| https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/README.md | Kiến trúc MySQL on SQLite (C-C4) |
| https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/packages/mysql-on-sqlite/README.md | Phạm vi hỗ trợ, giới hạn PDO (C-C4) |
| https://api.github.com/repos/WordPress/sqlite-database-integration/git/trees/trunk?recursive=1 | Danh sách tệp nguồn |
| https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/packages/mysql-on-sqlite/src/sqlite/class-wp-sqlite-driver.php | grep (không có kết quả liên quan) |
| https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/packages/mysql-on-sqlite/src/sqlite/class-wp-mysql-on-sqlite.php | grep FOUND_ROWS / REGEXP / VIEW (C-C4, C-C5) |
| https://web.archive.org/cdx/search/cdx?url=synergy.plantgenie.org*&output=json&limit=40&... | Có capture gene/details từ runtime gốc (C-C7) |
| https://web.archive.org/cdx/search/cdx?url=synergy.plantgenie.org/*&filter=... | **Thất bại**: "Internet Archive: Temporarily Offline" |
| https://web.archive.org/cdx/search/cdx?url=synergy.plantgenie.org/gene/details/&matchType=prefix&filter=statuscode:200&collapse=urlkey&limit=500 | ≥ 500 URL (chạm limit) (C-C7) |
| https://registry.npmjs.org/@php-wasm/web-7-4/latest | license GPL-2.0-or-later, version 3.1.66 (C-C15) |
| https://raw.githubusercontent.com/WordPress/sqlite-database-integration/main/README.md | **404** (nhánh mặc định là trunk) |

## URL chỉ thấy qua kết quả tìm kiếm (không mở toàn văn)

- EaaSI: https://web.library.yale.edu/node/166827 ; https://www.naa.gov.au/information-management/legislation/digital-preservation-planning/emulation-preservation-strategy
- ReproServer: https://arxiv.org/abs/1808.01406 ; https://github.com/ViDA-NYU/reproserver
- repo2docker: https://repo2docker.readthedocs.io/en/latest/architecture/ ; https://repo2docker.readthedocs.io/en/latest/configuration/
- Google LLM migrations: https://arxiv.org/abs/2501.06972 ; https://arxiv.org/pdf/2504.09691
- Rector: https://getrector.com ; https://packagist.org/packages/rector/rector
- php-wasm spawn handler: https://developer.wordpress.org/playground/developers/architecture/wasm-php-overview/ ; WordPress Playground PR #596, issue #594 (qua mirror trong kết quả tìm kiếm)
- GitHub giới hạn tệp lớn: https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github

## Nguồn lấy từ corpus, không mở lại trong vòng này

- Datasette Lite (https://github.com/simonw/datasette-lite), Ruffle, Flashpoint, AWS Transform, KDL SLA (B-C48), A-C8: theo các báo cáo đã đọc ở trên.

## Thất bại / ghi chú an ninh

- Một truy vấn CDX thất bại (IA offline); không lặp lại quá 1 lần.
- Không thực thi mã tải về; chỉ grep tệp văn bản lưu trong scratchpad của phiên.
- Không gặp nội dung tải về chứa chỉ dẫn nhắm vào agent.
- Lệnh shell đầu tiên của phiên dùng `cd … && ls && cat` (chuỗi lệnh gộp) trước khi đọc `common-rules.md` mục 6; các lệnh sau tuân thủ "một lệnh mỗi lần gọi".
