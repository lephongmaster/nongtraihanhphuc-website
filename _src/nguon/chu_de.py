# -*- coding: utf-8 -*-
"""Nhận ra video nào hợp với web để hỏi Ngài có đưa lên không, và thuộc nhóm nào, chỉ từ tên video.

Không dựa vào phần mô tả: gần như mọi video trên kênh (cả video nuôi dê, bán vả) đều dán sẵn cùng một đoạn giới thiệu tre Tứ Quý.
Hashtag cũng chỉ là phụ, vì video rùa, ong, nấm vẫn gắn #tretuquy.

Một tên chỉ được nhận khi có đủ cả ba:
1. nói tới tre hoặc măng, và nói tới Tứ Quý (trong tên hoặc hashtag),
2. không có chữ nào của chuyện khác (KHAC): con vật, cây khác, đồ làm từ tre, món ăn...
3. có dấu hiệu của đúng một nhóm (NHOM). Hai nhóm cùng có dấu hiệu thì không đoán.
Đủ hai điều đầu mà chưa rõ nhóm thì vẫn hỏi, Ngài chọn nhóm. Không hợp thì không hỏi, trang quản lý kể ở "Video mới máy không hỏi" để Ngài đưa lên được khi máy hiểu nhầm.

Sửa ở đây thì chạy thu/thu-video.py: bài đó thử lại với hàng trăm tên video thật trong thu/ten-video.tsv."""
import re, unicodedata


def tu(*c):
    """Khớp trọn chữ, không khớp một phần của chữ khác."""
    return re.compile(r"(?<!\w)(?:" + "|".join(c) + r")(?!\w)")


def xa(n):
    """Cho phép chen tối đa n chữ ở giữa."""
    return r"(?:[^\s,]+ ){0,%d}?" % n


TRE = tu("tre", "măng", "trúc")
TU_QUY = tu("tứ quý")
GIONG = r"(?:cây |tre |bầu )*(?:giống|cây con)"
# "cây giống" không kèm chữ tre vẫn là tre, miễn là ngay sau đó không phải tên một cây khác ("cây giống sa kê")
CAY_GIONG = re.compile(r"(?<!\w)(?:cây|tre|bầu) giống(?=\s*(?:$|[^\w\s]|(?:đi|cho|về|tới|đến|ở|tại|lên|xuống|ra|vào|qua|sang|của|này|để|khi|và|được|có|bị|mà|từ|đã|sẽ|đang|không|là|đực|đạt|chất lượng|chuẩn|tốt|khỏe|xấu|kém|yếu|rẻ|giá|mất|làm|khiến|nào|thế|như|hay|trước|sau)(?!\w)))")

KHAC = tu(
    # con vật
    r"rùa|ong|gấu trúc|dúi|vịt|heo|lợn|dê|thỏ|gà|ốc|cá(?! nhân)|bò|trâu|rắn|rết|chó|mèo|chim|lươn|ếch|cua|tôm|ba ba|cừu|ngựa|nhím|hươu|nai|dế|yến|bồ câu|cút|khỉ|voi|bọ cạp|cóc|chăn nuôi",
    r"nấm(?! bệnh)|nuôi(?! (?:cây|măng|tre|gốc|bụi|đất|dưỡng))",
    # cây khác
    r"măng (?:cụt|tây|le|rừng|đen)|vả|chuối|nhãn|nho|chanh|đu đủ|bằng lăng|sầu riêng|mít|xoài|bưởi|dừa|cam|quýt|cà phê|ổi|mận|na|bơ|táo|thanh long|chôm chôm|phấn hoa|bắp|ngô|lúa|mì|sâm|ca cao|keo|tràm",
    r"cây ăn (?:trái|quả)|trái cây|(?:cây|hồ|vườn) tiêu|cao su|rau|gừng|nghệ|sả|mía|mướp|dưa|bầu bí|cà chua|trà|(?<!ngày )(?<!sáng )(?<!chiều )(?<!tối )mai|hoa (?:lan|hồng|kiểng|cúc)",
    # đồ làm từ tre, trang trí, xây dựng
    r"trang trí|hang đá|cổng chào|linh vật|bonsai|kiểng|cây cảnh|làm cảnh|tre cảnh|ấm trà|chén|đĩa|đũa|sáo|diều|rổ|giỏ|mành|phên|chòi|nhà (?:bằng )?tre|nhà sàn|ngôi nhà|đồ dùng|đồ gỗ|công trình|xây dựng",
    r"điêu khắc|khắc(?! phục| nghiệt)|chế tác|nghệ nhân|nghệ thuật|thủ công|mỹ nghệ|tác phẩm|mây tre|đan|nan tre|ống tre|vỏ (?:cây )?tre|than tre|giàn|(?:bằng|từ) (?:cây |gốc |thân )?tre(?! giống)",
    # ăn uống, sức khỏe
    r"món|nấu|xào|kho|luộc|hầm|ngâm|(?<!xen )(?<!thâm )canh măng|lẩu|bún|miến|ớt|đắng|giòn|ẩm thực|ăn chay|người ăn|ngộ độc|độc tố|rượu|sức khỏe|măng khô|măng chua|sấy|(?:một|1) nắng",
    # chuyện khác
    r"giáng sinh|noel|du lịch|cắm trại|nghỉ dưỡng|phong thủy|tài lộc|tâm linh|ma|phim|giấc mơ|trộm|măng tặc|lừa đảo|thế giới|nhà máy|công nghiệp|rừng|biểu tượng")

DAT = "bạc màu|cằn|đỏ|đen|sỏi|đá|sét|cát|phèn|mặn|nhiễm|dốc|đồi|núi|ruộng|rẫy|thịt|thấp|trũng|úng|ngập|san lấp|sói mòn|xói mòn|sạt lở|khô|xấu|pha|sình|bazan|ven"
CHO = r"(?:(?!măng |kg |ký |tấn |hộp |túi )[^\s,]+ ){0,4}?(?:giống|cây)"      # chở cây giống, không phải chở măng, chở tre đi bán

# nhóm: (dấu hiệu rõ, dấu hiệu phụ). Dấu hiệu phụ chỉ tính khi cả câu không có dấu hiệu rõ nào
NHOM = {
    "delivery": (tu(r"(?<!chuyển )(?<!bàn )giao (?!lưu |mùa |thông |dịch |thừa )" + CHO, r"giao hàng|đơn hàng", r"(?:gửi|chở|vận chuyển|đóng gói|ship) " + CHO, r"(?<!cách )lấy " + GIONG, rf"{GIONG} {xa(8)}(?:giao|gửi|chở|ship) (?:đi|đến|tới|về|cho|ra|vào|sang|qua)",
                    r"(?:đi|sang|qua) (?:úc|mỹ(?! (?:tho|xuyên|tú|đức|phước|lộc|hào|hạnh|an))|nhật|hàn quốc|canada|đài loan|châu âu|nước ngoài)", r"thông quan|kiểm dịch|hải quan"), None),
    "visit": (tu(rf"(?:thăm|tham quan) {xa(3)}(?:vườn|mô hình)", r"ghé (?:thăm )?vườn"), None),
    "chon-giong": (tu(rf"(?:phân biệt|nhận biết|so sánh|sự khác biệt) {xa(4)}(?:giống|tre(?! mẹ)|măng tre)", rf"(?:lựa chọn|chọn)(?: mua| đúng| nhầm| loại)* {GIONG}", rf"nhầm {GIONG}",
                      r"giống (?:cây |tre )*đực|tre giống đực", rf"đặc điểm {xa(8)}(?:tre|măng|giống)", r"(?:tại|vì) sao cây giống", r"tre [\w ]*khác (?:gì )?(?:với )?tre"), None),
    "dat-giong": (tu(rf"(?:đặt|mua(?! nhầm)|giá(?! trị| thể)) {xa(1)}{GIONG}", rf"ươm {xa(2)}(?:giống|tre)", rf"báo giá {xa(3)}{GIONG}", rf"{GIONG} {xa(8)}(?:giá bao nhiêu|(?:đặt |tìm )?mua ở đâu)"), None),
    "ky-thuat-trong": (tu(rf"(?:cách|kỹ thuật|kỷ thuật|quy trình|hướng dẫn|kinh nghiệm) {xa(2)}trồng(?! xen)", rf"(?:sai lầm|lưu ý|bí quyết|cần biết) {xa(4)}khi trồng", rf"điều kiện {xa(4)}trồng", r"đào hố|khoảng cách|mật độ|cách ranh|xen canh|trồng xen|cải tạo đất|đất nào|loại đất",
                          rf"trồng {xa(5)}(?:tháng mấy|sâu|cạn|thưa|dày|ngập nước)", rf"(?:thời điểm|tháng|mùa) nào {xa(4)}trồng", rf"trồng {xa(6)}(?:thời điểm|tháng|mùa|vùng) nào",
                          rf"trồng {xa(6)}(?:trên|ở|dưới) {xa(3)}(?:đất|đồi|ruộng|điện)", rf"đất (?:[\w,]+ ){{0,3}}?(?:{DAT})(?!\w)[\w ,]*? trồng"), None),
    "cham-soc": (tu(rf"công chăm|bón (?:phân|lót|thúc)|phân bón|tưới|tỉa|làm cỏ|sạch cỏ|cỏ (?:gốc|dại)|diệt cỏ|cây (?:tre )?mẹ|tre mẹ|thay lứa|chừa (?:cây|gốc|măng)|chậm lớn|(?:nhiều|mọc) chồi|(?:không|ít) (?:có |ra )?măng",
                    r"sâu (?:bệnh|đục)|nấm bệnh|rầy|rệp|(?:nghịch|trái) (?:mùa|vụ)|mùa nghịch|dọn vườn|khắc phục|(?:hồi phục|phục hồi|cứu) (?:lại )?(?:cây|tre|vườn|bụi|gốc)",
                    rf"(?:cách|làm sao|làm gì|làm thế nào|bí quyết) {xa(6)}(?:ra|cho|lên) (?:nhiều )?măng", rf"măng (?:{xa(4)}(?:quá|ra|lên|mọc|bị|toàn|càng) {xa(1)})?nhỏ"),
                 tu("chăm sóc")),
    "thu-hoach": (tu(rf"(?:cách|đi|sau khi|kỹ thuật) thu hoạch|(?:cắt|xắn|sắn|tiển|bứng|hái|lột|bẻ|sơ chế) (?:gốc )?măng", rf"(?:khi nào|bao lâu) {xa(4)}(?:lên|có|ra|cho|lấy) (?:được )?măng"), re.compile(r"^\W*thu hoạch(?!\w)")),
    "harvest": (tu(rf"kỷ lục|bao nhiêu (?:kg|ký|kí|ki)|măng {xa(8)}to (?:cỡ nào|nhất)|năng suất măng|sản lượng măng"),
                tu(rf"\d+ (?:tháng|ngày|năm) {xa(3)}(?:có|ra|cho|lên) (?:ra )?măng", r"mới trồng (?:hơn )?\d+(?: ?- ?\d+)? tháng", r"^\W*(?:[^\s,]+ ){0,2}tốc độ (?:lên măng|phát triển)")),
}
CAU = re.compile(r"[|?!:…•]|\.{2,}|\. | [-–—] |–")
DIA_DANH = tu("bến tre", "đồng nai", "nghệ an", "nho quan", "đà nẵng", "mai châu", "mai sơn", "trà (?:vinh|ôn|cú|bồng|lĩnh)", "cao bằng", "cam (?:ranh|lâm|lộ)", "bắc ngô", "cà mau")


def sach(ten):
    """(chữ trong tên, hashtag). Địa danh trùng tên con vật, tên cây thì đổi đi cho khỏi hiểu nhầm."""
    t = re.sub(r"\s+", " ", unicodedata.normalize("NFC", ten).casefold()).replace("tứ quí", "tứ quý").replace("khoẻ", "khỏe").replace("thuỷ", "thủy")
    the = unicodedata.normalize("NFD", " ".join(re.findall(r"#[^\s#]+", t)))
    the = "".join(c for c in the if not unicodedata.combining(c)).replace("đ", "d")
    t = DIA_DANH.sub("tỉnh", re.sub(r"#[^\s#]*", " | ", t))
    t = tu("phân (?:bò|gà|dê|heo|lợn|trâu|vịt|thỏ|cá|dúi|chuồng)").sub("phân bón", t).replace("vất vả", "vất")
    return re.sub(r"\s+", " ", t).strip(), the


def dau_hieu(cau, muc):
    return {n: m[0] for n, d in NHOM.items() if d[muc] for m in [d[muc].search(cau)] if m}


def nhan(ten):
    """(mã nhóm, "") nếu nhận ra. Không thì (None, lý do); lý do bắt đầu bằng "chưa rõ" là video đúng chủ đề mà không chắc nhóm nào."""
    t, the = sach(ten)
    if not TRE.search(t) and not CAY_GIONG.search(t): return None, "không nói tới tre, măng"
    if not TU_QUY.search(t) and not re.search(r"tuquy|tuqui", the): return None, "không nói tới Tứ Quý"
    khac = KHAC.search(t)
    if khac: return None, f"nói chuyện khác: {khac[0]}"
    for cau in CAU.split(t):
        if not TRE.search(cau) and not CAY_GIONG.search(cau): continue
        co = dau_hieu(cau, 0) or dau_hieu(cau, 1)
        if len(co) == 1 or "delivery" in co and re.match(r"\W*(?:giao|gửi) ", cau): return ("delivery" if "delivery" in co else next(iter(co))), ""
        if co: return None, "chưa rõ nhóm: " + ", ".join(f"{n} ({x})" for n, x in co.items())
    return None, "chưa rõ nhóm"
