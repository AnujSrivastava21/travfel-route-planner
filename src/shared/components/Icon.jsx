import './Icon.css';
/**
 * The app's icons: solid shapes on a 32 × 32 grid, in the colour of the text around them.
 * The same family as the building stamps in FamousPlaces.jsx. Emojis are not used, because each device draws them differently.
 */
const PATHS = {
  search: 'M14 4a10 10 0 1 0 5.6 18.3l6.4 6.4 3-3-6.4-6.4A10 10 0 0 0 14 4zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
  swap: 'M21 4l7 6.5-7 6.5V12.5H4v-4h17zM11 15v4.5h17v4H11V28l-7-6.5z',
  moon: 'M18 4a12 12 0 1 0 10 17A11 11 0 0 1 18 4z',
  sun: 'M16 9.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM14.5 2h3v5h-3zM14.5 25h3v5h-3zM2 14.5h5v3H2zM25 14.5h5v3h-5zM5.1 7.2l2.1-2.1 3.5 3.5-2.1 2.1zM21.3 23.4l2.1-2.1 3.5 3.5-2.1 2.1zM24.8 5.1l2.1 2.1-3.5 3.5-2.1-2.1zM8.6 21.3l2.1 2.1-3.5 3.5-2.1-2.1z',
  road: 'M11 4h4v5h2V4h4l6 24H17v-5h-2v5H5zM15 12.5V19h2v-6.5z',
  ruler: 'M2 10h28v12H2zM6 10v6h2v-6zM11 10v4h2v-4zM16 10v6h2v-6zM21 10v4h2v-4zM26 10v6h2v-6z',
  plan: 'M6 3h20v26H6zM10 9v2.5h12V9zM10 15v2.5h12V15zM10 21v2.5h8V21z',
  share: 'M24 3a5 5 0 1 1-3.9 8.1l-6.7 3.7a5 5 0 0 1 0 2.4l6.7 3.7a5 5 0 1 1-1.4 2.6l-6.7-3.7a5 5 0 1 1 0-7.6l6.7-3.7A5 5 0 0 1 24 3z',
  download: 'M14 3h4v12h5.5L16 23l-7.5-8H14zM4 25h24v4H4z',
  compare: 'M14.5 2h3v3H26l3.5 3.5L26 12h-8.5v2H24v7h-6.5v8h-3v-8H6l-3.5-3.5L6 14h8.5v-2H8V5h6.5z',
  clock: 'M16 3a13 13 0 1 1 0 26 13 13 0 0 1 0-26zM14.5 8v9l7 4 1.5-2.6-5.5-3.2V8z',
  train: 'M16 2c6 0 10 3 10 9v8a5 5 0 0 1-4 4.900L26 30h-4l-2-3h-8l-2 3H6l4-6.100A5 5 0 0 1 6 19v-8c0-6 4-9 10-9zM10 9v5h12V9c-1-2-3-3-6-3s-5 1-6 3zM16 16.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  flight: 'M16 2c1.500 0 2.500 1.600 2.500 3.500V12L30 19v3l-11.500-3.500V25l3.500 2.500V30l-6-1.500L10 30v-2.500l3.500-2.500v-6.500L2 22v-3l11.500-7V5.500C13.500 3.600 14.500 2 16 2z',
  bus: 'M7 4h18a3 3 0 0 1 3 3v3h2v6h-2v9h-2v4h-5v-4H11v4H6v-4H4v-9H2v-6h2V7a3 3 0 0 1 3-3zM7 8v8h18V8zM9 18.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM23 18.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  petrol: 'M5 28V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v9h1a3 3 0 0 1 3 3v5a1 1 0 0 0 2 0V13l-4-4 2-2 5 5v11a4 4 0 0 1-8 0v-5h-1v10zM8 7v6h8V7z',
  food: 'M7 3h2v8h1.5V3h2v8H14V3h2v9a4.5 4.5 0 0 1-3 4.2V29h-3V16.2A4.5 4.5 0 0 1 7 12zM20 3c4 1 5.5 5 5.5 9v6H23v11h-3z',
  hotels: 'M3 7h3v11h23v8h-3v-4H6v4H3zM13 10h11a5 5 0 0 1 5 5v1.5H13zM9.5 10a3 3 0 1 0 .01 0z',
  ev: 'M18 2L6 18h8l-2 12 13-17h-8z',
  pencil: 'M21 4l7 7-2.8 2.8-7-7zM16.5 8.5l7 7L11 28H4v-7z',
  star: 'M16 3l4 8.3 9 1.2-6.6 6.3 1.7 9.1L16 23.5l-8.1 4.4 1.7-9.1L3 12.5l9-1.2z',
  starEmpty: 'M16 3l4 8.3 9 1.2-6.6 6.3 1.7 9.1L16 23.5l-8.1 4.4 1.7-9.1L3 12.5l9-1.2zM16 8.3l-2.5 5.2-5.7.8 4.2 4-1.1 5.7 5.1-2.8 5.1 2.8-1.1-5.7 4.2-4-5.7-.8z',
  external: 'M11 5h16v16h-4v-9.2L8.8 26 6 23.2 20.2 9H11z',
  globe: 'M16 3a13 13 0 1 1 0 26 13 13 0 0 1 0-26zM14.5 6.5C12.3 8.3 11 11 10.7 14.5h3.8zM17.5 6.5v8h3.8c-.3-3.5-1.6-6.2-3.8-8zM10.7 17.5c.3 3.5 1.6 6.2 3.8 8v-8zM17.5 17.5v8c2.2-1.8 3.5-4.5 3.8-8zM10 8a10 10 0 0 0-3.9 6.5h1.6c.2-2.5 1-4.7 2.3-6.5zM22 8c1.3 1.8 2.1 4 2.3 6.5h1.6A10 10 0 0 0 22 8zM6.1 17.5A10 10 0 0 0 10 24c-1.3-1.8-2.1-4-2.3-6.5zM24.3 17.5c-.2 2.5-1 4.7-2.3 6.5a10 10 0 0 0 3.9-6.5z',
  warning: 'M16 3l14 25H2zM14.5 12v8h3v-8zM14.5 22v3h3v-3z',
  plus: 'M14 5h4v9h9v4h-9v9h-4v-9H5v-4h9z',
  check: 'M4 17l3-3 6 6L25 8l3 3-15 15z',
  next: 'M11 4l12 12-12 12-3.200-3.200 8.800-8.800-8.800-8.800z',
  close: 'M8 5l8 8 8-8 3 3-8 8 8 8-3 3-8-8-8 8-3-3 8-8-8-8z',
};

/** An icon for use in React. It is decoration: the button or text around it says what it means. */
export default function Icon({ name, size = 16 }) {
  return (
    <svg className="icon" viewBox="0 0 32 32" width={size} height={size} fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Only the shape, for a canvas. */
export const iconPath = (name) => PATHS[name];

/** The same icon as HTML text, for the map's own markers. */
export const iconSvg = (name, size = 16) =>
  `<svg class="icon" viewBox="0 0 32 32" width="${size}" height="${size}" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
