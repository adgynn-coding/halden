export function HaldenLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 418 396"
      width={size}
      height={Math.round((size * 396) / 418)}
      aria-hidden="true"
      className="shrink-0 text-accent"
    >
      <g
        transform="translate(0,396) scale(0.1,-0.1)"
        fill="currentColor"
        stroke="none"
      >
        <path d="M780 2260 l0 -1040 206 2 207 3 258 770 259 770 0 267 0 268 -465 0 -465 0 0 -1040z" />
        <path d="M2440 3252 c0 -152 -71 -350 -186 -518 -26 -38 -118 -162 -205 -275 -188 -245 -258 -349 -332 -489 -68 -128 -109 -231 -137 -342 -49 -188 -52 -220 -57 -590 l-5 -358 350 0 351 0 4 332 c4 378 9 410 91 584 53 111 88 164 275 412 252 333 299 403 374 552 111 220 161 400 174 623 l6 117 -351 0 -352 0 0 -48z" />
        <path d="M2835 1918 c-231 -305 -269 -360 -302 -440 -55 -133 -56 -143 -60 -480 l-5 -318 466 0 466 0 0 745 0 745 -187 0 -188 -1 -190 -251z" />
      </g>
    </svg>
  );
}
