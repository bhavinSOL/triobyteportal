import { useId } from "react";

// A folded wire surface gives the workspace banner depth without an image download.
const strands = Array.from({ length: 31 }, (_, index) => {
  const t = index / 30;
  return `M -30 ${160 + 75*t} C 75 ${203 - 83*t}, 90 ${42 + 178*t}, 177 ${88 + 76*t}
    S 270 ${-24 + 124*t}, 335 ${42 + 100*t} S 431 ${109 - 107*t}, 505 ${-24 + 95*t}`;
});
export default function WorkspaceWave() {
  const id = useId().replace(/:/g, "");
  return <svg className="workspaceWave" aria-hidden="true" viewBox="0 0 470 200" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id={id} x1="0" x2="1" y1="1" y2="0" gradientUnits="objectBoundingBox">
      <stop stopColor="#a5a4ff" /><stop offset=".46" stopColor="#c9baff" /><stop offset="1" stopColor="#62e8d1" />
    </linearGradient></defs>
    <g fill="none" stroke={`url(#${id})`} strokeWidth="1.2">{strands.map((d,i) => <path key={i} d={d} />)}</g>
  </svg>;
}
