import { logger } from '#utils';

import app from './app.js';

// TODO use config
const PORT = process.env.PORT ?? '3000';

app.listen(3000, '0.0.0.0', () => {
  logger.info(`Server running on http://localhost:${PORT}`);
});
