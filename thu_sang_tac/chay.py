"""Thử sáng tác ngụ ngôn (anh Hải duyệt 10/12, trần 0,20 USD). Không đụng dây chuyền làm phim.
Cách làm: người viết KHÔNG thấy khái niệm, chỉ thấy một cơ chế đời thường; giám khảo chấm MÙ (không biết cơ chế) để bắt truyện "bài giảng".
Đầu ra: thu_sang_tac/ket_qua.json và ket_qua.md."""
import json, os, sys, time, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).parent
MO_HINH = os.environ.get("MO_HINH", "gpt-6.2-sol")
GIA_VAO, GIA_RA = 5.0, 30.0  # USD / 1 triệu token, cùng bảng giá app đang tính
TRAN = 0.20
chi = 0.0

DE = [
    {"kn": "cua_so_vo", "ten_kn": "lý thuyết cửa sổ vỡ",
     "co_che": "Một chỗ hư nhỏ để đó không ai sửa; mọi người dần coi sự bỏ bê là bình thường, rồi cái hỏng lan ra cả."},
    {"kn": "pygmalion", "ten_kn": "hiệu ứng Pygmalion",
     "co_che": "Người ta tin ai đó sẽ giỏi hay sẽ kém; chính niềm tin ấy, qua cách đối xử hằng ngày, làm người đó trở nên đúng như vậy."},
    {"kn": "chi_phi_chim", "ten_kn": "bẫy chi phí chìm",
     "co_che": "Vì đã bỏ ra quá nhiều vào một việc, người ta không chịu dừng dù đã thấy rõ là sai; càng đổ thêm càng mất."},
]

VIET = """Bạn là người kể ngụ ngôn theo lối dân gian: Aesop, La Fontaine, truyện cổ Việt Nam, Trang Tử.
Bạn nhận một HẠT NHÂN đời thường. Hãy viết 3 truyện ngụ ngôn KHÁC NHAU hẳn về nhân vật và tình huống, cùng mang hạt nhân đó.
Mỗi truyện:
- 90–150 chữ tiếng Việt mộc mạc, câu ngắn, kể như người xưa kể.
- Nhân vật: ƯU TIÊN LOÀI VẬT (anh Hải 10/12). Ít nhất 2 trong 3 truyện chỉ có loài vật; nhân vật chính của cả 3 truyện phải là loài vật. Con vật sống đúng tập tính và môi trường tự nhiên của loài, không mặc đồ, không dùng đồ của người; cú đảo nên nảy ra từ chính tập tính loài (cách kiếm ăn, làm tổ, di cư, bầy đàn...). Không có công ty, tiền lương, văn phòng, máy móc hiện đại.
- Có nhân vật muốn một điều, gặp trở ngại hoặc xung đột, và có MỘT cú đảo trớ trêu người đọc không đoán trước.
- Kết rõ bằng một hành động hoặc một câu thoại ngắn. Truyện phải đứng được một mình như một truyện hay, kể cả khi người đọc không nghĩ tới bài học.
- CẤM: thuật ngữ quản trị, kinh doanh; câu đạo lý; nhân vật giảng giải bài học; kết kiểu "từ đó...", "bài học là...". Hạt nhân phải lộ ra qua việc xảy ra, không qua lời nói.
Trả JSON: {"truyen":[{"ten":"...","noi_dung":"...","cu_dao":"một câu: cú đảo nằm ở đâu"}]}"""

CHAM = """Bạn là biên tập viên khó tính của một tuyển tập ngụ ngôn. Bạn chưa biết người viết định nói gì.
Với từng truyện, hãy chấm thẳng thắn:
- bai_hoc: một câu, theo bạn truyện nói lên điều gì.
- lo_bai_giang: true nếu truyện đọc như bài giảng khoác áo truyện (mọi chi tiết chỉ để minh họa bài học, nhân vật nói ra bài học, kết bằng lời đạo lý, hoặc đoán được kết từ câu đầu).
- co_cu_dao: true nếu có cú đảo trớ trêu thật, bất ngờ mà hợp lý.
- co_thuat_ngu: true nếu có từ ngữ quản trị/kinh doanh/hiện đại lạc giọng ngụ ngôn.
- loai_vat: true nếu nhân vật chính là loài vật sống đúng tập tính tự nhiên.
- muon_ke_lai: điểm 1–10, bạn có muốn kể lại truyện này cho người khác không.
- nhan_xet: một-hai câu, điểm mạnh và điểm yếu cụ thể nhất.
Trả JSON: {"cham":[{"bai_hoc":"","lo_bai_giang":false,"co_cu_dao":true,"co_thuat_ngu":false,"loai_vat":true,"muon_ke_lai":7,"nhan_xet":""}]} theo đúng thứ tự truyện."""

KHOP = """Cho một hạt nhân ý nghĩa và các câu "bài học" mà một biên tập viên rút ra từ từng truyện (họ không biết hạt nhân).
Với từng truyện, chấm khop: true nếu bài học họ rút ra nói đúng hạt nhân (cùng cơ chế, không chỉ cùng chủ đề chung chung). Kèm ly_do một câu.
Trả JSON: {"khop":[{"khop":true,"ly_do":""}]}"""


class HetTien(Exception):
    pass


def goi(he_thong, nguoi_dung):
    global chi
    if chi >= TRAN:
        raise HetTien(f"Dừng: chạm trần {TRAN} USD")
    body = {"model": MO_HINH, "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": he_thong}, {"role": "user", "content": nguoi_dung}]}
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", json.dumps(body).encode(),
                                 {"Content-Type": "application/json", "Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]})
    for thu in range(4):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                d = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            loi = e.read().decode()[:300]
            print("OpenAI", e.code, loi, flush=True)
            if e.code != 429 or "insufficient_quota" in loi or thu == 3:
                raise SystemExit(f"Dừng: OpenAI {e.code}")
            time.sleep(20 * (thu + 1))
    u = d.get("usage", {})
    chi += u.get("prompt_tokens", 0) / 1e6 * GIA_VAO + u.get("completion_tokens", 0) / 1e6 * GIA_RA
    return json.loads(d["choices"][0]["message"]["content"])


def dat(c, k):
    return c.get("loai_vat", False) and (not c["lo_bai_giang"]) and c["co_cu_dao"] and (not c["co_thuat_ngu"]) and k["khop"] and c["muon_ke_lai"] >= 7


ket = []
mot_vong = 0.0  # chi phí thật đo được của một vòng (viết 3 truyện + chấm + khớp)
ghi_chu = ""
try:
    for so, de in enumerate(DE):
        gop_y = ""
        vong = []
        for lan in (1, 2):
            if mot_vong and chi + mot_vong > TRAN:  # không mở vòng mới nếu vòng đó sẽ vượt trần
                raise HetTien(f"Dừng trước đề {de['ten_kn']}: thêm một vòng sẽ vượt trần {TRAN} USD")
            truoc = chi
            nd = f"HẠT NHÂN: {de['co_che']}" + (f"\n\nBản trước bị chê:\n{gop_y}\nViết 3 truyện mới, tránh đúng các lỗi đó." if gop_y else "")
            ds = goi(VIET, nd)["truyen"][:3]
            cham = goi(CHAM, "\n\n".join(f"TRUYỆN {i+1}: {t['ten']}\n{t['noi_dung']}" for i, t in enumerate(ds)))["cham"]
            khop = goi(KHOP, f"HẠT NHÂN: {de['co_che']}\n\n" + "\n".join(f"Truyện {i+1}: {c['bai_hoc']}" for i, c in enumerate(cham)))["khop"]
            mot_vong = max(mot_vong, chi - truoc)
            ban = [{**t, "cham": c, "khop": k, "dat": dat(c, k)} for t, c, k in zip(ds, cham, khop)]
            vong.append(ban)
            print(de["kn"], "lần", lan, [b["dat"] for b in ban], f"{chi:.3f} USD", flush=True)
            con_lai = len(DE) - so - 1  # giữ đủ tiền cho mỗi đề sau một vòng, theo chi phí đo thật
            if any(b["dat"] for b in ban) or chi + mot_vong * (con_lai + 1) > TRAN:
                break
            gop_y = "\n".join(f"- {b['ten']}: {b['cham']['nhan_xet']} (bài học đọc ra: {b['cham']['bai_hoc']}; khớp: {b['khop']['ly_do']})" for b in ban)
        tat_ca = [b for v in vong for b in v]
        tot = max(tat_ca, key=lambda b: (b["dat"], b["cham"]["muon_ke_lai"]))
        ket.append({**de, "so_vong": len(vong), "chon": tot, "tat_ca": tat_ca})
except HetTien as e:
    ghi_chu = str(e)
    print(ghi_chu, flush=True)

(ROOT / "ket_qua.json").write_text(json.dumps({"mo_hinh": MO_HINH, "chi_phi_usd": round(chi, 4), "ket": ket}, ensure_ascii=False, indent=1))
md = [f"# Thử sáng tác ngụ ngôn — {MO_HINH} — chi phí {chi:.3f} USD {ghi_chu}\n"]
for k in ket:
    t = k["chon"]
    md.append(f"## {k['ten_kn']} — {'ĐẠT' if t['dat'] else 'CHƯA ĐẠT'} ({k['so_vong']} vòng)\n\n**{t['ten']}**\n\n{t['noi_dung']}\n\n"
              f"- Giám khảo mù đọc ra: {t['cham']['bai_hoc']}\n- Khớp hạt nhân: {t['khop']['khop']} — {t['khop']['ly_do']}\n"
              f"- Bài giảng: {t['cham']['lo_bai_giang']} · Cú đảo: {t['cham']['co_cu_dao']} · Muốn kể lại: {t['cham']['muon_ke_lai']}/10\n- Nhận xét: {t['cham']['nhan_xet']}\n")
(ROOT / "ket_qua.md").write_text("\n".join(md))
print(f"Xong. Chi phí {chi:.4f} USD")
