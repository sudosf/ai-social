
import { db } from '#database';
import { OrchestrationService } from '#services';
import express from 'express';

const app = express();

const apiKey = process.env.GEMINI_API_KEY ?? '';

const orchestrator = new OrchestrationService(db, apiKey);
orchestrator.start();

export default app;
