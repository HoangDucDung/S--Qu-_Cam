import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** Màu riêng của hình vẽ (thuộc hình minh hoạ, không phải màu giao diện) */
const ART = {
  ink: '#1F1206',
  orange: '#FF7A00',
  hot: '#FF5C00',
  sun: '#FFD439',
  gold: '#FFBE0B',
  rust: '#D94E00',
  red: '#C21A3A',
  white: '#FFFFFF',
} as const;

export type IllustrationName = 'cone' | 'lock' | 'bin' | 'warn';

const DRAWINGS: Record<IllustrationName, React.ReactNode> = {
  cone: (
    <>
      <Rect x={14} y={92} width={92} height={15} rx={7} fill={ART.ink} />
      <Path d="M52 18q8-8 16 0l22 74H30z" fill={ART.orange} />
      <Path d="M46 40h28l6 19H40z" fill={ART.white} />
      <Path d="M35 75h50l4 14H31z" fill={ART.white} />
      <Path d="M98 22l7-9M104 36l12-2M92 12l1-10" stroke={ART.hot} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  lock: (
    <>
      <Path d="M40 54V38a20 20 0 0 1 40 0v16" fill="none" stroke={ART.ink} strokeWidth={11} />
      <Rect x={24} y={50} width={72} height={56} rx={18} fill={ART.orange} />
      <Circle cx={60} cy={73} r={8} fill={ART.ink} />
      <Path d="M60 76v13" stroke={ART.ink} strokeWidth={7} strokeLinecap="round" />
    </>
  ),
  bin: (
    <>
      <Path d="M28 42h64l-6 58a10 10 0 0 1-10 8H44a10 10 0 0 1-10-8z" fill={ART.red} />
      <Path d="M50 58l2 34M70 58l-2 34" stroke={ART.white} strokeWidth={6} strokeLinecap="round" />
      <G transform="rotate(-10 60 30)">
        <Rect x={18} y={25} width={84} height={13} rx={6} fill={ART.ink} />
        <Rect x={46} y={13} width={28} height={14} rx={6} fill={ART.ink} />
      </G>
    </>
  ),
  warn: (
    <>
      <Path d="M49 20q11-16 22 0l38 66q8 18-11 19H22Q3 104 11 86z" fill={ART.sun} />
      <Path d="M60 42v28" stroke={ART.ink} strokeWidth={10} strokeLinecap="round" />
      <Circle cx={60} cy={88} r={6} fill={ART.ink} />
    </>
  ),
};

/** Hình minh hoạ lớn trên đầu bảng trượt (khung 120 × 120). Chỉ trang trí — nơi dùng tự ẩn với trình đọc màn hình. */
export function Illustration({ name, size }: { name: IllustrationName; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {DRAWINGS[name]}
    </Svg>
  );
}

function Coin({ x, y, r, rotate }: { x: number; y: number; r: number; rotate: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <Ellipse cx={0} cy={r * 0.2} rx={r} ry={r * 0.86} fill={ART.rust} />
      <Ellipse cx={0} cy={0} rx={r} ry={r * 0.86} fill={ART.sun} />
      <Ellipse cx={0} cy={0} rx={r * 0.74} ry={r * 0.62} fill={ART.gold} />
      <Path
        transform={`scale(${r / 30})`}
        d="M5-13V11M-2-8H10M5-1A6 6 0 1 0 5 6"
        fill="none"
        stroke={ART.ink}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </G>
  );
}

/** Ba đồng xu trên hai vòng tròn cam — góc phải đầu màn Quỹ. Vòng tròn tràn khỏi khung, nơi dùng phải `overflow: 'hidden'`. */
export function CoinsArt({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-10 -64 300 300">
      <Circle cx={140} cy={86} r={150} fill="#FF8F26" />
      <Circle cx={140} cy={86} r={96} fill="#FFA544" />
      <Coin x={92} y={142} r={30} rotate={-18} />
      <Coin x={156} y={92} r={42} rotate={14} />
      <Coin x={98} y={58} r={20} rotate={24} />
    </Svg>
  );
}
