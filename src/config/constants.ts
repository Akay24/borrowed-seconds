export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
export const PALETTE = { bgDeep: 0x141008, panel: 0x241b0e, accent: 0xf59e0b, accentLight: 0xfde68a, danger: 0xef4444, textPrimary: '#f8fafc', textSecondary: '#cbd5e1', textMuted: '#94a3b8', accentCss: '#f59e0b' } as const;
export const GAME_CONSTANTS = { GAME_ID: 'GAME-011', TITLE: 'BORROWED SECONDS', STORAGE_KEY: 'borrowed_seconds_v1', FONT_FAMILY: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif", MONO_FAMILY: "'SF Mono', 'Fira Code', Consolas, monospace" } as const;
export const SCENES = { BOOT: 'BootScene', PRELOAD: 'PreloadScene', MENU: 'MenuScene', GAME: 'GameScene', PAUSE: 'PauseScene', GAME_OVER: 'GameOverScene' } as const;
