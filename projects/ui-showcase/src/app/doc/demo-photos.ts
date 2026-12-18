import type { GogImage } from '@guildofgleks/ui';

const SCENES = [
  ['Dunes at noon', '#e8c27a', '#c98a3c', '#f6e7c8'],
  ['A lake before rain', '#6d8fa6', '#32556e', '#c9d8e0'],
  ['Hills in spring', '#8fb573', '#4b7a43', '#dcebcf'],
  ['The coast at dusk', '#d9826b', '#7a3f5c', '#f3c9a5'],
  ['Pines in the snow', '#b8c7cf', '#3d5a57', '#eef3f5'],
  ['A field of lavender', '#a493c9', '#5f4b8b', '#e5dcf2'],
] as const;

function draw([, far, near, sky]: (typeof SCENES)[number], width: number, height: number): string {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice">
        <rect width="960" height="540" fill="${sky}"/><circle cx="730" cy="130" r="54" fill="#fff"/>
        <path d="M0 330 240 190 470 340 690 220 960 360V540H0z" fill="${far}"/>
        <path d="M0 440Q240 330 500 430T960 400V540H0z" fill="${near}"/>
      </svg>`,
    )
  );
}

/** Pictures the pages draw themselves, so that nothing is fetched. The third one is a tall one. */
export const DEMO_PHOTOS: readonly GogImage[] = SCENES.map((scene, index) => ({
  src: index === 2 ? draw(scene, 900, 1400) : draw(scene, 1600, 900),
  alt: scene[0],
  // One without, to see that the rest do not move.
  caption: index === 3 ? undefined : `${scene[0]}, photo ${index + 1}`,
}));
