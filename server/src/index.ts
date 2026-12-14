import { createApp, integrationSummary } from './app';
import { env } from './env';
import { shutdownPdf } from './pdf';

const app = createApp();

const server = app.listen(env.port, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(
    [
      `ResumeCraft API listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`,
      `database: ${env.databaseUrl.startsWith('postgres') ? 'PostgreSQL' : 'SQLite'}`,
      `integrations: google=${integrationSummary.google ? 'on' : 'off'} ai=${integrationSummary.ai ? 'on' : 'off'} stripe=${integrationSummary.stripe ? 'on' : 'off'} smtp=${integrationSummary.smtp ? 'on' : 'off'}`,
    ].join('\n'),
  );
});

async function shutdown(signal: string) {
  // eslint-disable-next-line no-console
  console.log(`\n${signal} received, closing down…`);
  server.close();
  await shutdownPdf();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
