const REQUIRED: string[] = [
  'JWT_SECRET',
  'DATABASE_URL',
  'OPENROUTER_API_KEY',
];

const INSECURE_DEFAULTS: Record<string, string> = {
  JWT_SECRET: 'your-secret-key-change-in-production',
};

export function validateEnv(): void {
  const missing: string[] = [];
  const insecure: string[] = [];

  for (const key of REQUIRED) {
    const val = process.env[key];
    if (!val) {
      missing.push(key);
    } else if (INSECURE_DEFAULTS[key] && val === INSECURE_DEFAULTS[key]) {
      insecure.push(key);
    }
  }

  if (missing.length > 0) {
    console.error(`[startup] Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (insecure.length > 0 && process.env.NODE_ENV === 'production') {
    console.error(`[startup] Insecure default values detected in production for: ${insecure.join(', ')}`);
    process.exit(1);
  }

  if (insecure.length > 0) {
    console.warn(`[startup] WARNING: insecure default values for: ${insecure.join(', ')} — set real values before deploying`);
  }
}
