#!/usr/bin/env python3
"""Refresh the commit-history section in site/index.html from GitHub.

Needs the GitHub CLI, logged in (`gh auth login`). Run from the repo root:

    python3 scripts/update-commits.py [github-login]

It asks GitHub for the last year of the contribution calendar plus
every commit in a public repository, then rewrites the JSON block between the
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

# Commits to leave out of the public list (full or short SHAs).
HIDE = {
    "6bc8db284865bb57cae55bf19297c7bd08f31a62",  # portfolio-v2: early research commit
}

QUERY = """
query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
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


def fetch_commits(since):
    """Every commit authored in a public repo since `since` (GitHub's commit search)."""
    out = subprocess.run(
        ["gh", "api", "-X", "GET", "search/commits",
         "-f", f"q=author:{LOGIN} committer-date:>={since}",
         "-f", "sort=committer-date", "-f", "order=desc", "-f", "per_page=100", "--paginate",
         "--jq", ".items[] | select(.repository.private | not) | "
                 "[.commit.committer.date, .repository.name, (.commit.message | split(\"\\n\")[0]), .sha]"],
        check=True, capture_output=True, text=True,
    ).stdout
    rows = [json.loads(line) for line in out.splitlines() if line.strip()]
    seen, commits = set(), []
    for date, repo, msg, sha in rows:
        if sha in seen or any(sha.startswith(h) for h in HIDE):
            continue
        seen.add(sha)
        commits.append([date[:10], repo, msg[:140], sha[:7]])
    commits.sort(key=lambda c: c[0], reverse=True)
    return commits


def build(c):
    days = [d for w in c["contributionCalendar"]["weeks"] for d in w["contributionDays"]]
    return {
        "user": LOGIN,
        "updated": datetime.date.today().isoformat(),
        "start": days[0]["date"],
        "counts": [d["contributionCount"] for d in days],
        "total": c["contributionCalendar"]["totalContributions"],
        "commits": c["totalCommitContributions"],
        "log": fetch_commits(days[0]["date"]),
    }


def main():
    data = build(fetch())
    html = PAGE.read_text()
    block = json.dumps(data, separators=(",", ":")).replace("</", "<\\/")  # safe inside <script>
    pattern = re.compile(
        r'(<script type="application/json" id="commits-data">)(.*?)(</script>)', re.S
    )
    if not pattern.search(html):
        sys.exit("commits-data block not found in site/index.html")
    html = pattern.sub(lambda m: m.group(1) + block + m.group(3), html, count=1)
    PAGE.write_text(html)
    print(f"{data['total']} contributions, {data['commits']} commits, "
          f"{len(data['log'])} public commits listed, "
          f"{len(data['counts'])} days from {data['start']}; updated {PAGE.name}")


if __name__ == "__main__":
    main()
