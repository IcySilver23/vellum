/**
 * Keep the app.json server output for local development and native builds.
 * The GitHub Pages build exports a static SPA under a repository path.
 */
module.exports = ({ config }) => {
  const basePath = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
  return {
    ...config,
    ...(basePath ? { experiments: { ...config.experiments, baseUrl: basePath } } : {}),
    web: {
      ...config.web,
      output: process.env.EXPO_PUBLIC_SITE_BUILD === '1' ? 'single' : 'server',
    },
  };
};
