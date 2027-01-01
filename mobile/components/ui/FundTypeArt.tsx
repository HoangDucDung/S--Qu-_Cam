import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { FundType } from '@/types/business/Fund';

/** Màu riêng của hình vẽ (thuộc hình minh hoạ, không phải màu giao diện) */
const ART = { ink: '#1F1206', brown: '#4A2F17', orange: '#FF7A00', amber: '#FF9C38', hot: '#FF5C00', sun: '#FFD439', white: '#FFFFFF' } as const;

const DRAWINGS: Record<FundType, React.ReactNode> = {
  travel: (
    <>
      <Circle cx={88} cy={32} r={17} fill={ART.sun} />
      <Path d="M4 100L46 30q4-6 8 0l42 70z" fill={ART.hot} />
      <Path d="M33 52L46 30q4-6 8 0l13 22-9 7-8-7-8 7z" fill={ART.white} />
      <Path d="M50 100l27-42q4-6 8 0l29 42z" fill={ART.ink} />
      <Path d="M68 72l9-14q4-6 8 0l10 14-7 5-7-5-6 5z" fill={ART.white} />
      <Path d="M4 100h110" stroke={ART.ink} strokeWidth={6} strokeLinecap="round" />
    </>
  ),
  club: (
    <G transform="rotate(28 60 60)">
      <Path d="M26 18q8-8 17 0 8-8 17 0 8-8 17 0 9-8 17 0L77 76H43z" fill={ART.white} />
      <Path d="M43 18l8 58M60 18v58M77 18l-8 58M33 44h54" stroke={ART.ink} strokeWidth={3.5} fill="none" />
      <Rect x={39} y={72} width={42} height={11} rx={4} fill={ART.ink} />
      <Path d="M41 83h38v4a19 19 0 0 1-38 0z" fill={ART.hot} />
    </G>
  ),
  family: (
    <>
      <Path d="M84 24h12v26H84z" fill={ART.ink} />
      <Path d="M24 54h72v44a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill={ART.white} />
      <Path d="M14 60L60 20l46 40" fill="none" stroke={ART.hot} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M66 106V82a10 10 0 0 1 20 0v24z" fill={ART.ink} />
      <Path d="M44 90c-16-11-9-21-2-18l2 2 2-2c7-3 14 7-2 18z" fill={ART.hot} />
    </>
  ),
  class: (
    <>
      <Path d="M30 54v28c10 16 50 16 60 0V54z" fill={ART.orange} />
      <Path d="M60 22l54 25-54 25L6 47z" fill={ART.ink} />
      <Path d="M60 34l28 13-28 13-28-13z" fill={ART.brown} />
      <Path d="M60 47l40 8v24" fill="none" stroke={ART.sun} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M94 78h12l3 20H91z" fill={ART.sun} />
    </>
  ),
  other: (
    <>
      <Rect x={36} y={12} width={48} height={16} rx={6} fill={ART.ink} />
      <Path d="M40 28h40c14 8 18 16 18 30v34a16 16 0 0 1-16 16H38a16 16 0 0 1-16-16V58c0-14 4-22 18-30z" fill={ART.white} />
      <Path d="M30 68h60v24a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z" fill={ART.orange} />
      <Circle cx={46} cy={68} r={11} fill={ART.hot} />
      <Circle cx={70} cy={64} r={12} fill={ART.amber} />
      <Path d="M34 52c1-8 4-12 9-15" stroke={ART.sun} strokeWidth={5} fill="none" strokeLinecap="round" />
    </>
  ),
};

/** Hình của loại quỹ (khung 120 × 120), đặt trên nền `colors.brand.fundType[type]`. Chỉ trang trí. */
export function FundTypeArt({ type, size }: { type: FundType; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {DRAWINGS[type]}
    </Svg>
  );
}
