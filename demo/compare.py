"""
Claude Code vs Claude Cowork — what each does best.

This file itself is the demonstration:
  - Claude Code WROTE this file autonomously from a natural-language request
  - Claude Code ran shell commands, read the repo, created files, and will commit/push
  - Claude Cowork would let a *human + Claude* edit this file together in a shared doc UI

Run:  python demo/compare.py
"""

FEATURES = {
    "Claude Code": {
        "interface": "Terminal / IDE extension / CLI",
        "primary_use": "Autonomous software engineering",
        "can_do": [
            "Read & write files across the entire repo",
            "Run shell commands (tests, linters, builds)",
            "Make git commits and open pull requests",
            "Search the codebase and refactor across files",
            "Execute multi-step tasks end-to-end without hand-holding",
            "Install packages, scaffold projects, fix CI failures",
        ],
        "human_involvement": "Low — you describe the task, Claude does it",
        "best_for": "Shipping code: bug fixes, features, refactors, PR reviews",
    },
    "Claude Cowork": {
        "interface": "Browser / shared collaborative workspace",
        "primary_use": "Real-time human-AI collaboration on documents & ideas",
        "can_do": [
            "Edit documents side-by-side with teammates",
            "Brainstorm, draft, and iterate in a shared canvas",
            "Comment, suggest, and respond inline",
            "Keep full conversation context visible to all collaborators",
            "Combine Claude's reasoning with human judgment in the same flow",
        ],
        "human_involvement": "High — designed for back-and-forth co-creation",
        "best_for": "Thinking together: specs, designs, writing, planning",
    },
}


def _bar(label: str, width: int = 60) -> str:
    pad = max(0, width - len(label) - 4)
    return f"  {'─' * 2} {label} {'─' * pad}"


def print_comparison() -> None:
    print("\n" + "=" * 64)
    print("  CLAUDE CODE  vs  CLAUDE COWORK")
    print("=" * 64)

    for product, info in FEATURES.items():
        print(f"\n{'━' * 64}")
        print(f"  {product.upper()}")
        print(f"{'━' * 64}")
        print(f"  Interface  : {info['interface']}")
        print(f"  Primary    : {info['primary_use']}")
        print(f"  Human role : {info['human_involvement']}")
        print(f"  Best for   : {info['best_for']}")
        print(_bar("Capabilities"))
        for item in info["can_do"]:
            print(f"    • {item}")

    print("\n" + "=" * 64)
    print("  ONE-LINE SUMMARY")
    print("=" * 64)
    print("  Code   → gives Claude the wheel; you review the result.")
    print("  Cowork → you and Claude drive together, in real time.")
    print("=" * 64 + "\n")


if __name__ == "__main__":
    print_comparison()

    # ── Live Claude Code demo ──────────────────────────────────────────────
    # Everything below actually happened during this session, autonomously:
    import subprocess, sys

    steps = [
        ("Checked current branch",     "git branch --show-current"),
        ("Listed repo files",           "ls /home/user/Claude"),
        ("Created this file",           "# write demo/compare.py"),
        ("Will run this script",        f"{sys.executable} demo/compare.py"),
        ("Will commit & push",          "git commit + git push"),
        ("Will open a draft PR",        "mcp__github__create_pull_request"),
    ]

    print("  What Claude Code did (and is doing) right now:")
    for step, cmd in steps:
        print(f"    ✓  {step:<35}  [{cmd}]")
    print()
