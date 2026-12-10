"""THÍ NGHIỆM 2 — Giọng ngụ ngôn v2 (anh Hải 10/12/2026 11:16–11:19):
  "Người đọc phải hiểu ngay trong phạm vi chuyện. Còn suy ngẫm sâu xa đến đâu phụ thuộc mỗi người."
Hai phần, chạy một lần:
  K. KIỂM GIÁM KHẢO (chạy trước): giám khảo chấm mù 6 ngụ ngôn thật + 6 truyện thí nghiệm 1 (anh đã chê).
     Ngưỡng đặt trước: ít nhất 5/6 truyện thật qua cờ "hiểu ngay" VÀ nhiều nhất 1/6 truyện máy qua.
     KHÔNG ĐẠT thì DỪNG, không viết truyện (máy chưa phân biệt được mộc mạc thì vòng tự sửa vô nghĩa).
  V. VIẾT 3 đề (cửa sổ vỡ, Pygmalion, chi phí chìm), cách A (đơn giản nhất), mỗi đề 3 truyện, ô trượt hết được viết lại 1 lần nếu đủ tiền.
Sửa so với thí nghiệm 1: luật giọng v2; thang chấm có cờ loại "không hiểu ngay"; bỏ điểm "mới lạ"; độ dài đo bằng mã;
giám khảo đối chiếu đọc cả truyện; người viết được báo các truyện đã viết để không lặp loài, cốt truyện.
GIA_LAP=1: dữ liệu giả, không gọi OpenAI. Đầu ra: ket_qua_tn2.json, ket_qua_tn2.md, doc_mu_tn2.md.
"""
import json, os, random, time, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).parent
MO_HINH = os.environ.get("MO_HINH", "gpt-6.2-sol")
GIA_VAO, GIA_RA = 2.0, 10.0  # giá Standard chính thức gpt-6.2-sol (kiểm 10/12)
TRAN_TOI_DA = 0.30
TRAN = float(os.environ.get("TRAN") or "0.30")
GIA_LAP = os.environ.get("GIA_LAP") == "1"
RA = Path("/tmp/tn2_gia_lap") if GIA_LAP else ROOT
if TRAN > TRAN_TOI_DA:
    raise SystemExit(f"Dừng: TRAN {TRAN} vượt {TRAN_TOI_DA} USD")
BANG = {d["kn"]: d for d in json.loads((ROOT / "hat_nhan.json").read_text())["bang"]}
DE = ["cua_so_vo", "pygmalion", "chi_phi_chim"]
if any(not BANG[k]["duyet"] for k in DE):
    raise SystemExit("Dừng, chưa gọi OpenAI: có hạt nhân chưa được anh duyệt")
BO = json.loads((ROOT / "bo_kiem_giam_khao.json").read_text())
CHU_TOI_DA = 110  # đo bằng mã; đích 60–100 chữ

MAU = "\n\n".join(f"«{t['ten']}»: {t['noi_dung']}" for t in BO["neo_duong"])

VIET = f"""Bạn kể ngụ ngôn kiểu dân gian, mộc mạc như truyện kể cho trẻ con và người lớn cùng nghe.
CHUẨN CAO NHẤT: người đọc phải HIỂU NGAY chuyện gì xảy ra và vì sao, chỉ sau một lần đọc, trong phạm vi câu chuyện. Còn suy ngẫm sâu xa đến đâu là việc của mỗi người đọc, không phải việc của truyện.
Hai truyện mẫu đúng giọng (CHỈ để học giọng; KHÔNG dùng lại loài vật, tình huống của mẫu):
{MAU}
Luật:
- 60–100 chữ tiếng Việt, câu ngắn, lời nói thường ngày.
- Thường là hai nhân vật đối lập. Dùng loài vật mà người Việt ai cũng biết và có sẵn tính cách trong dân gian; không dùng loài lạ phải giải thích.
- Một tình huống, một lựa chọn, một kết cục rõ ràng. Không tả cảnh, không chi tiết sinh học, không ẩn ý phải giải mã.
- Được có câu nói của nhân vật, kể cả câu chốt ở cuối. Người kể KHÔNG giảng đạo lý; không "từ đó...", "bài học là...".
- Không thuật ngữ quản trị, kinh doanh, hiện đại. Không chép truyện ngụ ngôn đã có.
Bạn nhận một HẠT NHÂN và danh sách truyện đã viết. Viết 3 truyện mang hạt nhân đó, khác hẳn nhau và khác các truyện đã viết (khác loài, khác tình huống).
Trả JSON: {{"truyen":[{{"ten":"...","loai_vat":"...","noi_dung":"..."}}]}}"""

CHAM = """Bạn là người đọc bình thường, rồi mới là biên tập viên ngụ ngôn. Bạn KHÔNG biết người viết định nói gì; đừng diễn giải hộ để bào chữa cho truyện.
Ngụ ngôn đúng chất: mộc mạc, chân chất; ai đọc một lần cũng hiểu ngay chuyện gì xảy ra và vì sao, trong phạm vi câu chuyện; suy ngẫm sâu xa là việc của người đọc.
Với từng truyện:
- ke_lai: kể lại chuyện trong MỘT câu (ai làm gì, kết cục ra sao, vì sao).
- bai_hoc: bài học tự nhiên rút ra (một câu).
- hieu_ngay: true chỉ khi một người đọc bình thường đọc MỘT lần là hiểu rõ chuyện và kết cục, không phải đọc lại, không phải đoán ẩn ý, không cần biết tập tính loài lạ. Kết lửng, kết bằng hình ảnh phải giải mã, chi tiết rối, loài lạ → false.
- moc_mac (0–25): chân chất, giản dị, lời thường, không văn vẻ.
- ket_ro (0–20): một tình huống, một lựa chọn, kết cục rõ ràng và có nhân quả.
- suy_ngam (0–15): truyện đơn giản mà gợi được suy ngẫm rộng hơn chính câu chuyện.
- hinh_anh (0–10): kể được bằng hành động, hình ảnh.
Cờ loại (true là trượt): bai_giang (người kể hay nhân vật giảng đạo lý, truyện chỉ để minh họa bài học), phi_logic, ep_buoc, sao_chep (ghi tên truyện giống vào giong_truyen), thuat_ngu.
- nhan_xet: một câu, chỗ mạnh và yếu cụ thể nhất.
Trả JSON: {"cham":[{"ke_lai":"","bai_hoc":"","hieu_ngay":true,"moc_mac":0,"ket_ro":0,"suy_ngam":0,"hinh_anh":0,"bai_giang":false,"phi_logic":false,"ep_buoc":false,"sao_chep":false,"giong_truyen":"","thuat_ngu":false,"nhan_xet":""}]} theo đúng thứ tự truyện."""

NEO = ("Ví dụ chuẩn để bạn chỉnh thước (đã được người duyệt chấm):\n"
       + "\n".join(f"- ĐÚNG CHẤT (hieu_ngay=true): «{t['ten']}»: {t['noi_dung']}" for t in BO["neo_duong"]) + "\n"
       + "\n".join(f"- CHƯA ĐẠT (hieu_ngay=false, văn vẻ, phải giải mã): «{t['ten']}»: {t['noi_dung']}" for t in BO["neo_am"]) + "\n\n")

KHOP = """Cho một HẠT NHÂN, danh sách Ý DỄ NHẦM, và từng TRUYỆN kèm phần đọc hiểu của một người đọc KHÔNG biết hạt nhân.
Đọc chính truyện (không chỉ phần đọc hiểu). Với từng truyện:
- khop: true chỉ khi diễn biến truyện thể hiện đúng CƠ CHẾ của hạt nhân (cùng nguyên nhân dẫn tới cùng hệ quả), không chỉ cùng chủ đề chung chung, và không được mô tả đúng hơn bởi một ý dễ nhầm.
- nghieng_ve: ý dễ nhầm mà truyện gần hơn, nếu có; không thì "".
- dung_ban_chat (0–30). - ly_do: một câu.
Không tự diễn giải hộ truyện cho khớp.
Trả JSON: {"khop":[{"khop":true,"nghieng_ve":"","dung_ban_chat":0,"ly_do":""}]}"""

NGUONG = 80
CO_LOAI = ["bai_giang", "phi_logic", "ep_buoc", "sao_chep", "thuat_ngu"]


class HetTien(Exception):
    pass


chi, nhat_ky = 0.0, []


def gia_lap(he, nd):
    if he == VIET:
        tra, u = {"truyen": [{"ten": f"Giả {random.randint(1, 99)}", "loai_vat": "gà", "noi_dung": " ".join(["chữ"] * random.choice([80, 95, 120]))} for _ in range(3)]}, (1700, 1400)
    elif he.startswith(NEO[:20]) or he == CHAM or "Ví dụ chuẩn" in he:
        n = nd.count("TRUYỆN ")
        ten = [x.split("\n")[0].split(": ", 1)[-1] for x in nd.split("TRUYỆN ")[1:]]
        that = {t["ten"] for t in BO["thu_that"]}
        hn = [(t in that or t.startswith("Giả")) if os.environ.get("GIA_LAP_K") == "dat" else random.random() < 0.7 for t in ten]
        tra, u = {"cham": [{"ke_lai": "g", "bai_hoc": "g", "hieu_ngay": hn[i], "moc_mac": 22, "ket_ro": 17, "suy_ngam": 12, "hinh_anh": 9,
                            **{c: random.random() < 0.05 for c in CO_LOAI}, "giong_truyen": "", "nhan_xet": "g"} for i in range(n)]}, (1800, 300 * n)
    else:
        assert "Ý DỄ NHẦM" in nd and "TRUYỆN 1" in nd
        tra, u = {"khop": [{"khop": random.random() < 0.6, "nghieng_ve": "", "dung_ban_chat": 25, "ly_do": "g"} for _ in range(nd.count("TRUYỆN "))]}, (1500, 300)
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


def chu(t):
    return len(t.get("noi_dung", "").split())


def tong(c, k):
    return so(k, "dung_ban_chat", 30) + so(c, "moc_mac", 25) + so(c, "ket_ro", 20) + so(c, "suy_ngam", 15) + so(c, "hinh_anh", 10)


def ly_do_truot(t, c, k):
    ly = [x for x in CO_LOAI if c.get(x)]
    if c.get("hieu_ngay") is not True:
        ly.append("không hiểu ngay")
    if chu(t) > CHU_TOI_DA:
        ly.append(f"dài {chu(t)} chữ")
    if k.get("khop") is not True:
        ly.append("không khớp hạt nhân")
    if tong(c, k) < NGUONG:
        ly.append(f"{tong(c, k)}<{NGUONG} điểm")
    return ly


def cham_mu(buoc, ds):
    c = goi(buoc, NEO + CHAM, "\n\n".join(f"TRUYỆN {i+1}: {t['ten']}\n{t['noi_dung']}" for i, t in enumerate(ds)))["cham"]
    if len(c) != len(ds):
        raise ValueError(f"giám khảo trả {len(c)} phiếu cho {len(ds)} truyện")
    return c


ket = {"kiem_giam_khao": None, "de": []}
ghi_chu = []
t_bd = time.time()


def ghi():
    RA.mkdir(parents=True, exist_ok=True)
    (RA / "ket_qua_tn2.json").write_text(json.dumps({"mo_hinh": MO_HINH, "chi_phi_usd": round(chi, 4), "tong_giay": round(time.time() - t_bd),
                                                    "ghi_chu": ghi_chu, **ket, "nhat_ky_goi": nhat_ky}, ensure_ascii=False, indent=1))


try:
    # ---- K. Kiểm giám khảo
    tron = [("that", t) for t in BO["thu_that"]] + [("may", t) for t in BO["thu_may"]]
    random.Random(1119).shuffle(tron)
    c = cham_mu("K:cham", [t for _, t in tron])
    kq = [{"nhom": n, "ten": t["ten"], "hieu_ngay": x.get("hieu_ngay") is True, "moc_mac": so(x, "moc_mac", 25), "ke_lai": x.get("ke_lai", ""), "nhan_xet": x.get("nhan_xet", "")}
          for (n, t), x in zip(tron, c)]
    qua_that = sum(r["hieu_ngay"] for r in kq if r["nhom"] == "that")
    qua_may = sum(r["hieu_ngay"] for r in kq if r["nhom"] == "may")
    dat_k = qua_that >= 5 and qua_may <= 1
    ket["kiem_giam_khao"] = {"dat": dat_k, "that_qua": qua_that, "may_qua": qua_may, "chi_tiet": kq}
    print(f"KIỂM GIÁM KHẢO: truyện thật qua {qua_that}/6, truyện máy cũ qua {qua_may}/6 → {'ĐẠT' if dat_k else 'KHÔNG ĐẠT'}", flush=True)
    ghi()
    if not dat_k:
        ghi_chu.append("Giám khảo KHÔNG phân biệt được truyện mộc mạc: dừng, không viết truyện.")
    else:
        # ---- V. Viết
        da_viet = []
        o_list = [{"kn": k, "vong": [], "loi": []} for k in DE]
        for lan in (1, 2):
            for o in o_list:
                de = BANG[o["kn"]]
                if lan == 2:
                    if not o["vong"] or any(t["dat"] for t in o["vong"][0]["truyen"]):
                        continue
                    can = o["vong"][0]["usd"] * 1.2
                    if chi + can > TRAN:
                        ghi_chu.append(f"{o['kn']}: không viết lại vì không đủ trần")
                        continue
                truoc = chi
                try:
                    gop = ("\n\nBản trước bị chê:\n" + "\n".join(f"- {t['ten']}: {', '.join(t['ly_do_truot'])}; {t['cham'].get('nhan_xet','')}" for t in o["vong"][0]["truyen"])
                           + "\nViết 3 truyện MỚI, đổi cốt truyện.") if lan == 2 else ""
                    ds = goi(f"{o['kn']}:viet{lan}", VIET, f"HẠT NHÂN: {de['hat_nhan']}\n\nTRUYỆN ĐÃ VIẾT (không lặp loài, tình huống):\n"
                             + ("\n".join(f"- {x}" for x in da_viet) or "(chưa có)") + gop)["truyen"][:3]
                    if not ds:
                        raise ValueError("người viết không trả truyện")
                    c = cham_mu(f"{o['kn']}:cham{lan}", ds)
                    k = goi(f"{o['kn']}:khop{lan}", KHOP, f"HẠT NHÂN: {de['hat_nhan']}\n\nÝ DỄ NHẦM:\n" + "\n".join(f"- {x}" for x in de["tranh_nham"]) + "\n\n"
                            + "\n\n".join(f"TRUYỆN {i+1}: {t['ten']}\n{t['noi_dung']}\nĐọc hiểu: {x.get('ke_lai','')} | bài học: {x.get('bai_hoc','')}" for i, (t, x) in enumerate(zip(ds, c))))["khop"]
                    if len(k) != len(ds):
                        raise ValueError(f"đối chiếu trả {len(k)} phiếu cho {len(ds)} truyện")
                except HetTien:
                    raise
                except Exception as e:
                    o["loi"].append(f"lần {lan}: {type(e).__name__}: {str(e)[:200]}")
                    print(o["kn"], "LỖI", o["loi"][-1], flush=True)
                    if sum(len(x["loi"]) for x in o_list) >= 2:
                        raise HetTien("2 lỗi, dừng để sửa mã")
                    continue
                ban = []
                for t, x, y in zip(ds, c, k):
                    ly = ly_do_truot(t, x, y)
                    ban.append({**t, "lan": lan, "so_chu": chu(t), "cham": x, "khop": y, "diem": tong(x, y), "dat": not ly, "ly_do_truot": ly})
                    da_viet.append(f"{t.get('ten','')} ({t.get('loai_vat','')})")
                o["vong"].append({"lan": lan, "usd": round(chi - truoc, 4), "truyen": ban})
                print(o["kn"], "lần", lan, [b["dat"] for b in ban], [b["so_chu"] for b in ban], f"{chi:.3f} USD", flush=True)
                ghi()
        ket["de"] = o_list
except HetTien as e:
    ghi_chu.append(f"DỪNG GIỮA CHỪNG: {e}")
ghi()

# ---- Báo cáo
md = [f"# Thí nghiệm 2 — giọng ngụ ngôn v2 — {MO_HINH} — {chi:.3f} USD\n", " · ".join(ghi_chu) + "\n"]
kg = ket["kiem_giam_khao"]
if kg:
    md.append(f"## Kiểm giám khảo: {'ĐẠT' if kg['dat'] else 'KHÔNG ĐẠT'} (truyện thật qua {kg['that_qua']}/6, truyện máy cũ qua {kg['may_qua']}/6; ngưỡng ≥5 và ≤1)\n")
    md += [f"- [{'thật' if r['nhom']=='that' else 'máy cũ'}] {r['ten']}: hiểu ngay={r['hieu_ngay']}, mộc mạc {r['moc_mac']}/25 — {r['nhan_xet']}" for r in kg["chi_tiet"]]
doc = ["# Đọc mù — Thí nghiệm 2 (giọng ngụ ngôn v2)\n", "Anh trả lời: **N01 đạt / chưa**.\n"]
stt = 0
for o in ket["de"]:
    md.append(f"\n## {BANG[o['kn']]['ten_kn']}" + (f" — lỗi: {'; '.join(o['loi'])}" if o["loi"] else ""))
    tat = [t for v in o["vong"] for t in v["truyen"]]
    for t in tat:
        md.append(f"### {'ĐẠT' if t['dat'] else 'trượt'} · {t['diem']}/100 · {t['so_chu']} chữ · lần {t['lan']}: {t['ten']}\n\n{t['noi_dung']}\n\n"
                  f"- Đọc mù kể lại: {t['cham'].get('ke_lai','')}\n- Bài học: {t['cham'].get('bai_hoc','')}\n- Khớp: {t['khop'].get('khop')} — {t['khop'].get('ly_do','')}\n"
                  f"- Lý do trượt: {', '.join(t['ly_do_truot']) or '—'}\n- Nhận xét: {t['cham'].get('nhan_xet','')}\n")
rng = random.Random(1120)
tat_ca = [t for o in ket["de"] for v in o["vong"] for t in v["truyen"]]
rng.shuffle(tat_ca)
khoa = {}
for i, t in enumerate(tat_ca, 1):
    m = f"N{i:02d}"
    khoa[m] = {"ten": t["ten"], "may_dat": t["dat"], "diem": t["diem"]}
    doc.append(f"## {m} · {t['ten']}\n\n{t['noi_dung']}\n")
RA.mkdir(parents=True, exist_ok=True)
(RA / "ket_qua_tn2.md").write_text("\n".join(md))
(RA / "doc_mu_tn2.md").write_text("\n".join(doc))
(RA / "khoa_doc_mu_tn2.json").write_text(json.dumps(khoa, ensure_ascii=False, indent=1))
print(f"Xong. {chi:.4f} USD, {round(time.time()-t_bd)} giây.")
