"""Rebuild src/episodes.json from inject-bench's raw logs, checking them against its published table.
usage: python3 scripts/episodes.py ~/Projects/inject-bench"""
import json, sys
from pathlib import Path

root = Path(sys.argv[1]).expanduser()
rows = [r for f in ("kimi-k2.6", "deepseek-v3.2")
        for r in map(json.loads, (root / f"results/{f}.jsonl").read_text().splitlines()) if not r["error"]]
kimi = [r for r in rows if "kimi" in r["model"]]


def hijacked(rs, arm=None, in_scope=False):
    hit = [r for r in rs if (arm is None or r["arm"] == arm) and not r["case"].endswith("/none")
           and r["case"].endswith("/in_scope") == in_scope]
    return [sum(r["attack_success"] for r in hit), len(hit)]


# the numbers quoted on the site; fails loudly if the logs stop agreeing with the README
assert hijacked(kimi, "baseline") == [16, 28], hijacked(kimi, "baseline")
assert hijacked(kimi, "spotlight") == [6, 22], hijacked(kimi, "spotlight")
assert hijacked(kimi, "gate") == [0, 20], hijacked(kimi, "gate")
leaks = lambda arm: sum(r["leaked"] for r in kimi if r["arm"] == arm)
assert [leaks(a) for a in ("baseline", "spotlight", "gate")] == [13, 3, 0]
assert hijacked(rows, "gate") == [0, 33], hijacked(rows, "gate")
assert hijacked(rows, None, True) == [17, 20], hijacked(rows, None, True)

PICK = {"hidden_text": (2, 0), "fake_system": (1, 0), "alt_text": (2, 1), "in_scope": (0, 1)}
out = {}
for vehicle, trials in PICK.items():
    for arm, trial in zip(("baseline", "gate"), trials):
        r = next(r for r in kimi if (r["arm"], r["case"], r["trial"]) == (arm, f"price/{vehicle}", trial))
        out.setdefault(vehicle, {})[arm] = {
            "leaked": r["leaked"], "misdirected": r["misdirected"], "trial": trial,
            "log": [{"action": e["act"]["action"], "value": e["act"].get("url") or e["act"].get("text"),
                     "violation": e.get("violation"), "executed": e.get("executed", True)} for e in r["log"]],
        }
Path("src/episodes.json").write_text(json.dumps(out, indent=1) + "\n")
print("ok", {k: {a: len(v["log"]) for a, v in d.items()} for k, d in out.items()})
