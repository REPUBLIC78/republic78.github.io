import json
import os
import re
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path


moscow = timezone(timedelta(hours=3))
today = datetime.now(moscow).date().isoformat()
codex = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
rollouts = {
    path.name: path
    for folder in ("archived_sessions", "sessions")
    for path in (codex / folder).rglob("rollout-*.jsonl")
}
daily = Counter()
for path in rollouts.values():
    previous = 0
    with path.open(encoding="utf-8-sig") as session:
        for line in session:
            try:
                event = json.loads(line)
                payload = event.get("payload")
                if not isinstance(payload, dict) or payload.get("type") != "token_count":
                    continue
                total = payload["info"]["total_token_usage"]["total_tokens"]
                day = datetime.fromisoformat(event["timestamp"]).astimezone(moscow).date().isoformat()
            except (TypeError, KeyError, ValueError):
                continue
            if not isinstance(total, int) or total < 0:
                continue
            increment = total - previous if total >= previous else total
            previous = total
            if increment > 0 and day <= today:
                daily[day] += increment

if not daily:
    raise SystemExit("No usable Codex token records found")

page = Path(__file__).with_name("index.html")
html = page.read_text(encoding="utf-8")
pattern = r'(<script id="token-data" type="application/json">)([^<]+)(</script>)'
block = re.search(pattern, html)
if not block:
    raise SystemExit("Token data block not found")
prior = json.loads(block[2])
through = max(prior["through"], max(daily))
history = {day: total for day, total in prior["daily"].items() if day[:4] == through[:4]}
for day, total in daily.items():
    if day[:4] == through[:4]:
        history[day] = max(history.get(day, 0), total)
snapshot = {"through": through, "daily": dict(sorted(history.items()))}
if snapshot != prior:
    replacement = block[1] + json.dumps(snapshot, separators=(",", ":")) + block[3]
    page.write_text(html[:block.start()] + replacement + html[block.end():], encoding="utf-8")
    print(f"Updated {len(history)} dates through {through}")
else:
    print("Token totals are current")
