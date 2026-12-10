"""THÍ NGHIỆM 1 — kiểm khả thi máy sáng tác (yêu cầu NMH Fable Writer, mục XII). Anh Hải đồng ý 10/12/2026 10:26, trần đã báo 1,20 USD.
So sánh có đối chứng, cùng mô hình, cùng bộ chấm:
  A: viết thẳng từ hạt nhân.
  B: hạt nhân + thư viện gene văn học (mỗi truyện một gene khác nhau).
  C: hạt nhân + gene, viết 6 dàn ý ngắn, chọn 3 dàn ý tốt nhất rồi mới viết.
  CAP: cùng đề "chi phí chìm", cách B, viết ở cấp L0 và L4 để xem cấp quản lý có làm truyện khác thật không.
Mỗi ô viết 3 truyện. Đợt 1: chạy lượt đầu của CẢ 11 ô (bảo đảm đủ phép so sánh). Đợt 2: ô nào không có truyện đạt thì viết lại MỘT lần theo lời chê,
chỉ khi tiền còn lại đủ cho ô đó (ước theo chi phí đo thật của chính ô đó ở đợt 1). Một ô lỗi không làm sập cả lần chạy; kết quả luôn được ghi.
Đầu ra:
  ket_qua_tn1.json   : toàn bộ truyện, điểm, token từng lần gọi, thời gian.
  ket_qua_tn1.md     : báo cáo máy.
  doc_mu_tn1.md      : 11 truyện cho anh Hải đọc MÙ (không ghi cách viết, không ghi điểm máy).
  khoa_doc_mu_tn1.json: khóa giải mã (mã truyện -> ô, điểm máy). Anh chấm xong mới mở.
GIA_LAP=1: chạy bằng dữ liệu giả, không gọi OpenAI, ghi vào /tmp.
"""
import json, os, random, time, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).parent
MO_HINH = os.environ.get("MO_HINH", "gpt-6.2-sol")
GIA_VAO, GIA_RA = 2.0, 10.0  # USD / 1 triệu token: bảng giá Standard chính thức của OpenAI cho gpt-6.2-sol (kiểm 10/12/2026)
TRAN = float(os.environ.get("TRAN") or "1.00")
TRAN_TOI_DA = 1.20  # mức anh đã đồng ý 10/12 10:26
GIA_LAP = os.environ.get("GIA_LAP") == "1"
RA = Path("/tmp/tn1_gia_lap") if GIA_LAP else ROOT
if TRAN > TRAN_TOI_DA:
    raise SystemExit(f"Dừng: TRAN {TRAN} vượt mức anh đã đồng ý {TRAN_TOI_DA} USD")

BANG = {d["kn"]: d for d in json.loads((ROOT / "hat_nhan.json").read_text())["bang"]}
DE = ["cua_so_vo", "pygmalion", "chi_phi_chim"]
chua = [k for k in DE if not BANG[k]["duyet"]]
if chua:
    raise SystemExit(f"Dừng, chưa gọi OpenAI: hạt nhân chưa được anh duyệt {chua}")

# Ô thí nghiệm: (mã ô, đề, cách, cấp)
O = [(f"{c}-{k}", k, c, None) for k in DE for c in "ABC"] + [("CAP-L0", "chi_phi_chim", "B", "L0"), ("CAP-L4", "chi_phi_chim", "B", "L4")]

# Cấp quản lý chỉ đổi TẦM của tình huống, không nói gì về quản trị với người viết.
TAM = {
    "L0": "Tầm câu chuyện: chuyện của MỘT con vật với việc của chính nó; lựa chọn và hậu quả rơi vào chính nó.",
    "L4": "Tầm câu chuyện: chuyện của kẻ đứng đầu cả một bầy/đàn đông, quyết một việc lớn kéo dài nhiều mùa; lựa chọn của nó quyết sự sống còn lâu dài của cả bầy.",
}

GENE = """THƯ VIỆN GENE (cơ chế kể chuyện, KHÔNG phải cốt truyện để chép):
- Kẻ mạnh thua vì chủ quan với chính ưu thế của mình.
- Không đạt được thì tự lừa mình rằng mình chẳng cần.
- Đảo ngược vị thế: kẻ yếu bị coi thường lại quyết định kết cục.
- Trí khôn vượt qua giới hạn của thân thể.
- Kẻ khác lợi dụng điểm yếu trong lòng nhân vật.
- Ham cái chưa có nên mất cái đang có.
- Bắt chước kẻ khác vượt quá giới hạn của mình.
- Hai bên không chịu nhường nên cùng thất bại.
- Sức mạnh chỉ có khi liên kết.
- Điều nhân vật tưởng là chỗ dựa lại chính là chỗ hại nó.
- Một lựa chọn nhỏ hôm nay sinh hậu quả lớn không ngờ về sau.
- Nhân vật thức tỉnh quá muộn, đúng lúc không còn sửa được."""

GIONG = """Bạn là người kể ngụ ngôn theo lối dân gian: Aesop, La Fontaine, Krylov, truyện cổ Việt Nam, Trang Tử.
Yêu cầu chung cho MỖI truyện:
- 90–150 chữ tiếng Việt mộc mạc, câu ngắn, có hình ảnh, kể như người xưa kể.
- Nhân vật chính là loài vật sống đúng tập tính và môi trường tự nhiên của loài; không mặc đồ, không dùng đồ của người. Cú đảo nên nảy ra từ chính tập tính loài.
- Có nhân vật muốn một điều, gặp trở ngại hoặc xung đột, có MỘT cú đảo trớ trêu mà hợp lý, kết rõ bằng hành động hoặc một câu thoại ngắn.
- Truyện phải đứng được một mình như một truyện hay.
- CẤM: thuật ngữ quản trị, kinh doanh, hiện đại; câu đạo lý; nhân vật giảng bài học; kết kiểu "từ đó...", "bài học là...". Ý nghĩa lộ ra qua việc xảy ra.
- KHÔNG chép hay đổi tên nhân vật của truyện đã có (Aesop, La Fontaine, Krylov, truyện Việt...)."""

VIET_A = GIONG + """
Bạn nhận một HẠT NHÂN đời thường. Viết 3 truyện KHÁC HẲN nhau về loài vật, tình huống, mâu thuẫn và cách kết, cùng mang hạt nhân đó.
Trả JSON: {"truyen":[{"ten":"...","noi_dung":"..."}]}"""

VIET_B = GIONG + "\n" + GENE + """
Bạn nhận một HẠT NHÂN đời thường. Viết 3 truyện KHÁC HẲN nhau, mỗi truyện dựa trên MỘT gene khác nhau (có thể dùng gene ngoài danh sách), cùng mang hạt nhân đó.
Trả JSON: {"truyen":[{"ten":"...","gene":"...","noi_dung":"..."}]}"""

DAN_Y = GIONG + "\n" + GENE + """
Bạn nhận một HẠT NHÂN đời thường. CHƯA viết truyện. Hãy nghĩ 6 dàn ý KHÁC HẲN nhau (loài, nơi sống, mâu thuẫn, lựa chọn, cú đảo, kết), mỗi dàn ý 2–3 câu, mỗi cái một gene.
Trả JSON: {"dan_y":[{"gene":"...","dan_y":"..."}]}"""

CHON = """Bạn là biên tập viên. Cho một HẠT NHÂN và 6 dàn ý ngụ ngôn. Chọn 3 dàn ý tốt nhất theo: tự nhiên với tập tính loài; hạt nhân lộ ra qua chính diễn biến (không cần giải thích); cú đảo bất ngờ mà hợp lý; khác nhau rõ rệt; không giống truyện ngụ ngôn đã có.
Trả JSON: {"chon":[số thứ tự 1-6, ...3 số], "ly_do":"một câu"}"""

VIET_C = GIONG + """
Bạn nhận một HẠT NHÂN và 3 dàn ý đã chọn. Viết mỗi dàn ý thành một truyện hoàn chỉnh, giữ đúng dàn ý.
Trả JSON: {"truyen":[{"ten":"...","gene":"...","noi_dung":"..."}]}"""

CHAM = """Bạn là biên tập viên khó tính của một tuyển tập ngụ ngôn. Bạn KHÔNG biết người viết định nói gì; đừng đoán ý tác giả để bào chữa cho truyện.
Với từng truyện, trả lời thật thẳng:
- noi_ve: truyện nói về điều gì (một câu).
- lua_chon: nhân vật đã chọn gì.
- co_che: chuỗi nguyên nhân nào dẫn tới kết cục.
- bai_hoc: bài học tự nhiên rút ra (một câu).
Chấm điểm:
- tu_nhien (0–20): tự nhiên, thuần ngụ ngôn, đúng tập tính loài.
- mau_thuan (0–15): mâu thuẫn và sức hấp dẫn.
- ket (0–15): kết thúc đáng suy ngẫm.
- moi (0–10): cốt truyện mới, không giống truyện đã có.
- hinh_anh (0–10): kể được bằng hình ảnh, hành động.
Cờ loại (true là trượt thẳng):
- bai_giang: bài giảng khoác áo truyện (chi tiết chỉ để minh họa, nhân vật nói ra bài học, kết bằng đạo lý, đoán được kết từ câu đầu).
- phi_logic: diễn biến hoặc kết vô lý, có lỗ hổng.
- ep_buoc: nhân vật/tình tiết bị ép chỉ để phục vụ một kết luận có sẵn.
- sao_chep: giống đáng kể một truyện đã có; ghi tên truyện đó vào giong_truyen.
- thuat_ngu: có từ quản trị/kinh doanh/hiện đại.
- khong_loai_vat: nhân vật chính không phải loài vật sống đúng tập tính.
- nhan_xet: một-hai câu, điểm mạnh và yếu cụ thể nhất.
Trả JSON: {"cham":[{"noi_ve":"","lua_chon":"","co_che":"","bai_hoc":"","tu_nhien":0,"mau_thuan":0,"ket":0,"moi":0,"hinh_anh":0,"bai_giang":false,"phi_logic":false,"ep_buoc":false,"sao_chep":false,"giong_truyen":"","thuat_ngu":false,"khong_loai_vat":false,"nhan_xet":""}]} theo đúng thứ tự truyện."""

KHOP = """Cho một HẠT NHÂN, danh sách Ý DỄ NHẦM, và phần đọc hiểu của một biên tập viên KHÔNG biết hạt nhân (cơ chế và bài học họ rút ra từ từng truyện).
Với từng truyện:
- khop: true chỉ khi cơ chế/bài học họ rút ra đúng CƠ CHẾ của hạt nhân (cùng nguyên nhân dẫn tới cùng hệ quả), không chỉ cùng chủ đề chung chung, VÀ không được mô tả đúng hơn bởi một ý dễ nhầm.
- nghieng_ve: nếu gần một ý dễ nhầm hơn hạt nhân thì ghi ý đó, không thì "".
- dung_ban_chat (0–30): mức đúng bản chất hạt nhân.
- ly_do: một câu.
Không được tự diễn giải hộ truyện cho khớp.
Trả JSON: {"khop":[{"khop":true,"nghieng_ve":"","dung_ban_chat":0,"ly_do":""}]}"""

NGUONG = 80
CO_LOAI = ["bai_giang", "phi_logic", "ep_buoc", "sao_chep", "thuat_ngu", "khong_loai_vat"]


class HetTien(Exception):
    pass


chi, nhat_ky = 0.0, []


def gia_lap(he, nd):
    if he in (VIET_A, VIET_B, VIET_C):
        tra, u = {"truyen": [{"ten": f"Giả {i}", "gene": "g", "noi_dung": "Con lửng... (giả)"} for i in range(3)]}, (1400, 2600)
    elif he is DAN_Y:
        tra, u = {"dan_y": [{"gene": "g", "dan_y": f"dàn ý {i}"} for i in range(6)]}, (1300, 900)
    elif he is CHON:
        tra, u = {"chon": random.sample(range(1, 7), 3), "ly_do": "giả"}, (700, 150)
    elif he is CHAM:
        tra = {"cham": [{"noi_ve": "g", "lua_chon": "g", "co_che": "g", "bai_hoc": "g", "tu_nhien": 17, "mau_thuan": 12, "ket": 12, "moi": 8, "hinh_anh": 9,
                         **{c: random.random() < 0.1 for c in CO_LOAI}, "giong_truyen": "", "nhan_xet": "giả"} for _ in range(3)]}
        u = (1400, 1100)
    else:
        assert "Ý DỄ NHẦM" in nd and "HẠT NHÂN" in nd
        tra, u = {"khop": [{"khop": random.random() < 0.5, "nghieng_ve": "", "dung_ban_chat": random.choice([18, 26]), "ly_do": "giả"} for _ in range(3)]}, (900, 300)
    return tra, {"prompt_tokens": u[0], "completion_tokens": u[1]}


def goi(buoc, he, nd):
    global chi
    if chi >= TRAN:
        raise HetTien(f"chạm trần {TRAN} USD")
    t0 = time.time()
    if GIA_LAP:
        tra, u = gia_lap(he, nd)
    else:
        body = {"model": MO_HINH, "response_format": {"type": "json_object"},
                "messages": [{"role": "system", "content": he}, {"role": "user", "content": nd}]}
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
        tra, u = json.loads(d["choices"][0]["message"]["content"]), d.get("usage", {})
    tien = u.get("prompt_tokens", 0) / 1e6 * GIA_VAO + u.get("completion_tokens", 0) / 1e6 * GIA_RA
    chi += tien
    nhat_ky.append({"buoc": buoc, "vao": u.get("prompt_tokens", 0), "ra": u.get("completion_tokens", 0), "usd": round(tien, 5), "giay": round(time.time() - t0, 1)})
    return tra


def so(x, k, tran):
    try:
        return max(0, min(tran, int(x.get(k, 0))))
    except (TypeError, ValueError):
        return 0


def tong(c, k):
    return so(k, "dung_ban_chat", 30) + so(c, "tu_nhien", 20) + so(c, "mau_thuan", 15) + so(c, "ket", 15) + so(c, "moi", 10) + so(c, "hinh_anh", 10)


def dat(c, k):
    return k.get("khop") is True and not any(c.get(x) for x in CO_LOAI) and tong(c, k) >= NGUONG


def viet(ma, de, cach, cap, gop_y):
    hn = de["hat_nhan"] + (f"\n{TAM[cap]}" if cap else "")
    them = f"\n\nBản trước bị chê:\n{gop_y}\nViết 3 truyện MỚI, đổi cốt truyện chứ không chỉ sửa câu chữ." if gop_y else ""
    if cach == "A":
        return goi(f"{ma}:viet", VIET_A, f"HẠT NHÂN: {hn}{them}")["truyen"][:3]
    if cach == "B":
        return goi(f"{ma}:viet", VIET_B, f"HẠT NHÂN: {hn}{them}")["truyen"][:3]
    dy = goi(f"{ma}:dan_y", DAN_Y, f"HẠT NHÂN: {hn}{them}")["dan_y"][:6]
    ch = goi(f"{ma}:chon", CHON, f"HẠT NHÂN: {hn}\n\n" + "\n".join(f"{i+1}. [{x['gene']}] {x['dan_y']}" for i, x in enumerate(dy)))["chon"]
    chon = [dy[i - 1] for i in ch if isinstance(i, int) and 1 <= i <= len(dy)][:3] or dy[:3]
    return goi(f"{ma}:viet", VIET_C, f"HẠT NHÂN: {hn}\n\nDÀN Ý:\n" + "\n".join(f"- [{x['gene']}] {x['dan_y']}" for x in chon))["truyen"][:3]


def cham(ma, de, ds):
    if not ds:
        raise ValueError("người viết không trả truyện nào")
    c = goi(f"{ma}:cham_mu", CHAM, "\n\n".join(f"TRUYỆN {i+1}: {t['ten']}\n{t['noi_dung']}" for i, t in enumerate(ds)))["cham"]
    k = goi(f"{ma}:doi_chieu", KHOP, f"HẠT NHÂN: {de['hat_nhan']}\n\nÝ DỄ NHẦM:\n" + "\n".join(f"- {t}" for t in de["tranh_nham"]) + "\n\n"
            + "\n".join(f"Truyện {i+1}: cơ chế: {x['co_che']} | bài học: {x['bai_hoc']}" for i, x in enumerate(c)))["khop"]
    if not ds or not (len(ds) == len(c) == len(k)):
        raise ValueError(f"GPT trả lệch: {len(ds)} truyện, {len(c)} phiếu chấm, {len(k)} phiếu đối chiếu")
    return [{**t, "cham": x, "khop": y, "diem": tong(x, y), "dat": dat(x, y)} for t, x, y in zip(ds, c, k)]


def chay_luot(o, lan, gop_y=""):
    ma, kn, cach, cap = o["o"], o["kn"], o["cach"], o["cap"]
    t0, truoc = time.time(), chi
    try:
        ban = cham(ma, BANG[kn], viet(ma, BANG[kn], cach, cap, gop_y))
    except HetTien:
        raise
    except Exception as e:  # lỗi của riêng ô này: ghi lại, không sập cả lần chạy
        o["loi"].append(f"lần {lan}: {type(e).__name__}: {str(e)[:200]}")
        print(ma, "lần", lan, "LỖI", o["loi"][-1], flush=True)
        global loi_lien_tiep
        loi_lien_tiep += 1
        if loi_lien_tiep >= 2:  # lỗi lặp là lỗi hệ thống: dừng ngay, không đốt tiền vào các ô sau
            raise HetTien(f"2 ô liên tiếp lỗi ({o['loi'][-1]}), dừng để sửa mã")
        return None
    loi_lien_tiep = 0
    for b in ban:
        b["lan"] = lan
    o["vong"].append({"lan": lan, "giay": round(time.time() - t0, 1), "usd": round(chi - truoc, 4), "truyen": ban})
    print(ma, "lần", lan, [b["dat"] for b in ban], [b["diem"] for b in ban], f"{chi:.3f} USD", flush=True)
    return ban


loi_lien_tiep = 0
ket = [{"o": ma, "kn": kn, "cach": cach, "cap": cap, "vong": [], "loi": []} for ma, kn, cach, cap in O]
ghi_chu, t_bat_dau = [], time.time()
try:
    for o in ket:  # đợt 1: lượt đầu của mọi ô
        chay_luot(o, 1)
    for o in ket:  # đợt 2: viết lại một lần cho ô trượt hết, nếu đủ tiền
        if not o["vong"] or any(b["dat"] for b in o["vong"][0]["truyen"]):
            continue
        can = o["vong"][0]["usd"] * 1.2
        if chi + can > TRAN:
            ghi_chu.append(f"{o['o']}: không viết lại vì không đủ trần (cần ~{can:.3f} USD)")
            continue
        gop_y = "\n".join(f"- {b['ten']}: {b['cham'].get('nhan_xet','')} (đọc ra: {b['cham'].get('bai_hoc','')}; khớp: {b['khop'].get('ly_do','')})" for b in o["vong"][0]["truyen"])
        chay_luot(o, 2, gop_y)
except HetTien as e:
    ghi_chu.append(f"DỪNG GIỮA CHỪNG: {e}. Ô/lượt chưa chạy không có kết quả.")
for o in ket:
    tat_ca = [b for v in o["vong"] for b in v["truyen"]]
    o["dat_lan_1"] = sum(b["dat"] for b in o["vong"][0]["truyen"]) if o["vong"] else None
    o["dat_sau_sua"] = sum(b["dat"] for b in o["vong"][1]["truyen"]) if len(o["vong"]) > 1 else None
    o["tot_nhat"] = max(tat_ca, key=lambda b: (b["dat"], b["diem"])) if tat_ca else None
ghi_chu = " · ".join(ghi_chu)
if ghi_chu:
    print(ghi_chu, flush=True)

# ---- Ghi kết quả
RA.mkdir(parents=True, exist_ok=True)
tong_giay = round(time.time() - t_bat_dau)
(RA / "ket_qua_tn1.json").write_text(json.dumps({"mo_hinh": MO_HINH, "gia_usd_1tr": [GIA_VAO, GIA_RA], "chi_phi_usd": round(chi, 4), "tong_giay": tong_giay,
                                                  "ghi_chu": ghi_chu, "ket": ket, "nhat_ky_goi": nhat_ky}, ensure_ascii=False, indent=1))

md = [f"# Thí nghiệm 1 — {MO_HINH} — chi phí {chi:.3f} USD — {tong_giay} giây\n", ghi_chu, "\n| Ô | Đạt lần 1 | Đạt sau sửa | Điểm cao nhất | Chi phí ô (USD) |", "|---|---|---|---|---|"]
for k in ket:
    usd = sum(n["usd"] for n in nhat_ky if n["buoc"].startswith(k["o"] + ":"))
    md.append(f"| {k['o']} | {'LỖI' if k['dat_lan_1'] is None else str(k['dat_lan_1']) + '/3'} | {'' if k['dat_sau_sua'] is None else str(k['dat_sau_sua']) + '/3'} | {k['tot_nhat']['diem'] if k['tot_nhat'] else '—'} | {usd:.3f} |")
for k in ket:
    md.append(f"\n## {k['o']}" + (f"\n\nLỗi: {'; '.join(k['loi'])}" if k["loi"] else ""))
    for v in k["vong"]:
        for t in v["truyen"]:
            c, y = t["cham"], t["khop"]
            c = {**{x: "" for x in ("bai_hoc", "co_che", "nhan_xet", "giong_truyen")}, **c}
            y = {**{"ly_do": "", "khop": None}, **y}
            co = [x for x in CO_LOAI if c.get(x)]
            md.append(f"### {'ĐẠT' if t['dat'] else 'trượt'} · {t['diem']}/100 · lần {t['lan']}: {t['ten']}\n\n{t['noi_dung']}\n\n"
                      f"- Đọc mù ra: {c['bai_hoc']} (cơ chế: {c['co_che']})\n- Khớp hạt nhân: {y['khop']} {('— nghiêng về ' + y['nghieng_ve']) if y.get('nghieng_ve') else ''} — {y['ly_do']}\n"
                      f"- Cờ loại: {', '.join(co) or 'không'}{(' (giống: ' + c['giong_truyen'] + ')') if c.get('giong_truyen') else ''}\n- Nhận xét: {c['nhan_xet']}\n")
(RA / "ket_qua_tn1.md").write_text("\n".join(md))

# ---- Bộ đọc mù cho anh Hải: truyện tốt nhất của mỗi ô, xáo trộn, không lộ cách viết và điểm máy
rng = random.Random(1012)
mu = [k for k in ket if k["tot_nhat"]]
rng.shuffle(mu)
khoa, doc = {}, ["# Đọc mù — Thí nghiệm 1\n", "Anh đọc từng truyện, trả lời theo dạng: **M01 đạt / chưa** (thêm vài chữ lý do nếu muốn).",
                 "Câu thêm: **M__ và M__** là cùng một đề viết cho 2 cấp khác nhau; anh thấy hai truyện có khác nhau **có ý nghĩa** không?\n"]
for i, k in enumerate(mu, 1):
    m, t = f"M{i:02d}", k["tot_nhat"]
    khoa[m] = {"o": k["o"], "may_dat": t["dat"], "diem_may": t["diem"]}
    doc.append(f"## {m} · {t['ten']}\n\n{t['noi_dung']}\n")
cap = [m for m, v in khoa.items() if v["o"].startswith("CAP")]
doc[2] = doc[2].replace("**M__ và M__**", f"**{' và '.join(sorted(cap))}**") if len(cap) == 2 else ""
(RA / "doc_mu_tn1.md").write_text("\n".join(doc))
(RA / "khoa_doc_mu_tn1.json").write_text(json.dumps(khoa, ensure_ascii=False, indent=1))
print(f"Xong. Chi phí {chi:.4f} USD, {tong_giay} giây, {len(ket)}/{len(O)} ô.")
