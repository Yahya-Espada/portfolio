const INK = "#26232b";

/** Round light from the top left, like the 3D toys. Gradients only: filters are slow on phones. */
const Round = ({ id, c }: { id: string; c: [string, string, string] }) => (
  <radialGradient id={id} cx=".34" cy=".28" r=".85"><stop stopColor={c[0]} /><stop offset=".5" stopColor={c[1]} /><stop offset="1" stopColor={c[2]} /></radialGradient>
);
const RED: [string, string, string] = ["#ff8375", "#e2463a", "#b32d24"], BALL: [string, string, string] = ["#ffe08a", "#ffc235", "#e0961a"];
const GREEN: [string, string, string] = ["#4db488", "#1f7a55", "#155a3e"], WHITE: [string, string, string] = ["#fff", "#f6f7f5", "#cfd5da"];

/** A prompt becomes a picture. */
export const PentaArtArt = () => (
  <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><Round id="p-bg" c={["#ffd566", "#ffc235", "#f3ae22"]} /><Round id="p-red" c={RED} /><Round id="p-green" c={GREEN} /><Round id="p-blue" c={["#e9f8ff", "#a9dcf0", "#6fb7d3"]} /></defs>
    <path d="M0 0H480V240H0Z" fill="url(#p-bg)" />
    <rect x="244" y="36" width="196" height="184" rx="24" fill="#d6951c" /><rect x="244" y="26" width="196" height="184" rx="24" fill="#fff" />
    <g className="morph">
      <circle className="s1" cx="304" cy="96" r="38" fill="url(#p-red)" /><rect className="s2" x="344" y="66" width="70" height="70" rx="18" fill="url(#p-green)" /><path className="s3" d="M276 186l42-62 42 62Z" fill="url(#p-blue)" stroke="url(#p-blue)" strokeWidth="14" strokeLinejoin="round" />
    </g>
    <rect x="36" y="100" width="176" height="54" rx="27" fill="#d6951c" /><rect x="36" y="92" width="176" height="54" rx="27" fill="#fff" /><circle cx="184" cy="119" r="17" fill="url(#p-red)" />
    <path className="typed" d="M62 119h92" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeDasharray="22 14 34 14 40" fill="none" />
  </svg>
);

/** Nine stages, one ball. */
export const PipelineArt = () => {
  const stops = [40, 90, 140, 190, 240, 290, 340, 390, 440], hops = `M40 126${stops.slice(1).map((x) => `Q${x - 25} 44 ${x} 126`).join("")}`;
  return (
    <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><Round id="c-bg" c={["#45404f", "#302c37", INK]} /><Round id="c-green" c={GREEN} /><Round id="c-ball" c={BALL} /></defs>
      <path d="M0 0H480V240H0Z" fill="url(#c-bg)" />
      <path d="M40 170H440" stroke="#16141a" strokeWidth="14" strokeLinecap="round" /><path d="M40 165H440" stroke="#fff" strokeWidth="10" strokeLinecap="round" />
      {stops.map((x, i) => (
        <g key={x} className="stop" style={{ animationDelay: `${0.25 + i * 0.3}s` }}>
          <circle cx={x} cy="172" r="21" fill="#0f4630" /><circle cx={x} cy="165" r="21" fill="url(#c-green)" /><path d={`M${x - 8} 165l6 6 10-12`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <path d={hops} pathLength="100" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray=".1 1.9" opacity=".45" />
      <circle className="hopper" r="16" fill="url(#c-ball)" style={{ offsetPath: `path("${hops}")` }} />
    </svg>
  );
};

/** A delivery and its five statuses. */
export const DeliveryArt = () => (
  <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <Round id="d-bg" c={["#4fbd8d", "#2f9a6d", "#24825b"]} /><Round id="d-red" c={RED} /><Round id="d-white" c={WHITE} /><Round id="d-shine" c={["#fff9", "#fff0", "#0002"]} />
    </defs>
    <path d="M0 0H480V240H0Z" fill="url(#d-bg)" /><path d="M0 188H480V240H0Z" fill="#3b3742" /><path d="M0 188H480V194H0Z" fill="#54505c" /><path d="M8 217H480" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray="24 26" />
    {[60, 150, 240, 330, 420].map((x, i) => <g key={x}><circle cx={x} cy="46" r="15" fill="#1c6a49" /><circle className="status" style={{ animationDelay: `${i * 0.5}s` }} cx={x} cy="41" r="15" fill="#fff" /><circle cx={x} cy="41" r="15" fill="url(#d-shine)" /></g>)}
    <g className="van">
      <ellipse cx="196" cy="206" rx="112" ry="8" fill="#0003" />
      <rect x="92" y="88" width="140" height="100" rx="18" fill="url(#d-white)" /><path d="M226 116h36c8 0 13 3 18 9l20 24c4 5 6 9 6 15v12c0 8-4 12-12 12h-68Z" fill="url(#d-red)" /><path d="M242 130h18c4 0 7 1 10 5l12 17h-40Z" fill="#d8f1fb" stroke="#d8f1fb" strokeWidth="5" strokeLinejoin="round" />
      <path d="M136 144c-14-26 16-36 26-20 10-16 40-6 26 20-6 12-16 18-26 18s-20-6-26-18Z" fill="url(#d-red)" />
      {[134, 258].map((x) => <g key={x}><circle cx={x} cy="188" r="22" fill={INK} /><circle cx={x} cy="188" r="10" fill="url(#d-white)" /></g>)}
    </g>
  </svg>
);

/** Parasols on their places, seen from above. */
export const BeachArt = () => (
  <svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><Round id="b-bg" c={["#fbe6b8", "#f3d9a4", "#e6c587"]} /><Round id="b-dome" c={["#fff8", "#fff0", "#0003"]} /></defs>
    <path d="M0 0H480V240H0Z" fill="url(#b-bg)" />
    <g className="waves">
      {[[52, "#dcbd80"], [44, "#fff"], [30, "#5bb8d6"], [12, "#4aa6c6"]].map(([h, c]) => <path key={c} d={`M-60 0H540V${h}c-25 22-50 22-75 0s-50-22-75 0-50 22-75 0-50-22-75 0-50 22-75 0-50-22-75 0-50 22-75 0Z`} fill={`${c}`} />)}
    </g>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const x = 75 + (i % 4) * 110, y = 112 + Math.floor(i / 4) * 74, free = i === 5;
      return (
        <g key={i}>
          <ellipse cx={x + 9} cy={y + 11} rx="31" ry="30" fill="#b98f4a" opacity=".45" />
          <g className="parasol" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * 0.12}s` }}>
            <circle cx={x} cy={y} r="32" fill="#fff" />
            {[0, 90, 180, 270].map((a) => <path key={a} d={`M${x} ${y}L${x + 32} ${y}A32 32 0 0 1 ${x + 22.6} ${y + 22.6}Z`} transform={`rotate(${a} ${x} ${y})`} fill={free ? "#ffc235" : "#e2463a"} />)}
          </g>
          <circle cx={x} cy={y} r="32" fill="url(#b-dome)" /><circle cx={x} cy={y} r="5" fill="#fff" />
        </g>
      );
    })}
  </svg>
);
