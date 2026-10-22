import { CalculateMetadataFunction, Composition, staticFile } from "remotion";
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

export const MyComposition = () => {
  return (
    <>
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
