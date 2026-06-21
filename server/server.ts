import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { validateEnv } from './utils/validateEnv.ts';
validateEnv();

import { createApp } from "./app.ts";

const app = createApp();

const envPort = parseInt(process.env.PORT ?? "", 10);
const port = Number.isNaN(envPort) ? 3001 : envPort;

app.listen(port, () => {
  console.log(`API server listening on port ${port}`);
});

export default app;