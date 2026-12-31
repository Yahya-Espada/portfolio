// The drawn mascot: shown while the 3D one loads, when there is no WebGL, and on the 404 page.
import { useId } from "react";

const INK = "#26232b", RED = "#e2463a", YELLOW = "#ffc235", SHADE = "#f5a529", WOOD = "#dfa468";

const line = { fill: "none", stroke: INK, strokeWidth: 15, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** White things keep a faint edge, so fingers and laces can be told apart. */
const edge = { stroke: "#cfd3d8", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** Drawn from the wrist (0,0), fingers up. */
const Hand = ({ at, turn = 0, flip = false, size = 1, open = true }: { at: [number, number]; turn?: number; flip?: boolean; size?: number; open?: boolean }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${flip ? -size : size} ${size})`}>
    <g {...edge} fill="#fff">
      {open ? (
        <>
          <path d="M-15-8C-30-12-40-24-34-32c5-6 13-1 18 5C-20-42-20-58-11-59c7 0 8 9 9 16C-2-54 0-64 7-63c8 1 6 12 6 20 2-8 5-15 12-13 8 3 3 17 1 27C24-16 20-10 15-6Z" />
          <path d="M-2-43v10M13-42l-1 10" fill="none" strokeWidth="4" />
        </>
      ) : (
        <>
          <path d="M-17-6C-26-20-24-42-4-43c22-2 30 12 24 26-3 7-6 9-8 12Z" />
          <path d="M-2-28h18M-3-17h18" fill="none" strokeWidth="4" />
        </>
      )}
      <rect x="-19" y="-10" width="38" height="15" rx="7.500" />
    </g>
  </g>
);

/** Drawn from the ankle (0,0), toes to the left. */
const Shoe = ({ at, turn = 0, flip = false }: { at: [number, number]; turn?: number; flip?: boolean }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${flip ? -1 : 1} 1)`} strokeWidth="5" strokeLinecap="round">
    <path d="M-15-8H17c5 10 7 24 5 36H-54c-6-22 24-18 39-36Z" fill={RED} />
    <path d="M-54 24c0-22 14-20 22-23 0 9 4 17 10 23Z" fill="#fff" />
    <path d="M-13 3l11 5M-20 11l11 5" stroke="#fff" fill="none" />
    <rect x="-60" y="24" width="87" height="14" rx="7" fill="#fff" />
  </g>
);

const Body = () => {
  const id = useId();
  return (
  <g className="m-body">
    <g className="m-tails" fill={RED}>
      <path d="M284 128c22-14 40-14 54-4-14 2-20 8-26 16Z" />
      <path d="M284 134c22 0 36 10 42 26-14-6-24-6-34-2Z" />
    </g>
    <clipPath id={id}><circle cx="190" cy="180" r="104" /></clipPath>
    <circle cx="190" cy="180" r="104" fill={SHADE} />
    <g clipPath={`url(#${id})`}>
      <circle cx="176" cy="164" r="106" fill={YELLOW} />
      <path d="M70 152Q190 82 310 152V112Q190 40 70 112Z" fill={RED} />
      <path d="M70 134Q190 64 310 134" fill="none" stroke="#fff" strokeWidth="9" />
    </g>
    <g className="m-eyes">
      <g {...edge} fill="#fff"><ellipse cx="162" cy="176" rx="22" ry="30" /><ellipse cx="216" cy="176" rx="22" ry="30" /></g>
      <g className="m-pupils" fill={INK}>
        <ellipse cx="164" cy="180" rx="11" ry="16" /><ellipse cx="214" cy="180" rx="11" ry="16" />
        <g fill="#fff"><circle cx="168" cy="173" r="4.500" /><circle cx="218" cy="173" r="4.500" /></g>
      </g>
    </g>
    <path d="M150 224c22 9 56 9 79-2-1 34-23 45-41 44-20 0-36-14-38-42Z" fill="#7a1f24" />
    <path d="M165 252c10-13 34-15 46-3-6 11-14 17-23 17s-17-5-23-14Z" fill="#f07f73" />
    <g fill={RED} opacity=".55"><ellipse cx="128" cy="218" rx="12" ry="8" /><ellipse cx="252" cy="214" rx="12" ry="8" /></g>
  </g>
  );
};

const Legs = () => (
  <g>
    <path d="M158 278c-3 26-4 40-6 62M224 278c3 26 4 40 6 62" {...line} />
    <Shoe at={[152, 348]} /><Shoe at={[230, 348]} flip />
  </g>
);

/** Waves, with a bat in the other hand. */
const Wave = () => (
  <>
    <g className="m-wave"><path d="M96 208C60 200 44 176 40 146" {...line} /><Hand at={[39, 140]} turn={-12} flip size={1.15} /></g>
    <path d="M284 214c34 14 58-4 58-44" {...line} />
    <g transform="rotate(25 343 160)"><rect x="337" y="84" width="14" height="62" rx="6" fill={WOOD} /><circle cx="344" cy="64" r="38" fill={WOOD} /><circle cx="344" cy="62" r="35" fill={RED} /></g>
    <Hand at={[343, 172]} open={false} />
  </>
);

const Keeper = () => (
  <>
    <path d="M98 206C62 196 46 170 44 138M282 206c36-10 52-36 54-68" {...line} />
    <Hand at={[43, 130]} turn={-14} flip size={1.45} /><Hand at={[337, 130]} turn={14} size={1.45} />
  </>
);

const Coffee = () => (
  <>
    <g className="m-wave"><path d="M96 208C60 200 44 176 40 146" {...line} /><Hand at={[39, 140]} turn={-12} flip size={1.15} /></g>
    <path d="M284 214c30 22 54 16 62-14" {...line} />
    <g {...edge}>
      <path d="M402 160c34-6 34 40 0 36" fill="none" strokeWidth="12" />
      <path d="M344 140h60v58c0 12-8 18-18 18h-24c-10 0-18-6-18-18Z" fill="#fff" />
      <path d="M344 164h60v20h-60Z" fill={INK} />
    </g>
    <g className="m-steam" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round"><path d="M362 122c-10-14 10-20 0-36" /><path d="M386 122c-10-14 10-20 0-36" /></g>
    <Hand at={[340, 206]} turn={28} open={false} />
  </>
);

const Rider = () => (
  <>
    <g className="m-wheels" fill="none">
      {[70, 326].map((x) => (
        <g key={x} style={{ transformOrigin: `${x}px 376px` }}>
          <circle cx={x} cy="376" r="58" stroke={INK} strokeWidth="12" /><circle cx={x} cy="376" r="47" stroke="#fff" strokeWidth="4" />
          <path d={`M${x - 46} 376h92M${x} 330v92M${x - 33} 343l66 66M${x + 33} 343l-66 66`} stroke={INK} strokeWidth="3" />
        </g>
      ))}
    </g>
    <path d="M70 376l84-84h134l38 84M154 292l38 84 96-84M70 376h122" fill="none" stroke={INK} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M70 376l84-84h134l38 84M154 292l38 84 96-84M70 376h122" fill="none" stroke={RED} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M288 292l-10-40h34" {...line} strokeWidth="11" />
    <path d="M216 276c40 14 34 34 6 50" {...line} /><Shoe at={[214, 330]} flip />
    <path d="M214 350L172 406" stroke={INK} strokeWidth="9" strokeLinecap="round" /><circle cx="192" cy="376" r="15" fill="#b9bec6" stroke={INK} strokeWidth="6" />
    <path d="M176 276c48 26 40 62 -14 102" {...line} /><Shoe at={[158, 384]} flip />
  </>
);

const RiderArms = () => (
  <><path d="M262 222c14 22 30 28 46 28" {...line} /><Hand at={[300, 258]} turn={62} open={false} size={0.9} /></>
);

export type Pose = "wave" | "keeper" | "coffee" | "rider";
const boxes: Record<Pose, string> = { wave: "-10 0 440 392", keeper: "-30 10 440 382", coffee: "-30 56 480 336", rider: "0 60 396 382" };

export default function Mascot({ pose, className = "" }: { pose: Pose; className?: string }) {
  return (
    <svg className={`mascot mascot-${pose} ${className}`} viewBox={boxes[pose]} aria-hidden="true">
      {pose === "rider" ? <Rider /> : <Legs />}
      <g className="m-bob">
        <Body />
        {pose === "wave" && <Wave />}
        {pose === "keeper" && <Keeper />}
        {pose === "coffee" && <Coffee />}
        {pose === "rider" && <RiderArms />}
      </g>
    </svg>
  );
}
