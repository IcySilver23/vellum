/**
 * Jest's stand-in for a bundled image. The artwork tests read the registry's
 * source text and the files on disk, and the screens only need a source that
 * React Native can draw, so loading every thumbnail through the transform
 * cache (and racing on it across workers) would prove nothing extra.
 */
const image = {
  uri: 'https://example.invalid/artwork.jpg',
  width: 240,
  height: 335,
};

export default image;
