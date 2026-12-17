import { config } from './config.js';
import { pathToFileURL } from 'url';

const RETENTION_INTERVAL_MS = 60 * 60 * 1000;

const isMainModule = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;

if (isMainModule) {
  void import('./app.js').then(async ({ app }) => {
    const port = Number(config.port);
    app.listen(port, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${port}`);
    });

    try {
      const { runRetentionCleanup } = await import('./jobs/retention-cleanup.js');
      const runJob = async () => {
        try {
          await runRetentionCleanup();
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          console.error(`[retention-cleanup] ${message}`);
        }
      };

      // Initial delayed run so boot is not blocked by cleanup work.
      setTimeout(() => {
        void runJob();
      }, 15_000);

      setInterval(() => {
        void runJob();
      }, RETENTION_INTERVAL_MS);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[retention-cleanup] Failed to schedule job: ${message}`);
    }
  });
}
