/** Icon paths from the design, drawn on a 24×24 grid unless `viewBox` says otherwise. */
export interface IconDef {
  viewBox?: string;
  /** Stroke width; omit for filled icons. */
  stroke?: number;
  body: string;
}

export const ICONS = {
  youtube: { stroke: 2, body: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>' },
  play: { body: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>' },
  "play-round": { body: '<path d="M8 5v14l11-7z" fill="currentColor"/>' },
  "arrow-right": { stroke: 2.2, body: '<path d="M5 12h14M13 6l6 6-6 6"/>' },
  "arrow-left": { stroke: 2.2, body: '<path d="M19 12H5M11 6l-6 6 6 6"/>' },
  "arrow-down": { stroke: 2.2, body: '<path d="M12 5v14M6 13l6 6 6-6"/>' },
  print: { stroke: 2, body: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>' },
  bag: { stroke: 2, body: '<path d="M5 7h14l-1.5 12h-11zM9 7a3 3 0 0 1 6 0"/>' },
  share: { stroke: 2, body: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>' },
  search: { stroke: 2, body: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>' },
  bulb: { stroke: 2, body: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>' },
  truck: { stroke: 2, body: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>' },
  lock: { stroke: 2, body: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>' },
  download: { stroke: 2.2, body: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>' },
  "plus-circle": { stroke: 1.8, body: '<path d="M4 12h16M12 4v16"/><circle cx="12" cy="12" r="9"/>' },
  "phone-play": { stroke: 1.8, body: '<rect x="7" y="2.5" width="10" height="19" rx="3"/><path d="M11 9.5v5l4-2.5z" fill="currentColor"/>' },
  star: { stroke: 1.8, body: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8-4.3-4.1 5.9-.9z"/>' },
  check: { stroke: 2.4, body: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' },
  close: { stroke: 2.2, body: '<path d="M6 6l12 12M18 6L6 18"/>' },
  menu: { stroke: 2.2, body: '<path d="M4 7h16M4 12h16M4 17h16"/>' },
  // Collection icons (48×48 grid).
  bowl: { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M8 22h32c0 9-7 16-16 16S8 31 8 22z"/><path d="M18 10c-2 3 2 5 0 8M26 8c-2 3 2 5 0 8M34 10c-2 3 2 5 0 8"/>' },
  "xmas-star": { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M24 6l3.5 7 7.5 1-5.5 5.2 1.3 7.6L24 23.2l-6.8 3.6 1.3-7.6L13 14l7.5-1z"/><path d="M24 30v12M16 42h16"/>' },
  leaf: { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M24 40c-10-4-14-12-12-24 8 0 14 4 12 24zM24 40c10-4 14-12 12-24-8 0-14 4-12 24z"/>' },
  pot: { viewBox: "0 0 48 48", stroke: 2.4, body: '<circle cx="24" cy="26" r="14"/><path d="M14 26h20M24 6v6"/>' },
  whisk: { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M24 28v14"/><path d="M24 28c-7 0-10-8-10-14S19 4 24 4s10 4 10 10-3 14-10 14z"/><path d="M24 4v24M19 6c-2 6-1 16 5 22M29 6c2 6 1 16-5 22"/>' },
  cup: { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M12 14h24l-3 28H15z"/><path d="M28 14l4-10M13 24h22"/>' },
  notes: { viewBox: "0 0 48 48", stroke: 2.4, body: '<path d="M12 6h18l8 8v28H12z"/><path d="M30 6v8h8M18 24h14M18 31h14M18 38h8"/>' },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICONS;

/** Maps a collection's stored icon key to an icon. */
export function collectionIcon(key: string): IconName {
  const map: Record<string, IconName> = {
    bowl: "bowl",
    star: "xmas-star",
    leaf: "leaf",
    pot: "pot",
    whisk: "whisk",
    cup: "cup",
    notes: "notes",
  };
  return map[key] ?? "pot";
}
