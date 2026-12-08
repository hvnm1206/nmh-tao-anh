"""Tự chạy N tập Gà & Trứng từ đầu đến phim, không cần người nhập.
Mỗi tập: sinh chuỗi sự kiện → viết → kiểm gene → đóng gói phim/GT-xxx → dây chuyền (tai_san, dung) → lưu kho.
Chạy trong GitHub Actions (workflow ga_trung.yml): python3 ga_trung/chay.py <số tập>"""
import json, os, shutil, subprocess, sys, time
from pathlib import Path
from core import Kho, ROOT, da_chi, HetNganSach
import tram1_the_gioi as T1
from vong import mot_tap
from viet_dong_goi import viet, kiem_gene, dong_goi

REPO = ROOT.parent
GENE = json.loads((ROOT / "gene.json").read_text())
KHO_DIR = ROOT / "kho"; KHO_DIR.mkdir(exist_ok=True); (ROOT / "nhan_vat").mkdir(exist_ok=True)
NHAT_KY = ROOT / "nhat_ky.jsonl"
sh = lambda *a: subprocess.run(a, check=True, cwd=REPO, capture_output=True, text=True).stdout


def git_day(thong_diep, *duong_dan):
    sh("git", "add", *duong_dan)
    if not sh("git", "status", "--porcelain", *duong_dan).strip():
        return
    sh("git", "commit", "-q", "-m", thong_diep)
    for _ in range(5):
        try:
            sh("git", "pull", "-q", "--rebase", "origin", "main"); sh("git", "push", "-q", "origin", "HEAD:main"); return
        except subprocess.CalledProcessError:
            time.sleep(5)
    raise RuntimeError("không đẩy được")


def chay_buoc(ma, buoc, gio_han=55 * 60):
    sh("gh", "api", "-X", "POST", f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/day_chuyen.yml/dispatches",
       "-f", "ref=main", "-f", f"inputs[thu_muc]={ma}", "-f", f"inputs[buoc]={buoc}")
    f = REPO / "phim" / ma / f"ket_qua_{buoc}.json"; t0 = time.time()
    while time.time() - t0 < gio_han:
        time.sleep(30)
        sh("git", "pull", "-q", "--rebase", "origin", "main")
        if f.exists():
            kq = json.loads(f.read_text())
            if kq.get("trang_thai") in ("xong", "loi"):
                return kq
    return {"trang_thai": "het_gio"}


def khoi_tao(kho):
    nv = T1.khoi_tao_nhan_vat(GENE)
    for n in nv["nhan_vat"]:
        goc = next(g for g in GENE["nhan_vat_chinh"] if g["id"] == n["id"])
        kho.ghi("nhan_vat", {**goc, **n, "vi_tri": "v1", "tai_san_phim": None})
    kho.ghi("chan_troi", {"id": "ct", "cau_hoi_dang_mo": nv["cau_hoi_nguon_goc"], "manh_moi": []})
    kho.ghi("su_kien", {"id": "sk0", "tap": 0, "vung": None, "tham_gia": ["ga", "trung"], "mo_ta": nv["khoi_hanh"],
                        "nguyen_nhan": [], "he_qua": [], "tren_man_hinh": False})
    kho.ghi("vung", {"id": "v0", "ten": "nơi khởi hành", "dia_sinh_thai": nv["huong_di_dau_tien"], "ke_voi": [], "luat": [], "cong_dong": []})
    kho.ghi("doan", {"id": "d1", "thanh_vien": ["ga", "trung"], "vi_tri": "v0", "muc_tieu_hien_tai": nv["huong_di_dau_tien"]})
    from vong import di_chuyen
    di_chuyen(GENE, kho, 0, nv["huong_di_dau_tien"])


def main(n):
    kho = Kho(KHO_DIR / "kho.sqlite")
    if not kho.lay("nhan_vat"):
        khoi_tao(kho)
    for _ in range(n):
        tap = max([s["tap"] for s in kho.lay("su_kien")] + [0]) + 1
        ma = f"GT-{tap:03d}"; c0 = da_chi()
        try:
            r = mot_tap(GENE, kho, tap)
            nv = [x for x in kho.lay("nhan_vat") if x["id"] in ("ga", "trung") or x.get("vi_tri") == kho.lay("doan")[0]["vi_tri"]]
            kb = viet(r, nv); kg = kiem_gene(kb)
            if not kg["dat"]:
                kb = viet(r, nv); kg = kiem_gene(kb)
        except HetNganSach as e:
            print("DỪNG:", e); break
        out, ids = dong_goi(kb, ma, kho)
        (out / "kiem_gene.json").write_text(json.dumps(kg, ensure_ascii=False, indent=1))
        git_day(f"Gà & Trứng {ma}: kịch bản tự sinh", f"phim/{ma}", "ga_trung/kho", "ga_trung/chi_phi.json")
        kq1 = chay_buoc(ma, "tai_san")
        for i in ids:  # lưu ảnh nhân vật vừa vẽ vào kho để tập sau dùng lại
            src, dst = REPO / "phim" / ma / "tai_san" / f"{i}.png", ROOT / "nhan_vat" / f"{i}.png"
            if src.exists() and not dst.exists():
                shutil.copy(src, dst)
        kq2 = chay_buoc(ma, "dung") if kq1.get("trang_thai") == "xong" else {"trang_thai": "bo_qua"}
        dong = {"tap": tap, "ma": ma, "ten": kb["ten"], "vung": r["vung"], "kiem_gene": kg.get("dat"),
                "vung_moi": r.get("vung_moi"), "usd_gpt": round(da_chi() - c0, 4),
                "tai_san": kq1.get("trang_thai"), "dung": kq2.get("trang_thai"), "phim": kq2.get("phim")}
        with open(NHAT_KY, "a") as f:
            f.write(json.dumps(dong, ensure_ascii=False) + "\n")
        git_day(f"Gà & Trứng {ma}: {dong['dung']}", "ga_trung")
        print(json.dumps(dong, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
