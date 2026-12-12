import { useId } from "react";

const varieties = [
  ["#ffbc52", "#f64818", "#a41209"],
  ["#fffff0", "#ffecc1", "#f8a548"],
  ["#ffe9b9", "#ff9b0c", "#d43316"],
  ["#fff2dc", "#f899ac", "#c43645"],
];

export function Bloom({ type, lean }: { type: number; lean: number }) {
  const id = useId();
  const [light, fold, core] = varieties[type];
  const petals = type === 0 ? 6 : 9;
  return (
    <svg
      viewBox="-55 -56 110 110"
      className="garden-flower"
      aria-hidden="true"
      overflow="visible"
    >
      <defs>
        <linearGradient id={id + "-p"} x1="0" y1="1" x2=".15" y2="0">
          <stop stopColor={core} />
          <stop offset=".63" stopColor={fold} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
        <linearGradient id={id + "-g"} x1="0" y1="0" x2=".8" y2=".6">
          <stop stopColor="#bfc043" />
          <stop offset="1" stopColor="#21633b" />
        </linearGradient>
        <g id={id + "-tip"}>
          <path
            d={
              type === 0
                ? "M0 -4Q-24 -6 -27 -34C-32 -42 -24 -52 -16 -46Q-9 -55 -2 -48Q12 -56 18 -43Q34 -44 23 -23Q14 -6 0 -4Z"
                : "M0 0 Q-25 -22 -17 -43Q-13 -50 -6 -45Q-3 -53 3 -46Q15 -49 17 -40Q19 -20 0 0Z"
            }
            fill={"url(#" + id + "-p)"}
            stroke={light}
            strokeWidth=".55"
          />
          <path
            d="M-3 -10Q-10 -22 -10 -36M0 -6 Q1 -12 -4 -42 M3 -6 Q8 -24 7 -34M7 -10Q12 -28 13 -38"
            fill="none"
            stroke={light}
            strokeWidth=".7"
            opacity=".57"
          />
        </g>
      </defs>
      <g transform={"scale(" + lean + " 1)"}>
        <path
          d="M1 1 Q15 51 -3 129"
          fill="none"
          stroke="#34673a"
          strokeWidth="4"
        />
        <path
          d="M0 1 Q14 48 -5 130"
          fill="none"
          stroke="#dfca6c"
          strokeWidth="1.35"
        />
        <path
          d="M6 78Q-32 73 -37 42Q-7 43 6 78M5 96Q17 68 51 62Q42 97 5 96Z"
          fill={"url(#" + id + "-g)"}
          stroke="#aec249"
        />
        <path
          d="M-35 43Q-19 56 6 78M5 96Q30 77 50 63"
          fill="none"
          stroke="#ffd778"
        />
      </g>
      <g className="flower-head">
        <g transform={"rotate(" + (type * 26 - 15) + ") scale(1 .9)"}>
          {Array.from({ length: petals }, (_, i) => (
            <use
              key={i}
              href={"#" + id + "-tip"}
              transform={
                "rotate(" +
                (360 * i) / petals +
                ") scale(" +
                (1 - 0.085 * (i % 3)) +
                ")"
              }
            />
          ))}
        </g>
        <circle r="10.5" fill="#874018" />
        {Array.from({ length: 30 }, (_, j) => (
          <circle
            key={j}
            transform={"rotate(" + j * 137 + ")"}
            cx={1.95 * Math.sqrt(j)}
            r={1.55}
            fill={["#ffdf69", "#f39523", "#ffbe37"][j % 3]}
          />
        ))}
      </g>
    </svg>
  );
}
