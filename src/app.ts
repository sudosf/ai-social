
import { db } from '#database';
import { postRoutes, userRoutes } from '#routes';
import { OrchestrationService } from '#services';
import { clerkMiddleware } from '@clerk/express';
import cors from 'cors';
import express from 'express';

const app = express();

app.use(cors());
app.use(express.json());
app.use(clerkMiddleware());

const apiKey = process.env.GEMINI_API_KEY ?? '';

const orchestrator = new OrchestrationService(db, apiKey);
// orchestrator.start();

app.get('/', (req, res) => res.send('Hello from server'));

app.use('/users', userRoutes);
app.use('/posts', postRoutes);
// app.use('/api/comments', commentRoutes);
// app.use('/api/notifications', notificationRoutes);

export default app;
