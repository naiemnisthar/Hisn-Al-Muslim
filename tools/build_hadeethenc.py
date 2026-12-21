"""Build data/hadeethenc-en.json from HadeethEnc's English SQLite download.

Usage:
  1. Download https://hadeethenc.com/en/browse/download/en/sqlite and unzip it.
  2. python3 tools/build_hadeethenc.py path/to/en.sqlite

HadeethEnc's terms ask that the text is kept unchanged, the source is cited,
and the copy is refreshed when they publish a new version. So this script only
copies fields; it never edits wording. Re-run it after each HadeethEnc update.

MATCHES maps a dhikr ("chapter:item", item counted from 0, as in
data/hisn.json) to the HadeethEnc hadith it comes from. Each pair was checked
by hand: the dhikr's Arabic is found in the hadith's Arabic and the context fits.
"""
import json, sqlite3, sys, datetime, pathlib

MATCHES = {
    # Waking, wudu, home, mosque, adhan
    "6:0": 3150, "10:0": 3504, "15:1": 6272, "15:3": 10635,
    # Opening, ruku, rising, sujud, between sujud
    "16:0": 3104, "16:1": 10905, "16:2": 8280, "16:3": 8311,
    "17:1": 5212, "17:2": 6015, "17:3": 8280, "17:4": 8281,
    "18:0": 3095,
    "19:1": 5212, "19:2": 6015, "19:3": 8280, "19:4": 8281, "19:5": 5470, "19:6": 3566,
    "20:0": 65104,
    # Tashahhud and after salah
    "22:0": 3096, "24:3": 5471, "24:4": 3518, "24:10": 5486, "25:2": 6203,
    # Morning and evening
    "27:0": 65059, "27:1": 6082, "27:2": 3008, "27:3": 5490, "27:4": 5503,
    "27:9": 5485, "27:10": 3006, "27:11": 6093, "27:12": 65906, "27:16": 5516,
    "27:17": 5517, "27:18": 65905, "27:19": 5508, "27:21": 4809,
    # Sleep, witr, distress, enemies, debt, decree, the sick, dying, calamity
    "28:3": 6034, "28:8": 6335, "28:9": 5882, "32:1": 3566, "35:0": 5141,
    "36:0": 5473, "36:1": 5024, "39:0": 3303, "41:0": 5884, "46:0": 5493,
    "49:0": 6009, "49:1": 6270, "51:0": 5472, "53:0": 65772,
    # Weather, food, guests, sneezing, love, travel
    "61:1": 8956, "63:1": 3174, "65:0": 65010, "66:0": 3174,
    "70:0": 5431, "70:1": 4828, "73:0": 10110, "74:0": 58114,
    "77:0": 3433, "78:0": 3433, "89:0": 3028, "96:0": 6003, "101:0": 3058,
    "102:0": 6206, "104:0": 5932,
    # Salawat, salam, hajj
    "107:0": 65087, "107:1": 3350, "107:2": 5403, "107:3": 10553, "107:4": 6222,
    "108:0": 3361, "108:2": 5808, "115:0": 4535, "117:0": 5502, "118:0": 10622, "120:0": 10622,
    # Ruqyah, repentance, virtues of dhikr
    "124:0": 6018, "129:0": 4808, "129:1": 4809, "129:3": 3236, "129:4": 5382,
    "130:0": 5516, "130:1": 5517, "130:2": 5507, "130:3": 6211, "130:4": 3762,
    "130:5": 4201, "130:7": 5475, "130:8": 6112,
}

def main(db_path, out_path):
    db = sqlite3.connect(db_path)
    hadiths = {}
    for hid in sorted(set(MATCHES.values())):
        row = db.execute(
            "select id,title,hadeeth,explanation,hints,grade,attribution,ar_version from hadeeths where id=?", (hid,)
        ).fetchone()
        if not row:
            sys.exit(f"Hadith {hid} is missing from {db_path}")
        hadiths[str(hid)] = {
            "title": row[1].strip(),
            "hadeeth": row[2].strip(),
            "explanation": row[3].strip(),
            "hints": [h.strip() for h in json.loads(row[4] or "[]") if h.strip()],
            "grade": row[5].strip(),
            "attribution": row[6].strip(),
            "version": row[7],
            "url": f"https://hadeethenc.com/en/browse/hadith/{hid}",
        }
    out = {
        "source": "HadeethEnc.com (Encyclopedia of Translated Prophetic Hadiths), English. Text reproduced unchanged.",
        "license": "Free to republish with the source cited and the text unchanged. https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub",
        "built": datetime.date.today().isoformat(),
        "matches": MATCHES,
        "hadiths": hadiths,
    }
    pathlib.Path(out_path).write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(MATCHES)} adhkar linked to {len(hadiths)} hadiths -> {out_path}")

if __name__ == "__main__":
    here = pathlib.Path(__file__).resolve().parent.parent
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else here / "data" / "hadeethenc-en.json")
