import { config } from '@/config';
import { prisma } from '@/config/prisma';

export async function pingSupabaseDatabase(): Promise<void> {
  const result = await prisma.$queryRaw<Array<{ alive: number }>>`
    SELECT 1 AS alive
  `;

  if (result[0]?.alive !== 1) {
    throw new Error('Supabase keep-alive query returned an unexpected result');
  }
}

async function runKeepAlive(): Promise<void> {
  try {
    await pingSupabaseDatabase();
    console.log(`[Supabase keep-alive] Database ping succeeded at ${new Date().toISOString()}`);
  } catch (error) {
    console.error('[Supabase keep-alive] Database ping failed:', error);
  }
}

async function stopKeepAlive(interval: NodeJS.Timeout): Promise<void> {
  clearInterval(interval);
  await prisma.$disconnect();
}

void runKeepAlive();

const interval = setInterval(() => {
  void runKeepAlive();
}, config.supabaseKeepAliveIntervalMs);

process.once('SIGTERM', () => {
  void stopKeepAlive(interval);
});

process.once('SIGINT', () => {
  void stopKeepAlive(interval);
});
