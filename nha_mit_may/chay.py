"""Máy NHÀ MÍT — mỗi lượt sinh trọn 1 phần (3 tập + bản ghép ~2 phút), không cần người nhập.
  python3 nha_mit_may/chay.py kich_ban   → chỉ sinh + kiểm kịch bản 3 tập, đóng gói, ghi dang_lam.json (không vẽ, không dựng)
  python3 nha_mit_may/chay.py lam_tiep   → nếu có phần đang làm dở thì làm tiếp từ đó, không thì sinh mới; vẽ/đọc → dựng 3 tập → ghép phần → ghi sổ
Chạy trong GitHub Actions (workflow nha_mit.yml). Không sửa gì của dây chuyền Ngụ ngôn Quản trị."""
import datetime, json, os, subprocess, sys, time
from pathlib import Path
import tram as T
import dong_goi as G

GOC = Path(__file__).parent; REPO = GOC.parent
SO = GOC / "so.json"; DANG = GOC / "dang_lam.json"; NHAT_KY = GOC / "nhat_ky.jsonl"
XEM = "https://nmh-day-chuyen-phim.netlify.app/xem-phim/{}-doc.mp4"
sh = lambda *a: subprocess.run(a, check=True, cwd=REPO, capture_output=True, text=True).stdout
log = lambda *a: print(*a, flush=True)


def git_day(thong_diep):
    sh("git", "add", "nha_mit_may", "nha_mit_chibi", "phim")
    if sh("git", "status", "--porcelain", "nha_mit_may", "nha_mit_chibi", "phim").strip():
        sh("git", "commit", "-q", "-m", thong_diep)
    for _ in range(6):
        try:
            sh("git", "pull", "-q", "--rebase", "origin", "main"); sh("git", "push", "-q", "origin", "HEAD:main"); return
        except subprocess.CalledProcessError:
            time.sleep(6)
    raise RuntimeError("không đẩy được lên repo")


def chay_buoc(ma, buoc, gio_han=55 * 60):
    sh("gh", "api", "-X", "POST", f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/day_chuyen.yml/dispatches",
       "-f", "ref=main", "-f", f"inputs[thu_muc]={ma}", "-f", f"inputs[buoc]={buoc}")
    f = REPO / "phim" / ma / f"ket_qua_{buoc}.json"; t0 = time.time(); time.sleep(20)
    while time.time() - t0 < gio_han:
        time.sleep(30)
        sh("git", "pull", "-q", "--rebase", "origin", "main")
        if f.exists():
            kq = json.loads(f.read_text())
            if kq.get("trang_thai") in ("xong", "loi") and kq.get("luc", "") >= DANG_CHAY_TU:
                return kq
    return {"trang_thai": "het_gio"}


def da_xong(ma, buoc):
    f = REPO / "phim" / ma / f"ket_qua_{buoc}.json"
    return f.exists() and json.loads(f.read_text()).get("trang_thai") == "xong"


# ---------- sinh kịch bản cả phần (lưu tiến độ sau từng tập: lỗi giữa chừng thì lượt sau làm tiếp, không viết lại) ----------
def luu(dang, thong_diep):
    DANG.write_text(json.dumps(dang, ensure_ascii=False, indent=1)); git_day(thong_diep)


def sinh_kich_ban(so, dang=None):
    if dang is None:
        ngay = datetime.date.today().isoformat(); phan = so["phan_cuoi"] + 1
        for lan in range(3):
            kh, loi = T.lap_phan(so, ngay)
            if not loi:
                break
            log("Lập phần trượt:", loi)
        else:
            raise T.DungLai("Trạm Lập phần trượt 3 lần: " + "; ".join(loi))
        tg_tam = T.the_gioi(so); moi = {}
        for n in kh.get("nhan_vat_moi") or []:  # nhân vật mới: gán chiều cao, giọng theo giới
            ds = tg_tam["giong_nguoi_moi"]["nu" if n.get("gioi") == "nu" else "nam"]
            dung = {v.get("giong", {}).get("giong") for v in so.get("nhan_vat_moi", {}).values()}
            g = next((x for x in ds if x not in dung), ds[0])
            moi[n["id"]] = {"ten": n["ten"], "loai": "nguoi", "h": 600 if (n.get("tuoi") or 30) < 16 else 630,
                            "mo_ta": n.get("mo_ta", ""), "ngoai_hinh_en": n["ngoai_hinh_en"], "giong": {"giong": g}}
        dang = {"phan": phan, "ma_phan": f"MIT-PHAN{phan}", "ngay": ngay, "ke_hoach": kh, "nhan_vat_moi": moi,
                "tap": [], "them_kho": [], "kb": [], "diem_cham": [], "xong_kich_ban": False}
        luu(dang, f"NHÀ MÍT {dang['ma_phan']}: kế hoạch phần")
    so["nhan_vat_moi"] = {**so.get("nhan_vat_moi", {}), **dang["nhan_vat_moi"]}
    kh = dang["ke_hoach"]; tg = T.the_gioi(so); kho = T.kho_hinh()
    nv_ok = set(tg["nhan_vat"]); giong_ok = set(tg["giong"])
    for i in range(len(dang["tap"]) + 1, 4):
        ma = f"MIT-{so['tap_cuoi'] + i:03d}C"; gop_y = None; kb = None
        tom_tat_truoc = [{"ten": k["ten"], "tom_tat": k.get("tom_tat"), "thoai": [f"{x['ai']}: {x['chu']}" for x in k["cau"]]} for k in dang["kb"]]
        hm_truoc = [h for k in dang["kb"] for h in k.get("hinh_moi") or []]
        for lan in range(5):  # viết → (luật máy, rẻ) → chấm; trượt thì sửa trên bản trước kèm lý do
            kb = T.viet_tap(so, kh, i, tom_tat_truoc, gop_y, kb)
            loi = T.kiem_luat(kb, nv_ok, giong_ok, kho, hm_truoc)
            if loi:
                gop_y = loi; log(ma, "luật máy trả lại:", loi); continue
            c = T.cham(so, kh, i, kb); log(ma, "chấm:", c.get("diem"), c.get("loi"))
            if c.get("dat"):
                break
            gop_y = c.get("loi") or ["chưa đạt"]
        else:
            raise T.DungLai(f"{ma}: viết 5 lần chưa đạt — {gop_y}")
        ve_truoc = [t for x in dang["tap"] for t in x["ve"]]
        bang_truoc = {}
        for x in dang["them_kho"]:
            for nv, d in x["nhan_vat"].items():
                bang_truoc.setdefault(nv, {}).update(d)
        ve, tk = G.dong_goi(ma, kb, tg, ve_truoc, bang_truoc)
        dang["tap"].append({"ma": ma, "ten": kb["ten"], "tom_tat": kb.get("tom_tat"), "ve": ve})
        dang["them_kho"].append(tk); dang["kb"].append(kb); dang["diem_cham"].append(c.get("diem"))
        dang["usd_kich_ban"] = round(dang.get("usd_kich_ban", 0) + T.tong_chi() - dang.get("_da_tinh", 0), 4); dang["_da_tinh"] = T.tong_chi()
        log(ma, kb["ten"], "· vẽ mới:", ve or "không")
        luu(dang, f"NHÀ MÍT {ma}: kịch bản tự sinh")
    dang["xong_kich_ban"] = True; dang.pop("_da_tinh", None)
    return dang


# ---------- vẽ, dựng, ghép ----------
def dung_phan(dang):
    tg = T.the_gioi({**json.loads(SO.read_text()), "nhan_vat_moi": {**json.loads(SO.read_text()).get("nhan_vat_moi", {}), **dang["nhan_vat_moi"]}})
    for t, tk in zip(dang["tap"], dang["them_kho"]):
        ma = t["ma"]
        if not da_xong(ma, "tai_san"):
            T.kiem_chot(); kq = chay_buoc(ma, "tai_san"); T.CHI["anh_giong"] += kq.get("usd") or 0
            if kq.get("trang_thai") != "xong":
                raise T.DungLai(f"{ma}: vẽ/đọc lỗi ({kq.get('trang_thai')}) — xem phim/{ma}/log_tai_san.txt")
        cat = G.cat_kho(ma, tk); git_day(f"NHÀ MÍT {ma}: cất {len(cat)} hình vào kho")
    for t in dang["tap"]:  # dựng 3 tập (lần lượt, để log rõ ràng)
        if not da_xong(t["ma"], "dung"):
            kq = chay_buoc(t["ma"], "dung")
            if kq.get("trang_thai") != "xong":
                raise T.DungLai(f"{t['ma']}: dựng lỗi — xem phim/{t['ma']}/log_dung.txt")
    mp = dang["ma_phan"]
    if not da_xong(mp, "dung"):
        G.ghep_phan(mp, f"Phần {dang['phan']} · {dang['ke_hoach']['ten_phan']}", [t["ma"] for t in dang["tap"]], tg)
        git_day(f"NHÀ MÍT {mp}: ghép phần")
        kq = chay_buoc(mp, "tai_san"); T.CHI["anh_giong"] += kq.get("usd") or 0
        if kq.get("trang_thai") != "xong":
            raise T.DungLai(f"{mp}: đọc lỗi")
        kq = chay_buoc(mp, "dung")
        if kq.get("trang_thai") != "xong":
            raise T.DungLai(f"{mp}: dựng lỗi — xem phim/{mp}/log_dung.txt")
    return json.loads((REPO / "phim" / mp / "ket_qua_dung.json").read_text())


def ghi_so(dang):
    so = json.loads(SO.read_text()); kh = dang["ke_hoach"]
    so["nhan_vat_moi"] = {**so.get("nhan_vat_moi", {}), **dang["nhan_vat_moi"]}
    for i in dang["nhan_vat_moi"]:
        so["nguoi"].setdefault(i, {"xuat_hien": True, "quan_he_voi_mit": "mới xuất hiện"})
    so["phan_cuoi"] = dang["phan"]; so["tap_cuoi"] += len(dang["tap"]); so["ngay_phan_cuoi"] = dang["ngay"]
    so["tom_tat_phan"] = (so["tom_tat_phan"] + [{"phan": dang["phan"], "ten": kh["ten_phan"], "ngay": dang["ngay"],
                                                  "tap": [{"ma": t["ma"], "tom_tat": t["tom_tat"]} for t in dang["tap"]]}])[-6:]
    for t, k in zip(dang["tap"], kh["tap"]):
        so["da_dung"].append({"tap": t["ma"], "nguoi": k.get("nguoi_be_tac"), "be_tac": k.get("be_tac"),
                              "nang_luc": k.get("nang_luc_id"), "cong_cu_vong": k.get("cong_cu_vong")})
        so["nguoi"].setdefault(k.get("nguoi_be_tac"), {"xuat_hien": True, "quan_he_voi_mit": ""})["xuat_hien"] = True
    for q in kh.get("thay_doi_quan_he") or []:
        so["nguoi"].setdefault(q["nguoi"], {})["quan_he_voi_mit"] = q["quan_he_moi"]; so["nguoi"][q["nguoi"]]["xuat_hien"] = True
    so["cong_cu_vong_da_mo"] += [x for x in kh.get("cong_cu_vong_moi") or [] if x and x not in so["cong_cu_vong_da_mo"]]
    so["moc_mo"] = kh.get("moc_mo_sau") or so["moc_mo"]; so["mach_mua"] = kh.get("mach_mua_sau") or so["mach_mua"]
    SO.write_text(json.dumps(so, ensure_ascii=False, indent=1))


def main(che_do):
    so = json.loads(SO.read_text()); dong = {"luc": datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z", "che_do": che_do}
    try:
        dang = json.loads(DANG.read_text()) if DANG.exists() else None
        if dang:
            log("Làm tiếp phần đang dở:", dang["ma_phan"], "— đã có", len(dang["tap"]), "tập")
        if not dang or not dang.get("xong_kich_ban"):
            dang = sinh_kich_ban(so, dang); luu(dang, f"NHÀ MÍT {dang['ma_phan']}: đủ kịch bản 3 tập")
        dong.update({"ma_phan": dang["ma_phan"], "ten": dang["ke_hoach"]["ten_phan"], "tap": [t["ma"] for t in dang["tap"]], "diem_cham": dang.get("diem_cham")})
        if che_do == "lam_tiep":
            kq = dung_phan(dang); ghi_so(dang); DANG.unlink()
            dong.update({"ket_qua": "xong", "phim": XEM.format(dang["ma_phan"]), "tap_le": [XEM.format(t["ma"]) for t in dang["tap"]],
                         "thoi_luong_giay": kq.get("thoi_luong")})
        else:
            dong["ket_qua"] = "kich_ban_xong"
    except T.DungLai as e:
        dong.update({"ket_qua": "dung", "ly_do": str(e)}); log("DỪNG:", e)
    except Exception as e:  # lỗi code: vẫn ghi nhật ký + chi phí đã tiêu rồi mới báo lỗi
        import traceback; traceback.print_exc()
        dong.update({"ket_qua": "dung", "ly_do": f"lỗi máy: {type(e).__name__}: {e}"})
    dong["usd_luot_nay"] = T.tong_chi(); dong["usd_gpt"] = round(T.CHI["gpt"], 4); dong["usd_anh_giong"] = round(T.CHI["anh_giong"], 4)
    dong["mo_hinh"] = sorted(T.DUNG)
    with open(NHAT_KY, "a") as f:
        f.write(json.dumps(dong, ensure_ascii=False) + "\n")
    git_day(f"NHÀ MÍT: {dong.get('ma_phan', '')} {dong['ket_qua']}")
    log(json.dumps(dong, ensure_ascii=False, indent=1))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write("```json\n" + json.dumps(dong, ensure_ascii=False, indent=1) + "\n```\n")
    if dong["ket_qua"] == "dung":
        sys.exit(1)


DANG_CHAY_TU = datetime.datetime.utcnow().isoformat(timespec="seconds") + "Z"
if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "lam_tiep")
