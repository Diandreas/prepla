import { defineIcon } from './base';

export const Download = defineIcon(
    'Download',
    <>
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.6" d="M3 15v5h18v-5" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M12 3v12m-5-5 5 5 5-5" />
    </>,
);
export const Upload = defineIcon(
    'Upload',
    <>
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.6" d="M3 15v5h18v-5" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M12 15V3M7 8l5-5 5 5" />
    </>,
);
export const Copy = defineIcon(
    'Copy',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M6 16H3V3h13v3M9 9h12v12H9Z" />
        <path fill="var(--pp-gold)" d="M16 9h5v5Z" />
    </>,
);
export const Trash2 = defineIcon(
    'Trash2',
    <>
        <path fill="var(--pp-blue)" d="M4 7h16l-2 15H6Z" />
        <path fill="var(--pp-navy)" d="M6 22 4 7l14 15Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="1.6" d="M9 11l.5 7m5.5-7-.5 7" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M3 4h18M9 2h6" />
    </>,
);
export const SlidersHorizontal = defineIcon(
    'SlidersHorizontal',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M2 6h20M2 12h20M2 18h20" />
        <path fill="var(--pp-gold)" d="M6 3h5v6H6Zm9 6h5v6h-5ZM4 15h5v6H4Z" />
    </>,
);
export const Settings = defineIcon(
    'Settings',
    <>
        <path fill="var(--pp-navy)" d="M9 1h6l1 3 3-1 3 5-2 2v4l2 2-3 5-3-1-1 3H9l-1-3-3 1-3-5 2-2v-4L2 8l3-5 3 1Z" />
        <path fill="var(--pp-blue)" d="M5 3l3 1 1-3h6l1 3 3-1 3 5-2 2v4l2 2-3 5Z" />
        <path fill="var(--pp-ice)" d="M12 6a6 6 0 1 1 0 12 6 6 0 1 1 0-12" />
        <path fill="var(--pp-gold)" d="M12 8l3.5 2v4L12 16l-3.5-2v-4Z" />
    </>,
);
export const LayoutGrid = defineIcon(
    'LayoutGrid',
    <>
        <path fill="var(--pp-navy)" d="M2 2h9v9H2Zm11 11h9v9h-9Z" />
        <path fill="var(--pp-blue)" d="M2 13h9v9H2Zm0-11h9v9Zm11 11h9v9Z" />
        <path fill="var(--pp-sky)" d="M2 13h9v9Z" />
        <path fill="var(--pp-gold)" d="M13 2h9v9h-9Z" />
        <path fill="var(--pp-honey)" d="M13 2h9v9Z" />
    </>,
);
const lock = (
    <>
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.5" d="M7 10V7a5 5 0 0 1 10 0v3" />
        <path fill="var(--pp-blue)" d="M3 10l2-2h14l2 2v10l-2 2H5l-2-2Z" />
        <path fill="var(--pp-sky)" d="M3 10l2-2h14l2 2v10Z" />
    </>
);
export const Lock = defineIcon('Lock', <>{lock}</>);
export const LockKeyhole = defineIcon(
    'LockKeyhole',
    <>
        {lock}
        <path fill="var(--pp-ice)" d="M10 12h4v3l-1 1v3h-2v-3l-1-1Z" />
    </>,
);
export const KeyRound = defineIcon(
    'KeyRound',
    <>
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="3" d="M3 21l10-10M4 16l4 4" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.8" d="M16 2a6 6 0 1 0 0 12 6 6 0 1 0 0-12" />
    </>,
);
export const Eye = defineIcon(
    'Eye',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.3" d="M2 12Q12-3 22 12Q12 27 2 12Z" />
        <path fill="var(--pp-gold)" d="M12 8l3.5 2v4L12 16l-3.5-2v-4Z" />
    </>,
);
export const EyeOff = defineIcon(
    'EyeOff',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.3" d="M2 12Q12-3 22 12Q12 27 2 12Z" />
        <path fill="var(--pp-gold)" d="M12 8l3.5 2v4L12 16l-3.5-2v-4Z" />
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.4" d="M3 3l18 18" />
    </>,
);
export const Link2 = defineIcon(
    'Link2',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.6" d="M12 6l2-2a4.5 4.5 0 0 1 6 6l-3 3M12 18l-2 2a4.5 4.5 0 0 1-6-6l3-3M8 16l8-8" />
    </>,
);
export const LogOut = defineIcon(
    'LogOut',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M11 3H3v18h8M9 12h13l-5-5m5 5-5 5" />
    </>,
);
export const Share = defineIcon(
    'Share',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.4" d="M4 12v9h16v-9M12 15V3L7 8m5-5 5 5" />
    </>,
);
export const Share2 = defineIcon(
    'Share2',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.5" d="M18 5 5 12l13 7" />
        <path fill="var(--pp-navy)" d="M5 8l3.3 2v4L5 16l-3.3-2v-4Zm13 7 3.3 2v4L18 23l-3.3-2v-4Z" />
        <path fill="var(--pp-gold)" d="M18 1l3.3 2v4L18 9l-3.3-2V3Z" />
    </>,
);
export const ExternalLink = defineIcon(
    'ExternalLink',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M20 13v8H3V4h8M10 14 21 3h-7m7 0v7" />
    </>,
);
export const PanelLeft = defineIcon(
    'PanelLeft',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M2 4h20v16H2Zm7 0v16" />
    </>,
);
export const Smartphone = defineIcon(
    'Smartphone',
    <>
        <path fill="var(--pp-blue)" d="M5 1h14l1 2v18l-1 2H5l-1-2V3Z" />
        <path fill="var(--pp-ice)" d="M6 4h12v14H6Z" />
        <path fill="var(--pp-gold)" d="M10 19h4v2h-4Z" />
    </>,
);
export const Monitor = defineIcon(
    'Monitor',
    <>
        <path fill="var(--pp-navy)" d="M2 3h20l1 1v13H1V4Zm9 14h2v3h5v2H6v-2h5Z" />
        <path fill="var(--pp-sky)" d="M3 5h18v10H3Z" />
        <path fill="var(--pp-ice)" d="M3 5h18L3 15Z" />
    </>,
);
export const FolderOpen = defineIcon(
    'FolderOpen',
    <>
        <path fill="var(--pp-navy)" d="M2 4h7l3 3h9v13H2Z" />
        <path fill="var(--pp-blue)" d="M5 10h18l-3 11H2Z" />
        <path fill="var(--pp-sky)" d="M5 10h18L2 21Z" />
        <path fill="var(--pp-gold)" d="M2 4h7l3 3H2Z" />
    </>,
);
export const Archive = defineIcon(
    'Archive',
    <>
        <path fill="var(--pp-blue)" d="M3 8h18v13H3Z" />
        <path fill="var(--pp-navy)" d="M1 3h22v5H1Zm2 5 18 13H3Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="2" d="M9 12h6" />
    </>,
);
export const Palette = defineIcon(
    'Palette',
    <>
        <path fill="var(--pp-blue)" d="M12 2a10 10 0 1 0 0 20c7 0-4-8 5-8s5-12-5-12" />
        <path fill="var(--pp-ice)" d="M4 10h3v3H4Zm5-5h3v3H9Zm-2 10h3v3H7Z" />
        <path fill="var(--pp-gold)" d="M15 6h4v4h-4Z" />
    </>,
);
export const Shield = defineIcon(
    'Shield',
    <>
        <path fill="var(--pp-navy)" d="M12 1l10 4v8L18 19l-6 4-6-4-4-6V5Z" />
        <path fill="var(--pp-blue)" d="M12 1l10 4v8L18 19l-6 4Z" />
        <path fill="var(--pp-sky)" d="M12 1l10 4-10 7Z" />
        <path fill="var(--pp-gold)" d="M12 7l4 5-4 5-4-5Z" />
    </>,
);
export const CreditCard = defineIcon(
    'CreditCard',
    <>
        <path fill="var(--pp-blue)" d="M1 6l2-2h18l2 2v12l-2 2H3l-2-2Z" />
        <path fill="var(--pp-navy)" d="M1 6l22 12-2 2H3l-2-2Z" />
        <path fill="var(--pp-ice)" d="M1 8h22v3H1Z" />
        <path fill="var(--pp-gold)" d="M4 14h6v3H4Z" />
    </>,
);
export const Wallet = defineIcon(
    'Wallet',
    <>
        <path fill="var(--pp-navy)" d="M2 6 17 2v5H2Z" />
        <path fill="var(--pp-blue)" d="M2 6h19v15H2Z" />
        <path fill="var(--pp-gold)" d="M14 10h9v7h-9Z" />
        <path fill="var(--pp-ice)" d="M16 12h3v3h-3Z" />
    </>,
);
export const Gift = defineIcon(
    'Gift',
    <>
        <path fill="var(--pp-blue)" d="M3 11h18v11H3Z" />
        <path fill="var(--pp-navy)" d="M1 7h22v5H1Zm2 5 18 10H3Z" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2" d="M12 8C0 6 7-4 12 7c6-11 12 0 0 1" />
        <path fill="var(--pp-gold)" d="M10 7h4v15h-4Z" />
    </>,
);
const calendar = (
    <>
        <path fill="var(--pp-navy)" d="M2 6l2-2h16l2 2v14l-2 2H4l-2-2Z" />
        <path fill="var(--pp-ice)" d="M4.2 9h15.6v10.6H4.2Z" />
        <path fill="var(--pp-blue)" d="M2 6l2-2h16l2 2v3H2Z" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.4" d="M7 2v4m10-4v4" />
    </>
);
export const CalendarDays = defineIcon(
    'CalendarDays',
    <>
        {calendar}
        <path fill="var(--pp-blue)" d="M6 11h3v3H6Zm5 0h3v3h-3Zm5 0h2v3h-2ZM6 16h3v2H6Zm5 0h3v2h-3Z" />
    </>,
);
export const CalendarClock = defineIcon(
    'CalendarClock',
    <>
        {calendar}
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M13 11v4l3 2" />
    </>,
);
export const CalendarCheck = defineIcon(
    'CalendarCheck',
    <>
        {calendar}
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M8 14l3 3 5-5" />
    </>,
);
export const Clock = defineIcon(
    'Clock',
    <>
        <path fill="var(--pp-blue)" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 1 0 0-21Z" />
        <path fill="var(--pp-sky)" d="M12 1.5A10.5 10.5 0 0 1 22.5 12H12Z" />
        <path fill="var(--pp-ice)" d="M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z" />
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="2.3" d="M12 7v5l4 2" />
    </>,
);
export const Clock3 = Clock;
export const AlarmClock = defineIcon(
    'AlarmClock',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M2 5l4-3m12 0 4 3M4 22l3-3m13 3-3-3" />
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M12 4a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17Z" />
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2" d="M12 8v5l4 2" />
    </>,
);
export const History = defineIcon(
    'History',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2.2" d="M3 4v6h6m-6 0a9 9 0 1 1 1.5 7M12 7v6l4 2" />
    </>,
);
const bell = (
    <>
        <path fill="var(--pp-blue)" d="M2 18l3-5V9a7 7 0 0 1 14 0v4l3 5Z" />
        <path fill="var(--pp-navy)" d="M2 18l3-5V9l10 9Z" />
        <path fill="var(--pp-sky)" d="M12 2a7 7 0 0 1 7 7v4Z" />
        <path fill="var(--pp-gold)" d="M9 19a3 3 0 0 0 6 0Z" />
    </>
);
export const Bell = defineIcon('Bell', <>{bell}</>);
export const BellOff = defineIcon(
    'BellOff',
    <>
        {bell}
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="3" d="M3 3l18 18" />
        <path fill="none" stroke="var(--pp-navy)" strokeWidth="1.6" d="M3 3l18 18" />
    </>,
);
export const BellRing = defineIcon(
    'BellRing',
    <>
        {bell}
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2" d="M2 9q0-4 3-6m17 6q0-4-3-6" />
    </>,
);
const person = (
    <>
        <path fill="var(--pp-blue)" d="M12 2l5 3v5l-5 3-5-3V5Z" />
        <path fill="var(--pp-sky)" d="M7 5l5-3 5 3-5 3Z" />
        <path fill="var(--pp-navy)" d="M3 22v-4l4-4h10l4 4v4Z" />
        <path fill="var(--pp-blue)" d="M7 14h10l-5 8Z" />
    </>
);
const smallPerson = <g transform="translate(-2 3) scale(.84)">{person}</g>;
export const User = defineIcon('User', <>{person}</>);
export const UserPlus = defineIcon(
    'UserPlus',
    <>
        {smallPerson}
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.2" d="M16 10h7m-3.5-3.5v7" />
    </>,
);
export const UserX = defineIcon(
    'UserX',
    <>
        {smallPerson}
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.2" d="M17 7l5 5m0-5-5 5" />
    </>,
);
export const UserCheck = defineIcon(
    'UserCheck',
    <>
        {smallPerson}
        <path fill="none" stroke="var(--pp-gold)" strokeWidth="2.2" d="M16 10l2 2 5-6" />
    </>,
);
export const Users = defineIcon(
    'Users',
    <>
        {smallPerson}
        <path fill="var(--pp-gold)" d="M17 5l4 2v4l-4 2-3-2V7Z" />
        <path fill="var(--pp-blue)" d="M16 15h4l3 3v3h-6Z" />
    </>,
);
export const Building2 = defineIcon(
    'Building2',
    <>
        <path fill="var(--pp-blue)" d="M2 6l12-5v21H2Z" />
        <path fill="var(--pp-navy)" d="M14 9h8v13h-8Z" />
        <path fill="var(--pp-ice)" d="M5 8h5v2H5Zm0 5h5v2H5Zm12-1h3v2h-3Z" />
        <path fill="var(--pp-gold)" d="M6 18h4v4H6Z" />
    </>,
);
export const School = defineIcon(
    'School',
    <>
        <path fill="var(--pp-blue)" d="M2 10h20v12H2Z" />
        <path fill="var(--pp-navy)" d="M5 9l7-6 7 6v13H5Z" />
        <path fill="var(--pp-gold)" d="M11 1h9l-2 2 2 2h-7v2h-2Z" />
        <path fill="var(--pp-ice)" d="M10 15h4v7h-4Zm0-6h4v3h-4Z" />
    </>,
);
export const DoorOpen = defineIcon(
    'DoorOpen',
    <>
        <path fill="none" stroke="var(--pp-blue)" strokeWidth="2" d="M2 21h20M5 20V4h14v16" />
        <path fill="var(--pp-navy)" d="M5 4l10-3v22l-10-2Z" />
        <path fill="var(--pp-gold)" d="M11 11h2v3h-2Z" />
    </>,
);
export const Armchair = defineIcon(
    'Armchair',
    <>
        <path fill="var(--pp-blue)" d="M5 4h14v13H5Z" />
        <path fill="var(--pp-navy)" d="M1 11h5v4h12v-4h5v8h-3v3h-2v-3H6v3H4v-3H1Z" />
        <path fill="var(--pp-sky)" d="M5 4h14v7Z" />
    </>,
);
export const Mail = defineIcon(
    'Mail',
    <>
        <path fill="var(--pp-blue)" d="M1 5h22v15H1Z" />
        <path fill="var(--pp-navy)" d="M1 20l11-9 11 9Z" />
        <path fill="var(--pp-sky)" d="M1 5h22L12 15Z" />
        <path fill="none" stroke="var(--pp-ice)" strokeWidth="2" d="M2 6l10 8L22 6" />
    </>,
);

export const Phone = defineIcon(
    'Phone',
    <>
        <path d="M2 4 5 2h4l2 6-3 3q2 3 5 5l3-3 6 2v4l-2 3Q4 21 2 4Z" />
        <path fill="var(--pp-gold)" d="M5 2h4l2 6H7Zm11 11 6 2v4l-6-2Z" />
    </>,
);
