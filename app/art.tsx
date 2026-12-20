export function Paper() {
  return (
    <svg width="218" height="154" viewBox="0 0 218 154" aria-hidden>
      <defs>
        <pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M14 0H0V14" fill="none" stroke="#d9e4fc" strokeWidth="1.4" />
        </pattern>
      </defs>
      <ellipse cx="108" cy="139" rx="73" ry="7" fill="#e0e9ff" />
      <g
        transform="rotate(-10 100 77)"
        stroke="#223969"
        strokeWidth="2.6"
        strokeLinejoin="round"
      >
        <rect x="56" y="17" width="101" height="118" rx="9" fill="#84adff" />
        <rect x="51" y="12" width="101" height="118" rx="9" fill="white" />
        <rect
          x="52"
          y="13"
          width="99"
          height="116"
          rx="9"
          fill="url(#grid)"
          stroke="none"
        />
        {[30, 51, 72, 93, 114].map((y) => (
          <path
            key={y}
            d={"M45 " + y + "h13"}
            strokeLinecap="round"
            strokeWidth="4"
          />
        ))}
        <g stroke="none" fill="#21396b" style={{ font: "600 24px Caveat" }}>
          <text x="68" y="48">
            2x + 5 = 13
          </text>
          <text x="71" y="78">
            2x = 8
          </text>
          <text x="74" y="108">
            x = ?
          </text>
        </g>
        <path d="M71 114h39" stroke="#477afd" strokeLinecap="round" />
      </g>
      <g
        transform="rotate(34 159 87)"
        stroke="#213967"
        strokeWidth="2.6"
        strokeLinejoin="round"
      >
        <rect x="149" y="29" width="20" height="92" rx="6" fill="#ff9d94" />
        <path d="M149 45h20v72l-10 20-10-20Z" fill="#ffcc4b" />
        <path d="M159 53v63" stroke="#e79629" />
        <path d="M149 45h20v9h-20Z" fill="#fff" />
        <path d="M149 117l5-3 5 3 5-3 5 3-10 20Z" fill="#ffe4bb" />
        <path d="M155 129h8l-4 8Z" fill="#213967" />
      </g>
      <path
        fill="#ffcf50"
        stroke="#233d70"
        strokeWidth="2"
        d="M22 29q1 12 12 13-11 1-12 13-1-12-12-13 11-1 12-13Z"
      />
      <path
        stroke="#5886fe"
        strokeWidth="3"
        strokeLinecap="round"
        d="M166 22l4-11m5 17 10-7M33 106h12m-6-6v12m150-12h12m-6-6v12"
      />
    </svg>
  );
}
