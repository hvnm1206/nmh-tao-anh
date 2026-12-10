"""Thử sáng tác ngụ ngôn. Không đụng dây chuyền làm phim.
Cách làm: người viết KHÔNG thấy khái niệm, chỉ thấy hạt nhân; giám khảo 1 chấm MÙ (không biết hạt nhân) để bắt truyện "bài giảng";
giám khảo 2 đối chiếu bài học đọc ra với hạt nhân VÀ với các khái niệm dễ nhầm.
Hạt nhân lấy từ thu_sang_tac/hat_nhan.json (sinh bằng tao_hat_nhan.mts). Đề chưa được anh Hải duyệt thì KHÔNG chạy.
Biến môi trường: DE="cua_so_vo,pygmalion,chi_phi_chim"; TRAN (USD, tối đa 0.30); GIA_LAP=1 để chạy thử bằng dữ liệu giả, không gọi OpenAI.
Đầu ra: thu_sang_tac/ket_qua.json và ket_qua.md (chạy giả thì ghi vào /tmp)."""
import json, os, sys, time, random, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).parent
MO_HINH = os.environ.get("MO_HINH", "gpt-6.2-sol")
GIA_VAO, GIA_RA = 2.0, 10.0  # USD / 1 triệu token: giá Standard chính thức OpenAI cho gpt-6.2-sol (kiểm 10/12). Bản cũ ghi nhầm 5/30.
TRAN_TOI_DA = 0.30  # muốn chạy trần cao hơn phải sửa mã, tức là phải hỏi anh trước
TRAN = float(os.environ.get("TRAN") or "0.30")
GIA_LAP = os.environ.get("GIA_LAP") == "1"
RA = Path("/tmp/thu_sang_tac_gia_lap") if GIA_LAP else ROOT
chi = 0.0

if TRAN > TRAN_TOI_DA:
    raise SystemExit(f"Dừng: TRAN {TRAN} vượt mức tối đa {TRAN_TOI_DA} USD")
BANG = {d["kn"]: d for d in json.loads((ROOT / "hat_nhan.json").read_text())["bang"]}
ds_de = [x.strip() for x in os.environ.get("DE", "cua_so_vo,pygmalion,chi_phi_chim").split(",") if x.strip()]
thieu = [x for x in ds_de if x not in BANG]
chua_duyet = [x for x in ds_de if x in BANG and not BANG[x]["duyet"]]
if thieu or chua_duyet:
    raise SystemExit(f"Dừng, chưa gọi OpenAI: không có hạt nhân {thieu}; hạt nhân chưa được anh duyệt {chua_duyet}")
DE = [BANG[x] for x in ds_de]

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

KHOP = """Cho một HẠT NHÂN ý nghĩa, danh sách Ý DỄ NHẦM, và các câu "bài học" mà một biên tập viên rút ra từ từng truyện (họ không biết hạt nhân).
Với từng truyện, chấm khop: true chỉ khi bài học họ rút ra nói đúng CƠ CHẾ của hạt nhân (cùng nguyên nhân dẫn tới cùng hệ quả), không chỉ cùng chủ đề chung chung,
VÀ bài học đó không được mô tả đúng hơn bởi một ý dễ nhầm. Nếu bài học gần một ý dễ nhầm hơn hạt nhân thì khop=false và ghi rõ ý đó.
Kèm ly_do một câu.
Trả JSON: {"khop":[{"khop":true,"ly_do":""}]}"""


class HetTien(Exception):
    pass


def gia_lap(he_thong, nguoi_dung):
    """Trả lời giả đúng khuôn JSON thật, kèm số token cỡ lần chạy thật 10/12 (~0,09 USD/vòng)."""
    if he_thong is VIET:
        tra = {"truyen": [{"ten": f"Truyện giả {i}", "noi_dung": "Con cò ... (giả)", "cu_dao": "giả"} for i in range(3)]}
        u = (900, 2000)
    elif he_thong is CHAM:
        tra = {"cham": [{"bai_hoc": "giả", "lo_bai_giang": False, "co_cu_dao": True, "co_thuat_ngu": False, "loai_vat": True,
                         "muon_ke_lai": random.choice([6, 8]), "nhan_xet": "giả"} for _ in range(3)]}
        u = (1200, 600)
    else:
        assert "Ý DỄ NHẦM" in nguoi_dung, "giám khảo 2 phải nhận danh sách ý dễ nhầm"
        tra = {"khop": [{"khop": random.random() < 0.5, "ly_do": "giả"} for _ in range(3)]}
        u = (700, 200)
    return tra, {"prompt_tokens": u[0], "completion_tokens": u[1]}


def goi(he_thong, nguoi_dung):
    global chi
    if chi >= TRAN:
        raise HetTien(f"Dừng: chạm trần {TRAN} USD")
    if GIA_LAP:
        tra, u = gia_lap(he_thong, nguoi_dung)
        chi += u["prompt_tokens"] / 1e6 * GIA_VAO + u["completion_tokens"] / 1e6 * GIA_RA
        return tra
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
                raise HetTien(f"Dừng trước đề {de['kn']}: thêm một vòng sẽ vượt trần {TRAN} USD")
            truoc = chi
            nd = f"HẠT NHÂN: {de['hat_nhan']}" + (f"\n\nBản trước bị chê:\n{gop_y}\nViết 3 truyện mới, tránh đúng các lỗi đó." if gop_y else "")
            ds = goi(VIET, nd)["truyen"][:3]
            cham = goi(CHAM, "\n\n".join(f"TRUYỆN {i+1}: {t['ten']}\n{t['noi_dung']}" for i, t in enumerate(ds)))["cham"]
            khop = goi(KHOP, f"HẠT NHÂN: {de['hat_nhan']}\n\nÝ DỄ NHẦM:\n" + "\n".join(f"- {t}" for t in de["tranh_nham"]) + "\n\n" + "\n".join(f"Truyện {i+1}: {c['bai_hoc']}" for i, c in enumerate(cham)))["khop"]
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

RA.mkdir(parents=True, exist_ok=True)
(RA / "ket_qua.json").write_text(json.dumps({"mo_hinh": MO_HINH, "chi_phi_usd": round(chi, 4), "ket": ket}, ensure_ascii=False, indent=1))
md = [f"# Thử sáng tác ngụ ngôn — {MO_HINH} — chi phí {chi:.3f} USD {ghi_chu}\n"]
for k in ket:
    dat_ = [b for b in k["tat_ca"] if b["dat"]]
    md.append(f"## {k['ten_kn']} — {len(dat_)} truyện ĐẠT / {len(k['tat_ca'])} ({k['so_vong']} vòng)\n\n> Hạt nhân: {k['hat_nhan']}\n")
    for t in (dat_ or [k["chon"]]):
        md.append(f"### {'ĐẠT' if t['dat'] else 'CHƯA ĐẠT (truyện khá nhất)'}: {t['ten']}\n\n{t['noi_dung']}\n\n"
                  f"- Giám khảo mù đọc ra: {t['cham']['bai_hoc']}\n- Khớp hạt nhân: {t['khop']['khop']} — {t['khop']['ly_do']}\n"
                  f"- Loài vật: {t['cham'].get('loai_vat')} · Bài giảng: {t['cham']['lo_bai_giang']} · Cú đảo: {t['cham']['co_cu_dao']} · Muốn kể lại: {t['cham']['muon_ke_lai']}/10\n- Nhận xét: {t['cham']['nhan_xet']}\n")
(RA / "ket_qua.md").write_text("\n".join(md))
print(f"Xong. Chi phí {chi:.4f} USD")
