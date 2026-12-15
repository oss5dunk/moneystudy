# 새 PC에서 작업 준비하기

이 프로젝트(쉬운 경제 릴스)를 다른 Windows PC에서도 이어서 작업하기 위한 안내입니다.
비밀값(토큰, API 키)은 git에 없으므로 **직접 옮기는 단계**가 따로 있습니다.

## 저장소 3개 (모두 GitHub `oss5dunk` 계정)

| 저장소 | 공개 | 내용 |
|---|---|---|
| `moneystudy` | 공개 | Remotion 프로젝트, 스크립트, 대본(`plans/`), 게시 워크플로 (이 저장소) |
| `youtube-skills` | 공개 | Claude 스킬(`youtube-to-reels`, `qwen3-tts`, `watch-youtube` 등) |
| `moneystudy-private` | **비공개** | 목소리 샘플, 캐릭터 이미지, 업로드 자료, Claude 메모리 |

> 영상·썸네일·TTS 캐시는 어디에도 저장하지 않습니다. 업로드가 확인되면 버려도 되고, 필요하면 다시 만듭니다.

## 폴더 구조 (같은 경로를 권장)

스크립트가 `repo` 기준 상대 경로를 쓰고, Claude의 프로젝트 메모리도 폴더 경로로 구분됩니다. 가능하면 이 PC와 같은 경로를 쓰세요.

```
D:\Claude\moneystudy\
├─ .env                  ← 비밀값 (git에 없음, 직접 복사)
├─ repo\                 ← git 저장소 + Remotion 프로젝트
├─ media\{drafts,ready,posted,cache}\   ← 영상 작업 폴더 (git에 없음)
├─ inbox\                ← 업로드한 자료
└─ keep\                 ← 원본 이미지 등
D:\Claude\youtube-skills\   ← 스킬 저장소
```

## 한 번에 설치하기 (권장)

### 1. 도구 설치
관리자가 아닌 일반 PowerShell에서 (이미 있으면 건너뜁니다).
```powershell
winget install Git.Git
winget install GitHub.cli
winget install OpenJS.NodeJS
winget install Python.Python.3.12
```
설치 후 **새 터미널**을 엽니다. ffmpeg는 따로 없어도 됩니다(파이썬 패키지가 대신함).

### 2. GitHub 로그인
```powershell
gh auth login          # oss5dunk 계정으로 브라우저 인증
```
비공개 저장소를 받으려면 이 로그인이 필요합니다.

### 3. 설치 스크립트 실행
```powershell
gh repo clone oss5dunk/moneystudy D:\Claude\moneystudy\repo
cd D:\Claude\moneystudy\repo
powershell -ExecutionPolicy Bypass -File scripts\setup-new-pc.ps1 -DryRun   # 먼저 무엇을 하는지만 확인
powershell -ExecutionPolicy Bypass -File scripts\setup-new-pc.ps1
```
스크립트가 하는 일:
1. 도구 확인 → 2. GitHub 로그인 확인 → 3. 폴더 만들기 → 4. 저장소 받기
5. 스킬 설치(`~/.claude/skills`) → 6. 비공개 에셋 복원(목소리·캐릭터·메모리)
7. 파이썬 패키지와 TTS 환경 설치 → 8. `npm install`

옵션: `-Root <경로>`(다른 위치), `-SkipTts`(TTS 환경 생략), `-DryRun`(실제 변경 없이 단계만 출력).
**주의:** TTS 환경(`qwen-tts`, `torch`)은 용량이 크고(약 1.4GB), TTS 모델(약 6GB)은 첫 음성 생성 때 자동으로 내려받습니다. 디스크 여유 10GB 이상을 권장합니다.

### 4. 직접 해야 하는 단계 (비밀값)
```powershell
# (1) .env 를 이 PC의 D:\Claude\moneystudy\.env 로 복사 (USB, 비밀번호 관리자 등)
#     변수 이름은 비공개 저장소의 .env.example 참고:
#     IG_ACCESS_TOKEN, IG_USER_ID, IG_APP_ID, IG2_APP_SECRET

# (2) Gemini 키를 사용자 환경변수로 설정 (새 터미널에서 적용됨)
[Environment]::SetEnvironmentVariable("GEMINI_API_KEY","<키 값>","User")
```
- `.env`는 Instagram 조회(`check_status.py`) 등에만 필요합니다. 실제 게시는 GitHub Actions가 서버에서 하고, 시크릿은 저장소에 이미 등록돼 있습니다.
- Gemini 키는 AI Studio(https://aistudio.google.com/apikey)에서 발급합니다. 무료 등급은 하루 요청 한도가 있어서(모델별 약 20건) 다른 PC와 같은 키를 쓰면 한도를 같이 소모합니다.

### 5. 동작 확인
```powershell
cd D:\Claude\moneystudy\repo
npx remotion compositions src/index.ts        # 컴포지션 목록이 나오면 Remotion 정상
python scripts\check_status.py                # 큐와 최근 게시 상태 (.env 필요)
```

## 영상 만드는 순서 (요약)
자세한 내용은 [OPERATIONS.md](OPERATIONS.md) 참고.
1. `plan.py <유튜브 URL> <출력.json> [--model gemini-3.5-flash]` — Gemini 분석(일시 오류는 재시도)
2. `plans\<이름>.beats.json` 작성(장면, 소품, 포즈, 발음 `say`)
3. `python scripts\export_doodle.py plans\<이름>.beats.json --name <이름>` — TTS + BGM 믹스
4. `Composition.tsx`에 이름 등록, `media\drafts\<이름>\caption.txt` 작성
5. `python scripts\render_reel.py <이름> --doodle` → 썸네일 확인 → `python scripts\queue_reel.py <이름>`

## 두 PC를 함께 쓸 때
- 작업 전 `git pull`, 작업 후 `git add / commit / push`.
- 큐는 GitHub 릴리스(`reel-<이름>`)라서 두 PC가 공유합니다. 영상 이름(`YYYY-MM-DD-NNN`)이 겹치지 않게 번호를 나눠 쓰세요.
- Claude 메모리는 PC마다 따로입니다. 중요한 변경이 있으면 `moneystudy-private`의 `claude-memory/`에 복사해 두세요.
- 스킬을 고치면 `youtube-skills`에서 `.\sync-skills.ps1`로 올리고, 다른 PC는 `git pull` 후 `.\install-skills.ps1`.

## 문제가 생기면
- **`gh repo clone`이 404**: 비공개 저장소는 `oss5dunk` 계정으로 로그인해야 보입니다(`gh auth status`).
- **스크립트 실행이 막힘**: `-ExecutionPolicy Bypass`로 실행하세요.
- **`GEMINI_API_KEY` 인식 안 됨**: 설정 후 터미널을 새로 열어야 합니다.
- **Gemini 401 `API key not valid` (키는 맞는데)**: `google-genai`가 3.x면 안 됩니다. `python -m pip install "google-genai==2.29.0"`로 맞추세요(스크립트는 이 버전으로 검증됨).
- **Gemini 503/429**: 서버 과부하(503)는 기다렸다 재시도, 한도 초과(429)는 다음 날(한국시간 오후 5시경 초기화)까지 대기하거나 모델을 바꿔 보세요.
