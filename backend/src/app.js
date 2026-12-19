import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { errorHandler, notFound } from './middleware/error.js';
import routes from './routes/index.js';

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.clientOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d' }));

app.get('/', (req, res) => res.json({
  success: true,
  name: 'Harbor Motors API',
  health: '/api/health',
  docs: 'https://github.com/Makostya19/car-catalogue/blob/main/docs/API.md',
}));
app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok' }));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;