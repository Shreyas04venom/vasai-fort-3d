// Static asset entrypoint: every request is served from the built `dist` bundle.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
