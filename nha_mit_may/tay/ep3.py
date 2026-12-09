import sys; sys.path.insert(0, __import__("os").path.dirname(__file__)); from chibi import *
anh = [
 {"ten": "mit_sua", "size": "1536x1024", "background": "transparent", "tu": "mit", "prompt": SAME + "Now BARKING urgently: front paws planted, mouth wide open barking, small bark lines and an exclamation mark near his mouth, ears forward, tail stiff. " + FULL + NVD},
 {"ten": "bo_dt", "size": "1024x1536", "background": "transparent", "tu": "bo", "prompt": SAME + "Now CONFUSED: holding his smartphone at arm's length and staring at it, one eyebrow raised, glasses slipping, question marks floating above his head. " + FULL + NVD},
 {"ten": "bac_tu_diu", "size": "1024x1536", "background": "transparent", "tu": "bac_tu", "prompt": SAME + "Now SOFTENED: the broom lowered and resting on the floor, looking down sideways a little embarrassed, a faint blush, lips pressed in a reluctant small frown, no anger mark. " + FULL + NVD},
 {"ten": "c_bao_ve_c", "size": "1536x1024", "background": "opaque", "tu": ["bac_tu_met"], "prompt": "Single full-frame illustration in the SAME chibi art style and the SAME old man as the reference: a quiet apartment corridor at night; BÁC TƯ sits leaning against his front door, pale and tired; a kind chibi security guard in a light-blue uniform and cap kneels beside him holding a glass of water to his lips; a door number 1203. Calm, caring, not frightening. No text."}]
loi = {"l01": L("ke", "Thang máy vẫn đi xuống. Lần đầu tiên trong tám năm, Mít sủa không ngừng."),
 "l02": L("bo", "Mít! Im nào!"),
 "l03": L("vong", "Mình không điều khiển được thang máy. Nhưng điện thoại của bố cậu thì được.", long=True),
 "l04": L("la", "A lô, bảo vệ à? Có người ngã ở tầng mười hai!"),
 "l05": L("bo", "Ơ… ai gọi bằng máy tôi thế này?"),
 "l06": L("ke", "Bảo vệ đến kịp. Bác Tư bị tụt đường huyết. Một cốc nước đường, bác tỉnh lại."),
 "l07": L("ke", "Sáng hôm sau, cả tòa nhà bảo ông Tư số đỏ."),
 "l08": L("bac_tu", "Hừm…"),
 "l09": L("ke", "Lần này, bác không giơ chổi lên."),
 "l10": L("vong", "Mít ơi… giọng đàn ông hôm qua tự bật ra. Mình nghĩ… đó là giọng chủ cũ của mình.", long=True)}
canh = [
 {"kieu": "nv", "nen": "thang_c", "loi": ["l01", "l02", "l03", "l04", "l05"], "nv": [nv("bo", 650, 640, [("l02", "giat_minh", 0.05)], doi={"l02": "hoang", "l04": "dt", "l05": "dt"}), nv("mit", 1300, 330, [("l01", "nhay", 0.3)], bieu="sua", doi={"l03": "lo", "l05": "thuong"})], "hieu_ung": []},
 tranh("c_bao_ve_c", ["l06"], [1.1, 1, 0, 0, 0.2, 0]),
 {"kieu": "nv", "nen": "sanh_c", "loi": ["l07", "l08", "l09"], "nv": [nv("bac_tu", 650, 620, [("l08", "lac_dau", 0.2)], bieu="diu"), nv("mit", 1300, 330, [("l09", "nhay", 0.3)], doi={"l09": "vui"})], "hieu_ung": []},
 tranh("c_dem_c", ["l10"], [1, 1.12, 0.2, -0.2, 0, 0])]
dong_goi("MIT-003C", "Cuộc gọi lạ", loi, canh, anh)
