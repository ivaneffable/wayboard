import type { ReactNode } from 'react';

export type IconName =
  | 'push_pin'
  | 'dashboard'
  | 'view_agenda'
  | 'add'
  | 'undo'
  | 'redo'
  | 'edit'
  | 'delete'
  | 'close'
  | 'remove'
  | 'sticky_note_2'
  | 'event_note';

type IconGlyph = {
  viewBox: string;
  path: ReactNode;
};

type IconProps = {
  name: IconName;
  className?: string;
};

const ICONS: Record<IconName, IconGlyph> = {
  // Prototype brand badge uses Material Symbols FILL 1.
  push_pin: {
    viewBox: '0 0 24 24',
    path: <path d="m16 12 2 2v2h-5v6l-1 1-1-1v-6H6v-2l2-2V5H7V3h10v2h-1Z" />,
  },
  dashboard: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M520-600v-240h320v240H520ZM120-440v-400h320v400H120Zm400 320v-400h320v400H520Zm-400 0v-240h320v240H120Zm80-400h160v-240H200v240Zm400 320h160v-240H600v240Zm0-480h160v-80H600v80ZM200-200h160v-80H200v80Zm160-320Zm240-160Zm0 240ZM360-280Z" />
    ),
  },
  view_agenda: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M200-520q-33 0-56.5-23.5T120-600v-160q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v160q0 33-23.5 56.5T760-520H200Zm0-80h560v-160H200v160Zm0 480q-33 0-56.5-23.5T120-200v-160q0-33 23.5-56.5T200-440h560q33 0 56.5 23.5T840-360v160q0 33-23.5 56.5T760-120H200Zm0-80h560v-160H200v160Zm0-560v160-160Zm0 400v160-160Z" />
    ),
  },
  add: {
    viewBox: '0 -960 960 960',
    path: <path d="M440-440H200v-80h240v-240h80v240h240v80H520v240h-80v-240Z" />,
  },
  undo: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M280-200v-80h284q63 0 109.5-40T720-420q0-60-46.5-100T564-560H312l104 104-56 56-200-200 200-200 56 56-104 104h252q97 0 166.5 63T800-420q0 94-69.5 157T564-200H280Z" />
    ),
  },
  redo: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M396-200q-97 0-166.5-63T160-420q0-94 69.5-157T396-640h252L544-744l56-56 200 200-200 200-56-56 104-104H396q-63 0-109.5 40T240-420q0 60 46.5 100T396-280h284v80H396Z" />
    ),
  },
  edit: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M200-200h57l391-391-57-57-391 391v57Zm-80 80v-170l528-527q12-11 26.5-17t30.5-6q16 0 31 6t26 18l55 56q12 11 17.5 26t5.5 30q0 16-5.5 30.5T817-647L290-120H120Zm640-584-56-56 56 56Zm-141 85-28-29 57 57-29-28Z" />
    ),
  },
  delete: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z" />
    ),
  },
  close: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
    ),
  },
  remove: {
    viewBox: '0 -960 960 960',
    path: <path d="M200-440v-80h560v80H200Z" />,
  },
  sticky_note_2: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M200-200h360v-200h200v-360H200v560Zm0 80q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v400L600-120H200Zm80-280v-80h200v80H280Zm0-160v-80h400v80H280Zm-80 360v-560 560Z" />
    ),
  },
  event_note: {
    viewBox: '0 -960 960 960',
    path: (
      <path d="M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Zm80 240v-80h400v80H280Zm0 160v-80h280v80H280Z" />
    ),
  },
};

export function Icon({ name, className }: IconProps) {
  const icon = ICONS[name];

  return (
    <svg
      className={className}
      viewBox={icon.viewBox}
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {icon.path}
    </svg>
  );
}
