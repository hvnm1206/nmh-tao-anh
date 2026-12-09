"""Lịch thật cho máy sáng tác NHÀ MÍT: âm lịch Việt Nam (múi giờ +7), ngày lễ, khoảng cách tới Tết, nếp tuần.
Thuật toán âm lịch: Hồ Ngọc Đức (công bố tự do), tính theo múi giờ Việt Nam. Không dùng thư viện ngoài."""
import datetime
from math import pi, sin

TZ = 7


def _jd(d, m, y):
    a = (14 - m) // 12; y2 = y + 4800 - a; m2 = m + 12 * a - 3
    jd = d + (153 * m2 + 2) // 5 + 365 * y2 + y2 // 4 - y2 // 100 + y2 // 400 - 32045
    if jd < 2299161:
        jd = d + (153 * m2 + 2) // 5 + 365 * y2 + y2 // 4 - 32083
    return jd


def _jd_sang_ngay(jd):
    if jd > 2299160:
        a = jd + 32044; b = (4 * a + 3) // 146097; c = a - (b * 146097) // 4
    else:
        b = 0; c = jd + 32082
    d = (4 * c + 3) // 1461; e = c - (1461 * d) // 4; m = (5 * e + 2) // 153
    return datetime.date(b * 100 + d - 4800 + m // 10, m + 3 - 12 * (m // 10), e - (153 * m + 2) // 5 + 1)


def _soc(k):
    T = k / 1236.85; T2 = T * T; T3 = T2 * T; dr = pi / 180
    jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
    jd1 += 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * dr)
    M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3
    Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3
    F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3
    C1 = (0.1734 - 0.000393 * T) * sin(M * dr) + 0.0021 * sin(2 * dr * M)
    C1 = C1 - 0.4068 * sin(Mpr * dr) + 0.0161 * sin(dr * 2 * Mpr)
    C1 = C1 - 0.0004 * sin(dr * 3 * Mpr)
    C1 = C1 + 0.0104 * sin(dr * 2 * F) - 0.0051 * sin(dr * (M + Mpr))
    C1 = C1 - 0.0074 * sin(dr * (M - Mpr)) + 0.0004 * sin(dr * (2 * F + M))
    C1 = C1 - 0.0004 * sin(dr * (2 * F - M)) - 0.0006 * sin(dr * (2 * F + Mpr))
    C1 = C1 + 0.0010 * sin(dr * (2 * F - Mpr)) + 0.0005 * sin(dr * (2 * Mpr + M))
    if T < -11:
        dt = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
    else:
        dt = -0.000278 + 0.000265 * T + 0.000262 * T2
    return jd1 + C1 - dt


def _ngay_soc(k):
    return int(_soc(k) + 0.5 + TZ / 24)


def _kinh_do_mt(jdn):
    T = (jdn - 2451545.0) / 36525; T2 = T * T; dr = pi / 180
    M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2
    L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2
    DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * sin(dr * M)
    DL = DL + (0.019993 - 0.000101 * T) * sin(dr * 2 * M) + 0.000290 * sin(dr * 3 * M)
    L = (L0 + DL) * dr
    return L - pi * 2 * int(L / (pi * 2))


def _cung_mt(jdn):
    return int(_kinh_do_mt(jdn - 0.5 - TZ / 24) / pi * 6)


def _thang11(y):
    off = _jd(31, 12, y) - 2415021; k = int(off / 29.530588853); nm = _ngay_soc(k)
    return _ngay_soc(k - 1) if _cung_mt(nm) >= 9 else nm


def _lech_nhuan(a11):
    k = int((a11 - 2415021.076998695) / 29.530588853 + 0.5); i = 1
    arc = _cung_mt(_ngay_soc(k + i)); last = None
    while True:
        last = arc; i += 1; arc = _cung_mt(_ngay_soc(k + i))
        if arc == last or i >= 14:
            break
    return i - 1


def am_lich(d: datetime.date):
    """→ (ngày, tháng, năm âm, nhuận?)"""
    n = _jd(d.day, d.month, d.year); k = int((n - 2415021.076998695) / 29.530588853)
    dau = _ngay_soc(k + 1)
    if dau > n:
        dau = _ngay_soc(k)
    a11 = _thang11(d.year); b11 = a11
    if a11 >= dau:
        nam = d.year; a11 = _thang11(d.year - 1)
    else:
        nam = d.year + 1; b11 = _thang11(d.year + 1)
    ngay = n - dau + 1; diff = int((dau - a11) / 29); nhuan = False; thang = diff + 11
    if b11 - a11 > 365:
        ln = _lech_nhuan(a11)
        if diff >= ln:
            thang = diff + 10; nhuan = diff == ln
    if thang > 12:
        thang -= 12
    if thang >= 11 and diff < 4:
        nam -= 1
    return ngay, thang, nam, nhuan


CAN = ["Canh", "Tân", "Nhâm", "Quý", "Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ"]
CHI = ["Thân", "Dậu", "Tuất", "Hợi", "Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi"]


def ten_nam(y):
    return f"{CAN[y % 10]} {CHI[y % 12]}"


def tet(nam_am):
    """Ngày dương của mùng 1 Tết năm âm `nam_am`."""
    d = datetime.date(nam_am, 1, 15)
    while d < datetime.date(nam_am, 3, 1):
        if am_lich(d)[:2] == (1, 1):
            return d
        d += datetime.timedelta(days=1)
    raise ValueError("không tìm được Tết")


# Mốc lịch thật của đời sống Việt Nam (dữ kiện, không phải tình tiết truyện)
LE_DUONG = {(1, 1): "Tết Dương lịch", (14, 2): "Lễ Tình nhân", (8, 3): "Quốc tế Phụ nữ", (30, 4): "Giải phóng miền Nam",
            (1, 5): "Quốc tế Lao động", (1, 6): "Quốc tế Thiếu nhi", (2, 9): "Quốc khánh", (5, 9): "khai giảng năm học",
            (20, 10): "Phụ nữ Việt Nam", (20, 11): "Nhà giáo Việt Nam", (24, 12): "đêm Noel", (25, 12): "Noel", (31, 12): "đêm giao thừa dương lịch"}
LE_AM = {(1, 1): "mùng 1 Tết Nguyên đán", (2, 1): "mùng 2 Tết", (3, 1): "mùng 3 Tết", (15, 1): "Rằm tháng Giêng",
         (10, 3): "Giỗ Tổ Hùng Vương", (5, 5): "Tết Đoan ngọ", (15, 7): "Rằm tháng Bảy, Vu Lan", (15, 8): "Tết Trung thu",
         (23, 12): "ông Công ông Táo"}
NGHI_DUONG = {(1, 1), (30, 4), (1, 5), (2, 9)}
THU = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"]


def thong_tin_ngay(d: datetime.date):
    nd, ta, na, nh = am_lich(d)
    t_toi = tet(na + 1) if (d >= tet(na)) else tet(na)
    con = (t_toi - d).days
    le = []
    if (d.day, d.month) in LE_DUONG:
        le.append(LE_DUONG[(d.day, d.month)])
    if not nh and (nd, ta) in LE_AM:
        le.append(LE_AM[(nd, ta)])
    if nd == 1 and (nd, ta) not in LE_AM:
        le.append("mùng 1 âm lịch (nhiều nhà thắp hương, đi chùa)")
    if nd == 15 and (nd, ta) not in LE_AM:
        le.append("ngày rằm (nhiều nhà thắp hương, ăn chay)")
    if 0 < con <= 1:
        le.append("đêm giao thừa Tết Nguyên đán")
    nghi_le = (d.day, d.month) in NGHI_DUONG or (ta == 1 and nd <= 3 and not nh) or (ta == 12 and con <= 2) or (nd, ta) == (10, 3)
    cuoi_tuan = d.weekday() >= 5
    sap_toi = []
    for i in range(1, 15):
        x = d + datetime.timedelta(days=i); a = am_lich(x)
        if (x.day, x.month) in LE_DUONG:
            sap_toi.append(f"{LE_DUONG[(x.day, x.month)]} (còn {i} ngày)")
        if not a[3] and (a[0], a[1]) in LE_AM:
            sap_toi.append(f"{LE_AM[(a[0], a[1])]} (còn {i} ngày)")
    return {
        "duong": d.isoformat(), "thu": THU[d.weekday()],
        "am": f"{nd}/{ta}{' (nhuận)' if nh else ''} năm {ten_nam(na)}",
        "le_hom_nay": le, "le_sap_toi_14_ngay": sap_toi,
        "con_ngay_toi_tet": con, "tet_toi": t_toi.isoformat(),
        "loai_ngay": "ngày nghỉ lễ" if nghi_le else ("cuối tuần" if cuoi_tuan else "ngày thường"),
        "mua": {12: "giữa đông", 1: "giữa đông", 2: "cuối đông – đầu xuân", 3: "xuân", 4: "cuối xuân", 5: "đầu hè", 6: "hè",
                7: "hè", 8: "cuối hè", 9: "đầu thu", 10: "thu", 11: "đầu đông"}[d.month],
    }


if __name__ == "__main__":
    import json, sys
    d = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date.today()
    print(json.dumps(thong_tin_ngay(d), ensure_ascii=False, indent=1))
