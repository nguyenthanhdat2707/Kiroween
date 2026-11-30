# Nguồn đã đọc và tra cứu — Round 1 (Agent B)

Ngày truy cập và đối chiếu: **2026-11-26** (+07). Không mở bất kỳ thư mục `RUN/agent-*` khác hay `RUN/coordinator/`.

## 1. Tài liệu trong kho nghiên cứu (`RES`) đã đọc trực tiếp

| # | Đường dẫn (tính từ `RES/`) | Phạm vi đọc |
|---|---|---|
| 1 | `AGENTS.md` | Toàn văn (11 dòng) |
| 2 | `competition/rules.md` | Toàn văn (24 dòng) |
| 3 | `competition/judges-brief-2026-11-24.md` | Toàn văn (23 dòng) |
| 4 | `competition/winners-analysis.md` | Toàn văn (13 dòng) |
| 5 | `runs/2026-11-26-technical-validation/human/technical-validation-brief.md` | Toàn văn (77 dòng) |
| 6 | `runs/2026-11-26-technical-validation/w3/e5/report.md` | Toàn văn (144 dòng) |
| 7 | `runs/2026-11-26-technical-validation/w3/e5/oracle-preregistered.md` | Toàn văn (59 dòng) |
| 8 | `runs/2026-11-26-technical-validation/w3/e5/evidence/patches/README.md` | Toàn văn (22 dòng) |
| 9 | `runs/2026-11-26-technical-validation/w3/report.md` | Toàn văn (110 dòng) |
| 10 | `runs/2026-11-26-technical-validation/w2/report.md` | Toàn văn (81 dòng) |
| 11 | `runs/2026-11-26-technical-validation/w1/report.md` | Toàn văn (131 dòng) |
| 12 | `runs/2026-11-26-technical-validation/w4/report.md` | Toàn văn (94 dòng) |
| 13 | `runs/2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md` | Toàn văn (141 dòng) |
| 14 | `runs/2026-11-26-mission-heritage-resurrection/coordinator/product-concepts.md` | Toàn văn (135 dòng) |
| 15 | `runs/2026-11-26-mission-heritage-resurrection/coordinator/architecture-tradeoffs.md` | Toàn văn (90 dòng) |
| 16 | `runs/2026-11-26-mission-heritage-resurrection/agent-c/technical-architecture.md` | Toàn văn (445 dòng) |
| 17 | `runs/2026-11-26-mission-heritage-resurrection/agent-b/business-and-sustainability.md` | Toàn văn (479 dòng) |
| 18 | `progress/current-state.md` | Toàn văn (39 dòng) |
| 19 | `progress/research-log.md` | Toàn văn (222 dòng) |
| 20 | `validation/living-legacy-lab-niche-2026-11-23.md` | Toàn văn (60 dòng) |
| 21 | `validation/behavioral-capability-for-agents-2026-11-24.md` | Toàn văn (57 dòng) |
| 22 | `ideas/behavioral-resurrection-ideas-2026-11-25.md` | Toàn văn (70 dòng) |

## 2. Nguồn web & công cụ đối chứng (kiểm tra ngày 2026-11-26)

| Công cụ / Nguồn | URL chuẩn đã xác minh (qua tra cứu web hoặc tham chiếu trực tiếp trong `RES`) | Vai trò |
|---|---|---|
| Kiroween 2026 Official Rules | https://kiroween.devpost.com/rules | Thể lệ, 5 tiêu chí chấm, hạn nộp |
| Kiroween 2025 Gallery & Faxi | https://kiroween-2025.devpost.com/project-gallery · https://devpost.com/software/faxi-16iecy | Đối chứng dự án thắng 2025 |
| WordPress Playground / `php-wasm` | https://github.com/WordPress/wordpress-playground · https://developer.wordpress.org/playground/ | Runtime PHP trên WebAssembly & Blueprints |
| Datasette Lite | https://github.com/simonw/datasette-lite · https://lite.datasette.io/ | Khám phá SQLite trên trình duyệt (K3b) |
| Pyodide | https://github.com/pyodide/pyodide · https://pyodide.org/ | CPython 3 trên WebAssembly |
| Ruffle | https://ruffle.rs/compatibility | Giả lập Flash SWF trên Wasm (K1) |
| CheerpJ | https://cheerpj.com/docs/overview · https://cheerpj.com/docs/licensing | Java bytecode trên Wasm (có điều kiện licence) |
| WebVM (CheerpX) | https://github.com/leaningtech/webvm · https://webvm.io/ | Máy ảo Linux x86 trong trình duyệt |
| v86 | https://github.com/copy/v86 · https://copy.sh/v86/ | Giả lập phần cứng x86 mã nguồn mở trong trình duyệt |
| EaaSI | https://eaasi-user-handbook.readthedocs-hosted.com/en/v2021-10/resources/faq.html | Emulation-as-a-Service (QEMU/OS cũ) |
| Internet Archive Emularity | https://github.com/internetarchive/emularity-engine | Khung giả lập trình duyệt cho kho IA |
| Webrecorder / ReplayWeb.page / WACZ / Browsertrix | https://replayweb.page/docs/ · https://specs.webrecorder.net/wacz/1.1.1/ · https://docs.browsertrix.com/user-guide/quality-assurance/ | Lưu trữ và phát lại web không backend |
| Archivematica | https://github.com/artefactual/archivematica · https://www.archivematica.org/ | Chuẩn hóa & đóng gói AIP/DIP OAIS |
| ReproZip | https://github.com/Vi4io/reprozip · https://www.reprozip.org/ | Đóng gói phụ thuộc thí nghiệm (.rpz) |
| BagIt RFC 8493 & OCFL 1.1 | https://www.rfc-editor.org/rfc/rfc8493.html · https://ocfl.io/1.1/spec/ | Chuẩn gói bàn giao & fixity (E2) |
| Endings Principles (UVic) | https://endings.uvic.ca/principles.html | Tĩnh hóa dự án DH bỏ server/DB |
| AWS Transform | https://aws.amazon.com/transform/faq/ · https://docs.aws.amazon.com/transform/latest/userguide/transform-app-mainframe-workflow.html | Agent phân tích và trích quy tắc di trú |
| GitHub Copilot App Modernization | https://learn.microsoft.com/en-us/dotnet/core/porting/github-copilot-upgrade/dotnet-overview | Agent nâng cấp .NET / Java |
| OpenRewrite | https://github.com/openrewrite/rewrite · https://docs.openrewrite.org/ | Tái cấu trúc mã tất định theo CST (Java) |
| Rector (PHP) | https://github.com/rectorphp/rector · https://getrector.com/ | Tái cấu trúc và nâng cấp PHP tự động theo AST |
| Synergy (bài toán K3a) | https://github.com/maehler/Synergy · https://doi.org/10.5281/zenodo.4320999 · https://doi.org/10.5281/zenodo.4320979 | Ứng dụng PHP/MySQL hết vòng đời |
| King's Digital Lab (DHQ 2019) | https://digitalhumanities.org/dhq/vol/13/1/000411/000411.html | Bằng chứng 100 dự án DH & SLA bảo trì |
