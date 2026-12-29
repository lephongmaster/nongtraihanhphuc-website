# -*- coding: utf-8 -*-
# Nội dung tổng hợp từ các video của kênh YouTube Nông Trại Hạnh Phúc (@nongtraihanhphuc)

PHONE = "0979.978.394"
PHONE_RAW = "0979978394"
ZALO = "https://zalo.me/0979978394"
FACEBOOK = "https://www.facebook.com/NongTraiHanhPhucVietNam"
YOUTUBE = "https://www.youtube.com/@nongtraihanhphuc"
MESSENGER = "https://m.me/NongTraiHanhPhucVietNam"
DOMAIN = "nongtraihanhphuc.com"
# Địa chỉ nông trại, chủ web xác nhận 23/12/2026. Từ 1/7/2025 xã Phước Tân nhập vào xã Hồ Tràm, TP. Hồ Chí Minh
# (khoản 159 Điều 1 Nghị quyết 1685/NQ-UBTVQH15). Nhiều khách còn quen tên cũ nên chân trang ghi cả hai.
DIA_CHI = "Tổ 13, ấp Bà Rịa"
DIA_CHI_XA, DIA_CHI_TINH = "xã Hồ Tràm", "TP. Hồ Chí Minh"
DIA_CHI_CU = "xã Phước Tân, huyện Xuyên Mộc, tỉnh Bà Rịa - Vũng Tàu"
NAM_LAP = "1995"  # năm chủ web lập nông trại; điện thoại nghe máy 24/24. Chủ web xác nhận cả hai ngày 29/12/2026
# Hồ sơ nông trại trên Google Maps: link chủ web gửi 24/12/2026, và tọa độ đúng chỗ ghim của hồ sơ đó
BAN_DO = "https://maps.app.goo.gl/irhXvPfDUjca1kbFA"
TOA_DO = (10.5555488, 107.3634486)

# Bài viết chủ web đăng trong trang quản lý: True thì máy tự đưa lên web theo lịch, False thì chỉ lên khi có người chạy máy bằng tay và đánh dấu
# "Đưa cả bài viết trong trang quản lý lên web". Đây là quyền của chủ web. Ngày 24/12/2026 chủ web chọn: bấm "Đăng lên web" là bài tự lên, bài lưu nháp thì không.
BAI_VIET_TU_LEN = True

def ma_bai_cu(dia_chi):
    """Mã của một bài trong ARTICLES khi chủ web sửa hoặc ẩn nó trong trang quản lý. Đổi địa chỉ của bài thì bản đã sửa bị lạc."""
    return "CU-" + dia_chi

# slug, title, category, summary, [video ids], body (HTML). Bài nào có trong bai_viet.json (mã CU-...) thì web dùng bản đó, sửa ở đây không còn tác dụng
# Link trong bài: gắn vào chữ có sẵn, viết đủ ../kien-thuc/<địa chỉ>.html hoặc ../<trang>.html. Nhờ vậy khi chủ web ẩn trang đó, bo_link_het() trong build.py tìm ra link mà bỏ
ARTICLES = [
dict(
 slug="cach-phan-biet-tre-tu-quy",
 title="Cách phân biệt tre Tứ Quý chuẩn giống",
 cat="Chọn giống",
 summary="Mo măng xanh đều từ gốc đến ngọn, lá to dài 30–35 cm, thân thẳng và có rễ phụ ở các đốt: những dấu hiệu nhận ra tre Tứ Quý thật.",
 videos=["UnQhKOxYu-I"],
 body="""
<p>Nhiều bà con hỏi làm sao để nhận ra đúng <a href="../san-pham.html">giống tre Tứ Quý</a> giữa rất nhiều giống tre đang bán trên thị trường. Dưới đây là những đặc điểm mà Nông Trại Hạnh Phúc dùng để nhận diện.</p>
<h2>1. Nhìn mo (bẹ) măng</h2>
<p>Mo măng của tre Tứ Quý có <strong>màu xanh tươi, đều màu từ gốc đến ngọn</strong>. Phần trên của mo vươn ra, nhọn dần và cũng giữ màu xanh tươi, chỉa thẳng lên.</p>
<h2>2. Nhìn lá</h2>
<p>Lá tre Tứ Quý <strong>to hơn, dài hơn, bản lá rộng và phẳng hơn</strong> các giống tre thông thường. Chiều dài lá có thể đạt <strong>30–35 cm</strong>, bề ngang cỡ bốn, năm ngón tay. Lá lớn giúp cây quang hợp mạnh và phát triển nhanh.</p>
<h2>3. Nhìn thân cây</h2>
<ul>
<li>Thân <strong>mọc thẳng</strong>, màu xanh đều từ gốc đến ngọn.</li>
<li>Ở các đốt có <strong>rễ phụ</strong> mọc ra, từ gốc lên tới ngọn. Nhờ bộ rễ phụ này mà cây hấp thu nước, dinh dưỡng tốt hơn.</li>
<li>Thân tre <strong>đặc ruột</strong>, nên ngoài măng còn dùng được để làm nhà, đồ dùng.</li>
</ul>
<h2>4. Cho măng quanh năm</h2>
<p>Đặc tính quan trọng nhất làm nên tên gọi “Tứ Quý”: tre <strong>cho măng đều và nhiều quanh năm, không phân biệt mùa nắng hay mùa mưa</strong>, miễn là được chăm sóc đúng kỹ thuật, đủ nước và đủ dinh dưỡng.</p>
<div class="note"><strong>Lưu ý:</strong> Hiện có nơi bán giống tre Bát Độ, Điền Trúc nhưng gọi là “Tứ Quý lá lớn”. Bà con nên xem kỹ các đặc điểm trên và <a href="../kien-thuc/quy-trinh-dat-giong-tre-tu-quy.html">mua ở nơi uy tín</a> để tránh mất nhiều năm công sức.</div>
"""),
dict(
 slug="sai-lam-khi-chon-mua-giong-tre",
 title="Những sai lầm khi chọn mua giống tre và chuyện “tre giống đực”",
 cat="Chọn giống",
 summary="Chọn sai giống có thể khiến bà con chờ 1,5–2 năm mới có măng, thay vì 6–8 tháng. Đây là những sai lầm hay gặp nhất.",
 videos=["eMAZ6E3vtl0", "BS3AOp_JWaA"],
 body="""
<p>Chọn giống là bước đầu tiên và quan trọng nhất. Chọn <strong>đúng giống, đúng kỹ thuật</strong> thì tre có măng sau khoảng <strong>6–8 tháng</strong>; trồng và chăm bình thường thì khoảng 8–12 tháng. Chọn sai thì có khi phải chờ <strong>hơn 1 năm, thậm chí gần 2 năm</strong> tre mới cho măng, và cái sai đó còn kéo dài suốt quá trình trồng.</p>
<h2>Sai lầm 1: Quên mục đích trồng tre</h2>
<p>Trồng tre có nhiều mục đích: lấy măng, khai thác giống, khai thác cây, giữ đất, làm rừng phòng hộ. Nếu trồng để <strong>lấy măng</strong>, cần chọn giống đáp ứng 3 điều:</p>
<ul>
<li><strong>Măng phải ngon:</strong> măng Tứ Quý khi thu hoạch trắng tươi, giòn thơm, muối chua rất ngon; luộc lên có màu vàng óng; <a href="../mang-kho-tu-quy.html">măng khô Tứ Quý</a> phơi nắng có màu vàng tự nhiên rất đẹp.</li>
<li><strong>Sản lượng cao:</strong> cho măng liên tục, không phân biệt mùa; cứ 2–3 ngày thu hoạch một lần nên dòng tiền đều đặn.</li>
<li><strong>Dễ chăm sóc:</strong> sinh trưởng nhanh, ít tốn công, thích nghi khí hậu từ Bắc vào Nam.</li>
</ul>
<h2>Sai lầm 2: Chưa xem xét điều kiện trồng</h2>
<p>Đất trồng phải <strong>cao ráo</strong>. Đất thấp thì phải múc mương, lên luống để thoát nước. Ngập 1–2 ngày thì được, ngập lâu thì không trồng được. Muốn có măng quanh năm thì phải có <strong>nguồn nước tưới quanh năm</strong>.</p>
<h2>Sai lầm 3: Chọn sai nguồn giống</h2>
<p>Ít ai biết tre giống cũng có <strong>giống đực và giống cái</strong>, giống mạnh và giống yếu. Mua nhầm giống đực hoặc giống yếu thì tre chậm lớn, lâu cho măng.</p>
<h2>Tre giống đực là gì?</h2>
<p>Giống đực thường xuất hiện khi lấy giống ở những vườn tre mới <strong>từ năm thứ nhất đến năm thứ ba</strong>, lúc bụi tre còn đâm nhiều chồi nhánh. Cây giống đực:</p>
<ul>
<li>Chỉ đâm chồi, ra cành nhánh, lá rất nhiều mà <strong>không lên cây mẹ, không ra măng</strong> hoặc ra rất ít.</li>
<li>Càng cắt tỉa càng đâm chồi; bón phân vào chỉ nuôi cành lá. Vừa tốn công, vừa tốn phân.</li>
<li>Gần như chỉ còn cách nhổ bỏ trồng lại, thiệt hại cả năm trời.</li>
</ul>
<p>Trong khi đó, cây giống cái cùng thời điểm (6–8 tháng) đã lên 1–2 cây mẹ và bắt đầu có măng để thu. Giống tốt còn phải lấy <strong>đúng độ tuổi</strong>: quá non hay quá già đều không được.</p>
<div class="note"><strong>Kinh nghiệm thực tế:</strong> Nông Trại Hạnh Phúc từng gặp nhiều bà con ham giá rẻ, mua nhầm giống, mất 1–2 năm mới phát hiện, thiệt hại rất lớn. Vườn tre của nông trại là vườn chuyên khai thác giống, có tuyển chọn cây giống cái đúng tuổi.</div>
"""),
dict(
 slug="cach-dao-ho-trong-tre",
 title="Cách đào hố trồng tre: trồng 1 lần, thu 10–15 năm",
 cat="Kỹ thuật trồng",
 summary="Hố sâu 50–60 cm, rộng 60–70 cm, khoảng cách 3 m × 3 m. Cách đánh dấu nhanh để xe múc làm cho lẹ, tiết kiệm chi phí.",
 videos=["VKQ7hBlgCd4", "1l3xxq0jLvA"],
 body="""
<p>Kỹ thuật đào hố quyết định rất lớn đến thời gian thu hoạch măng. Hố đúng kỹ thuật giúp vườn tre cho măng <strong>10–15 năm, thậm chí lâu hơn</strong>; hố sai thì cây yếu, thời gian khai thác ngắn.</p>
<h2>Bước 1: Căng dây, đo đạc và đánh dấu</h2>
<ul>
<li>Căng dây, đo khoảng cách và <strong>đánh dấu vị trí từng hố</strong> trước khi xe múc vào. Xe múc làm nhanh hơn thì chi phí thuê cũng rẻ hơn.</li>
<li>Dùng <strong>vôi trắng</strong> (mua ở cửa hàng vật liệu xây dựng) rải một nắm tại mỗi vị trí để tài xế dễ thấy.</li>
<li>Mẹo hay: dùng <strong>một cây tre dài 3 m</strong> làm thước, chỉ cần đánh dấu hố đầu tiên rồi đo nối tiếp, rất nhanh.</li>
</ul>
<h2>Bước 2: Kích thước hố</h2>
<div class="facts"><div><b>50–60 cm</b><span>độ sâu hố</span></div><div><b>60–70 cm</b><span>độ rộng hố</span></div><div><b>3 m × 3 m</b><span>hàng cách hàng, cây cách cây</span></div></div>
<p>Vì sao phải đào sâu và rộng? Bộ rễ tre Tứ Quý có đặc tính <strong>phát triển dần lên phía mặt đất</strong>. Hố sâu thì bộ rễ có chỗ phát triển lâu hơn, nhờ đó thời gian ăn măng dài hơn.</p>
<p>Đào hố sâu là chưa đủ: nếu chăm sóc và cắt tỉa không đúng kỹ thuật thì thời gian thu măng vẫn ngắn. Xem thêm các bài về <a href="../kien-thuc/cat-tia-tre-1-lan-trong-nam.html">cắt tỉa</a> và <a href="../kien-thuc/cach-thay-lua-tre.html">thay lứa tre</a>.</p>
"""),
dict(
 slug="5-sai-lam-khi-trong-tre-qua-thua",
 title="5 sai lầm nghiêm trọng khi trồng tre quá thưa",
 cat="Kỹ thuật trồng",
 summary="Trồng thưa hơn tiêu chuẩn 3 m × 3 m tưởng là tốt nhưng làm tre dễ đổ ngã, ít măng, tốn công làm cỏ, tốn nước và tốn công cắt tỉa.",
 videos=["fOlar4Egh2c", "OQq3yKWVYdo"],
 body="""
<p>Nông Trại Hạnh Phúc ghé thăm một vườn tre đã trồng hơn 2 năm, chủ vườn chọn khoảng cách thưa hơn tiêu chuẩn. Kết quả là gặp phải 5 sai lầm đáng tiếc:</p>
<ol class="steps">
<li><strong>Tre dễ đổ ngã:</strong> khi lớn lên, cây không có điểm tựa với các bụi xung quanh.</li>
<li><strong>Giảm năng suất:</strong> bụi đã đổ ngã thì không phát triển bình thường được. Trồng thưa còn buộc phải để nhiều cây mẹ hơn (7, 8, thậm chí 10 cây) cho bụi vững. Bụi tre đủ cây, đủ lá hấp thu nắng rồi thì <strong>không còn nhu cầu ra măng</strong>. Trồng đúng khoảng cách chỉ cần để <a href="../kien-thuc/cach-chon-cay-tre-me.html"><strong>3–4 cây mẹ, nhiều nhất 5 cây</strong></a>, cắt măng nào nó ra măng khác.</li>
<li><strong>Tốn công làm cỏ:</strong> trồng đúng khoảng cách thì khoảng 1,5 năm trở đi tre đã phủ tán, cỏ không mọc được. Trồng thưa thì 2–3 năm đầu vẫn phải làm cỏ nhiều.</li>
<li><strong>Đất khô, tốn nước:</strong> vườn thoáng, gặp nắng đất khô nhanh, phải tưới bù nhiều.</li>
<li><strong>Tốn công cắt tỉa:</strong> khoảng trống bên dưới rộng làm tre ra rất nhiều cành nhánh. <a href="../kien-thuc/cach-trong-cay-giong-da-uom.html">Trồng đúng kỹ thuật</a> chỉ cắt tỉa 2–3 lần/năm; trồng thưa có khi 7–8 lần/năm hoặc hơn.</li>
</ol>
<div class="note">Với <a href="../kien-thuc/cach-dao-ho-trong-tre.html">khoảng cách chuẩn <strong>3 m × 3 m</strong></a>, mỗi hecta trồng được khoảng <strong>1.000 cây</strong>. Trồng thưa hơn thì số cây trên cùng diện tích giảm, sản lượng cũng giảm theo.</div>
"""),
dict(
 slug="cach-trong-cay-giong-da-uom",
 title="Cách trồng cây giống tre đã ươm (giâm cành)",
 cat="Kỹ thuật trồng",
 summary="Múc hố sẵn trong lúc chờ giống, đặt cây nằm nghiêng, lấp đất vừa đủ, phủ rơm và tưới 5 ngày liên tục.",
 videos=["xuwTyCUAPBQ", "JVYckfZuWY0"],
 body="""
<p>Cây giống được nhân bằng phương pháp <strong>giâm cành</strong> có thân tiếp xúc với đất nên ra rễ rất nhiều, phát triển mạnh hơn các cách nhân giống khác.</p>
<h2>Chuẩn bị trong thời gian chờ giống</h2>
<p>Mua số lượng nhiều thì từ lúc đặt giống đến lúc nhận cây mất khoảng <strong>45 ngày</strong> (thời gian ươm cho cây ra rễ, ra mầm). Mua ít thường có sẵn cây, giao trong <strong>3–7 ngày</strong>. Bà con nên tận dụng thời gian chờ để <strong>xử lý đất và <a href="../kien-thuc/cach-dao-ho-trong-tre.html">múc hố sẵn</a></strong>, nhận giống về là trồng ngay.</p>
<h2>Các bước trồng</h2>
<ol class="steps">
<li><strong>Đặt cây nằm nghiêng</strong> trong hố, giống như tư thế khi giâm cành.</li>
<li><strong>Lấp đất vừa đủ</strong> phủ kín phần rễ, không lấp quá dày.</li>
<li>Ở vùng nắng nóng, <strong>phủ một lớp rơm hoặc vỏ trấu khô</strong> lên trên để giữ ẩm, che nắng.</li>
<li><strong>Tưới đẫm</strong> khoảng 2/3 hố (không cần tưới đầy hố).</li>
<li>Tưới <strong>liên tục 5 ngày</strong> để cây bén rễ nhanh.</li>
</ol>
<p><a href="../kien-thuc/sai-lam-khi-chon-mua-giong-tre.html">Chọn đúng giống</a> và chăm đúng kỹ thuật, tre có thể cho măng chỉ sau <strong>khoảng 7–8 tháng</strong>. Mô hình này ít tốn công, ít dùng phân hóa học và thuốc bảo vệ thực vật, nên cho ra măng tươi sạch.</p>
"""),
dict(
 slug="bon-phan-cho-tre-moi-trong",
 title="Bón phân cho tre mới trồng: khi nào và bón gì?",
 cat="Chăm sóc",
 summary="Bón khi bụi tre đâm măng đầu tiên (khoảng 3–4 tháng sau trồng). Ưu tiên phân bò, phân dê; không có thì dùng lân và urê.",
 videos=["I5bnKsBEGqA"],
 body="""
<p>Bón phân <strong>đúng thời điểm</strong> giúp tre ra măng sớm và năng suất cao. Nông Trại Hạnh Phúc từng gặp bà con bón <strong>quá sớm</strong> làm tre chết rễ, yếu dần; còn bón <strong>quá trễ</strong> thì <a href="../kien-thuc/vi-sao-tre-khong-ra-mang.html">tre lâu ra măng</a>, giảm giá trị kinh tế.</p>
<h2>Thời điểm bón</h2>
<p>Cách nhận biết rất đơn giản: <strong>khi bụi tre đâm lên mụt măng đầu tiên</strong> thì đó là lúc nên bón. Lúc này bộ rễ đã phát triển và hút được dinh dưỡng. Thường là khoảng <strong>3–4 tháng sau khi trồng</strong>.</p>
<h2>Bón loại phân gì?</h2>
<ul>
<li>Giai đoạn này tre cần nhiều dinh dưỡng để phát triển bộ rễ. Nên dùng <strong>phân chuồng</strong>, đặc biệt là <strong>phân bò hoặc phân dê</strong>.</li>
<li>Nếu không có phân chuồng, có thể dùng <strong>phân lân và phân urê</strong> để giúp tre phát triển bộ rễ và tăng độ xanh cho cành lá.</li>
</ul>
<div class="note">Mỗi <a href="../kien-thuc/thoi-diem-trong-va-loai-dat.html">loại đất</a> cần lượng phân khác nhau. Bà con đặt giống tại nông trại sẽ được tư vấn loại phân phù hợp với đất của mình.</div>
"""),
dict(
 slug="cat-tia-tre-moi-trong-6-8-thang",
 title="Cắt tỉa tre mới trồng 6–8 tháng cho năng suất cao",
 cat="Chăm sóc",
 summary="Dọn sạch cỏ, phủ rơm, cắt bỏ toàn bộ cành nhánh và mầm ngủ từ gốc lên 1–1,5 m để tre dồn sức nuôi cây mẹ và bộ rễ.",
 videos=["XZm8muuZrM4", "0pPRdhl9lGs"],
 body="""
<p>Giai đoạn 6–8 tháng sau khi trồng là lúc tre Tứ Quý bắt đầu cho măng. Cắt tỉa đúng ở giai đoạn này giúp về sau tre ra rất nhiều măng và tiết kiệm nhiều công chăm sóc.</p>
<h2>Bước 1: Dọn sạch cỏ trong bụi</h2>
<p>Kinh nghiệm hay: từ lúc mới trồng đến khi bắt đầu thu măng, nên <strong>phủ gốc bằng rơm khô hoặc vỏ khô</strong> để hạn chế cỏ dại mọc trong bụi tre. Bụi sạch cỏ thì măng lên dễ thấy, thu hoạch dễ dàng.</p>
<h2>Bước 2: Cắt tỉa cành nhánh</h2>
<ul>
<li>Dụng cụ đơn giản: liềm cắt cỏ.</li>
<li>Cắt bỏ <strong>toàn bộ cành, nhánh ở thấp, từ gốc lên khoảng 1–1,5 m</strong>, kể cả nhánh mới nhú và mầm ngủ.</li>
<li>Cắt <strong>sát thân cây mẹ</strong> nhưng <strong>không được phạm vào thân</strong>.</li>
</ul>
<h2>Vì sao phải cắt?</h2>
<p>Để tre dồn dinh dưỡng <a href="../kien-thuc/cach-chon-cay-tre-me.html">nuôi cây mẹ</a> và bộ rễ. Bộ rễ càng mạnh thì tre càng cho nhiều măng. Nếu không cắt tỉa ở giai đoạn này, về sau tre tập trung nuôi cành nhánh, măng lên rất ít, bụi tre um tùm.</p>
<p>Cắt đúng thì cây mẹ vươn cao, tạo tán ở trên, còn bên dưới thông thoáng: dễ đi lại và <a href="../kien-thuc/cat-mang-dung-cach-mang-to.html">thu hoạch măng</a>.</p>
"""),
dict(
 slug="cat-tia-tre-1-lan-trong-nam",
 title="Cắt tỉa tre đúng cách, chỉ 1 lần trong năm",
 cat="Chăm sóc",
 summary="Cưa sát, loại bỏ toàn bộ mắt và mầm ngủ khi cành còn non. Tránh lỗi cưa xéo làm cây yếu, dễ gãy đổ khi gió bão.",
 videos=["30wDLmVKm-A", "Cj2-TVRKjdg"],
 body="""
<p>Tre Tứ Quý phát triển rất nhanh nên cành nhánh cũng đâm ra mạnh. Cắt tỉa không đúng cách thì một năm phải đi cắt đi cắt lại nhiều lần, tốn công và chi phí. Làm đúng kỹ thuật dưới đây thì <strong>trong 1 năm tiếp theo gần như không phải tỉa lại</strong>.</p>
<h2>Nguyên tắc chính</h2>
<ul>
<li>Trên thân tre có các <strong>mắt</strong>, đó là chỗ sẽ đâm chồi, ra cành. Phải <strong>cưa sát, loại bỏ toàn bộ cành và mắt</strong>, không để sót mầm ngủ nào. Không còn mắt thì không còn chỗ để đâm cành.</li>
<li><a href="../kien-thuc/cat-tia-tre-moi-trong-6-8-thang.html">Cắt khi cành <strong>còn non</strong></a>: dễ cắt, chỉ cần liềm, cây không mất sức. Để cành lên cao, cứng rồi thì phải dùng cưa, vừa cực vừa lâu.</li>
<li>Cắt sát nhưng <strong>không cắt sâu vào thân</strong>, vì sẽ làm cây yếu.</li>
<li>Măng nhỏ mọc trên cây (măng le) nếu quá nhỏ thì cắt bỏ luôn.</li>
</ul>
<h2>Lỗi sai hay gặp</h2>
<p>Khi cưa cành đã cứng, nhiều người <strong>kéo cưa xéo</strong>, làm xước, khuyết vào thân tre. Thân bị khuyết gặp gió bão sẽ <strong>gãy đổ</strong>, buộc phải <a href="../kien-thuc/cach-thay-lua-tre.html">để cây mẹ khác thay thế</a>: vừa mất thời gian vừa làm bụi tre yếu. Hãy cưa thẳng xuống, áp sát thân.</p>
"""),
dict(
 slug="cach-chon-cay-tre-me",
 title="Cách chọn măng làm cây tre mẹ cho măng bội thu",
 cat="Chăm sóc",
 summary="Năm đầu chỉ để 1–2 cây mẹ. Chọn măng mọc sâu, thẳng, cách gốc 20–30 cm và to bằng hoặc hơn cây mẹ hiện tại.",
 videos=["jbcuXlgs4fo", "5-pAD2ybqX0"],
 body="""
<p>Từ khoảng 6–8 tháng sau trồng là giai đoạn chọn cây mẹ, quyết định năng suất của vườn trong năm tiếp theo.</p>
<h2>Bụi tre cần bao nhiêu cây mẹ?</h2>
<ul>
<li><strong>Năm thứ nhất đến năm thứ hai: chỉ để 1–2 cây mẹ.</strong> Để quá nhiều (ví dụ 3 cây) thì bụi tre ra măng rất ít.</li>
<li>Vườn <a href="../kien-thuc/5-sai-lam-khi-trong-tre-qua-thua.html">trồng đúng khoảng cách</a>: tối đa <strong>3–4 cây mẹ, nhiều nhất 5 cây</strong> mỗi bụi.</li>
<li>Lý do: tre Tứ Quý là cây ưa nắng. Khi đã đủ số cây, đủ lá để hút nắng thì nó không ra thêm măng nữa.</li>
</ul>
<h2>Thế nào là một cây mẹ đạt?</h2>
<p>Cây mẹ tốt to cỡ cổ tay, cánh tay. Đo vòng thân ở độ cao 1–1,5 m tính từ gốc được khoảng <strong>15–20 cm</strong>. Những cây nhỏ hơn là cây chồi, cây yếu: cắt sát mặt đất để không đâm chồi lại.</p>
<h2>Chọn búp măng nào để nuôi thành cây mẹ?</h2>
<ul>
<li><strong>Không chọn</strong> măng có phần gốc <strong>cong, mọc cạn, lồi lên mặt đất</strong>: để làm cây mẹ rất dễ bật gốc, đổ ngã. Những măng này nên thu hoạch.</li>
<li><strong>Nên chọn</strong> măng <strong>mọc sâu dưới lòng đất, thân thẳng</strong>, không thấy phần cong ở đáy măng. Cây mẹ từ măng này đứng vững, măng mọc quanh gốc nhiều hơn.</li>
<li>Măng phải <strong>cách gốc cây hiện tại ít nhất 20–30 cm</strong>.</li>
<li>Măng phải <strong>to bằng hoặc to hơn</strong> cây mẹ hiện có trong bụi.</li>
</ul>
<div class="note"><strong>Cảnh báo:</strong> Có người lấy hình ảnh, video của Nông Trại Hạnh Phúc để giả mạo, bán cây giống trộn lẫn giống khác, giống già yếu hoặc <a href="../kien-thuc/sai-lam-khi-chon-mua-giong-tre.html">giống đực</a>. Bà con chỉ <a href="../kien-thuc/quy-trinh-dat-giong-tre-tu-quy.html">đặt giống</a> qua số điện thoại chính thức của nông trại.</div>
"""),
dict(
 slug="cach-thay-lua-tre",
 title="Thay lứa tre (thay cây mẹ) để măng ra nhiều vào lúc giá cao",
 cat="Chăm sóc",
 summary="Thay lứa không phải chặt bỏ vườn trồng lại. Bón thúc trước, chọn thời điểm giá măng thấp, nuôi măng xa gốc làm cây mẹ mới.",
 videos=["-ZSgZPp2_GE", "xIOXa6kc_Kk"],
 body="""
<h2>Thay lứa tre là gì?</h2>
<p>Nhiều bà con nhầm là chặt bỏ vườn rồi trồng lại. Thực ra <strong>thay lứa</strong> là để lại vài búp măng đã chọn lọc cho lên thành <a href="../kien-thuc/cach-chon-cay-tre-me.html"><strong>cây tre mẹ mới</strong></a>, còn cây mẹ cũ thì cắt bỏ để nhường chỗ. Vườn trồng và chăm đúng kỹ thuật sẽ thu hoạch liên tục <strong>10–15 năm</strong>.</p>
<h2>Vì sao phải thay?</h2>
<p>Măng mọc ra từ các <strong>mầm măng ngủ</strong> dưới gốc. Cây mẹ mới còn nhiều mầm nên cho rất nhiều măng. Khi đã ra hết mầm ngủ, cây mẹ già hết sức, có ra măng thì cũng rất ít.</p>
<h2>Nhận biết cây mẹ đã già</h2>
<ul>
<li>Màu thân <strong>sẫm lại</strong>: xanh đậm, xanh đen hoặc xanh xám.</li>
<li>Ở một số vùng đất, thân có thêm <strong>lớp phấn trắng</strong>.</li>
<li>Đa số khi già thân <strong>ngả vàng</strong>.</li>
</ul>
<h2>Chuẩn bị trước khi thay</h2>
<p>Phải <strong>bón thúc</strong> một đợt: dùng phân hóa học thì bón trước <strong>35–45 ngày</strong>; dùng phân chuồng thì bón trước <strong>50–60 ngày</strong> vì phân chuồng tác dụng chậm hơn. Thường dùng phân bò, phân dê, hoặc phân đạm và NPK; một số loại đất nên kết hợp thêm phân lân.</p>
<h2>Thay vào thời điểm nào?</h2>
<p>Quá trình thay cây kéo dài khoảng <strong>2–3 tháng</strong> và sản lượng măng giảm trong thời gian này. Vì vậy hãy thay vào lúc <strong>giá măng thấp</strong>:</p>
<ul>
<li><strong>Miền Nam:</strong> giữa hoặc cuối mùa mưa, trước dịp giá măng cao (khoảng tháng Chạp đến tháng Hai âm lịch, quanh Tết) từ 2–3 tháng.</li>
<li><strong>Miền Bắc:</strong> thay trước mùa giá cao khoảng 3 tháng để khi vào đông, cây mẹ mới vừa đủ và bụi tre “nhảy” măng từ gốc đúng lúc măng có giá.</li>
</ul>
<h2>Cách làm</h2>
<p>Ở bụi cần thay, những mụt măng gần gốc hoặc nhỏ thì thu hoạch; để lại mụt măng <strong>xa gốc khoảng 25–30 cm</strong>, to khỏe làm cây mẹ mới. Khi cây mẹ mới đã lên thì cắt bỏ cây mẹ già.</p>
"""),
dict(
 slug="cat-mang-dung-cach-mang-to",
 title="Cắt măng đúng cách để tre ra măng to, không đâm chồi",
 cat="Thu hoạch",
 summary="Cắt măng khi cao khoảng 30–35 cm, không cắt ngọn tre. Cắt trễ thì gốc măng hóa gốc tre, đâm chồi chi chít và cho măng nhỏ.",
 videos=["kQYGSiLfK2Q", "oYYFzHrKVEg", "XhBh32hkGSw"],
 body="""
<p>Nhiều bà con hỏi vì sao vườn tre đâm rất nhiều chồi nhánh từ gốc và chỉ cho măng nhỏ. Chăm đúng kỹ thuật thì mụt măng to tương đương cây mẹ. Đây là những nguyên nhân thường gặp:</p>
<h2>Sai lầm 1: Cắt ngọn tre</h2>
<p>Khi cây tre đang phát triển đầy đủ, buông lá xum xuê mà ta lại cắt ngọn, cây mất tầng lá quang hợp nên buộc phải <strong>đâm rất nhiều cành nhánh, chồi mới</strong> để tạo tán mới. Đây là sai lầm rất nghiêm trọng.</p>
<h2>Sai lầm 2: Để măng lên quá cao mới cắt</h2>
<ul>
<li>Thường chỉ cần măng cao khoảng <strong>30–35 cm</strong> là cắt được.</li>
<li>Cắt trễ thì phần gốc măng đã già, thành <strong>gốc tre</strong>. Khoảng 1–2 tháng sau, gốc này sinh ra rất nhiều chồi nhỏ và măng con li ti.</li>
<li>Lỡ cắt trễ: dùng <strong>cái đục</strong> lấy hết toàn bộ mụt măng, không để lại gốc bên dưới.</li>
<li>Cắt đúng lúc thì mầm măng ngủ ở gốc sẽ cho lứa măng tiếp theo, thu được thêm 2–3 lần.</li>
</ul>
<h2>Măng cái (măng củ) là gì, cắt thế nào?</h2>
<p>Măng cái mọc sâu dưới lòng đất, mập, không thấy rễ ở thân. Đây là măng to, nhiều dinh dưỡng và lớn rất nhanh (có cây lên nửa mét chỉ sau một đêm).</p>
<ul>
<li>Măng cái mọc <strong>xa cây mẹ</strong>: có thể để lại làm cây mẹ trong tương lai.</li>
<li>Măng cái mọc <strong>sát cây mẹ</strong>: cắt ngang sâu để lấy hết phần non nằm dưới đất.</li>
</ul>
<div class="note">Tre Tứ Quý trưởng thành cho măng trung bình <strong>2–3 kg/mụt</strong>, có lúc tới <strong>4–5 kg/mụt</strong>. Thu hoạch đều đặn khoảng <strong>2–3 ngày một lần</strong>.</div>
<h2>Măng ăn không hết thì làm gì?</h2>
<p>Măng cắt về ăn hoặc bán không hết thì luộc chín, cắt lát rồi phơi nắng cho khô hẳn, để nơi khô ráo ăn dần. Nông trại cũng làm <a href="../mang-kho-tu-quy.html">măng khô Tứ Quý phơi nắng</a> theo cách này.</p>
"""),
dict(
 slug="vi-sao-tre-khong-ra-mang",
 title="Vì sao tre không ra măng? 5 sai lầm làm giảm sản lượng",
 cat="Chăm sóc",
 summary="Chọn nhầm giống, trồng sai khoảng cách, cắt tỉa sai, để quá nhiều cây mẹ và không thay lứa đúng lúc: các nguyên nhân chính.",
 videos=["IhghDgqTxhI", "rIlSxRzvY7k"],
 body="""
<p>“Trồng tre hai năm rồi, đủ nước, đủ phân mà không có măng” là câu hỏi Nông Trại Hạnh Phúc nhận được rất nhiều. Đây là các yếu tố quyết định sản lượng:</p>
<ol class="steps">
<li><strong>Giống:</strong> giống cái phát triển nhanh, ra nhiều măng; <a href="../kien-thuc/sai-lam-khi-chon-mua-giong-tre.html">giống đực</a> chỉ ra cành nhánh, ít hoặc không có măng. Chọn đúng giống thì chăm sóc nhẹ nhàng hơn rất nhiều.</li>
<li><strong>Khoảng cách trồng:</strong> chuẩn <strong>3 m × 3 m</strong> (khoảng 1.000 cây/ha). <a href="../kien-thuc/5-sai-lam-khi-trong-tre-qua-thua.html">Trồng thưa hơn</a> thì ít cây hơn trên cùng diện tích, sản lượng giảm và tốn thêm công chăm.</li>
<li><strong><a href="../kien-thuc/bon-phan-cho-tre-moi-trong.html">Thời điểm bón phân</a></strong> và <strong><a href="../kien-thuc/cat-tia-tre-1-lan-trong-nam.html">kỹ thuật cắt tỉa</a></strong>: cắt tỉa sai, sót mầm ngủ thì tre mọc chồi nách liên tục, dồn sức nuôi cành nhánh chứ không nuôi măng.</li>
<li><strong><a href="../kien-thuc/cach-chon-cay-tre-me.html">Số cây mẹ</a>:</strong> năm 1–2 chỉ để 1–2 cây mẹ. Để quá nhiều cây mẹ thì bụi tre đủ lá, đủ nắng, không cần ra măng nữa.</li>
<li><strong><a href="../kien-thuc/cach-thay-lua-tre.html">Thay lứa</a>:</strong> không thay cây mẹ đúng thời điểm thì cây già, hết mầm măng ngủ.</li>
</ol>
<h2>Hiểu đúng đặc tính để có măng quanh năm</h2>
<p>Tre Tứ Quý <strong>ưa nắng</strong>. Nó liên tục ra măng để tạo cây mới, lấy thêm tán lá hút nắng. Mỗi lần ta <a href="../kien-thuc/cat-mang-dung-cach-mang-to.html">cắt măng</a>, nó lại ra măng khác để thay thế. Hiểu điều này thì không cần “làm măng nghịch mùa”: chăm đúng kỹ thuật thì tre <strong>ra măng liên tục, không theo mùa</strong>.</p>
<p>Tre Tứ Quý có sức chống chịu cao: đất bạc màu, cát trắng, sỏi đá vẫn phát triển. Ở vùng núi nhiều đá tảng, măng còn đội đá hoặc lách qua đá để mọc lên.</p>
"""),
dict(
 slug="lap-he-thong-tuoi-cho-tre",
 title="Lắp hệ thống tưới cho tre: dùng hơn 10 năm chưa hỏng",
 cat="Kỹ thuật trồng",
 summary="Ống cái đi giữa vườn, chia 2–3 vùng tưới, chôn ống dưới đất và dùng béc điều áp. Có nước thì trồng tre mùa nào cũng được.",
 videos=["9BzUwSjvBLA", "PuzlND8Z-74"],
 body="""
<p>Tre Tứ Quý là cây bốn mùa: <a href="../kien-thuc/thoi-diem-trong-va-loai-dat.html"><strong>trồng vào thời điểm nào cũng được</strong></a>, điều quan trọng nhất là có <strong>nước tưới quanh năm</strong>. Đây là cách Nông Trại Hạnh Phúc lắp hệ thống tưới vừa tiết kiệm vừa bền.</p>
<ol class="steps">
<li><strong>Ống cái đi giữa vườn:</strong> dù nguồn nước ở đâu, thiết kế để ống chính nằm chính giữa, chia đôi khu đất. Như vậy chỉ cần đi ống nhánh một lần cho cả hai bên, tiết kiệm khoảng một nửa chi phí.</li>
<li><strong>Chia vùng tưới:</strong> tùy công suất máy bơm. Nguồn nước gần thì chia 2 vùng; nguồn nước xa hoặc đất dốc thì chia 3 vùng. Mỗi lần chỉ mở một vùng, khóa van các vùng khác để nước mạnh, tưới đều.</li>
<li><strong>Chôn ống xuống đất:</strong> tuổi thọ ống kéo dài, dùng <strong>hơn 10 năm</strong> chưa hư.</li>
<li><strong>Dùng béc có điều áp:</strong> chỉnh được lượng nước, một béc có thể tưới đều cho nhiều hố, giữ ẩm đều tầng đất mặt.</li>
</ol>
<p>Vì sao giữ ẩm tầng đất mặt quan trọng? Bộ rễ tre phát triển dần lên mặt đất; đất mặt đủ ẩm thì tre ra măng nhanh và nhiều. Với cách thiết kế béc tưới này, nông trại đã tiết kiệm <strong>hơn 30 triệu đồng</strong>.</p>
"""),
dict(
 slug="thoi-diem-trong-va-loai-dat",
 title="Thời điểm trồng, loại đất phù hợp và trồng dưới điện cao thế",
 cat="Kỹ thuật trồng",
 summary="Tre Tứ Quý chịu được đất bạc màu, đất san lấp, đất cát, đất đỏ bazan. Trồng dưới lưới điện thì giữ cây mẹ cao 3,5–4 m.",
 videos=["pELkGmljsEk", "dUtXcHWe77c", "YWb8ECru6HI"],
 body="""
<h2>Trồng lấy măng khác trồng lấy cây</h2>
<p>Trồng để khai thác măng thì <a href="../kien-thuc/cach-chon-cay-tre-me.html"><strong>không để nhiều cây</strong></a>: phải kiềm chế sự phát triển của bụi tre, để bụi “thiếu cây” thì nó mới ra nhiều măng. Nhiều bà con không nắm kỹ thuật này nên vườn um tùm, chỉ nuôi cành lá mà măng không đạt. Phải có kỹ thuật thì mới có hiệu quả kinh tế.</p>
<h2>Trồng dưới đường dây điện cao thế</h2>
<p>Vẫn trồng được, nhưng <strong>không để cây lên quá cao</strong>. Giữ chiều cao cây mẹ khoảng <strong>3,5–4 m</strong> rồi cắt ngọn (đọt), theo dõi thường xuyên để không vượt độ cao an toàn. Khi cây mẹ đã buông tán, phủ tán thì vườn đã phát triển tốt, không cần cây cao hơn.</p>
<h2>Loại đất nào trồng được?</h2>
<ul>
<li><strong>Đất san lấp</strong> lẫn cát, đá, sỏi, gạch vụn: kém màu mỡ nhưng vẫn trồng được, cần cải tạo và bón lót đầy đủ.</li>
<li><strong>Đất bạc màu, đất cát trắng, đất đồi sỏi</strong>: tre Tứ Quý có sức chống chịu cao, vẫn phát triển.</li>
<li><strong>Đất đỏ bazan</strong>: một trong những loại đất rất tốt để trồng tre lấy măng.</li>
<li><strong>Đất ruộng, đất thấp</strong>: phải lên luống, làm mương thoát nước; chỉ chịu ngập ngắn 1–2 ngày.</li>
<li><strong>Đất xói mòn, sạt lở</strong>: bộ rễ tre giúp giữ đất, vừa có măng vừa bảo vệ đất.</li>
</ul>
<p>Điều kiện bắt buộc: đất cao ráo hoặc thoát nước tốt và có <a href="../kien-thuc/lap-he-thong-tuoi-cho-tre.html"><strong>nước tưới quanh năm</strong></a>.</p>
"""),
dict(
 slug="quy-trinh-dat-giong-tre-tu-quy",
 title="Quy trình đặt mua giống tre Tứ Quý tại Nông Trại Hạnh Phúc",
 cat="Đặt giống",
 summary="Mua ít thường có sẵn cây, giao trong 3–7 ngày. Mua nhiều thì nông trại tuyển chọn, ươm khoảng 45 ngày rồi giao khắp cả nước.",
 videos=["n-6YMOH6-Qs", "jGPeoHRHbWk"],
 body="""
<p>Tre Tứ Quý phát triển rất nhanh: ươm khoảng 3 tháng là cây đã lên mụt măng đầu tiên. Vì vậy với đơn số lượng nhiều, Nông Trại Hạnh Phúc <strong>nhận đơn rồi mới tuyển chọn và ươm</strong>, để bà con nhận đúng cây giống đang ở độ tuổi tốt nhất.</p>
<h2>Đặt mua bao lâu thì nhận được cây giống?</h2>
<ul>
<li><strong>Mua ít:</strong> thường có sẵn cây, giao trong <strong>3–7 ngày</strong> tùy xa gần.</li>
<li><strong>Mua nhiều:</strong> nông trại ươm khoảng <strong>45 ngày</strong> rồi giao.</li>
</ul>
<p>Bà con gọi hoặc nhắn Zalo cho nông trại để hỏi số cây đang có sẵn.</p>
<h2>Các bước đặt mua giống</h2>
<ol class="steps">
<li><strong>Liên hệ đặt giống</strong> qua điện thoại / Zalo <a href="tel:0979978394">0979.978.394</a>.</li>
<li>Nông trại <strong>cắt và tuyển chọn cây giống</strong>, rồi <strong>ươm trực tiếp xuống đất</strong> khoảng <strong>45 ngày</strong> để cây ra rễ, ra cành. Cây ươm theo cách này phát triển nhanh hơn hẳn cách nhân giống truyền thống. Đơn mua ít mà có sẵn cây thì không phải chờ bước này.</li>
<li>Trong thời gian chờ, bà con <strong>chuẩn bị đất và <a href="../kien-thuc/cach-dao-ho-trong-tre.html">múc hố</a></strong> theo hướng dẫn.</li>
<li>Khi cây đã sẵn sàng, bà con <strong>đến nông trại nhận giống</strong>, hoặc nông trại <strong>gửi qua xe khách, nhà xe hay đơn vị vận chuyển</strong> tới khu vực của bà con. Với đơn lớn, nông trại có thể giao tận vườn.</li>
<li>Bà con nhận cây và được <a href="../kien-thuc/"><strong>hướng dẫn đầy đủ kỹ thuật</strong></a> từ lúc trồng đến lúc chăm sóc, thu hoạch.</li>
</ol>
<p>Lợi ích khi <a href="../kien-thuc/cach-phan-biet-tre-tu-quy.html">chọn đúng giống</a>: có măng sớm sau <strong>6–8 tháng</strong> trồng, năng suất cao và khai thác măng lâu dài <strong>10–15 năm</strong>.</p>
"""),
]

# Gallery: khách hàng, thăm vườn, giao giống, thu hoạch. type: visit / delivery / harvest
# short=True: video dạng Shorts (ảnh dọc)
GALLERY = [
 dict(id="jOQgenXn_N0", t="Thăm vườn tre của sư Tuệ tại Thiền viện Giác Tuệ", type="visit", short=False, d="2023"),
 dict(id="zOJ8K2lUNGc", t="Mới hơn 8 tháng đã có măng Tứ Quý tại thiền viện Giác Tuệ", type="harvest", short=True, d="2023"),
 dict(id="EAsQO8KEdUM", t="Sư Tuệ đến thăm nông trại và đặt 1.000 cây giống", type="delivery", short=True, d="2022"),
 dict(id="H0bYz4L3B3c", t="Ghé thăm vườn tre trên đất đen của sư cô", type="visit", short=True, d="2024"),
 dict(id="r01TZHFBCOA", t="Gặp lại sư cô đã trồng tre cho vườn thiền, tham quan nhà tre", type="visit", short=False, d="2024"),
 dict(id="NGqfUTbhhjs", t="Giao tre giống cho sư cô, đất quá đẹp để trồng tre", type="delivery", short=True, d="2022"),
 dict(id="nAPSd0mxLts", t="Vườn tre mới trồng 7–8 tháng, cách nông trại gần 200 km", type="harvest", short=True, d="2022"),
 dict(id="xSS20FoB6xc", t="Thăm vườn tre anh Của trồng trên đất ruộng", type="visit", short=True, d="2022"),
 dict(id="z2pDzUhKhz8", t="Chị khách ở Hải Phòng đặt 2.000 cây tặng bà con Nghệ An sau bão lũ", type="delivery", short=True, d="2025"),
 dict(id="rY_yhNt1w0I", t="Vườn măng trồng trên đất cằn, dưới đường điện cao thế", type="visit", short=True, d="2025"),
 dict(id="CT4N7O3fkWg", t="Giao gần 500 cây giống cho bác trai ở xa 400 km", type="delivery", short=True, d="2025"),
 dict(id="wcaYA5nMW5Q", t="Vì sao giao giống ban đêm? Chuyến giao cây cho bác chủ vườn cách 400 km", type="delivery", short=False, d="2026"),
 dict(id="Rik-6jpr70s", t="Anh khách người Pháp ghé đặt giống tre Tứ Quý", type="visit", short=True, d="2024"),
 dict(id="i6AIwOfh360", t="Giao cây giống và tham quan vườn Bình An Garden", type="visit", short=False, d="2023"),
 dict(id="xQKn8bAHvZk", t="Thăm vườn tre rộng 4 hecta", type="visit", short=False, d="2022"),
 dict(id="v2CpKg9VUeo", t="Giao hơn 1.000 cây giống cho chú Thành (nhà xe Thành Bưởi)", type="delivery", short=False, d="2021"),
 dict(id="dUtXcHWe77c", t="Giao giống tận Ninh Thuận, trồng trên đất bạc màu", type="delivery", short=False, d="2025"),
 dict(id="cA5FNYY5RhE", t="Giao 3.000 cây giống và cải tạo đất trồng măng", type="delivery", short=False, d="2026"),
 dict(id="yfrfXSgOmnY", t="Giao 5.000 cây tre Tứ Quý", type="delivery", short=True, d="2025"),
 dict(id="xKRsfC1aQUk", t="1.500 cây giống sẵn sàng lên đường", type="delivery", short=True, d="2025"),
 dict(id="uuf2YsRiDMs", t="Giao 1.200 cây giống như thế nào?", type="delivery", short=True, d="2025"),
 dict(id="pMOkdHUZK7M", t="Giao giống tới vùng giáp miền Tây", type="delivery", short=True, d="2025"),
 dict(id="L9US9woPqVk", t="Xe tải 20 tấn chở cây giống cho bà con miền Bắc", type="delivery", short=True, d="2023"),
 dict(id="OBGSpnb3vrw", t="Mô hình vườn tre kết hợp ao cá", type="visit", short=True, d="2025"),
 dict(id="1dD3hlxdw8s", t="Giao giống, hướng dẫn trồng xen canh cây ngắn ngày với tre", type="delivery", short=False, d="2026"),
 dict(id="r0uvnklBxIA", t="Giao giống, hướng dẫn trồng tre trên đất đồi sỏi", type="delivery", short=False, d="2024"),
 dict(id="XhBh32hkGSw", t="Thu hoạch măng tre Tứ Quý bốn mùa", type="harvest", short=True, d="2023"),
 dict(id="LJTOoLuIz8I", t="Siêu măng Tứ Quý: trung bình 2–3 kg/mụt, có lúc 4–5 kg", type="harvest", short=True, d="2023"),
 dict(id="ahWn5RKdOCU", t="Măng tre Tứ Quý to cỡ nào?", type="harvest", short=True, d="2023"),
 dict(id="AX66ipR2m_4", t="Kỷ lục: măng Tứ Quý phát triển siêu nhanh", type="harvest", short=True, d="2023"),
 dict(id="rIlSxRzvY7k", t="Năng suất thực tế của vườn măng tre Tứ Quý", type="harvest", short=False, d="2021"),
 dict(id="wiHeYPH8TF0", t="Bất ngờ với tốc độ phát triển của tre Tứ Quý", type="harvest", short=True, d="2022"),
]

# Video đặt ĐẦU TIÊN trong thư viện ảnh sản phẩm (kiểu Shopee), theo Mã SP. Mỗi video = (mã video YouTube, mô tả), theo đúng thứ tự hiện.
# Nếu cột "Link ảnh" trong Google Sheet có dán link YouTube thì dùng các video đó thay cho danh sách ở đây.
SP_VIDEO = {
    "TQ01": [
        ("xKRsfC1aQUk", "Video: 1.500 cây giống tre Tứ Quý sẵn sàng lên đường giao cho bà con"),
        ("th1qjBR4sPw", "Video: cây giống tre Tứ Quý tại Nông Trại Hạnh Phúc"),
    ],
}

# Ảnh đại diện của sản phẩm (theo Mã SP): hiện ở thẻ sản phẩm trong trang Đặt mua, giỏ hàng, ngay sau video trong thư viện ảnh,
# và là ảnh đầu tiên khai báo cho Google (JSON-LD Product, og:image, sitemap ảnh). Ảnh vuông 1200px có logo chìm 10% ở giữa,
# tạo bằng: python3 _src/tools/make_watermark.py <ảnh gốc> <tên-file> [vị trí cắt dọc]
SP_ANH_CHINH = {
    "TQ01": ("mang-tre-tu-quy-giong-chuan-nong-trai-hanh-phuc",
             "Bụi tre Tứ Quý giống chuẩn ra nhiều măng quanh gốc tại vườn Nông Trại Hạnh Phúc"),
    # Ảnh này không đóng thêm logo chìm: logo nông trại đã có trên nón, áo và nhãn túi, đóng thêm sẽ đè lên mặt người
    "MK01": ("mang-kho-tu-quy-nong-trai-hanh-phuc",
             "Nhà nông của Nông Trại Hạnh Phúc cầm túi măng khô Tứ Quý 500g giữa vườn tre"),
}

# Nội dung chi tiết thêm cho từng sản phẩm (theo Mã SP trong Google Sheet), hiện dưới phần "Mô tả" trên trang san-pham.html.
# Mỗi dòng: ("h", tiêu đề) | ("li", gạch đầu dòng) | ("p", đoạn văn) | ("img", tên ảnh trong assets/img, chú thích ảnh) | ("tags", hashtag)
# | ("bang", [(tên, giá trị)]) | ("ol", [các bước, viết bằng HTML]) | ("html", đoạn HTML in nguyên)
SP_CHI_TIET = {
    "TQ01": [
        ("title", "GIỐNG TRE TỨ QUÝ LẤY MĂNG"),
        ("h", "1. THÔNG TIN SẢN PHẨM:"),
        ("li", "Tên sản phẩm: GIỐNG CHUẨN MĂNG TRE TỨ QUÝ LẤY MĂNG QUANH NĂM"),
        ("li", "Số lượng: mua tối thiểu {toi_thieu} cây"),  # {toi_thieu}: build.py và shop.js điền mức "Mua từ" nhỏ nhất trong bảng giá
        ("li", "Kỹ thuật: Có hướng dẫn đầy đủ kỹ thuật cho bà con yên tâm trồng."),
        ("li", "Quy cách cây giống: Cây giống có bầu nhỏ, vận chuyển đi toàn quốc không bị động rễ, phát triển nhanh."),
        ("li", f"Xuất xứ: NÔNG TRẠI HẠNH PHÚC, gần Bà Tô, {DIA_CHI_XA}, {DIA_CHI_TINH} (tên cũ: Bà Rịa - Vũng Tàu)."),
        ("img", "giong-tre-tu-quy-cay-giong-co-bau", "Cây giống tre Tứ Quý lấy măng có bầu nhỏ, chuẩn bị giao cho bà con tại Nông Trại Hạnh Phúc"),
        ("h", "2. CHẤT LƯỢNG CÂY GIỐNG:"),
        ("li", "Cây giống tại Nông Trại Hạnh Phúc đã trải qua sàng lọc, loại bỏ cây giống lỗi khuyết và già yếu, chỉ chọn cây giống cái, sung sức do đó khi trồng mới có măng sớm và năng suất cao!"),
        ("li", "Giống Tre Tứ Quý cho măng quanh năm, năng suất cao và ít tốn công chăm sóc."),
        ("li", "Chỉ cần bà con đặt giống và trồng đúng kỹ thuật được hướng dẫn sẽ có măng thu sớm, năng suất cao và ít tốn công chăm sóc."),
        ("li", "Bà con đặt giống sẽ được hướng dẫn đầy đủ kỹ thuật trồng và chăm sóc!"),
        ("li", "Tre Tứ Quý không phân biệt khí hậu và đất."),
        ("li", "Yêu cầu: Đất không bị úng nước và có nước tưới quanh năm thì trồng mới có hiệu quả!"),
        ("img", "thu-hoach-mang-tre-tu-quy", "Thu hoạch xe măng tre Tứ Quý tươi tại vườn Nông Trại Hạnh Phúc"),
        ("h", "3. KHOẢNG CÁCH TRỒNG:"),
        ("li", "Khoảng cách trồng là 3x3 mét. Hàng cách hàng, cây cách cây đều 3 mét."),
        ("li", "Số lượng cây: Cứ 1 hécta = 1ha = 10.000 m2 thì trồng được khoảng 1000 cây."),
        ("h", "4. SẢN LƯỢNG VÀ GIÁ MĂNG:"),
        ("li", "Nếu chọn đúng giống + trồng và chăm sóc đúng kỹ thuật từ năm thứ 2-3 trở đi cho thu hoạch từ 30-35 tấn/ha/năm."),
        ("li", "Giá măng tùy theo địa phương sẽ khác nhau, trung bình các tỉnh phía nam từ 10k-20k/kg măng nguyên vỏ."),
        ("h", "5. THỜI GIAN GIAO HÀNG:"),
        ("li", "Mua số lượng ít thường có sẵn cây giống: thời gian ship hàng từ 3-7 ngày tùy theo xa gần."),
        ("li", "Mua số lượng nhiều: nông trại ươm cây khoảng 45 ngày rồi mới giao."),
        ("li", "Bà con gọi hoặc nhắn Zalo cho nông trại để hỏi số cây đang có sẵn nhé!"),
        ("li", "Nông trại mình đã gửi giống đi rất nhiều nên có kinh nghiệm, mọi người cứ yên tâm nhé!"),
        ("li", "Vì cây giống mình gửi đi chuyển về lại sẽ rất yếu, nên mong bạn chắc chắn mua mới đặt giống giúp mình nha! Cảm ơn cả nhà mình rất nhiều nè!"),
        ("p", "Mình có gửi giống đi cả nước, tỉnh nào cũng gửi được!"),
        ("img", "giao-cay-giong-tre-tu-quy-toan-quoc", "Bốc cây giống tre Tứ Quý lên xe tải giao đi toàn quốc"),
        ("p", "Số lượng ít mình gửi qua bưu điện giao hàng nhanh. Còn số lượng nhiều mình gửi qua xe khách hoặc xe tải."),
        ("img", "mang-tre-tu-quy-moc-quanh-goc", "Măng tre Tứ Quý mọc quanh gốc khi trồng đúng kỹ thuật"),
        ("p", "Hãy trồng và chăm sóc đúng kỹ thuật được hướng dẫn để có măng sớm và năng suất cao!"),
        ("img", "bui-tre-tu-quy-ra-nhieu-mang", "Bụi tre Tứ Quý ra nhiều măng, năng suất cao, ít tốn công chăm sóc"),
        ("p", "Trồng và chăm sóc theo kỹ thuật được hướng dẫn cho năng suất cao, ít tốn công chăm sóc."),
        ("p", "Tre Tứ Quý Nông Trại Hạnh Phúc"),
        ("tags", "#tretuquy #TreTuQuy #trelaymang #tresieumang #Tre_Tứ_Quý #Giống_Tre #giongtre #giongtretuquy #caygiongtre #mang_tre_tu_quy"),
    ],
    # Nguồn: bài và giá của chủ web (23/12/2026), chữ trên nhãn hộp 1kg. Không ghi "hữu cơ", giấy chứng nhận hay so sánh với hàng khác: chưa có giấy tờ chứng minh.
    "MK01": [
        ("title", "Măng Tứ Quý phơi khô tự nhiên"),
        ("h", "1. Thông tin sản phẩm"),
        ("bang", [
            ("Tên sản phẩm", "Măng tre non khô Tứ Quý"),
            ("Thành phần", "100% măng tre Tứ Quý non phơi khô, không chất bảo quản"),
            ("Khối lượng", "Túi 500g hoặc hộp 1kg"),
            ("Hạn sử dụng", "12 tháng kể từ ngày sản xuất"),
            ("Bảo quản", "Để nơi khô ráo"),
            ("Xuất xứ", f"Nông Trại Hạnh Phúc, {DIA_CHI[0].lower() + DIA_CHI[1:]}, {DIA_CHI_XA}, {DIA_CHI_TINH} (tên cũ: {DIA_CHI_CU})".replace("TP. ", "TP.\u00a0")),
        ]),
        ("img", "mang-kho-tu-quy-mau-vang-tu-nhien", "Măng khô Tứ Quý phơi nắng màu vàng nâu tự nhiên bày trên đĩa trắng"),
        ("h", "2. Đặc điểm măng khô Tứ Quý"),
        ("html", """<ul class="pd-bullets">
<li><b>Giòn, ngọt, thơm mùi măng tre.</b> Tre Tứ Quý là giống tre đặc ruột, măng luộc chín có mùi thơm tự nhiên, ăn giòn và ngọt.</li>
<li><b>Chỉ lấy phần măng non.</b> Nông trại chọn kỹ, chỉ giữ phần ngon của búp măng nên ngâm nở là dùng được hết.</li>
<li><b>Luộc chín rồi mới phơi nắng.</b> Măng cắt về được làm ngay: luộc chín, cắt lát, phơi khô hoàn toàn dưới nắng nên giữ được mùi thơm dễ chịu của măng tre.</li>
<li><b>Màu tự nhiên, không chất bảo quản.</b> Màu vàng nâu bắt mắt là màu của măng phơi nắng, giữ được nhờ bí quyết riêng của nông trại.</li>
<li><b>Nhiều chất xơ.</b> 100g măng khô có khoảng 36g chất xơ và 13g đạm (theo <a href="https://nhandan.vn/lam-the-nao-de-loai-bo-doc-to-trong-mang-kho-post734621.html" target="_blank" rel="noopener">báo Nhân Dân</a>).</li>
</ul>"""),
        ("img", "mang-kho-tu-quy-cat-lat-phoi-nang", "Ba lát măng tre Tứ Quý non đã phơi khô, cầm trên tay thấy rõ từng đốt măng"),
        ("h", "3. Cách ngâm và luộc măng khô"),
        ("ol", [
            "<b>Rửa sạch</b> măng cho hết bụi.",
            "<b>Ngâm nước vo gạo 7–8 tiếng</b> hoặc qua đêm cho măng nở đều. Có thời gian thì ngâm tới một ngày, thay nước 2–3 lần, măng mềm và bớt đắng hơn.",
            "<b>Luộc 15–20 phút, mở nắp nồi.</b> Đổ nước cao hơn măng khoảng 3 cm, nước sôi thì vặn nhỏ lửa. Luộc xong đổ nước đi.",
            "<b>Luộc lại với nước mới</b> 1–2 lần nữa, tới khi măng mềm và nước trong.",
            "<b>Vớt ra để ráo.</b> Măng nguội thì xé miếng vừa ăn rồi đem nấu.",
        ]),
        ("html", """<p>Loại măng khô nào cũng nên ngâm rồi luộc 2–3 nước như vậy để bớt đắng và sạch tạp chất. Đọc thêm: <a href="https://vnexpress.net/cach-giam-bot-doc-to-trong-mang-kho-4703936.html" target="_blank" rel="noopener">cách sơ chế măng khô trên VnExpress</a>.</p>"""),
        ("h", "4. Món ngon từ măng khô Tứ Quý"),
        ("html", """<p>Măng khô thấm nước dùng nên rất hợp với món hầm, món nước và món xào:</p>
<ul class="pd-bullets">
<li>Chân giò hầm măng khô</li>
<li>Canh măng khô móng giò heo, món quen trên mâm cỗ Tết</li>
<li>Bún măng giò heo</li>
<li>Gà nấu măng khô</li>
<li>Vịt nấu măng khô</li>
<li>Thịt xào măng khô</li>
</ul>"""),
        ("h", "5. Cách bảo quản măng khô"),
        ("html", """<ul class="pd-bullets">
<li><b>Măng chưa ngâm:</b> để nơi khô ráo, mở túi rồi thì buộc kín miệng. Dùng trong hạn 12 tháng kể từ ngày sản xuất.</li>
<li><b>Măng đã luộc:</b> cất ngăn mát, dùng trong 1 tuần. Muốn để lâu hơn thì chia từng phần, cất ngăn đá, dùng trong 1 tháng.</li>
</ul>"""),
        ("img", "mang-kho-tu-quy-hop-1kg", "Hộp măng khô Tứ Quý 1kg có nhãn Nông Trại Hạnh Phúc"),
        ("html", """<p>Muốn có măng tươi ăn quanh năm, bà con có thể tự trồng: xem <a href="san-pham.html">cây giống tre Tứ Quý</a> và <a href="kien-thuc/cach-phan-biet-tre-tu-quy.html">cách phân biệt tre Tứ Quý chuẩn giống</a>.</p>"""),
    ],
}

# Sản phẩm có trang riêng cho Google: địa chỉ trang, tên, tiêu đề, mô tả trên kết quả tìm kiếm và nhóm hàng. Sản phẩm khác mở ở sp.html?id=<mã>.
# {gia} = khoảng giá, {gia:<phân loại>} = giá của một phân loại; build.py lấy từ sp_snapshot.json, đổi giá trong trang quản lý thì shop.js sửa theo.
# Không bắt buộc: "anh_loai" là ảnh của từng phân loại, khách chọn loại nào thì thư viện ảnh chuyển tới ảnh đó;
# "anh_ben" là hai ảnh đứng hai bên ảnh đại diện khi gửi link qua Zalo, Facebook, thiếu thì lấy hai ảnh đầu của bài mô tả.
SP_SEO = {
    "TQ01": {
        "trang": "san-pham.html",
        "name": "Cây giống tre Tứ Quý lấy măng quanh năm",
        "title": "Giống tre Tứ Quý lấy măng quanh năm – Nông Trại Hạnh Phúc",
        "desc": "Cây giống tre Tứ Quý chuẩn giống cái, bầu nhỏ, giao toàn quốc, mua ít giao trong 3–7 ngày. Giá {gia}/cây, có hướng dẫn trồng. Gọi 0979.978.394.",
        "nhom": "Cây giống",
        "anh_ben": ("spare_dUtX", "thu-hoach-mang-tre-tu-quy"),
    },
    "MK01": {
        "trang": "mang-kho-tu-quy.html",
        "name": "Măng khô Tứ Quý phơi nắng tự nhiên",
        "title": "Măng khô Tứ Quý phơi nắng tự nhiên – Nông Trại Hạnh Phúc",
        "desc": "Măng khô Tứ Quý từ măng tre non, luộc chín rồi phơi nắng, không chất bảo quản. Túi 500g {gia:Túi 500g}, hộp 1kg {gia:Hộp 1kg}, giao toàn quốc. Gọi 0979.978.394.",
        "nhom": "Măng khô",
        "anh_loai": {"Túi 500g": "mang-kho-tu-quy-nong-trai-hanh-phuc", "Hộp 1kg": "mang-kho-tu-quy-hop-1kg"},
    },
}
SP_TRANG = {ma: x["trang"] for ma, x in SP_SEO.items()}

# Các phần riêng quanh bài mô tả của từng trang sản phẩm: "cam_ket" (ba dòng dưới nút mua), "so" (dải con số), "vi_sao" (tiêu đề, [ý]), "luu_y" (khung nhắc),
# "anh" (tiêu đề, câu dẫn, [mã video trong GALLERY], nút), "buoc" (bốn bước mua), "hoi" (tiêu đề, [(hỏi, đáp)], nút), "ghi_chu" (chữ mờ trong ô Ghi chú).
# "cam_ket" và "buoc" phải có, thiếu phần khác thì trang không có phần đó.
# Chữ viết bằng HTML. {gia} = khoảng giá, {gia:<phân loại>} = giá đang bán của phân loại đó, {toi_thieu} = số lượng mua ít nhất: máy điền theo bảng giá.
# Mã "" dùng cho sản phẩm chưa có phần riêng ở đây.
SP_KHUNG = {
    "": {
        "cam_ket": [
            "<b>Đặt mua nhanh, uy tín.</b> Nông trại gọi lại xác nhận đơn, giá và phí giao.",
            "<b>Giao hàng khắp cả nước,</b> tới địa chỉ bà con đã ghi.",
            "<b>Tư vấn miễn phí</b> qua điện thoại và Zalo.",
        ],
        "buoc": [
            ("Chọn loại, số lượng", "Điền tên, số điện thoại và địa chỉ ở phần “Đặt mua ngay” cuối trang."),
            ("Nông trại gọi lại", "Xác nhận đơn, báo giá và phí giao."),
            ("Giao khắp cả nước", "Nông trại đóng gói và gửi tới địa chỉ bà con đã ghi."),
            ("Hỗ trợ sau khi mua", "Cần hỏi thêm, bà con gọi hoặc nhắn Zalo cho nông trại."),
        ],
    },
    "TQ01": {
        "cam_ket": [
            "<b>Đặt mua cây giống nhanh, uy tín.</b> Nông trại gọi lại xác nhận đơn, giá và phí giao.",
            "<b>Giao bằng xe khách, nhà xe</b> hoặc tận vườn với đơn lớn.",
            "<b>Hướng dẫn kỹ thuật</b> từ lúc trồng đến khi thu hoạch.",
        ],
        "so": [
            ("6–8", "tháng là có măng (đúng giống, đúng kỹ thuật)"),
            ("2–3", "ngày thu hoạch một lần"),
            ("10–15", "năm khai thác từ một lần trồng"),
            ("2–3 kg", "mỗi mụt măng trung bình, có lúc 4–5 kg"),
        ],
        "vi_sao": ("Vì sao bà con chọn giống của nông trại?", [
            "<b>Giống cái đúng tuổi,</b> tuyển chọn tại vườn, ươm khoảng 45 ngày trước khi giao.",
            "<b>Cho măng quanh năm:</b> măng trắng, giòn, ngọt; luộc lên vàng óng.",
            "<b>Dễ trồng:</b> chịu được đất bạc màu, cát, sỏi đá; đất đỏ bazan càng tốt.",
            "<b>Hỗ trợ kỹ thuật</b> từ lúc trồng, chăm sóc đến thu hoạch.",
        ]),
        "luu_y": f'<b>⚠ Cẩn thận hàng giả:</b> chỉ đặt giống qua số chính thức <a href="tel:{PHONE_RAW}">{PHONE}</a> hoặc trang web này.',
        "anh": ("Cây giống đã về vườn và kết quả măng", "Bấm vào ảnh để xem video thực tế tại vườn của bà con.",
                ["z2pDzUhKhz8", "nAPSd0mxLts", "XhBh32hkGSw", "LJTOoLuIz8I", "yfrfXSgOmnY", "CT4N7O3fkWg"],
                ("thu-vien.html", "Xem thêm vườn của bà con →")),
        "buoc": [
            ("Chọn loại, số lượng", "Điền tên, số điện thoại và địa chỉ ở phần “Đặt mua ngay” cuối trang."),
            ("Nông trại gọi lại", "Xác nhận đơn, tư vấn đất trồng, báo giá và phí giao."),
            ("Giao khắp cả nước", "Gửi xe khách, nhà xe, hoặc giao tận vườn với đơn lớn."),
            ("Hướng dẫn kỹ thuật", "Hỗ trợ trồng, chăm sóc đến khi thu hoạch."),
        ],
        "ghi_chu": "Ví dụ: loại đất, diện tích, thời gian muốn nhận cây…",
        "hoi": ("Bà con hay hỏi trước khi đặt giống", [
            ("Bao lâu thì có măng?", "Đúng giống và chăm đúng kỹ thuật thì khoảng 6–8 tháng sau trồng là có măng. Trồng và chăm bình thường thì khoảng 8–12 tháng."),
            ("Một hecta trồng bao nhiêu cây?", "Với khoảng cách chuẩn 3 m × 3 m, mỗi hecta trồng khoảng 1.000 cây."),
            ("Trồng vào mùa nào?", "Trồng được quanh năm, miễn là có nguồn nước tưới."),
            ("Đất xấu có trồng được không?", "Được. Tre Tứ Quý chịu được đất bạc màu, cát trắng, sỏi đá, đất san lấp. Đất cần cao ráo hoặc thoát nước tốt."),
            ("Nông trại có giao đi xa không?", "Có. Nông trại đã giao giống từ Nam ra Bắc, qua xe khách, nhà xe hoặc giao tận vườn với đơn lớn. Mua ít thường có sẵn cây, giao trong 3–7 ngày tùy xa gần. Mua nhiều thì nông trại ươm khoảng 45 ngày rồi giao."),
        ], ("kien-thuc/", "Xem các bài kỹ thuật trồng →")),
    },
    "MK01": {
        "cam_ket": [
            "<b>Nông trại cam kết</b> sản phẩm sạch và an toàn.",
            "<b>Măng non phơi nắng tự nhiên,</b> không chất bảo quản.",
            "<b>Hạn sử dụng 12 tháng,</b> để nơi khô ráo.",
        ],
        "ghi_chu": "Ví dụ: ngày muốn nhận hàng, gói làm quà…",  # chữ mờ trong ô Ghi chú của biểu mẫu
        "so": [
            ("100%", "măng tre non, không chất bảo quản"),
            ("7–8 tiếng", "ngâm nước vo gạo là măng nở đều"),
            ("12 tháng", "hạn sử dụng kể từ ngày sản xuất"),
            ("500g, 1kg", "chọn túi hoặc hộp, tùy nhà ăn nhiều hay ít"),
        ],
        "vi_sao": ("Vì sao nên chọn măng khô của nông trại?", [
            f"<b>Biết rõ nguồn gốc:</b> măng thu hoạch và phơi tại Nông Trại Hạnh Phúc, {DIA_CHI_XA}.",
            "<b>Chỉ lấy phần non:</b> ngâm nở là dùng được hết, không phải bỏ phần già.",
            "<b>Luộc chín rồi phơi nắng:</b> giữ mùi thơm và màu vàng nâu tự nhiên của măng tre.",
            "<b>Không chất bảo quản.</b> Ngâm và luộc kỹ trước khi nấu là yên tâm dùng.",
        ]),
        "buoc": [
            ("Chọn túi hoặc hộp", "Chọn túi 500g hay hộp 1kg, điền tên, số điện thoại và địa chỉ ở phần “Đặt mua ngay” cuối trang."),
            ("Nông trại gọi lại", "Xác nhận đơn, báo phí giao và ngày giao."),
            ("Giao khắp cả nước", "Nông trại đóng gói và gửi tới địa chỉ bà con đã ghi."),
            ("Ngâm, luộc rồi nấu", "Làm theo hướng dẫn ở trên. Cần hỏi thêm, bà con gọi hoặc nhắn Zalo cho nông trại."),
        ],
        "hoi": ("Hỏi đáp về măng khô Tứ Quý", [
            ("Măng khô Tứ Quý giá bao nhiêu?", "Túi 500g giá {gia:Túi 500g}, hộp 1kg giá {gia:Hộp 1kg}, chưa gồm phí giao. Nông trại gọi lại báo phí giao trước khi gửi hàng."),
            ("Ngâm măng khô bao lâu thì nở?", "Ngâm nước vo gạo 7–8 tiếng, tiện nhất là ngâm qua đêm. Miếng dày thì ngâm lâu hơn, tới một ngày, và thay nước 2–3 lần."),
            ("Luộc măng khô mấy lần thì nấu được?", "Luộc 2–3 lần, mỗi lần 15–20 phút, mở nắp nồi và thay nước mới. Măng mềm, nước luộc trong là nấu được."),
            ("Măng khô để được bao lâu?", "12 tháng kể từ ngày sản xuất nếu để nơi khô ráo. Mở túi rồi thì buộc kín miệng để măng không bị ẩm."),
            ("Măng khô có dùng chất bảo quản không?", "Không. Măng của nông trại được luộc chín rồi phơi khô dưới nắng, không dùng chất bảo quản."),
            ("Tre Tứ Quý là giống tre gì?", 'Là giống tre đặc ruột, cho măng quanh năm. Bà con xem <a href="kien-thuc/cach-phan-biet-tre-tu-quy.html">cách phân biệt tre Tứ Quý</a>, hoặc mua <a href="san-pham.html">cây giống tre Tứ Quý</a> về trồng lấy măng.'),
            ("Nông trại có giao đi xa không?", "Có, nông trại giao khắp cả nước. Bà con để lại địa chỉ, nông trại gọi lại báo phí và ngày giao."),
        ]),
    },
}
