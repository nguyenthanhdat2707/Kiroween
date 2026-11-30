# Coverage Report — D3 (Physical, Earth, Environmental and Life Sciences)

Ngày lập: 2026-11-29
Phạm vi được giao: 11 lĩnh vực OpenAlex — `Engineering`, `Energy`, `Environmental Science`, `Earth and Planetary Sciences`, `Materials Science`, `Chemistry`, `Chemical Engineering`, `Physics and Astronomy`, `Agricultural and Biological Sciences`, `Biochemistry, Genetics and Molecular Biology`, `Immunology and Microbiology`.

## Tổng quan chỉ tiêu

- **Tổng số dòng trong `catalog.md`:** 66 dòng (mục tiêu ≥ 45; mỗi lĩnh vực đúng 6 dòng, đạt đều ≥ 5 dòng/lĩnh vực).
- **Tỷ lệ `XM` (đã mở nguồn sơ cấp — đọc trực tiếp metadata + abstract/số liệu từ OpenAlex API):** 50/66 dòng = **75.8%** (mục tiêu ≥ 40%). 16/66 dòng = **24.2%** gắn nhãn `SN` (chỉ có metadata/citation trên OpenAlex và snippet tìm kiếm, không có abstract đầy đủ).
- **Tỷ lệ Practice maturity ≤ M3 (khoảng cách nghiên cứu → thực hành):** 42/66 dòng = **63.6%** (mục tiêu ≥ 25%: M1=1, M2=14, M3=27). 24/66 dòng còn lại ở mức M4–M5 (M4=16, M5=8, bao gồm các dòng `AB` đã hấp thụ/sản xuất ở quy mô lớn để hiệu chuẩn bản đồ).
- **Các kênh đã sử dụng:** `legacy-code` (Fortran/MATLAB/C/Perl/Java-applet), `phone-sensor/citizen-science`, `agency-grant` (DOE, NSF, EPA, USGS, NASA, NIST, USDA, FAO, NIH, CSIRO, EU Horizon), `abandoned/shelved`, `gap-literature`, `test-of-time`, `open-artifact` (JOSS, GitHub, Bioconductor), `legacy-format/standard`, `open-hardware`.

## Độ phủ theo từng lĩnh vực OpenAlex

| Lĩnh vực OpenAlex | Số dòng | Kênh đã dùng | Tiểu lĩnh vực đã phủ | Tiểu lĩnh vực chưa phủ & lý do |
| --- | --- | --- | --- | --- |
| Engineering | 6 (`D3-001`–`D3-006`) | legacy-code/MATLAB, legacy-code/Fortran, agency-grant/NSF, test-of-time, phone-sensor/citizen-science, abandoned | Tối ưu tô-pô kết cấu (SIMP), khí động học cánh (XFOIL), mô phỏng động đất (OpenSees), mô phỏng chiếu sáng (RADIANCE), SHM bằng gia tốc kế điện thoại, bản đồ tiếng ồn cộng đồng (NoiseTube) | Kỹ thuật cơ khí chế tạo phần cứng nặng, robot công nghiệp, mạch RF/VLSI (yêu cầu lab/thiết bị chuyên dụng `EXP`, ưu tiên trước mảng phần mềm/dữ liệu/cảm biến điện thoại trong vòng phủ rộng) |
| Energy | 6 (`D3-007`–`D3-012`) | legacy-code/DOE, agency-grant/DOE, test-of-time, legacy-code/MATLAB, open-artifact/JOSS | Mô phỏng năng lượng/ánh sáng tòa nhà (DOE-2, EnergyPlus), bức xạ mặt trời (Perez, pvlib), lưới điện/OPF (MATPOWER), mô hình pin điện hóa (PyBaMM/Dualfoil) | Mô phỏng thủy lực tuabin gió lớn (OpenFAST), hạt nhân/nhiệt hạch, lưu trữ nhiệt công nghiệp (do bão hòa mẫu "solver Fortran/MATLAB cần UX web" và giới hạn thời gian) |
| Environmental Science | 6 (`D3-013`–`D3-018`) | test-of-time/Fortran, agency-grant (USDA, EPA, USGS), phone-sensor/citizen-science | Thủy văn lưu vực (TOPMODEL, SWAT), phát tán ô nhiễm không khí (AERMOD), nước ngầm (MODFLOW-2005), độ đục nước bằng camera điện thoại (HydroColor), đo bụi mịn/khí dung cộng đồng (iSPEX) | Độc chất học sinh thái trong phòng thí nghiệm, xử lý nước thải vật lý/hóa học (`EXP`), mô hình biển sâu/cổ khí hậu |
| Earth and Planetary Sciences | 6 (`D3-019`–`D3-024`) | agency-grant (USGS, NASA), abandoned/citizen-science, phone-sensor, open-artifact/NSF, legacy-code | Định vị tâm chấn Fortran (HYPOINVERSE-2000), địa chấn cộng đồng (Quake-Catcher, MyShake), giao thoa radar InSAR (GMTSAR), truyền bức xạ khí quyển (MODTRAN6), hình học hành tinh (NASA SPICE) | Địa hóa học đồng vị, cổ từ học, khoan lõi địa chất (`EXP` phần cứng/mẫu thực địa), xử lý dữ liệu thăm dò dầu khí độc quyền |
| Materials Science | 6 (`D3-025`–`D3-030`) | legacy-code/Fortran, open-artifact (DOE, JOSS), agency-grant (NIST, DOE) | Tinh thể học/nhiễu xạ bột Rietveld (FullProf, GSAS-II), nhiệt động lực học giản đồ pha CALPHAD (OpenCalphad, pycalphad), FEM vi cấu trúc từ ảnh (OOF2), kho dữ liệu vật liệu (Materials Project) | Tổng hợp vật liệu tự động hóa cao thông lượng, ăn mòn/mỏi vật liệu thực nghiệm (`EXP`), polyme/vật liệu sinh học chuyên biệt |
| Chemistry | 6 (`D3-031`–`D3-036`) | legacy-code/Fortran, agency-grant/NIH, open-artifact, legacy-format/standard, phone-sensor/open-hardware | Hóa học lượng tử bán thực nghiệm & ab initio (MOPAC, GAMESS), nhận dạng cấu trúc hóa học từ PDF cũ (OSRA), chuyển đổi >110 định dạng hóa học (Open Babel), chuẩn phổ ASCII cũ (JCAMP-DX), máy quang phổ điện thoại in 3D | Tổng hợp hữu cơ thực nghiệm, sắc ký/khối phổ phần cứng (`EXP`), hóa học xúc tác bề mặt |
| Chemical Engineering | 6 (`D3-037`–`D3-042`) | test-of-time, abandoned/shelved, legacy-code/Fortran, gap-literature/standard, open-artifact | Ước lượng hệ số hoạt độ (UNIFAC), mô hình hóa theo phương trình (ASCEND), sinh mã động học hóa học Fortran/MATLAB (KPP-2.1), chuẩn liên thông mô phỏng quy trình (CAPE-OPEN), sinh cơ chế phản ứng tự động (RMG), mô phỏng quy trình mã nguồn mở (DWSIM) | Thiết kế thiết bị phản ứng/chưng cất thực nghiệm ở quy mô pilot (`EXP`), an toàn quy trình công nghiệp độc quyền |
| Physics and Astronomy | 6 (`D3-043`–`D3-048`) | abandoned/agency-grant, legacy-code/C, test-of-time, open-artifact, legacy-format/standard, phone-sensor | Hệ xử lý ảnh thiên văn đã khai tử (IRAF), tách nguồn thiên văn (SExtractor), mô phỏng hạt (Geant4), căn chỉnh trắc lượng mù (Astrometry.net), định dạng ảnh thiên văn cũ (FITS 3.0), phòng thí nghiệm vật lý bằng cảm biến điện thoại (phyphox) | Vật lý chất rắn thực nghiệm, quang học lượng tử/laser (`EXP`), mô phỏng plasma/nhiệt hạch HPC (cũng đã ghi nhận hướng tia vũ trụ điện thoại DECO/CRAYFIS khi tìm kiếm nhưng không đưa trùng lặp mẫu cảm biến điện thoại vào bảng chính) |
| Agricultural and Biological Sciences | 6 (`D3-049`–`D3-054`) | legacy-code/Fortran, agency-grant (CSIRO, FAO), open-artifact/phone-sensor, gap-literature, citizen-science | Mô hình cây trồng & canh tác (DSSAT, APSIM, AquaCrop), nhận diện bệnh cây qua ảnh điện thoại (PlantVillage), ứng dụng tưới tiêu di động (SmartIrrigation Cotton), đo diện tích lá & sâu ăn lá bằng điện thoại (LeafByte) | Di truyền chọn giống thực nghiệm, sinh thái học thủy sản/rừng quy mô lớn, cảm biến màu đất/quang phổ cận hồng ngoại phần cứng (`EXP`) |
| Biochemistry, Genetics and Molecular Biology | 6 (`D3-055`–`D3-060`) | legacy-code (C, Perl, Java-applet), open-artifact/NIH, citizen-science, abandoned/EU-Horizon | Hiển thị phân tử 3D cũ & hậu Java-applet (RasMol, JSmol), thư viện sinh tin học Perl cũ (BioPerl), phân tích ảnh tế bào (CellProfiler), game gấp protein cộng đồng (Foldit), hệ quy trình sinh tin học đã khai tử (Taverna) | Sinh học cấu trúc cryo-EM/X-ray thực nghiệm (`EXP`), chỉnh sửa gen CRISPR phòng lab, mô phỏng động lực học phân tử quy mô HPC |
| Immunology and Microbiology | 6 (`D3-061`–`D3-066`) | open-artifact/survey, legacy-code/CLI, abandoned (Python 2, open-artifact), open-hardware/citizen-science, gap-literature/NIH | Dự đoán epitope HLA (NetMHCpan), phân tích hệ vi sinh vật (mothur, QIIME 1 đã khai tử), đếm khuẩn lạc bỏ hoang (OpenCFU), kính hiển vi giấy siêu rẻ (Foldscope), phân tích tự động flow cytometry (OpenCyto) | Nuôi cấy vi sinh/kháng sinh đồ thực nghiệm (`EXP`), đọc que thử miễn dịch LFA bằng điện thoại (đã kiểm tra Park 2024 nhưng đạt ngưỡng bão hòa mẫu ứng dụng camera điện thoại) |

## Ghi chú bão hòa (Saturation note)

Trong **10 dòng cuối cùng** được bổ sung (`D3-057` đến `D3-066`, thuộc các lĩnh vực sinh học phân tử, miễn dịch học và vi sinh vật học):
- **2/10 dòng** mang lại dạng cơ hội thực sự mới so với 56 dòng trước đó:
  1. `D3-060` (Taverna): khai thác di sản workflow khoa học đã bị Apache khai tử năm 2020 (dạng *workflow-engine retirement & archival protocol revival*).
  2. `D3-065` (Foldscope): kết hợp phần cứng siêu rẻ in/gấp vật lý (`$1`) với phần mềm thị giác máy tính không cần cài đặt (dạng *frugal paper-hardware + web CV companion*).
- **8/10 dòng còn lại** lặp lại các khuôn mẫu cơ hội đã xuất hiện dày đặc ở các lĩnh vực trước:
  - Công cụ dòng lệnh / thư viện ngôn ngữ cũ hoặc bị bỏ hoang cần đóng gói lại bằng Web/WASM/Python (`BioPerl`, `RasMol`, `QIIME 1`, `OpenCFU`, `mothur`).
  - Công cụ học thuật/giấy phép giới hạn hoặc đòi hỏi lập trình R cần giao diện trực quan (`NetMHCpan`, `OpenCyto`).
  - Công cụ đã hấp thụ ở mức sản xuất (`CellProfiler`) dùng để hiệu chuẩn.

Điều này cho thấy **điểm bão hòa đã đạt** ở 66 dòng với độ phủ đều tuyệt đối (6 dòng/lĩnh vực × 11 lĩnh vực) và 5 nhóm mẫu khoảng cách nghiên cứu→thực hành lặp lại ổn định trên toàn bộ khối khoa học tự nhiên & sự sống: (1) mã nguồn Fortran/MATLAB/C/CLI thiếu UX web, (2) phương pháp đo bằng cảm biến điện thoại bị kẹt ở app học thuật/bỏ hoang, (3) định dạng/chuẩn dữ liệu khoa học cũ (FITS, JCAMP-DX, SPICE, CAPE-OPEN), (4) nền tảng/workflow đã bị khai tử (IRAF, Taverna, QIIME 1, NoiseTube, Quake-Catcher, OpenCFU), và (5) phần cứng mở giá rẻ cần phần mềm hiệu chuẩn/phân tích đi kèm.

## Failures & Lưu ý kiểm chứng

- **Không gặp prompt injection hay chỉ dẫn lạ** trong các trang/API công khai đã truy vấn.
- **Lỗi DOI sai từ snippet tìm kiếm đã được phát hiện và loại bỏ nhờ kiểm chứng OpenAlex API:**
  - `10.1002/2014gl061659` (snippet gán nhầm cho iSPEX, thực tế là bài băng biển Nam Cực của Haumann 2014) → đã tra lại đúng DOI của iSPEX (`10.1002/2014gl061462`, Snik et al. 2014).
  - `10.1016/j.cpc.2016.02.005` (snippet gán nhầm cho RMG, thực tế là bài turbulent flows của Mortensen 2016) → đã tra lại đúng DOI của RMG (`10.1016/j.cpc.2016.02.013`, Gao et al. 2016).
  - `10.1002/bmb.20842` (snippet gán nhầm cho JSmol, thực tế là "Meetings Calendar") → đã tra lại đúng DOI của JSmol (`10.1002/ijch.201300024`, Hanson et al. 2013).
  - `10.1016/j.compag.2016.05.005` (snippet gán nhầm cho SmartIrrigation Cotton, thực tế là bài khớp ảnh vệ tinh) → đã tra lại đúng DOI (`10.1016/j.compag.2016.06.021`, Vellidis et al. 2016).
  - `10.3390/s150202931` và `10.1016/S0378-7788(01)00114-6` không khớp trên OpenAlex → đã tra lại đúng DOI lần lượt là `10.3390/s150202980` (Feng et al. 2015) và `10.1016/s0378-7788(00)00114-6` (Crawley et al. 2001).
  - `10.1086/416571` là bài điểm sách PHYLIP của Baum (1989), không phải bài gốc của Felsenstein → đã loại khỏi bảng chính.
- **Giới hạn dữ liệu OpenAlex:** 16/66 bài (chủ yếu bài xuất bản trước 2003 hoặc một số tạp chí Elsevier/Springer cũ) không có `abstract_inverted_index` trên OpenAlex; các dòng này đã được gắn nhãn trung thực là `SN` thay vì `XM`.
