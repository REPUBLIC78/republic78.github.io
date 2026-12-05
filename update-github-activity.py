"""Export the public GitHub contribution calendar used by the profile."""

import json
import re
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import Request, urlopen


class ContributionCalendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.days = {}
        self.counts = {}
        self.current_tooltip = None

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "td" and "ContributionCalendar-day" in attrs.get("class", "").split():
            self.days[attrs["id"]] = (date.fromisoformat(attrs["data-date"]), int(attrs["data-level"]))
        if tag == "tool-tip":
            self.current_tooltip = attrs.get("for")

    def handle_endtag(self, tag):
        if tag == "tool-tip":
            self.current_tooltip = None

    def handle_data(self, data):
        if self.current_tooltip:
            match = re.match(r"\s*(No|[\d,]+) contributions? on ", data)
            if match:
                count = match[1]
                self.counts[self.current_tooltip] = 0 if count == "No" else int(count.replace(",", ""))


if len(sys.argv) > 1:
    html = Path(sys.argv[1]).read_text(encoding="utf-8-sig")
else:
    request = Request(
        "https://github.com/users/REPUBLIC78/contributions",
        headers={"Accept-Language": "en", "User-Agent": "Republic78 contribution calendar"},
    )
    with urlopen(request, timeout=30) as response:
        html = response.read().decode("utf-8")

calendar = ContributionCalendar()
calendar.feed(html)
days = sorted((day, level, calendar.counts.get(key)) for key, (day, level) in calendar.days.items())
# GitHub can include the opening Sunday before the one-year window.
if not 364 <= len(days) <= 373 or any(
    level not in range(5) or count is None or bool(level) != bool(count)
    or (index and (day - days[index - 1][0]).days != 1)
    for index, (day, level, count) in enumerate(days)
):
    raise SystemExit("GitHub did not return a complete calendar")

snapshot = {
    "from": days[0][0].isoformat(),
    "through": days[-1][0].isoformat(),
    "active": {day.isoformat(): [level, count] for day, level, count in days if level},
}
Path(__file__).with_name("github-activity.json").write_text(
    json.dumps(snapshot, separators=(",", ":")) + "\n", encoding="utf-8"
)
print(f"Exported {sum(count for _, _, count in days)} contributions through {snapshot['through']}")
