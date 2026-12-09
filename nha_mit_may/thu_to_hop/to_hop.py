"""Thử nguyên lý TỔ HỢP THÀNH TỐ: code tự ghép chuyện (không AI), xem có ra chuyện không.
Thành tố là chất liệu, không phải tình huống. Chuyện chỉ thành khi code ghép theo khung + luật hợp nhau."""
import random, sys

# ---- NƠI (tag dùng để ghép hợp lý) ----
NOI = {
    "chợ sáng": {"dong", "sang"}, "công viên bờ hồ": {"ngoai", "sang", "chieu"}, "bến xe buýt": {"dong", "ngoai"},
    "cổng trường tiểu học": {"tre_con", "chieu"}, "sân bệnh viện": {"dong", "ngoai"}, "công trường xây dựng": {"ngoai", "nguy_hiem"},
    "con hẻm nhỏ": {"vang", "toi"}, "quán phở đầu ngõ": {"dong", "sang"}, "ga tàu": {"dong", "toi"},
    "bãi đất trống ven sông": {"vang", "ngoai", "nguy_hiem"}, "tiệm sửa xe": {"ngoai"}, "chung cư cũ": {"vang", "toi"},
}
# ---- NGƯỜI: kiểu người + nỗi khó + dấu hiệu chó cảm được + nơi hợp + phẩm chất hợp ----
NGUOI = [  # go: các bước Mít gỡ ĐÚNG nỗi khó, theo thứ tự (phat_hien → hanh_dong → kien_tri); pc: phẩm chất lộ ra
    {"ai": "bà cụ bán rau", "kho": "lẫn trí, quên đường về", "dau_hieu": "bà đi vòng lại một chỗ, mùi hoang mang", "noi": {"dong", "vang"}, "pc": "nhớ đường",
     "go": ["đi sát bên bà", "lần theo mùi rau héo dính gấu quần bà về phía con ngõ bà hay đi", "đi trước rồi quay lại chờ mỗi khi bà dừng"], "hl": "tưởng Mít định giật túi rau của bà"},
    {"ai": "cậu bé lớp ba", "kho": "bị đám bạn chặn đường bắt nạt, giấu không nói", "dau_hieu": "mùi sợ, vai co, cặp sách rách", "noi": {"tre_con", "vang"}, "pc": "bảo vệ kẻ yếu",
     "go": ["đi theo cậu bé từ cổng trường", "đứng chắn giữa cậu bé và đám bạn, sủa trầm", "ở lại cạnh cậu bé tới khi người lớn tới"], "hl": "tưởng Mít là chó dữ định cắn trẻ con"},
    {"ai": "chú xe ôm", "kho": "đánh rơi ví có tiền đóng viện phí cho vợ", "dau_hieu": "chú lục túi liên tục, giọng run", "noi": {"dong", "ngoai"}, "pc": "nhớ việc vừa thấy",
     "go": ["chạy về đúng gốc cây nơi lúc nãy thấy chiếc ví rơi", "ngậm ví chạy lại", "đặt ví dưới chân chú, không chịu nhả cho ai khác"], "hl": "tưởng Mít trộm ví của chú"},
    {"ai": "cô y tá ca đêm", "kho": "kiệt sức, muốn bỏ nghề", "dau_hieu": "cô ngồi bất động, mắt ướt", "noi": {"dong", "toi"}, "pc": "an ủi người buồn",
     "go": ["lại gần, nằm sát chân cô", "tựa đầu vào đầu gối cô", "ở yên đó dù bị xua"], "hl": "tưởng Mít là chó ghẻ, quát đuổi khỏi cô"},
    {"ai": "anh thợ xây trẻ", "kho": "bị thương ở chân nhưng giấu vì sợ mất việc, vẫn định trèo giàn giáo", "dau_hieu": "mùi máu lẫn mồ hôi, bước tập tễnh", "noi": {"nguy_hiem", "ngoai"}, "pc": "cảnh giác nguy hiểm",
     "go": ["ngửi chỗ ống quần thấm máu", "chặn chân thang giàn giáo không cho anh trèo", "sủa gọi người tới"], "hl": "tưởng Mít là chó hoang vào phá công trường"},
    {"ai": "cô gái sợ chó", "kho": "từng bị chó cắn hồi nhỏ, nay ngày nào cũng phải đi qua lối có chó", "dau_hieu": "cô nín thở, lùi lại, tim đập mạnh", "noi": {"ngoai", "vang", "dong"}, "pc": "kiên nhẫn",
     "go": ["dừng lại, nằm xuống từ xa", "mỗi ngày nằm gần hơn một chút, không lại gần cô", "để cô tự đi qua"], "hl": "tưởng Mít rình cắn người"},
    {"ai": "ông cụ khiếm thị", "kho": "lạc mất người dắt giữa đám đông", "dau_hieu": "gậy gõ loạn nhịp, ông gọi tên ai đó", "noi": {"dong"}, "pc": "dẫn đường",
     "go": ["lần theo mùi của người dắt còn trên tay áo ông", "kéo nhẹ gấu áo ông về một hướng", "sủa khi thấy người dắt"], "hl": "tưởng Mít định làm ông cụ ngã"},
    {"ai": "bác bán bánh mì", "kho": "ế hàng mấy hôm, nhà sắp hết gạo", "dau_hieu": "mùi bánh nguội, bác thở dài", "noi": {"sang", "dong"}, "pc": "vui sống",
     "go": ["ngồi cạnh xe bánh vẫy đuôi với người qua đường", "lăn ra làm trò khiến trẻ con kéo bố mẹ lại", "ở lại tới khi xe bánh vãn"], "hl": "tưởng Mít là chó hoang chực ăn vụng bánh"},
    {"ai": "đứa bé đi lạc", "kho": "lạc mẹ", "dau_hieu": "bé khóc nấc, chạy lung tung", "noi": {"dong", "ngoai"}, "pc": "bảo vệ kẻ yếu",
     "go": ["chạy theo, đứng chắn trước bé ở mép đường", "ngồi xuống cạnh bé cho bé ôm", "sủa dồn khi ngửi thấy người có mùi giống bé"], "hl": "tưởng Mít định tha mất đứa bé"},
    {"ai": "ông bảo vệ già", "kho": "cô đơn, con cái ở xa không gọi", "dau_hieu": "ông nói một mình, cầm ảnh cũ", "noi": {"toi", "vang"}, "pc": "gắn bó",
     "go": ["ghé lại chòi gác", "nằm dưới chân ông nghe ông kể", "đêm sau lại quay về đúng giờ"], "hl": "tưởng Mít là chó hoang đến xin ăn"},
    {"ai": "nhóm trẻ chơi gần nước", "kho": "không thấy bờ đất đang sạt", "dau_hieu": "tiếng đất lở nhỏ, mùi bùn mới", "noi": {"nguy_hiem"}, "pc": "dũng cảm",
     "go": ["sủa không ngừng về phía bờ", "lao vào giữa bọn trẻ và mép nước", "kéo áo đứa gần mép nhất lùi lại"], "hl": "tưởng Mít là chó dại lao vào cắn"},
]
# ---- PHẨM CHẤT CHÓ → hành vi chó thật (từ kho hiểu chó) ----
PC = {
    "dan_duong": ("nhớ đường", ["lần theo mùi quen", "đi trước rồi quay lại chờ", "kéo gấu áo về một hướng"]),
    "kien_nhan": ("kiên nhẫn chờ đợi", ["nằm chờ cả buổi không rời", "ngồi yên cho người quen dần", "đi theo từ xa"]),
    "bao_ve": ("bảo vệ kẻ yếu", ["đứng chắn trước người yếu", "sủa trầm cảnh cáo", "không rời người đang sợ"]),
    "an_ui": ("an ủi người buồn", ["tựa đầu vào chân", "liếm tay", "nằm sát bên im lặng"]),
    "nho_viec": ("nhớ việc vừa thấy", ["chạy về đúng chỗ đã thấy", "cào vào chỗ có đồ rơi", "ngậm đồ mang lại"]),
    "trung_thuc": ("không tham", ["ngậm đồ mang trả", "đặt món đồ dưới chân chủ nó"]),
    "vui_song": ("vui sống", ["vẫy đuôi mời chơi", "mang que đến thả", "lăn ra phơi bụng"]),
    "canh_giac": ("cảnh giác nguy hiểm", ["sủa không ngừng về một hướng", "chặn lối không cho đi", "kéo người lùi lại"]),
    "tha_thu": ("không để bụng", ["quay lại dù bị xua", "từ từ lại gần, nằm xuống"]),
    "chia_se": ("biết chia sẻ", ["mang miếng ăn của mình đến", "dẫn khách lạ tới"]),
    "trung_thanh": ("gắn bó", ["chờ người về", "không chịu đi khi người còn buồn"]),
    "dung_cam": ("dũng cảm", ["lao xuống chỗ nguy hiểm", "sủa dù đang run"]),
}
HIEU_LAM = ["tưởng Mít là chó hoang dữ, cầm gậy xua", "tưởng Mít định cướp đồ ăn", "tưởng Mít mang bệnh, bảo nhau tránh xa",
            "tưởng Mít là chó trộm của ai, định bắt bán", "tưởng Mít quấy phá, quát đuổi"]
KET = ["người hiểu ra, ngồi xuống ôm Mít", "người không bao giờ biết Mít đã giúp, nhưng chuyện được cứu", "người hiểu ra quá muộn, Mít đã đi tiếp"]
GIO = {"sang": "Sáng sớm", "chieu": "Chiều", "toi": "Tối"}


def ghep(rd, da_dung):
    for _ in range(500):
        noi, tag = rd.choice(list(NOI.items()))
        hop = [n for n in NUOI_HOP(tag)]
        if not hop:
            continue
        ng = rd.choice(hop)
        key = (noi, ng["ai"])
        if key in da_dung:  # code chống lặp, không cần AI chấm
            continue
        da_dung.add(key)
        gio = next((GIO[t] for t in ("sang", "chieu", "toi") if t in tag), "Giữa ngày")
        g = ng["go"]
        return {"noi": noi, "nguoi": ng["ai"], "pham_chat": ng["pc"], "chuyen": [
            f"{gio}, Mít lạc tới {noi}.",
            f"Ở đó có {ng['ai']} — {ng['kho']}.",
            f"Người qua lại không ai để ý. Mít thì cảm được: {ng['dau_hieu']}.",
            f"Mít {g[0]}, rồi {g[1]}.",
            f"Người xung quanh {ng['hl']}.",
            f"Mít vẫn không bỏ đi — {g[2]}.",
            f"Cuối cùng {rd.choice(KET)}.",
        ]}
    return None


def NUOI_HOP(tag):
    return [n for n in NGUOI if n["noi"] & tag]


if __name__ == "__main__":
    rd = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 7); da = set()
    so_to_hop = sum(len(NUOI_HOP(t)) for t in NOI.values())
    print(f"Số tổ hợp hợp lệ (nơi × người): {so_to_hop}; × {len(HIEU_LAM)} hiểu lầm × {len(KET)} kết = {so_to_hop * len(HIEU_LAM) * len(KET)}\n")
    for i in range(1, int(sys.argv[2]) + 1 if len(sys.argv) > 2 else 9):
        c = ghep(rd, da)
        print(f"--- Chuyện {i}: {c['nguoi']} @ {c['noi']} · phẩm chất: {c['pham_chat']}")
        print(" ".join(c["chuyen"]), "\n")
