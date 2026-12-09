"""Bước 1 — gom nguyên liệu của ngày (code, không tốn tiền): lịch thật, thời tiết + không khí Hà Nội thật, sổ đời Mít.
Nguồn thời tiết: Open-Meteo (miễn phí, không cần khóa). Lỗi mạng → ghi rõ 'không lấy được', không bịa số."""
import datetime, json, urllib.request
from pathlib import Path
import lich

GOC = Path(__file__).parent
HN = (21.0285, 105.8542)

WMO = {0: "trời quang", 1: "gần quang", 2: "có mây", 3: "nhiều mây, âm u", 45: "sương mù", 48: "sương mù đóng băng",
       51: "mưa phùn nhẹ", 53: "mưa phùn", 55: "mưa phùn dày", 56: "mưa phùn lạnh", 57: "mưa phùn lạnh dày",
       61: "mưa nhỏ", 63: "mưa vừa", 65: "mưa to", 66: "mưa lạnh", 67: "mưa lạnh to", 71: "tuyết nhẹ", 73: "tuyết", 75: "tuyết dày",
       80: "mưa rào nhẹ", 81: "mưa rào", 82: "mưa rào rất to", 95: "dông", 96: "dông kèm mưa đá", 99: "dông mạnh kèm mưa đá"}


def _lay(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "nmh-nha-mit"}), timeout=30) as r:
        return json.loads(r.read())


def thoi_tiet(d: datetime.date):
    """Hôm qua, hôm nay, ngày mai + theo buổi hôm nay — để máy thấy BIẾN ĐỔI, không chỉ một con số."""
    try:
        u = (f"https://api.open-meteo.com/v1/forecast?latitude={HN[0]}&longitude={HN[1]}&timezone=Asia%2FBangkok"
             f"&start_date={(d - datetime.timedelta(days=1)).isoformat()}&end_date={(d + datetime.timedelta(days=1)).isoformat()}"
             "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,sunrise,sunset"
             "&hourly=temperature_2m,relative_humidity_2m,weather_code,apparent_temperature")
        j = _lay(u); dl = j["daily"]
        ngay = [{"ngay": dl["time"][i], "troi": WMO.get(dl["weather_code"][i], str(dl["weather_code"][i])),
                 "nhiet_thap": dl["temperature_2m_min"][i], "nhiet_cao": dl["temperature_2m_max"][i],
                 "mua_mm": dl["precipitation_sum"][i], "gio_max_kmh": dl["wind_speed_10m_max"][i],
                 "mat_troi_moc": dl["sunrise"][i][-5:], "mat_troi_lan": dl["sunset"][i][-5:]} for i in range(len(dl["time"]))]
        h = j["hourly"]; buoi = []
        for gio in (6, 9, 12, 15, 18, 21):
            k = h["time"].index(f"{d.isoformat()}T{gio:02d}:00")
            buoi.append({"gio": f"{gio:02d}:00", "nhiet": h["temperature_2m"][k], "cam_giac": h["apparent_temperature"][k],
                         "do_am": h["relative_humidity_2m"][k], "troi": WMO.get(h["weather_code"][k], "")})
        kq = {"nguon": "Open-Meteo", "hom_qua_nay_mai": ngay, "hom_nay_theo_buoi": buoi}
    except Exception as e:
        return {"loi": f"không lấy được thời tiết thật ({type(e).__name__})"}
    try:
        a = _lay(f"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={HN[0]}&longitude={HN[1]}&timezone=Asia%2FBangkok"
                 f"&hourly=pm2_5,us_aqi&start_date={d.isoformat()}&end_date={d.isoformat()}")["hourly"]
        aqi = [x for x in a["us_aqi"] if x is not None]; pm = [x for x in a["pm2_5"] if x is not None]
        kq["khong_khi"] = {"aqi_us_cao_nhat": max(aqi) if aqi else None, "aqi_us_thap_nhat": min(aqi) if aqi else None,
                           "pm2_5_tb": round(sum(pm) / len(pm), 1) if pm else None,
                           "ghi_chu": "AQI Mỹ: >100 không tốt cho nhóm nhạy cảm, >150 không tốt, >200 rất không tốt"}
    except Exception as e:
        kq["khong_khi"] = {"loi": f"không lấy được ({type(e).__name__})"}
    return kq


def gom(d: datetime.date, so: dict):
    tt = lich.thong_tin_ngay(d)
    hom_qua = so.get("nhat_ky_chuyen", [])[-1:]  # chuyện ngày liền trước
    return {
        "ngay": tt,
        "thoi_tiet_ha_noi": thoi_tiet(d),
        "mit": so.get("mit", {}),
        "nguoi": so.get("nguoi", {}),
        "vong_da_lo_kha_nang": so.get("vong_da_lo", []),
        "noi_chon_da_biet": so.get("noi_chon", []),
        "nep_da_lap": so.get("nep_da_lap", []),
        "chuyen_dang_treo": so.get("chuyen_treo", []),
        "hat_da_gieo": so.get("hat_gieo", []),
        "chuyen_hom_truoc": hom_qua,
        "chuyen_gan_day": [{k: c.get(k) for k in ("ngay", "ten", "tom_tat", "dang")} for c in so.get("nhat_ky_chuyen", [])[-7:]],
    }


if __name__ == "__main__":
    import sys
    d = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date.today()
    so = json.loads((GOC / "so_ngay.json").read_text()) if (GOC / "so_ngay.json").exists() else {}
    print(json.dumps(gom(d, so), ensure_ascii=False, indent=1))
