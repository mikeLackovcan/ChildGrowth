import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export function ContactSpark({ blocked, heavy, color }: { blocked: boolean; heavy: boolean; color: string }) {
  return <Svg width={74} height={74} viewBox="-37 -37 74 74" aria-hidden={true}>
    {blocked ? <>
      <Path d="M-12 -24 Q20 0 -12 24" stroke="#93c5fd" strokeWidth={3} fill="none" />
      <Path d="M-6 -19 Q17 0 -6 19" stroke="#e0f2fe" strokeWidth={1} fill="none" />
    </> : <>
      <Circle r={heavy ? 17 : 11} fill={color} opacity={0.17} />
      <Path d="M-30 -21 L-8 -6 M-27 18 L-7 5 M29 -15 L8 -4 M27 23 L7 6 M-1 -30 L0 -9 M5 30 L2 9" stroke={color} strokeWidth={heavy ? 3 : 2} strokeLinecap="round" />
      <Path d="M-17 -11 L14 10 M-12 10 L15 -9 M0 -18 L2 17" stroke="#fff9da" strokeWidth={1.8} strokeLinecap="round" />
      <Circle r={3.5} fill="#fff" />
    </>}
  </Svg>;
}
