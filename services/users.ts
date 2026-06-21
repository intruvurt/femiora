// server/services/users.ts
import { neonRest } from "../lib/neonDataApi";
import { verifyNeonToken } from '../auth/verifyNeonToken';

type UserRow = {
  id: string;
  email?: string | null;
  created_at?: string;
  // add columns that actually exist in your users table
};

export async function getUserById(token: string, userId: string): Promise<UserRow | null> {
  // PostgREST filter format: ?id=eq.<value>
  // select specific columns; do NOT use *
  const rows = await neonRest<UserRow[]>(
    token,
    `/users?id=eq.${encodeURIComponent(userId)}&select=id,email,created_at&limit=1`
  );
  return rows[0] ?? null;
}
