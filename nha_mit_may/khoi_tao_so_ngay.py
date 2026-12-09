"""Khởi tạo sổ đời Mít (so_ngay.json) cho máy sáng tác chuyện thường ngày, từ những gì ĐÃ XẢY RA trong các phần phim trước.
  python3 khoi_tao_so_ngay.py giu_phan2   → đời Mít gồm Phần 1 + Phần 2 (nguồn: so.json)
  python3 khoi_tao_so_ngay.py bo_phan2    → đời Mít chỉ gồm Phần 1 (nguồn: so_sau_phan1.json)
Không thêm tình tiết hay nhận định nào ngoài sổ cũ. Chỉ chạy một lần, theo quyết định của anh Hải."""
import json, sys
from pathlib import Path

GOC = Path(__file__).parent


def main(chon):
    if (GOC / "so_ngay.json").exists():
        raise SystemExit("so_ngay.json đã có — không ghi đè.")
    nguon = {"giu_phan2": "so.json", "bo_phan2": "so_sau_phan1.json"}[chon]
    cu = json.loads((GOC / nguon).read_text()); tg = json.loads((GOC / "the_gioi.json").read_text())
    nguoi = {i: {"ten": tg["nhan_vat"][i]["ten"], "da_xuat_hien": v.get("xuat_hien", False), "quan_he_voi_mit": v.get("quan_he_voi_mit", ""),
                 "trang_thai": ""} for i, v in cu["nguoi"].items()}
    so = {
        "_ghi_chu": "Sổ đời Mít cho máy sáng tác chuyện thường ngày (sang_tac.py). Chỉ chuyện ĐẠT kiểm mới được ghi. Máy đọc trước mỗi ngày.",
        "khoi_tao": f"{chon} — từ {nguon}",
        "ngay_cuoi": cu["ngay_phan_cuoi"],
        "mit": {"tuoi": 8, "suc_khoe": "", "tam_trang_keo_dai": ""},
        "nguoi": nguoi,
        "vong_da_lo": cu["cong_cu_vong_da_mo"],
        "noi_chon": [],
        "nep_da_lap": [],
        "chuyen_treo": [{"tu_ngay": cu["ngay_phan_cuoi"], "noi_dung": x} for x in cu["moc_mo"] + [cu["mach_mua"]]],
        "hat_gieo": [],
        "nhat_ky_chuyen": [{"ngay": p["ngay"], "ten": f"Phần {p['phan']} · {p['ten']}", "tom_tat": " ".join(t["tom_tat"] for t in p["tap"]),
                            "dang": None, "dung_vong": True} for p in cu["tom_tat_phan"]],
    }
    (GOC / "so_ngay.json").write_text(json.dumps(so, ensure_ascii=False, indent=1))
    print("đã tạo so_ngay.json:", so["khoi_tao"])


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
