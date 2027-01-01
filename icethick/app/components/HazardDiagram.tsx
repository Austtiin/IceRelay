const markers = [
  { x: 92, y: 62 }, { x: 236, y: 62 }, { x: 372, y: 56 }, { x: 500, y: 62 }, { x: 640, y: 62 },
];

/** Side view of a lake. The numbers match the hazard list on the safety guide. */
export default function HazardDiagram() {
  return (
    <svg className="ui-diagram" viewBox="0 0 720 250" role="img" aria-labelledby="hazard-diagram-title">
      <title id="hazard-diagram-title">Side view of one frozen lake. The ice is thin near flowing water, over a spring, under snow and along the shore, and broken at a pressure ridge.</title>
      <path d="M0 92 H720 V250 H0z" fill="#9dc3dc" />
      <path d="M0 92 C60 100 70 190 190 205 S520 235 600 190 S690 110 720 92 V250 H0z" fill="#5d5345" />
      {/* Ice: thickness changes along the lake */}
      <path d="M28 92 H352 L372 64 L392 92 H692 C670 104 640 101 618 104 C590 128 560 110 500 108 C450 106 430 130 392 130 L372 118 L352 130 C310 130 290 128 268 118 C250 99 222 99 206 118 C180 132 150 124 130 102 C100 97 70 98 28 92z" fill="#eef6fb" stroke="#426b8c" strokeWidth="2" strokeLinejoin="round" />
      <path d="M430 92 C450 76 480 72 500 73 S556 78 574 92z" fill="#fff" stroke="#9db4c4" strokeWidth="1.5" />
      {/* Moving water and the spring */}
      <g fill="none" stroke="#18364f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M60 122 H112 M102 114 L112 122 L102 130" />
        <path d="M237 196 V136 M229 146 L237 136 L245 146" />
      </g>
      {markers.map(({ x, y }, index) => (
        <g key={x}>
          <circle cx={x} cy={y - 24} r="17" fill="#18364f" />
          <text x={x} y={y - 17.5} textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700">{index + 1}</text>
          {index !== 2 && <path d={`M${x} ${y - 5} V${index === 3 ? 70 : 88}`} stroke="#18364f" strokeWidth="2" />}
        </g>
      ))}
    </svg>
  );
}
