"""Lõi dùng chung: gọi GPT qua trạm trung chuyển, trần chi phí, kho trạng thái SQLite.
Không chứa nội dung truyện nào."""
import json, os, sqlite3, threading, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent
RELAY = os.environ.get("RELAY_URL", "https://nmh-story-lab.netlify.app/.netlify/functions/gpt")
TOKEN_FILE = Path(os.environ.get("LAB_TOKEN_FILE", "/home/claude/story-lab/.lab_token"))
COST_FILE = ROOT / "chi_phi.json"
BUDGET_USD = float(os.environ.get("BUDGET_USD", "5.0"))  # trần mỗi tháng (anh Hải duyệt 09/12/2026)
THANG = time.strftime("%Y-%m")
# Giá niêm yết USD / 1 triệu token (vào, ra). Kiểm lại khi đổi model.
PRICE = {"gpt-4.1": (2.0, 8.0), "gpt-4.1-mini": (0.4, 1.6)}
MODEL_SANG_TAO = "gpt-4.1"
MODEL_RE = "gpt-4.1-mini"
_LOCK = threading.Lock()


class HetNganSach(Exception):
    pass


def _doc():
    d = json.loads(COST_FILE.read_text()) if COST_FILE.exists() else {}
    return d if d.get("thang") == THANG else {"thang": THANG, "usd": 0.0, "goi": 0}


def da_chi():
    return _doc()["usd"]


def _ghi_chi(model, u):
    pin, pout = PRICE[model]
    usd = u.get("prompt_tokens", 0) / 1e6 * pin + u.get("completion_tokens", 0) / 1e6 * pout
    with _LOCK:
        d = _doc()
        d["usd"] = round(d["usd"] + usd, 5)
        d["goi"] += 1
        COST_FILE.write_text(json.dumps(d))


def goi(system, user, model=MODEL_RE, temperature=0.7):
    if da_chi() >= BUDGET_USD:
        raise HetNganSach(f"Đã chạm trần {BUDGET_USD} USD")
    body = {"model": model, "temperature": temperature,
            "response_format": {"type": "json_object"},
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    if os.environ.get("OPENAI_API_KEY"):
        url, headers = "https://api.openai.com/v1/chat/completions", {
            "Content-Type": "application/json", "Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]}
    else:
        url, headers = RELAY, {"Content-Type": "application/json", "x-lab-token": TOKEN_FILE.read_text().strip()}
    for lan in range(3):
        try:
            req = urllib.request.Request(url, json.dumps(body).encode(), headers)
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read())
            _ghi_chi(model, data.get("usage", {}))
            return json.loads(data["choices"][0]["message"]["content"])
        except HetNganSach:
            raise
        except Exception as e:
            if lan == 2:
                raise
            time.sleep(3 * (lan + 1))


class Kho:
    """Trạng thái chung: mỗi thực thể là một bản ghi JSON theo loại (lược đồ ở design/state_schema.json).
    Mở kết nối mới cho mỗi thao tác: file kho nằm trong repo và bị git thay thế khi pull/rebase,
    nên không được giữ một kết nối mở lâu (kết nối cũ sẽ trỏ vào file đã bị xóa và thành chỉ-đọc)."""
    LOAI = ("vung", "luat", "cong_dong", "nhan_vat", "quan_he", "su_kien", "tuyen_treo", "doan", "chan_troi")

    def __init__(self, path):
        self.path = str(path)
        with sqlite3.connect(self.path) as db:
            db.execute("create table if not exists tt(loai text, id text, data text, primary key(loai, id))")

    def ghi(self, loai, ban_ghi):
        assert loai in self.LOAI, loai
        with sqlite3.connect(self.path) as db:
            db.execute("insert or replace into tt values(?,?,?)",
                       (loai, ban_ghi["id"], json.dumps(ban_ghi, ensure_ascii=False)))

    def lay(self, loai):
        with sqlite3.connect(self.path) as db:
            return [json.loads(r[0]) for r in db.execute("select data from tt where loai=?", (loai,))]

    def tat_ca(self):
        return {l: self.lay(l) for l in self.LOAI}
