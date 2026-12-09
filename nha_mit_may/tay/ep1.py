import sys; sys.path.insert(0, __import__("os").path.dirname(__file__)); from chibi import *
anh = [
 {"ten": "me", "size": "1024x1536", "background": "transparent", "tu": "bo", "prompt": "Use the reference ONLY for art style. Draw a DIFFERENT character, a chibi HUMAN: MẸ, a cheerful Vietnamese mum about 50, shoulder-length wavy dark hair, sunglasses pushed up on her head, loose flowery blouse, linen trousers, small travel crossbody bag. Warm happy smile, holding a thin blue-green dog collar in one hand. " + FULL + NVD},
 {"ten": "me_lo", "size": "1024x1536", "background": "transparent", "tu": "me", "prompt": SAME + "Now SHOCKED and WORRIED: reading a small paper notice held in both trembling hands, eyes wide, mouth open, cold sweat drops, a shocked comic mark above her head. " + FULL + NVD},
 {"ten": "phong_khach_c", "size": "1536x1024", "background": "opaque", "quality": "low", "tu": "sanh_c", "prompt": "Use the reference ONLY for art style. EMPTY background plate, absolutely NO people and NO animals: the living room of a Hanoi apartment in simple flat chibi-cartoon style: grey sofa, low wooden coffee table, TV shelf, balcony glass door with apartment towers outside, potted plants, a guitar on the wall, late afternoon light. The lower-middle is open floor. Eye-level, wide shot."},
 {"ten": "c_dem_c", "size": "1536x1024", "background": "opaque", "tu": ["mit", "phong_khach_c"], "prompt": "Single full-frame illustration in the SAME chibi art style, the SAME dog and the SAME living room as the references, now at NIGHT lit by soft blue moonlight: MÍT lies in a round dog bed on the floor, wide awake, ears up, eyes big and curious; the small round stone on his blue-green collar glows soft green with a few tiny sparkles. Closed bedroom doors in the background. No people. No text."},
 {"ten": "c_vong_do_c", "size": "1536x1024", "background": "opaque", "tu": ["mit"], "prompt": "Single full-frame close-up illustration in the SAME chibi art style and the SAME dog as the reference, at night: MÍT's face and chest, eyes huge and surprised, ears straight up; the small round stone on his blue-green collar glows BRIGHT RED with dramatic red light rays and sparkles on his white chest fur. Dark moonlit background. No people. No text."}]
loi = {"l01": L("me", "Từ mùng một Tết… cấm nuôi chó trong tòa nhà?!", rung=True),
 "l02": L("mit", "Khịt… Tay mẹ đang toát mồ hôi lạnh. Có chuyện rồi.", long=True),
 "l03": L("ke", "Chiều đó, mẹ ghé hiệu đồ cũ, mua cho Mít một chiếc vòng cổ. Ba mươi nghìn."),
 "l04": L("me", "Đeo cho đẹp. Biết đâu người ta thương."),
 "l05": L("vong", "Đang khởi động… Xin chào. Mình là ai nhỉ?", long=True),
 "l06": L("mit", "Ơ… giọng nói này không có mùi!", long=True),
 "l07": L("vong", "Cậu đang lo. Tim cậu đập nhanh lắm.", long=True),
 "l08": L("mit", "Người ta muốn đuổi tớ khỏi nhà…", long=True),
 "l09": L("vong", "Vậy ta phải biết ai viết tờ giấy kia.", long=True),
 "l10": L("ke", "Và viên đá trên vòng cổ… lóe lên màu đỏ.")}
canh = [
 {"kieu": "nv", "nen": "thang_c", "loi": ["l01", "l02"], "nv": [nv("me", 700, 640, [("l01", "giat_minh", 0.05)], bieu="lo"), nv("mit", 1300, 330, [("l02", "buoc_toi", 0.2)], doi={"l02": "ngui"})], "hieu_ung": []},
 {"kieu": "nv", "nen": "phong_khach_c", "loi": ["l03", "l04"], "nv": [nv("me", 700, 640, [("l03", "vao_trai", 0.2)]), nv("mit", 1300, 330, [("l04", "nhay", 0.3)], doi={"l04": "vui"})], "hieu_ung": []},
 tranh("c_dem_c", ["l05", "l06", "l07", "l08", "l09"], [1, 1.12, -0.2, 0.2, 0, 0]),
 tranh("c_vong_do_c", ["l10"], [1, 1.18, 0, 0, 0, 0.1])]
dong_goi("MIT-001C", "Ba mươi nghìn", loi, canh, anh)
