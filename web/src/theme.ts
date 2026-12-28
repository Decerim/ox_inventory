// The UI's design tokens. Names and defaults follow the lation_ui theme object, so a theme
// from that resource can be applied as is: https://lationscripts.com/docs/ui/theming

const DEFAULT_COLORS = {
  accent: '#3B82F6',
  surface: '#1E1F24',
  surfaceBand: '#18191E',
  surfaceHover: '#252630',
  surfaceElevated: '#2A2B31',
  surfaceDeep: '#16171B',
  line: '#2A2B31',
  lineStrong: '#3A3B41',
  content: '#E4E4E7',
  contentSecondary: '#A1A1AA',
  contentMuted: '#91919A',
  contentHeading: '#FFFFFF',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
};

const SHADOWS = {
  none: 'none',
  soft: '0 1.1vh 3vh rgba(0, 0, 0, 0.45)',
  strong: '0 1.5vh 4.5vh rgba(0, 0, 0, 0.7)',
};

const DEFAULT_FONT = "'Inter', sans-serif";

type Tokens = Record<string, unknown>;

export interface Theme {
  global?: Tokens;
  components?: Record<string, Tokens | undefined>;
}

type Rgb = [number, number, number];

const isHex = (value: unknown): value is string =>
  typeof value === 'string' && /^#([\da-f]{3}|[\da-f]{6})$/i.test(value);

const toRgb = (hex: string): Rgb => {
  const digits = hex.length === 4 ? hex.replace(/[^#]/g, (digit) => digit + digit) : hex;
  return [1, 3, 5].map((i) => parseInt(digits.slice(i, i + 2), 16)) as Rgb;
};

const isLight = ([r, g, b]: Rgb) => (r * 299 + g * 587 + b * 114) / 1000 > 150;

const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

const getFont = (value: unknown) =>
  typeof value === 'string' && /^[\w\s'",-]{1,80}$/.test(value) ? value : DEFAULT_FONT;

const toVariables = (tokens: Tokens): Record<string, string> => {
  const color = (key: keyof typeof DEFAULT_COLORS) => {
    const value = tokens[key];
    return isHex(value) ? value : DEFAULT_COLORS[key];
  };

  const opacity = clamp(tokens.opacity, 0.3, 1, 1);
  const translucent = (key: keyof typeof DEFAULT_COLORS, alpha = opacity) =>
    `rgba(${toRgb(color(key)).join(', ')}, ${alpha})`;

  const accent = toRgb(color('accent'));
  // same rule as lation_ui: 30% toward white, or toward black on light themes
  const softTarget = isLight(toRgb(color('surface'))) ? 0 : 255;
  const accentSoft = accent.map((channel) => Math.round(channel + (softTarget - channel) * 0.3)) as Rgb;

  // pixels at 1080p
  const radius = clamp(tokens.radius, 0, 24, 10) / 10.8;
  const shadow = tokens.shadow === 'none' || tokens.shadow === 'strong' ? tokens.shadow : 'soft';

  return {
    '--band': translucent('surfaceBand'),
    '--surface': translucent('surface'),
    // menus, tooltips and dialogs sit on top of the slots, so they must stay readable
    '--popup': translucent('surface', Math.max(opacity, 0.95)),
    '--well': translucent('surfaceDeep'),
    '--hover': color('surfaceHover'),
    '--elevated': color('surfaceElevated'),
    '--border': color('line'),
    '--border-strong': color('lineStrong'),
    '--border-width': `${Math.round(clamp(tokens.borderWidth, 0, 3, 1))}px`,
    '--heading': color('contentHeading'),
    '--text': color('content'),
    '--text-muted': color('contentSecondary'),
    '--text-dim': color('contentMuted'),
    '--accent': color('accent'),
    '--accent-soft': isHex(tokens.accentSoft) ? tokens.accentSoft : `rgb(${accentSoft.join(', ')})`,
    '--on-accent': isLight(accent) ? '#111114' : '#ffffff',
    '--success': color('success'),
    '--warning': color('warning'),
    '--error': color('error'),
    '--radius-lg': `${(radius * 1.2).toFixed(3)}vh`,
    '--radius': `${(radius * 0.8).toFixed(3)}vh`,
    '--radius-sm': `${(radius * 0.5).toFixed(3)}vh`,
    '--shadow': SHADOWS[shadow],
    '--font': getFont(tokens.fontFamily),
  };
};

const loadFont = (fontFamily: string) => {
  const family = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
  const id = `font-${family}`;

  // Inter is already loaded by index.html
  if (!family || family === 'Inter' || document.getElementById(id)) return;

  const link = document.createElement('link');
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}`;
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `${url}:wght@400;500;600;700&display=swap`;
  // Google rejects the request when a font lacks one of the weights
  link.onerror = () => {
    link.onerror = null;
    link.href = `${url}&display=swap`;
  };
  document.head.append(link);
};

const toRule = (selector: string, tokens: Tokens) =>
  `${selector}{${Object.entries(toVariables(tokens))
    .map(([name, value]) => `${name}:${value}`)
    .join(';')}}`;

// Inventory elements that have a counterpart in lation_ui follow that component's overrides.
const COMPONENTS = {
  menu: '.context-menu-list',
  notify: '.item-notification-item-box',
};

const style = document.createElement('style');

export const applyTheme = (theme?: Theme | false | null) => {
  const global = (theme && theme.global) || {};
  const rules = [toRule(':root', global)];

  for (const [name, selector] of Object.entries(COMPONENTS)) {
    const overrides = theme && theme.components?.[name];
    if (overrides) rules.push(toRule(selector, { ...global, ...overrides }));
  }

  if (global.reducedMotion === true) rules.push('*{transition:none !important}');

  loadFont(getFont(global.fontFamily));
  style.textContent = rules.join('\n');
  if (!style.isConnected) document.head.append(style);
};
