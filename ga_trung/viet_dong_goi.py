"""Trạm 8 (Viết), trạm 9 (kiểm gene), trạm 10 (Đóng gói sang định dạng máy làm phim). Không chứa nội dung truyện."""
import json, re
from pathlib import Path
from core import goi, MODEL_SANG_TAO as M4, MODEL_RE as MINI, ROOT

J = lambda x: json.dumps(x, ensure_ascii=False)
GENE = json.loads((ROOT / "gene.json").read_text())
REPO = ROOT.parent
KHO_ANH = "ga_trung/nhan_vat"  # ảnh nhân vật đã vẽ, dùng lại qua các tập
PHONG_CACH = ("Flat 2D cartoon illustration style for a storybook adventure that children and adults both enjoy: clean bold dark outlines, "
              "flat colors with one soft shade, simple shapes, expressive eyes and body posture. Animals are drawn as REAL animals of their "
              "species: natural anatomy, natural posture and movement, natural habitat. NO clothes, no accessories, no standing on hind legs "
              "like a human, no human objects, no office, no city. Not chibi, not 3D. No text, no letters, no logo, no watermark.")
DUOI_NV = (", in the natural posture of its kind, three-quarter view facing RIGHT, MOUTH CLOSED, eyes open. "
           "Isolated, no ground, no shadow, no background.")
DAU_CANH = "Single full-frame illustration of one continuous scene (no panels, no grid, no borders, no split screen). "
DUOI_CANH = (" No lettering. Same character design as the reference images; several animals of one species all keep that exact design, "
             "differing only in size or a small natural marking.")
GIONG_KE = "Achird"
# Hai bể giọng; Gà và Trứng luôn lấy từ hai bể khác nhau để giọng tương phản
BE = {"nu": ["Kore", "Leda", "Despina", "Laomedeia", "Sulafat"], "nam": ["Charon", "Iapetus", "Orus", "Algenib", "Alnilam"]}
MAY = [[1, 1.1, -0.4, 0.4, 0, 0], [1, 1.12, 0.3, -0.3, 0, 0], [1.12, 1, 0, 0, 0.3, -0.2],
       [1, 1.1, 0.2, 0.3, 0, 0], [1.1, 1, -0.3, 0, 0, 0.2], [1, 1.14, -0.3, 0.2, 0, 0]]
slug = lambda x: re.sub(r"[^A-Za-z0-9_]", "_", x)


def viet(r, nhan_vat):
    system = "ROLE: trạm Viết. Biến chuỗi sự kiện đã chốt thành kịch bản phim hoạt hình khoảng 1 phút. Không thêm sự kiện mới. Trả JSON."
    user = f"""Gene: {J(GENE)}
Chuỗi sự kiện tập {r['tap']}: {J({k: r[k] for k in ('vung', 'bien_co', 'giong', 'tinh_the', 'nhip', 'moc')})}
Nhân vật có thể xuất hiện: {J([{k: n.get(k) for k in ('id', 'ten', 'loai', 'la')} for n in nhan_vat])}
Yêu cầu:
- Đúng 6 cảnh, tổng 8-10 lời, mỗi lời dưới 25 chữ, tiếng Việt tự nhiên. Có lời người kể (ai="ke") và lời nhân vật. Gà và Trứng cãi nhau về vai vế ít nhất một lần.
- Theo đúng phần khan_gia của gene: thông điệp tự toát ra từ tình huống, không nhân vật hay người kể nào nói ra bài học.
- Tập tương đối độc lập để người mới xem vẫn hiểu; kết bằng móc cho tập sau.
- Mỗi nhân vật xuất hiện: mô tả hình bằng tiếng Anh như một con vật thật của loài đó (màu lông, dáng), không quần áo.
- Mỗi cảnh: mô tả hình bằng tiếng Anh cho họa sĩ (bối cảnh, ai ở đâu, hướng nhìn, ánh sáng), không có chữ trong hình.
- mo_dau: chọn một lời trong phim làm câu móc mở đầu (số thứ tự cảnh và lời).
JSON: {{"ten": "...", "nhan_vat": [{{"id": "id có sẵn", "gioi": "nam|nu", "hinh_en": "..."}}],
 "canh": [{{"hinh_en": "...", "nv": ["id"], "loi": [{{"ai": "ke|id", "chu": "..."}}]}}],
 "mo_dau": {{"canh": 0, "loi": 0}}}}"""
    return goi(system, user, M4, 0.7)


def kiem_gene(kb):
    system = "ROLE: kiểm gene cho kịch bản. Chỉ đối chiếu với gene. Trả JSON."
    user = f"""Gene: {J(GENE)}
Kịch bản: {J(kb)}
JSON: {{"dat": true, "vi_pham": [{{"trich": "...", "luat_gene": "..."}}], "co_cai_vai_ve": true, "co_giang_bai": false}}"""
    k = goi(system, user, MINI, 0.0)
    k["dat"] = bool(k.get("dat")) and not k.get("co_giang_bai")
    return k


def dong_goi(kb, ma, kho):
    """kho: kho trạng thái; giọng của mỗi nhân vật được lưu lại để tập sau giữ đúng giọng."""
    nv_kho = {n["id"]: n for n in kho.lay("nhan_vat")}
    for n in kb["nhan_vat"]:
        n["slug"] = slug(n["id"])
    for c in kb["canh"]:
        c["nv"] = [slug(x) for x in c.get("nv", [])]
        for l in c["loi"]:
            l["ai"] = slug(l["ai"])
    da_dung = {n.get("giong") for n in nv_kho.values() if n.get("giong")}
    for n in kb["nhan_vat"]:
        goc = nv_kho.get(n["id"], {})
        if not goc.get("giong"):
            be = n.get("gioi") if n.get("gioi") in BE else "nu"
            if n["id"] in ("ga", "trung"):  # Gà và Trứng ở hai bể khác nhau
                khac = nv_kho.get("trung" if n["id"] == "ga" else "ga", {}).get("giong")
                if khac:
                    be = "nam" if khac in BE["nu"] else "nu"
            con = [g for g in BE[be] if g not in da_dung] or BE[be]
            goc["giong"] = con[0]; da_dung.add(con[0])
            if goc.get("id"):
                kho.ghi("nhan_vat", goc)
        n["giong"] = goc["giong"]
    ids = [n["slug"] for n in kb["nhan_vat"]]
    gl = {n["slug"]: n["giong"] for n in kb["nhan_vat"]}
    anh = [{"ten": n["slug"], "size": "1024x1024", "background": "transparent",
            "prompt": "Full body character: " + n["hinh_en"] + DUOI_NV} for n in kb["nhan_vat"]]
    loi, giong, canh, so = {}, [], [], 0
    for i, c in enumerate(kb["canh"], 1):
        mc = f"c{i:02d}"; tu = [x for x in c["nv"] if x in ids]
        anh.append({"ten": mc, "size": "1536x1024", "background": "opaque", **({"tu": tu} if tu else {}),
                    "prompt": DAU_CANH + c["hinh_en"] + DUOI_CANH})
        ds = []
        for l in c["loi"]:
            so += 1; k = f"l{so:02d}"; ai = l["ai"] if l["ai"] in ids else "ke"
            loi[k] = {"ai": ai, "chu": l["chu"]}; ds.append(k)
            giong.append({"ten": k, "ai": ai, "text": l["chu"],
                          "google": {"giong": GIONG_KE if ai == "ke" else gl[ai], "toc_do": 1, "cao_do": 1}})
        canh.append({"kieu": "tranh", "anh": mc, "loi": ds, "may": MAY[(i - 1) % len(MAY)], "hieu_ung": ["nang"]})
    md = kb.get("mo_dau", {}); c0 = canh[min(int(md.get("canh", 0)), len(canh) - 1)]
    mo = c0["loi"][min(int(md.get("loi", 0)), len(c0["loi"]) - 1)]
    kich_ban = {"ten": kb["ten"], "toc_do": 1, "nv": {i: {"thuong": [i, None, None]} for i in ids}, "loi": loi,
                "canh": canh, "mo_dau": {"loi": mo}, "kenh": {"ten": GENE["ip"]}}
    spec = {"phong_cach": PHONG_CACH, "kho": {"thu_muc": KHO_ANH, "anh": ids}, "anh": anh, "giong": giong}
    out = REPO / "phim" / ma; out.mkdir(parents=True, exist_ok=True)
    (out / "kich_ban.json").write_text(json.dumps(kich_ban, ensure_ascii=False, indent=1))
    (out / "spec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1))
    return out, ids
