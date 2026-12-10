export const environment = {
  production: false,
  apiBaseUrl: '/api/v1',
  previewEnabled: true,
  materialUploadOrigins: [] as string[],
  materialAccessOrigins: [] as string[],
  demoUploadOrigins: [] as string[],
  demoPlaybackOrigins: [] as string[],
  livekitAllowedOrigins: [
    'wss://ur-guru-dev-we56t21i.livekit.cloud',
    'ws://localhost:7880',
    'wss://localhost:7880',
  ] as string[],
  livekitDemoAllowedOrigins: [] as string[],
  livekitDemoEnabled: true,
};
