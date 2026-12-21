import { defineIcon } from './base';

const navy = 'var(--pp-navy)';
const blue = 'var(--pp-blue)';
const sky = 'var(--pp-sky)';
const ice = 'var(--pp-ice)';
const gold = 'var(--pp-gold)';
const honey = 'var(--pp-honey)';

export const Mic = defineIcon(
    'Mic',
    <>
        <path fill={navy} d="M3.5 10H6v1a6 6 0 0 0 12 0v-1h2.5v1a8.5 8.5 0 0 1-7.2 8.4V22h-2.6v-2.6A8.5 8.5 0 0 1 3.5 11Z" />
        <path fill={blue} d="M7.5 4.5 10 2h4l2.5 2.5v8L14 15h-4l-2.5-2.5Z" />
        <path fill={sky} d="m10 2 6.5 6.5v-4L14 2Z" />
        <path fill={navy} d="M7.5 7.5 14 15h-4l-2.5-2.5Z" />
        <path fill={ice} d="M7.5 5.5H11v1.6H7.5zm0 3.5H11v1.6H7.5z" />
        <path fill={gold} d="M8 20.5h8l1.5 2H6.5Z" />
    </>,
);

export const Headphones = defineIcon(
    'Headphones',
    <>
        <path fill={blue} d="M2 16v-4a10 10 0 0 1 20 0v4h-3v-4a7 7 0 0 0-14 0v4Z" />
        <path fill={sky} d="M12 2a10 10 0 0 1 10 10l-4.5-4.3A7 7 0 0 0 12 5Z" />
        <path fill={navy} d="M1.5 13.5 5 11h4v10.5H5L1.5 19Zm21 0L19 11h-4v10.5h4l3.5-2.5Z" />
        <path fill={blue} d="M1.5 13.5 5 11v10.5L1.5 19Zm21 0L19 11v10.5l3.5-2.5Z" />
        <path fill={gold} d="M6.5 11H9v10.5H6.5zm8.5 0h2.5v10.5H15z" />
    </>,
);

const speaker = (
    <>
        <path fill={blue} d="M1.5 9 3 7.5h3L12 3h1v18h-1l-6-4.5H3L1.5 15Z" />
        <path fill={sky} d="M6 7.5 12 3h1v9Z" />
        <path fill={navy} d="M6 16.5 13 12v9h-1Z" />
        <path fill={gold} d="M1.5 9 3 7.5h2v9H3L1.5 15Z" />
    </>
);
const sound = <path fill="none" stroke={blue} strokeWidth="2.4" d="M16 8.5a5 5 0 0 1 0 7" />;

export const Volume1 = defineIcon(
    'Volume1',
    <g transform="translate(1.5)">
        {speaker}
        {sound}
    </g>,
);
export const Volume2 = defineIcon(
    'Volume2',
    <>
        {speaker}
        {sound}
        <path fill="none" stroke={navy} strokeWidth="2.4" d="M19 5a10 10 0 0 1 0 14" />
    </>,
);
export const VolumeX = defineIcon(
    'VolumeX',
    <>
        {speaker}
        <path stroke={navy} fill="none" strokeWidth="2.5" d="m16 9 6 6m-6 0 6-6" />
    </>,
);

export const Music = defineIcon(
    'Music',
    <>
        <path fill={navy} d="M7 5 21 2v14h-2.5V8L9.5 10v8H7Z" />
        <path fill={blue} d="M7 5 21 2v5L7 10Z" />
        <path fill={sky} d="m7 5 14-3-4 6Z" />
        <path fill={blue} d="M2 17.5 5 15h4.5v4L6 22H3l-1-1Zm11.5-2.4 3-2.5H21v4l-3.5 3h-3l-1-1Z" />
        <path fill={gold} d="M2 17.5 5 15h4.5L2 21Zm11.5-2.4 3-2.5H21l-7.5 6Z" />
    </>,
);

export const AudioLines = defineIcon(
    'AudioLines',
    <>
        <path fill={navy} d="M1 10 4 8v6l-3 2Zm19 0 3-2v6l-3 2Z" />
        <path fill={blue} d="M5.75 5.5 9 3.5v15l-3.25 2Zm9.25 2 3.25-2v11l-3.25 2Z" />
        <path fill={sky} d="M5.75 5.5 9 3.5V12Zm9.25 2 3.25-2V14Z" />
        <path fill={gold} d="M10.5 3.5 13.5 1v19.5L10.5 23Z" />
        <path fill={honey} d="M10.5 3.5 13.5 1v11Z" />
    </>,
);

export const Camera = defineIcon(
    'Camera',
    <>
        <path fill={blue} d="M1 8.5 3.5 6H7l2-3h6l2 3h3.5L23 8.5v10L20.5 21h-17L1 18.5Z" />
        <path fill={navy} d="M1 8.5 14 21H3.5L1 18.5Z" />
        <path fill={sky} d="m9 3 14 15.5v-10L20.5 6H17l-2-3Z" />
        <circle cx="12" cy="13" r="5" fill={gold} stroke={ice} />
        <path fill={honey} d="M8 13a4 4 0 0 1 8 0Z" />
    </>,
);

export const Video = defineIcon(
    'Video',
    <>
        <path fill={blue} d="M1 7.5 4 4.5h9l3 3v9l-3 3H4l-3-3Z" />
        <path fill={navy} d="m1 7.5 12 12H4l-3-3Z" />
        <path fill={sky} d="M4 4.5h9l3 3v9Z" />
        <path fill={gold} d="M17.5 9.5 23 5v14l-5.5-4.5Z" />
        <path fill={honey} d="M17.5 9.5 23 5v7Z" />
    </>,
);

const photo = (
    <>
        <path fill={navy} d="M1.5 6 4 3.5h16L22.5 6v12L20 20.5H4L1.5 18Z" />
        <path fill={ice} d="M4 6h16v12H4Z" />
        <circle cx="8" cy="9.5" r="2" fill={gold} />
        <path fill={blue} d="m4 17 4-4 5 5H4Z" />
        <path fill={sky} d="m8 18 7-8 5 5v3Z" />
        <path fill={blue} d="m15 10 5 5v3h-3Z" />
    </>
);
export const ImageIcon = defineIcon('ImageIcon', photo);
export const ImagePlus = defineIcon(
    'ImagePlus',
    <>
        {photo}
        <path fill={ice} d="M13 1h10v10h-9l-1-1Z" />
        <path fill="none" stroke={blue} strokeWidth="2.5" d="M18.5 2v7m-3.5-3.5h7" />
    </>,
);

const messageLines = (
    <>
        <path fill={ice} d="M6.5 8H17v2H6.5zm0 4H13v2H6.5z" />
        <path fill={gold} d="m14 13 2-2 2 2-2 2Z" />
    </>
);
export const MessageSquare = defineIcon(
    'MessageSquare',
    <>
        <path fill={blue} d="M1.5 6 4 3.5h16L22.5 6v10L20 18.5H10l-6 4v-4L1.5 16Z" />
        <path fill={navy} d="m1.5 6 12 12.5H10l-6 4v-4L1.5 16Z" />
        <path fill={sky} d="M11 3.5h9L22.5 6v9Z" />
        {messageLines}
    </>,
);
export const MessageCircle = defineIcon(
    'MessageCircle',
    <>
        <path fill={blue} d="M3.5 17A10.5 9 0 1 1 9 20l-7 2Z" />
        <path fill={navy} d="M1.5 11 12 20.4 9 20l-7 2 1.5-5a9 9 0 0 1-2-6Z" />
        <path fill={sky} d="M12 2.4a10.5 9 0 0 1 10.5 9Z" />
        {messageLines}
    </>,
);
export const Send = defineIcon(
    'Send',
    <>
        <path fill={blue} d="M1 10 23 1l-8 22-5-9Z" />
        <path fill={sky} d="M1 10 23 1 10 14Z" />
        <path fill={navy} d="M10 14 23 1 12 17.5Z" />
        <path fill={gold} d="m4 14 5 2-5 5Z" />
    </>,
);

export const Globe = defineIcon(
    'Globe',
    <>
        <circle cx="12" cy="12" r="10.5" fill={blue} />
        <path fill={navy} d="M1.5 12 12 22.5A10.5 10.5 0 0 1 1.5 12Z" />
        <path fill={sky} d="M12 1.5A10.5 10.5 0 0 1 22.5 12Z" />
        <path fill="none" stroke={ice} strokeWidth="1.7" d="M3.5 12h17M12 3q-9 9 0 18 9-9 0-18Z" />
        <path fill={gold} d="m9 12 3-3 3 3-3 3Z" />
    </>,
);

export const Languages = defineIcon(
    'Languages',
    <>
        <path fill={blue} d="M1 4 3 2h10l2 2v9l-2 2H3l-2-2Z" />
        <path fill={sky} d="M6 2h7l2 2v7Z" />
        <path fill="none" stroke={ice} strokeWidth="1.6" d="M4 6h8M8 4v2m2.5 0Q10 10 5 12m.5-4 5 4" />
        <path fill={navy} d="m9 11 2-2h10l2 2v9l-2 2H11l-2-2Z" />
        <path fill={gold} d="m11 20 3.8-9h2.4l3.8 9h-2.5l-.7-2h-3.6l-.7 2Z" />
        <path fill={navy} d="m16 13.5 1.1 2.8h-2.2Z" />
    </>,
);

export const BookA = defineIcon(
    'BookA',
    <>
        <path fill={navy} d="M3 5 6 2h15v20H6l-3-3Z" />
        <path fill={blue} d="M6 2h15v14H6Z" />
        <path fill={sky} d="M10 2h11v11Z" />
        <path fill={ice} d="M6 17.5h13v2.5H6Z" />
        <path fill={gold} d="M8 14 12 4h3l4 10h-3l-.6-2h-3.8l-.6 2Z" />
        <path fill={blue} d="m13.5 6.5 1.2 3.5h-2.4Z" />
    </>,
);

export const GraduationCap = defineIcon(
    'GraduationCap',
    <>
        <path fill={navy} d="M5 10h14v7l-7 4-7-4Z" />
        <path fill={blue} d="M12 10h7v7l-7 4Z" />
        <path fill={blue} stroke={ice} strokeWidth="1.3" d="M1 8 12 2l11 6-11 6Z" />
        <path fill={sky} d="m12 2.7 9.7 5.4L12 13.3Z" />
        <path fill="none" stroke={gold} d="m12 8 9 3v7" />
        <path fill={gold} d="m21 15 2 5h-4Z" />
    </>,
);

export const Library = defineIcon(
    'Library',
    <>
        <path fill={navy} d="M2 4h5v17H2Z" />
        <path fill={blue} d="M2 4h5v8Z" />
        <path fill={blue} d="M8.5 2h5v19h-5Z" />
        <path fill={sky} d="M8.5 2h5v9Z" />
        <path fill={ice} d="M2 15h5v2H2Zm6.5-9h5v2h-5Z" />
        <path fill={gold} d="m14.5 6 4.5-1 4 15-4.5 1Z" />
        <path fill={honey} d="m14.5 6 4.5-1 2 7Z" />
    </>,
);

export const Lightbulb = defineIcon(
    'Lightbulb',
    <>
        <path fill={gold} d="M4 9a8 8 0 1 1 16 0c0 4-4 5-4 9H8c0-4-4-5-4-9Z" />
        <path fill={honey} d="M6 4a8 8 0 0 1 14 5l-8 3Z" />
        <path fill="none" stroke={ice} d="m9 9 3 3 3-3m-3 3v5" />
        <path fill={navy} d="M8 17h8v3l-2.5 3h-3L8 20Z" />
        <path fill={blue} d="M8 17h8v3Z" />
    </>,
);

const pencil = (
    <>
        <path fill={blue} d="M2 22 4 14 16 2l6 6-12 12Z" />
        <path fill={sky} d="M4 14 16 2l3 3L7 17Z" />
        <path fill={navy} d="M2 22 4 14l6 6Z" />
        <path fill={gold} d="m13 5 4-4 6 6-4 4Z" />
        <path fill={honey} d="m13 5 4-4 3 3-4 4Z" />
        <path stroke={ice} strokeWidth="1.4" d="m13 5 6 6" />
    </>
);
export const Pencil = defineIcon('Pencil', pencil);
export const PenLine = defineIcon(
    'PenLine',
    <>
        <g transform="translate(1 0) scale(.84)">{pencil}</g>
        <path fill={navy} d="M2 20h20v2.5H2Z" />
    </>,
);

const paper = (
    <>
        <path fill={blue} d="M3 3 5 1h9l7 7v13l-2 2H5l-2-2Z" />
        <path fill={navy} d="M3 9 17 23H5l-2-2Z" />
        <path fill={sky} d="M5 1h9l7 7v9Z" />
        <path fill={gold} d="M14 1v7h7Z" />
    </>
);
export const File = defineIcon('File', paper);
export const FileText = defineIcon(
    'FileText',
    <>
        {paper}
        <path fill={ice} d="M6.5 6h5v2h-5zm0 5h11v2h-11zm0 5h8v2h-8z" />
    </>,
);
export const FileUp = defineIcon(
    'FileUp',
    <>
        {paper}
        <path stroke={ice} strokeWidth="2.4" fill="none" d="M12 19V10m-4 4 4-4 4 4" />
    </>,
);
const check = <path stroke={ice} strokeWidth="2.5" fill="none" d="m7 14 3.5 3.5L17 11" />;
export const FileCheck2 = defineIcon(
    'FileCheck2',
    <>
        {paper}
        {check}
    </>,
);
export const FilePenLine = defineIcon(
    'FilePenLine',
    <>
        <g transform="translate(-1) scale(.9)">{paper}</g>
        <path fill={ice} d="M5 9h7v2H5zm0 4h5v2H5zm4 9 1-6 8-8 4 4-7 8Z" />
        <g transform="translate(9 9) scale(.62)">{pencil}</g>
    </>,
);
const clipboard = (
    <>
        <path fill={blue} d="m2.5 6 2-2h15l2 2v14.5l-2 2h-15l-2-2Z" />
        <path fill={navy} d="m2.5 8 14 14.5h-12l-2-2Z" />
        <path fill={sky} d="M10 4h9.5l2 2v9.5Z" />
        <path fill={gold} d="m6.5 4 2.5-1 1.5-2h3L15 3l2.5 1v3h-11Z" />
        <path fill={honey} d="m10.5 1 7 6V4L15 3l-1.5-2Z" />
    </>
);
export const ClipboardList = defineIcon(
    'ClipboardList',
    <>
        {clipboard}
        <path fill={ice} d="M6 10h2.5v2.5H6zm4.5 0H18v2.5h-7.5ZM6 15.5h2.5V18H6zm4.5 0H18V18h-7.5Z" />
    </>,
);
export const ClipboardCheck = defineIcon(
    'ClipboardCheck',
    <>
        {clipboard}
        {check}
    </>,
);
export const StickyNote = defineIcon(
    'StickyNote',
    <>
        <path fill={blue} d="M2 4 4 2h16l2 2v10l-8 8H4l-2-2Z" />
        <path fill={navy} d="m2 10 12 12H4l-2-2Z" />
        <path fill={sky} d="M10 2h10l2 2v10Z" />
        <path fill={ice} d="M6 7h11v2H6zm0 5h6v2H6z" />
        <path fill={gold} d="M14 14h8l-8 8Z" />
    </>,
);
export const ListChecks = defineIcon(
    'ListChecks',
    <>
        <path fill={navy} d="M11 6h11v3H11zm0 9h11v3H11Z" />
        <path fill={sky} d="M17 6h5v3Zm0 9h5v3Z" />
        <path stroke={gold} strokeWidth="2.5" fill="none" d="m2 7 2.5 2.5L8.5 5" />
        <path stroke={blue} strokeWidth="2.5" fill="none" d="m2 16 2.5 2.5 4-4.5" />
    </>,
);

export const Gamepad2 = defineIcon(
    'Gamepad2',
    <>
        <path fill={blue} d="M1 16 3 7l3-2h12l3 2 2 9-1 3-3 1-4-4H9l-4 4-3-1Z" />
        <path fill={navy} d="M3 7 9 16l-4 4-3-1-1-3Z" />
        <path fill={sky} d="M11 5h7l3 2 2 9Z" />
        <path fill={ice} d="M6.5 8h2v2h2v2h-2v2h-2v-2h-2v-2h2Z" />
        <circle cx="15.5" cy="12.5" r="1.6" fill={gold} />
        <circle cx="18" cy="9" r="1.6" fill={honey} />
    </>,
);

const crescent = (
    <>
        <path fill={navy} d="M13 1.5A10.5 10.5 0 1 0 22.5 14 9.5 9.5 0 0 1 13 1.5Z" />
        <path fill={blue} d="M13 1.5A10.5 10.5 0 0 0 1.6 12L12 22.5 12.7 8A9.5 9.5 0 0 1 13 1.5Z" />
        <path fill={sky} d="M13 1.5A10.5 10.5 0 0 0 1.6 12L12.7 8A9.5 9.5 0 0 1 13 1.5Z" />
    </>
);
export const Moon = defineIcon('Moon', crescent);
export const MoonStar = defineIcon(
    'MoonStar',
    <>
        {crescent}
        <path fill={gold} d="m18.5 1.5 1.4 3.6L23.5 7l-3.6 1.5-1.4 3.6L17 8.5 13.5 7 17 5.1Z" />
    </>,
);
const sunDisk = (
    <>
        <path fill={gold} d="m12 5.5 5.8 3.25v6.5L12 18.5l-5.8-3.25v-6.5Z" />
        <path fill={honey} d="m12 5.5 5.8 3.25L12 12 6.2 8.75Z" />
    </>
);
export const Sun = defineIcon(
    'Sun',
    <>
        {sunDisk}
        <path fill="none" stroke={blue} strokeWidth="2.4" d="M12 1.5v2m0 17v2M1.5 12h2m17 0h2M4.5 4.5 6 6m12 12 1.5 1.5m0-15L18 6M6 18l-1.5 1.5" />
    </>,
);
export const Cloud = defineIcon(
    'Cloud',
    <>
        <path fill={blue} d="M6 20a5 5 0 0 1-1-9.9A6.8 6.8 0 0 1 18.5 9 5.5 5.5 0 0 1 18 20Z" />
        <path fill={navy} d="M6 20a5 5 0 0 1-1-9.9L15 20Z" />
        <path fill={sky} d="M7 5a6.8 6.8 0 0 1 11.5 4l-5 5Z" />
    </>,
);
export const Sunset = defineIcon(
    'Sunset',
    <>
        <path fill={gold} d="M5 14a7 7 0 0 1 14 0Z" />
        <path fill={honey} d="M5 14a7 7 0 0 1 7-7l3 7Z" />
        <path fill="none" stroke={blue} strokeWidth="2.3" d="M12 2v2M4 6l1.5 1.5M20 6l-1.5 1.5M2 16h20" />
        <path fill={navy} d="M4 19h16l-3 2.5H7Z" />
    </>,
);
export const Snowflake = defineIcon(
    'Snowflake',
    <>
        {[0, 60, 120].map((angle) => (
            <path key={angle} transform={`rotate(${angle} 12 12)`} fill="none" stroke={angle ? blue : sky} d="M12 1.5v21M9 4l3 3 3-3M9 20l3-3 3 3" />
        ))}
        <path fill={gold} d="m12 8 3.5 2v4L12 16l-3.5-2v-4Z" />
    </>,
);
export const Rocket = defineIcon(
    'Rocket',
    <>
        <path fill={navy} d="m8 8-4 1-3 5h6l3 3v6l5-3 1-4Z" />
        <path fill={blue} d="M5 12Q12 1 22.5 1.5 23 12 12 19Z" />
        <path fill={sky} d="M5 12Q12 1 22.5 1.5L8.5 15.5Z" />
        <circle cx="15.5" cy="8.5" r="2.7" fill={gold} stroke={ice} strokeWidth="1.4" />
        <path fill={gold} d="m4 16 4 4-7 3Z" />
    </>,
);
export const Route = defineIcon(
    'Route',
    <>
        <path fill="none" stroke={blue} strokeWidth="2.5" d="M5 19h12.5a3.5 3.5 0 1 0 0-7h-11a3.5 3.5 0 1 1 0-7H17" />
        <path fill={navy} d="m5 14.5 4 2.3v4.4l-4 2.3-4-2.3v-4.4Z" />
        <path fill={sky} d="m5 14.5 4 2.3L5 19l-4-2.2Z" />
        <path fill={gold} d="m18.5 1 4 2.3v4.4l-4 2.3-4-2.3V3.3Z" />
        <path fill={honey} d="m18.5 1 4 2.3-4 2.2-4-2.2Z" />
    </>,
);
