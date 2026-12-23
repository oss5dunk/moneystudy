import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
import { Doodle, DoodleThumb, DoodleTimeline } from "./Doodle";
import { Reel } from "./Reel";
import { Thumbnail } from "./Thumbnail";
import type { Timeline } from "./types";

type Props = {
  readonly file: string;
  readonly timeline: Timeline | null;
};

// Duration, fps and the timeline data come from public/<file> (written by export_remotion.py).
// One <Composition> per finished video; file names follow YYYY-MM-DD-NNN.
const calculateMetadata: CalculateMetadataFunction<Props> = async ({ props }) => {
  const res = await fetch(staticFile(props.file));
  const timeline = (await res.json()) as Timeline;
  return {
    durationInFrames: timeline.frames,
    fps: timeline.fps,
    props: { ...props, timeline },
  };
};

const calculateDoodle: CalculateMetadataFunction<{ readonly file: string; readonly timeline: DoodleTimeline | null }> = async ({ props }) => {
  const res = await fetch(staticFile(props.file));
  const timeline = (await res.json()) as DoodleTimeline;
  return { durationInFrames: timeline.frames, fps: timeline.fps, props: { ...props, timeline } };
};

const NEW_THUMBS: ReadonlyArray<{
  readonly name: string;
  readonly line1: string;
  readonly line2: string;
  readonly props: string[];
  readonly pose: "point" | "pocket" | "shrug" | "think";
  readonly tagline: string;
}> = [
  { name: "2026-12-22-001", line1: "내가 사면", line2: "왜 떨어질까?", props: ["T:매수:blue", "chartdown", "question"], pose: "shrug", tagline: "단타가 어려운 이유" },
  { name: "2026-12-22-002", line1: "주가는 올랐는데", line2: "왜 마이너스?", props: ["chartup", "T:-300만:red", "question"], pose: "think", tagline: "투자 비중의 함정" },
  { name: "2026-12-22-003", line1: "실패해도 웃어주는", line2: "팀이 이긴다", props: ["people", "check", "chartup"], pose: "point", tagline: "찰리 멍거의 조직 원칙" },
  { name: "2026-12-22-004", line1: "존경할 수 있는", line2: "리더의 조건", props: ["people", "scale", "question"], pose: "think", tagline: "찰리 멍거의 리더십" },
  { name: "2026-12-22-005", line1: "내가 안 살 건", line2: "남에게 팔지 마", props: ["shop", "T:NO:red", "coin"], pose: "pocket", tagline: "멍거의 커리어 1번 규칙" },
  { name: "2026-12-22-006", line1: "회사는 4배 컸는데", line2: "지수는 제자리였다?", props: ["building", "arrowright", "question"], pose: "shrug", tagline: "2023년 말 · 가치투자의 딜레마" },
  { name: "2026-12-22-007", line1: "국장이 안 올랐던", line2: "이유 2가지", props: ["moneybag", "split", "question"], pose: "think", tagline: "2023년 말 · 주주환원" },
  { name: "2026-12-22-008", line1: "사장도 쫓겨나는", line2: "미국 이사회", props: ["people", "arrowright", "question"], pose: "shrug", tagline: "거버넌스 · 코리아 디스카운트" },
  { name: "2026-12-22-009", line1: "왜 다들", line2: "부동산일까?", props: ["building", "scale", "stock"], pose: "think", tagline: "주식 vs 부동산" },
  { name: "2026-12-23-001", line1: "축의금 5만 원", line2: "민폐일까?", props: ["people", "T:5만?:red", "question"], pose: "shrug", tagline: "결혼식 밥값 계산" },
  { name: "2026-12-23-002", line1: "내 재산은", line2: "몇 % 늘었지?", props: ["chartup", "calendar", "check"], pose: "point", tagline: "전체 수익률과 복리" },
  { name: "2026-12-23-003", line1: "반토막 나면", line2: "얼마 벌어야?", props: ["chartdown", "T:100%:red", "question"], pose: "think", tagline: "손실이 무서운 이유" },
  { name: "2026-12-23-004", line1: "구멍부터", line2: "막아라", props: ["moneybag", "arrowdown", "split"], pose: "point", tagline: "자산 배분" },
  { name: "2026-12-23-005", line1: "방향 몰라도", line2: "되는 습관", props: ["split", "scale", "check"], pose: "point", tagline: "7대 3 리밸런싱" },
  { name: "2026-12-23-006", line1: "급한 돈으로", line2: "투자하면?", props: ["calendar", "chartdown", "question"], pose: "shrug", tagline: "투자가 어려운 이유" },
  { name: "2026-12-23-007", line1: "파생상품은", line2: "원래 보험?", props: ["stock", "scale", "question"], pose: "shrug", tagline: "위험 넘기기 · 헤지" },
  { name: "2026-12-23-008", line1: "옵션은 왜", line2: "녹아내릴까?", props: ["calendar", "chartdown", "question"], pose: "think", tagline: "만기와 시간 가치" },
  { name: "2026-12-23-009", line1: "마녀의 날", line2: "무슨 일이?", props: ["calendar", "chartup", "chartdown"], pose: "think", tagline: "만기와 제로섬" },
];

export const MyComposition = () => {
  return (
    <>
      {["2026-10-23-001", "2026-10-23-002", "2026-10-31-001", "2026-11-06-001", "2026-11-06-002", "2026-11-06-003", "2026-11-06-004", "2026-12-15-001", "2026-12-15-002", "2026-12-15-003", "2026-12-15-004", "2026-12-15-005", "2026-12-15-006", ...NEW_THUMBS.map((t) => t.name)].map((name) => (
        <Composition
          key={name}
          id={`Doodle-${name}`}
          component={Doodle}
          durationInFrames={1500}
          fps={30}
          width={1080}
          height={1920}
          calculateMetadata={calculateDoodle}
          defaultProps={{ file: `${name}.json`, timeline: null }}
        />
      ))}
      <Composition
        id="DThumb-2026-10-23-001"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "배당금 받고 팔면", line2: "공짜 돈일까?", props: ["coinstack", "question"], pose: "shrug" as const, tagline: "시가배당률 · 배당락" }}
      />
      <Composition
        id="DThumb-2026-10-23-002"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "배당 세금 폭탄", line2: "이렇게 피해요", props: ["T:50%:red", "arrowright", "T:14%:blue"], pose: "point" as const, tagline: "분리과세 · 우선주" }}
      />
      <Composition
        id="DThumb-2026-10-31-001"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "부자 되는 공식", line2: "3가지만 기억!", props: ["bill", "chartup", "calendar"], pose: "point" as const, tagline: "투자금액 · 수익률 · 복리" }}
      />
      <Composition
        id="DThumb-2026-11-06-001"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "차가운 이성", line2: "뜨거운 가슴", props: ["scale", "coin", "people"], pose: "point" as const, tagline: "기업의 사회적 책임" }}
      />
      <Composition
        id="DThumb-2026-11-06-002"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "한국만 돈이", line2: "인생 1위?", props: ["moneybag", "question", "people"], pose: "point" as const, tagline: "17개국 설문 결과" }}
      />
      <Composition
        id="DThumb-2026-11-06-003"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "ROE와 PER", line2: "딱 두 개면 끝", props: ["T:ROE:blue", "plus", "T:PER:blue"], pose: "point" as const, tagline: "주식 기초 지표" }}
      />
      <Composition
        id="DThumb-2026-11-06-004"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "싼 주식의", line2: "함정 PBR", props: ["T:PBR:blue", "arrowdown", "question"], pose: "point" as const, tagline: "주주환원 체크" }}
      />
      <Composition
        id="DThumb-2026-12-15-001"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "채권이 뭐길래", line2: "금리의 기준일까?", props: ["T:채권:blue", "arrowup", "question"], pose: "think" as const, tagline: "미국 국채 10년물" }}
      />
      <Composition
        id="DThumb-2026-12-15-002"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리는 왜", line2: "계속 오를까?", props: ["T:금리:red", "arrowup", "question"], pose: "think" as const, tagline: "물가 · 재정 적자" }}
      />
      <Composition
        id="DThumb-2026-12-15-003"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "적힌 금리와", line2: "내 수익률은?", props: ["T:표면금리:blue", "question", "T:수익률:red"], pose: "shrug" as const, tagline: "채권 수익률의 원리" }}
      />
      <Composition
        id="DThumb-2026-12-15-004"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "기준금리·실질금리", line2: "BP 한 번에 정리", props: ["T:BP:red", "check"], pose: "point" as const, tagline: "경제 뉴스 필수 용어" }}
      />
      <Composition
        id="DThumb-2026-12-15-005"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리가 뒤집히면", line2: "경기 침체?", props: ["T:역전:red", "chartdown", "question"], pose: "think" as const, tagline: "장단기 금리 역전" }}
      />
      <Composition
        id="DThumb-2026-12-15-006"
        component={DoodleThumb}
        durationInFrames={30}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리가 오르면", line2: "채권값은 왜?", props: ["T:금리:red", "arrowup", "T:채권:blue", "arrowdown"], pose: "point" as const, tagline: "채권 ETF 기초" }}
      />
      {NEW_THUMBS.map((t) => (
        <Composition
          key={`thumb-${t.name}`}
          id={`DThumb-${t.name}`}
          component={DoodleThumb}
          durationInFrames={30}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ kicker: "쉬운 경제 60초", line1: t.line1, line2: t.line2, props: t.props, pose: t.pose, tagline: t.tagline }}
        />
      ))}
      <Composition
        id="Reel-2026-10-11-001"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-11-001.json", timeline: null }}
      />
      <Composition
        id="Reel-2026-10-11-002"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-11-002.json", timeline: null }}
      />
      <Composition
        id="Thumb-2026-10-11-001"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "펀드 vs ETF", line2: "뭐가 달라?", art: "basket", tagline: "과일 바구니로 이해하기" }}
      />
      <Composition
        id="Thumb-2026-10-11-002"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "배당 vs", line2: "자사주 소각", art: "bigger", tagline: "피자로 이해하기" }}
      />
      <Composition
        id="Reel-2026-10-13-001"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-13-001.json", timeline: null }}
      />
      <Composition
        id="Reel-2026-10-13-002"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-13-002.json", timeline: null }}
      />
      <Composition
        id="Reel-2026-10-13-003"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-13-003.json", timeline: null }}
      />
      <Composition
        id="Thumb-2026-10-13-001"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "기회비용", line2: "그게 뭐야?", art: "choice", tagline: "짜장면 vs 짬뽕" }}
      />
      <Composition
        id="Thumb-2026-10-13-002"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "연준 한마디에", line2: "증시가 출렁?", art: "fed", tagline: "중앙은행 쉽게 보기" }}
      />
      <Composition
        id="Thumb-2026-10-13-003"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "IPO", line2: "기업공개란?", art: "ipo", tagline: "주식 첫 공개 이야기" }}
      />
      <Composition
        id="Reel-2026-10-14-001"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-14-001.json", timeline: null }}
      />
      <Composition
        id="Thumb-2026-10-14-001"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "레버리지", line2: "지렛대 투자?", art: "lever", tagline: "기회도 위험도 2배" }}
      />
      <Composition
        id="Reel-2026-10-14-002"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-14-002.json", timeline: null }}
      />
      <Composition
        id="Reel-2026-10-14-003"
        component={Reel}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        calculateMetadata={calculateMetadata}
        defaultProps={{ file: "2026-10-14-003.json", timeline: null }}
      />
      <Composition
        id="Thumb-2026-10-14-002"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "선물", line2: "공짜 선물일까?", art: "contract", tagline: "미래 가격을 미리 정해요" }}
      />
      <Composition
        id="Thumb-2026-10-14-003"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "코스피 vs", line2: "코스닥 차이", art: "kvs", tagline: "대기업 vs 성장기업" }}
      />
      {[1, 2, 3].map((n) => (
        <Composition
          key={`reel-15-${n}`}
          id={`Reel-2026-10-15-00${n}`}
          component={Reel}
          durationInFrames={1500}
          fps={30}
          width={1080}
          height={1920}
          calculateMetadata={calculateMetadata}
          defaultProps={{ file: `2026-10-15-00${n}.json`, timeline: null }}
        />
      ))}
      <Composition
        id="Thumb-2026-10-15-001"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리가 오르면", line2: "주가는 왜?", art: "ratesup", tagline: "할인율로 이해하기" }}
      />
      <Composition
        id="Thumb-2026-10-15-002"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리가 안 내려가는", line2: "3가지 이유", art: "prices", tagline: "물가 · 부채 · 투자" }}
      />
      <Composition
        id="Thumb-2026-10-15-003"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "금리가 내려가려면", line2: "필요한 조건", art: "productivity", tagline: "물가 · 지출 · 생산성" }}
      />
      {[1, 2].map((n) => (
        <Composition
          key={`reel-23-${n}`}
          id={`Reel-2026-10-23-00${n}`}
          component={Reel}
          durationInFrames={1500}
          fps={30}
          width={1080}
          height={1920}
          calculateMetadata={calculateMetadata}
          defaultProps={{ file: `2026-10-23-00${n}.json`, timeline: null }}
        />
      ))}
      <Composition
        id="Thumb-2026-10-23-001"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "배당금 받고 팔면", line2: "공짜 돈일까?", art: "divrate", tagline: "시가배당률 · 배당락" }}
      />
      <Composition
        id="Thumb-2026-10-23-002"
        component={Thumbnail}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ kicker: "쉬운 경제 60초", line1: "배당 세금 폭탄", line2: "이렇게 피해요", art: "taxcut", tagline: "분리과세 · 우선주" }}
      />
    </>
  );
};
