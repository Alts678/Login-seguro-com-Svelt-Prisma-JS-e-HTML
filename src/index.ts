import express, { Express } from 'express';
import cors from 'cors';
import { config } from './config.js';
import { authMiddleware } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import sessionsRoutes from './routes/sessions.js';

const app: Express = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(authMiddleware);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/api/sessions', sessionsRoutes);

app.listen(config.port, () => {
  console.log(`Backend running on http://localhost:${config.port}`);
});
