# 돈병상련 릴스 자동화 운영 메모

Instagram `@donbyeong.sangryeon`에 쉬운 경제 릴스를 하루 한 편씩 자동으로 올리는 구성입니다.
(비밀 값은 이 문서에 없습니다. 토큰은 로컬 `.env`와 저장소 Secrets에만 있습니다.)

## 자동 게시 (GitHub Actions)

- 워크플로: `.github/workflows/publish-reel.yml`, 스크립트: `scripts/publish_queued.py`
- 실행: **매일 20:00(한국 시각)에 1개** 게시 (2026-12-23부터)
  - 15분마다(매시 7,22,37,52분) 확인합니다. 18:30 이후 실행은 20:00까지 기다렸다가 올립니다.
  - GitHub 예약 실행은 가끔 누락/지연됩니다. 20:00을 놓치면 다음 날 08:00까지의 실행이 바로 올립니다.
  - 20:00 기준 3시간 전 이후에 이미 게시물이 있으면 그날은 건너뜁니다.
- **대기열** = 이 저장소의 *초안(Draft) 릴리스* `reel-<이름>`. 이름순으로 하나씩 게시하고, 올린 뒤 릴리스와 태그는 삭제됩니다.
  실패하면 초안으로 되돌아가 다음 실행에서 다시 시도합니다.
- 영상 추가: `python scripts/queue_reel.py 날짜-순번` (이 폴더에서 실행, `media/drafts/<이름>/`의 최신 버전을 올림. 특정 버전은 `--version 2`)
- 수동 실행: GitHub > Actions > publish-reel > Run workflow (dry run 체크 해제). PC 없이 휴대폰에서도 가능.
- **상태 확인**: `python scripts/check_status.py`
  - 대기열, 최근 워크플로 실행, 인스타 최근 게시물(시각/링크)을 보여 줍니다.

### 게시 일정 (2026-10-14 기준 대기열 순서)

| 예정일 (20:13) | 영상 |
|---|---|
| 10/14 | 2026-10-13-001 기회비용 |
| 10/15 | 2026-10-13-002 중앙은행과 연준 |
| 10/16 | 2026-10-13-003 IPO 기업공개 |
| 10/17 | 2026-10-14-001 레버리지 |
| 10/18 | 2026-10-14-002 선물 |
| 10/19 | 2026-10-14-003 코스피와 코스닥 |

이미 게시됨: 2026-10-11-002 배당 vs 자사주 소각 (10/13), 2026-10-11-001 펀드 vs ETF (10/13).
원본 유튜브: https://youtu.be/oUDSWlsaRiU (채널 강지영의 동그라미, 제목 "슈카가 떠먹여주는 진짜 쉬운 경제 용어 특강").
이 영상에서 뽑은 주제는 모두 영상으로 만들었습니다. 새 영상을 만들려면 다른 유튜브 링크가 필요합니다.

## 토큰

- 인스타 토큰은 2026-10-12 발급, 약 60일 후 만료 → **2026-12-초 갱신 필요**.
- 갱신 후 두 곳을 모두 바꿉니다: 로컬 `D:\Claude\moneystudy\.env`(`IG_ACCESS_TOKEN`)와 저장소 Secrets(`IG_ACCESS_TOKEN`).
  Secrets 설정은 `gh secret set IG_ACCESS_TOKEN --body <값>` (파이프 입력은 줄바꿈이 섞여 실패함).

## 노션

- 페이지: https://app.notion.com/p/3f7550b01cec803388d4f8cf0c134167 ("테스트 페이지")
- 영상 목록 DB: data source `collection://966550b0-1cec-822c-b5eb-073e6670e506`
  (이전 DB `cb1550b0-…`는 휴지통이라 사용 불가)
- 열 구성(사용자가 직접 조정함 — 이 상태를 유지): 원본 영상, 유튜버, 주제, 상태, 유튜브 제목, 캡션, 파일명, 길이(초), 인스타 링크, 제작일, 해시태그, 제목
  - `인스타 업로드` 체크박스 열은 사용자가 삭제함 → 쓰지 말고 `상태`("업로드 완료")와 `인스타 링크`로 표시.
  - 제작일 형식 YYYY/MM/DD.
- 업데이트 규칙: 올라간 영상은 상태를 "업로드 완료"로, 인스타 링크를 채웁니다. 페이지의 "영상 목록과 파일명" 표도 같이 맞춥니다.
  새 영상 3편(레버리지/선물/코스피·코스닥)의 대본 토글은 페이지에 아직 없습니다.

## 영상 제작 파이프라인 (로컬 PC)

- 프로젝트: `D:\Claude\moneystudy\repo` (git 저장소 = Remotion 프로젝트 하나, node_modules 포함)
  - 렌더링에서 바꾼 `src/` 파일은 git 사본으로 복사한 뒤 커밋합니다.
- 기획: `youtube-to-reels` 스킬 `plan.py`(Gemini, 무료 한도 하루 20회 — 한 번에 하나씩 실행). 계획 파일은 `plans/`.
- 음성: `export_remotion.py` → qwen3-tts(CPU, 영상 한 편에 약 10~15분).
- 렌더: `python scripts/render_reel.py <이름>` (매번 `media/drafts/<이름>/vN.mp4`로 새 버전 저장 + 썸네일). 캡션은 `media/drafts/<이름>/caption.txt`.
- 썸네일 제목 규칙: `Composition.tsx`의 `Thumb-*`는 line1/line2 두 줄로만 쓰고 한 줄은 한글 약 9자 이하. 글자 크기는 자동으로 줄어들고(168→100px), 그래도 안 들어가면 렌더가 오류로 멈춰요. 큐에 넣기 전에 `thumbnail.png`를 눈으로 확인하고, 이미 올라간 릴스의 커버는 API로 못 바꿔요(인스타 앱에서 수동).
- 화면 하단(viewBox y≈590 아래)은 제목 카드에 가려지므로 라벨은 그 위에 둡니다.

## 폴더 구조와 정리 (2026-10-16)
```
D:\Claude\moneystudy\
  .env            토큰 (커밋 금지)
  repo\           git 프로젝트 = Remotion 앱 + scripts + plans
  media\drafts\<이름>\   v1.mp4, v2.mp4 … 재생성한 영상(여러 번 만들어도 여기에만 쌓임), caption.txt, thumbnail.png
  media\ready\    대기열에 넣은 최종본 (업로드 대기)
  media\posted\   업로드 끝난 파일
  media\cache\    옛 작업물 (언제든 삭제 가능)
  inbox\          사용자가 올리는 파일/영상 전용
  keep\           지우면 안 되는 원본 (캐릭터 원본 등)
```
- 큰 파일은 `media\` 와 `repo\public\20*.wav`(음성)에만 있어요.
- 정리: `python scripts/cleanup_media.py` (미리보기) → `--apply` (실제 실행). 규칙: 대기열에 넣었거나 올린 영상의 재생성본은 즉시 삭제, 그 외 draft는 7일, posted/cache/음성은 14일 후 삭제. ready는 업로드되면 posted로 이동. `inbox`, `keep`은 건드리지 않아요.
