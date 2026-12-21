import type { MontrealPage } from './montreal-banner';
import { CityLandmark } from './study-city';
const roofs = [218, 193, 207, 225, 231, 235, 238, 226, 188, 209, 165, 181, 151, 185, 201, 176, 198, 161, 143, 177, 162, 171, 149];
const pines = [
    [0, 194, 1.6],
    [17, 231, 1],
    [37, 250, 0.65],
    [212, 232, 0.88],
    [239, 196, 1.42],
    [399, 162, 2.3],
    [376, 207, 1.35],
    [409, 221, 1.1],
];

/** Chaque onglet a son point de repère. Les crêtes, le ciel et le sol sont communs. */
function Landscape({ page }: { page: MontrealPage }) {
    if (page === 'home' || page === 'tools')
        return (
            <>
                <path d="M-10 231Q57 189 100 216T224 211 335 172T430 172V275H0" fill="var(--mt-rock)" />
                {roofs.map((y, i) => {
                    const x = i * 19 - 6;
                    return (
                        <g key={x} fill={i % 2 ? '#2a4784' : 'var(--mt-wall)'}>
                            <rect x={x} y={y} width="20" height={254 - y} />
                            <rect x={x + 3} y={y - 5} width="12" height="6" />
                            <rect x={x + 2} y={y + 3} width="15" height={247 - y} fill="url(#mt-w)" opacity={0.25 + (i % 3) * 0.18} />
                            {i % 3 === 0 && <rect x={x + 7} y={y - 17} width="2" height="14" />}
                        </g>
                    );
                })}
                <path fill="var(--mt-water)" d="M0 253H412V330H0z" />
                <path stroke="#ffe59b" strokeWidth="3" strokeLinecap="round" d="M98 258h51m-43 6h32m-41 6h30m9 0h9m-32 7h24m-29 6h13m-3 7h15" />
                <path stroke="#dceaff" opacity=".65" strokeWidth="2" d="M30 260h26m-44 15h40m13-7h21m65 8h56m-38-11h36m-130 21h19" />
                <g fill="none" stroke="#203967">
                    <path strokeWidth="5" d="M-5 248L227 229M51 248l-2 21M174 236l2 22M47 247l3-44 5 45M170 235l3-44 5 44" />
                    <path
                        strokeWidth="2"
                        d="M-6 236l55-29 35 18 57-6 32-24 48 23M0 236l10 9 9-18 12 16 10-31 19 30 8-24 10 23 10-16 9 13 9-14 10 13 11-15 9 13 14-22 8 21 16-36 19 35 9-22 18 19"
                    />
                </g>
                <path d="M0 275Q128 323 258 264T422 220V350H0" fill="#25447c" />
            </>
        );
    if (page === 'words')
        return (
            <>
                <path fill="#53aeb0" d="M0 262V210L139 179L202 222L264 203L301 224L380 183L412 204V262Z" />
                <path fill="#267f87" d="M0 244L122 207Q181 196 244 235Q285 248 346 206L412 178V248H0Z" />
                <path fill="#80d7cf" d="M0 242H412V326H0Z" />
                <path
                    fill="none"
                    stroke="#e0fff7"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity=".76"
                    d="M211 248h62m-36 7h54m-97 8h47m9 0h18m-3 6h21m86-15h20"
                />
                <path fill="#12606e" d="M0 204Q159 225 232 269L0 315ZM280 280Q351 243 412 237V323H252Z" />
                <g fill="#0e515e">
                    <path d="M381 216l6-47 6 47-5 1 12 17h-25l9-16ZM203 251l8-38 8 38zm-12 2 6-27 7 27z" />
                </g>
                <g className="boat">
                    <path fill="#ffab62" d="M229 252h38l-7 7h-24Z" />
                    <path fill="#fff7d4" d="M250 224v25h-17z" />
                    <path fill="#ffe394" d="M253 229v20h10Z" />
                </g>
            </>
        );
    return (
        <>
            <path fill="var(--mt-rock)" d="M0 235L129 182 196 227 247 200 315 224 376 179 412 208V312H0Z" />
            <path fill="var(--mt-wall)" d="M0 267L176 213 196 220 260 172 306 209 320 204 375 246 412 219V302H0Z" />
            <path fill="#e2f1ff" d="M260 172l-39 29 24-7 5 6 9-13 6 9 6-5 20 7Z" />
            <path fill="#fff2d7" d="M376 179l-22 16 17-3 6-7 14 6Z" />
            <path fill="var(--wash)" opacity=".4" d="M260 173l-6 38 29 29 42-32-20 1Z" />
            {page === 'results' ? (
                <g>
                    <path stroke="#fff" strokeWidth="2" d="M260 173v-22" />
                    <path fill="#ffac3f" d="M261 151h24l-6 6 6 5h-24Z" />
                </g>
            ) : (
                <g>
                    <path stroke="#223b60" strokeWidth="1.5" d="M132 223l280-72" />
                    <g className="cable-car">
                        <path stroke="#21375c" strokeWidth="3" d="M248 193v10" />
                        <rect fill="#ff8356" x="234" y="202" width="28" height="20" rx="6" />
                        <path fill="#203969" d="M237 205h10v9h-10zm13 0h9v9h-9z" />
                    </g>
                </g>
            )}
            <path fill="#21497e" d="M0 254Q134 219 267 256Q343 221 412 219V322H0Z" />
            <path fill="#79a3e2" d="M0 239Q159 226 286 271L412 252V315H0Z" />
        </>
    );
}

export function MontrealSky({ page, panorama = false, city }: { page: MontrealPage; panorama?: boolean; city?: string }) {
    return (
        <svg
            aria-hidden="true"
            className="montreal-sky"
            preserveAspectRatio={page === 'home' && !panorama ? 'xMidYMax slice' : 'none'}
            viewBox={panorama ? '0 138 412 137' : '0 135 412 182'}
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <linearGradient id="mt-s" gradientUnits="userSpaceOnUse" x1="0" y1="135" x2="0" y2="295">
                    <stop stopColor="var(--mt-high)" />
                    <stop offset=".36" stopColor="var(--mt-mid)" />
                    <stop offset=".58" stopColor="var(--mt-low)" />
                    <stop offset=".73" stopColor="var(--mt-haze)" />
                </linearGradient>
                <radialGradient id="mt-g">
                    <stop stopColor="#ffeca5" stopOpacity=".8" />
                    <stop offset="1" stopColor="#ffd874" stopOpacity="0" />
                </radialGradient>
                <pattern id="mt-w" width="8" height="10" patternUnits="userSpaceOnUse">
                    <path fill="#ffe1a1" d="M1 1h4v4H1z" />
                </pattern>
                <g id="mt-p">
                    <path fill="#102758" d="M0 0l-9 21 5-1-11 20 8-1-13 20H20L7 39l8 1L4 20l5 1Z" />
                    <path fill="#355797" d="M0 0l-9 21 5-1-11 20 8-1-13 20L0 48l-7 1 8-18-5 2 6-18z" />
                </g>
            </defs>
            <rect width="412" height="345" fill="url(#mt-s)" />
            <g className="stars" fill="#fff4bc">
                {Array.from({ length: 36 }, (_, i) => (
                    <circle key={i} cx={(i * 73) % 417} cy={139 + ((i * 109) % 90)} r={i % 4 === 0 ? 1.8 : 0.8} />
                ))}
            </g>
            <g className="orb">
                <circle cx="245" cy="188" r="105" fill="url(#mt-g)" />
                <ellipse cx="245" cy="188" rx={page === 'home' && !panorama ? 22 : 17} ry="22" fill="var(--mt-sun)" />
                <ellipse className="mooncut" cx="253" cy="181" rx={page === 'home' && !panorama ? 21 : 17} ry="21" fill="#34357c" />
            </g>
            <g className="cloud" fill="#fff" opacity=".43">
                <path d="M-35 161q25-6 40-5q17-24 40-2q15-1 30 7zM168 181q10-9 30-7q14-21 33-2q29 2 36 9zM293 128q15-9 26-7q22-32 44-7q22-7 36 9l34 5z" />
                <path d="M-10 172h98M174 187h53M324 134h104" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </g>
            <Landscape page={page} />
            {page === 'home' && <CityLandmark city={city} />}
            {pines
                .filter(([x]) => x !== 239 || (page !== 'words' && page !== 'practice'))
                .map(([x, y, k]) => (
                    <use key={x} href="#mt-p" transform={`translate(${x} ${y}) scale(${k})`} />
                ))}
            <path d="M-8 289Q65 269 135 301Q266 275 430 283V350H0" fill="#adccff" />
            <path d="M-8 283Q65 264 135 299Q266 269 430 277L430 335H0" fill="var(--mt-ground)" />
            <path fill="var(--mt-shadow)" d="M0 296Q63 283 146 307Q202 290 325 295Q213 301 207 314L412 307V349H0" />
            <ellipse cx="320" cy="296" rx="64" ry="7" fill="#7598d1" opacity=".5" />
            <g className="flakes" fill="white">
                {Array.from({ length: 85 }, (_, i) => (
                    <circle key={i} cx={(i * 89) % 426} cy={((i * 139) % 430) - 64} r={1 + (i % 4) * 0.45} opacity={0.45 + (i % 3) * 0.21} />
                ))}
            </g>
            <g className="flight" transform="translate(118 106) scale(.49)">
                <path
                    d="M-6 192C43 199 129 154 111 142S70 181 144 160Q186 146 221 132"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="1.8"
                    strokeDasharray="4 5"
                    strokeLinecap="round"
                />
                <path fill="#fff" d="M214 126l41-9-23 28-4-13z" />
                <path fill="#aac8ff" d="M228 132l27-15-22 18-6 7z" />
            </g>
        </svg>
    );
}
export function CanadaStamp() {
    return (
        <svg className="stamp" viewBox="0 0 80 82" aria-hidden="true">
            <rect x="5" y="5" width="70" height="72" fill="#fff6d8" stroke="#fff6d8" strokeWidth="6" strokeDasharray="4 3" />
            <path fill="#fc7958" d="M9 9h62v49H9z" />
            <path fill="#fff4d4" d="M40 13l5 10 6-3-3 14 7-6 2 4 8-2-3 9 3 1-13 10 1 4-12-2v5h-2v-5l-12 2 1-4-13-10 3-1-3-9 8 2 2-4 7 6-3-14 6 3z" />
            <text x="40" y="71" textAnchor="middle" fontFamily="Arial" fontSize="11" letterSpacing="1" fontWeight="bold" fill="#1c4089">
                CANADA
            </text>
        </svg>
    );
}
