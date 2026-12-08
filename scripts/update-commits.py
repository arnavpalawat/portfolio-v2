#!/usr/bin/env python3
"""Refresh the commit-history section in site/index.html from GitHub.

Needs the GitHub CLI, logged in (`gh auth login`). Run from the repo root:

    python3 scripts/update-commits.py [github-login]

It asks GitHub for the last year of the contribution calendar plus commit
counts per public repository, then rewrites the JSON block between the
`commits-data` markers in site/index.html. Private repositories are never
named; their contributions only show up as counts on the calendar, the
same way they do on a GitHub profile.
"""
import datetime
import json
import pathlib
import re
import subprocess
import sys

LOGIN = sys.argv[1] if len(sys.argv) > 1 else "arnavpalawat"
PAGE = pathlib.Path(__file__).resolve().parent.parent / "site" / "index.html"

QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
      commitContributionsByRepository(maxRepositories: 25) {
        repository { name isPrivate isFork }
        contributions { totalCount }
      }
    }
  }
}
"""


def fetch():
    out = subprocess.run(
        ["gh", "api", "graphql", "-f", f"query={QUERY}", "-F", f"login={LOGIN}"],
        check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)["data"]["user"]["contributionsCollection"]


def build(c):
    days = [d for w in c["contributionCalendar"]["weeks"] for d in w["contributionDays"]]
    repos = [
        [r["repository"]["name"], r["contributions"]["totalCount"]]
        for r in c["commitContributionsByRepository"]
        if not r["repository"]["isPrivate"] and not r["repository"]["isFork"]
    ]
    repos.sort(key=lambda r: -r[1])
    return {
        "user": LOGIN,
        "updated": datetime.date.today().isoformat(),
        "start": days[0]["date"],
        "counts": [d["contributionCount"] for d in days],
        "total": c["contributionCalendar"]["totalContributions"],
        "commits": c["totalCommitContributions"],
        "repos": repos[:6],
    }


def main():
    data = build(fetch())
    html = PAGE.read_text()
    block = json.dumps(data, separators=(",", ":"))
    pattern = re.compile(
        r'(<script type="application/json" id="commits-data">)(.*?)(</script>)', re.S
    )
    if not pattern.search(html):
        sys.exit("commits-data block not found in site/index.html")
    html = pattern.sub(lambda m: m.group(1) + block + m.group(3), html, count=1)
    PAGE.write_text(html)
    print(f"{data['total']} contributions, {data['commits']} commits, "
          f"{len(data['counts'])} days from {data['start']}; updated {PAGE.name}")


if __name__ == "__main__":
    main()
