"""Claude Code 훅용 자동 git 동기화.

  python scripts/git_sync.py pull   # 세션 시작: git pull --ff-only (autostash)
  python scripts/git_sync.py push   # 응답 종료: 변경분 자동 커밋 + 푸시

안전장치: 토큰/키 패턴이 있는 변경, 5MB 초과 파일은 커밋에서 제외한다.
실패해도 항상 exit 0 (세션을 막지 않는다). 상태는 JSON systemMessage로 알린다.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_BYTES = 5 * 1024 * 1024
SECRET_RE = re.compile(
    r"(EAA[A-Za-z0-9]{40,}|IGAA[A-Za-z0-9_-]{40,}|AIza[0-9A-Za-z_-]{35}|"
    r"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AQ\.[A-Za-z0-9_-]{40,}|"
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----)"
)


def git(*a, check=False):
    p = subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    if check and p.returncode:
        raise RuntimeError((p.stderr or p.stdout).strip())
    return p


def say(msg):
    print(json.dumps({"systemMessage": msg}, ensure_ascii=False))


def pull():
    p = git("pull", "--ff-only", "--autostash")
    out = (p.stdout + p.stderr).strip().splitlines()
    if p.returncode:
        say("git pull 실패(수동 확인 필요): " + (out[-1] if out else ""))
    elif "Already up to date" not in p.stdout:
        say("git pull: 새 변경 반영됨")


def push():
    git("add", "-A")
    staged = git("diff", "--cached", "--name-only", "-z").stdout.split("\0")
    skipped = []
    for f in filter(None, staged):
        path = os.path.join(ROOT, f)
        too_big = os.path.isfile(path) and os.path.getsize(path) > MAX_BYTES
        diff = git("diff", "--cached", "-U0", "--", f).stdout
        added = "\n".join(l for l in diff.splitlines() if l.startswith("+") and not l.startswith("+++"))
        if too_big or SECRET_RE.search(added):
            git("reset", "-q", "--", f)
            skipped.append(f)
    names = [n for n in git("diff", "--cached", "--name-only").stdout.splitlines() if n]
    note = f" (제외: {', '.join(skipped)})" if skipped else ""
    if not names:
        if skipped:
            say("자동 커밋 건너뜀 — 비밀키 의심/대용량 파일 제외됨: " + ", ".join(skipped))
        return
    head = ", ".join(os.path.basename(n) for n in names[:3]) + (f" 외 {len(names)-3}개" if len(names) > 3 else "")
    c = git("commit", "-q", "-m", f"auto: {head}")
    if c.returncode:
        say("자동 커밋 실패: " + (c.stderr or c.stdout).strip()[:200])
        return
    git("pull", "--rebase", "--autostash")
    p = git("push")
    if p.returncode:
        say("자동 커밋 완료, 푸시 실패(수동 확인): " + p.stderr.strip().splitlines()[-1][:200] + note)
    else:
        say(f"자동 커밋·푸시: {head}{note}")


if __name__ == "__main__":
    try:
        {"pull": pull, "push": push}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: None)()
    except Exception as e:  # never block the session
        say(f"git_sync 오류: {e}")
    sys.exit(0)
