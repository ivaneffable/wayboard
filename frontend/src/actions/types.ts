export type Action = {
  id: string;
  label: string;
  shortcut?: string;
  enabled?: boolean; // default true
  run: () => void;
};
