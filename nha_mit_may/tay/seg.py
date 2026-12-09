import sys, json, copy; sys.path.insert(0, __import__("os").path.dirname(__file__)); from chibi import *
loi, canh, n = {}, [], 0
for ma in ("MIT-001C", "MIT-002C", "MIT-003C"):
    k = json.load(open(f"{R}/phim/{ma}/kich_ban.json")); m = {}
    for old, v in k["loi"].items():
        n += 1; m[old] = f"l{n:02d}"; loi[m[old]] = v
    for c in k["canh"]:
        c = copy.deepcopy(c); c["loi"] = [m[x] for x in c["loi"]]
        for v in c.get("nv", []):
            v["dong"] = [{**d, "luc": m[d["luc"]]} for d in v["dong"]]
            if "doi" in v: v["doi"] = {m[a]: b for a, b in v["doi"].items()}
        canh.append(c)
n += 1; loi[f"l{n:02d}"] = L("ke", "Còn tiếp…"); canh[-1]["loi"].append(f"l{n:02d}")
dong_goi("MIT-PHAN1", "Phần 1 · Ba mươi nghìn", loi, canh, [], mo="l01")
