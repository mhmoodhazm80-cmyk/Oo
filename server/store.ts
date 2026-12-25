import fs from 'node:fs/promises';
import path from 'node:path';
import { createInitialDatabase } from '../src/shared/constants.ts';
import type { PublicSyncStatus, StoreDatabase } from '../src/shared/types.ts';

const REPO_PATTERN = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const BRANCH_PATTERN = /^[A-Za-z0-9._/-]+$/;

interface GitHubConfig {
  token: string;
  repo: string;
  branch: string;
  dbPath: string;
}

function sanitizeDbPath(raw: string | undefined): string {
  const candidate = (raw || 'data/store-db.json').trim().replace(/^\/+/, '');
  if (!candidate || candidate.includes('..') || !/^[A-Za-z0-9._/-]+\.json$/.test(candidate)) {
    return 'data/store-db.json';
  }
  return candidate;
}

function getGitHubConfig(): GitHubConfig | null {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const repo = (process.env.GITHUB_REPO || '').trim();
  const branchRaw = (process.env.GITHUB_BRANCH || 'main').trim();
  const branch = BRANCH_PATTERN.test(branchRaw) && !branchRaw.includes('..') ? branchRaw : 'main';
  const dbPath = sanitizeDbPath(process.env.GITHUB_DB_PATH);

  if (!token || !repo || !REPO_PATTERN.test(repo)) {
    return null;
  }

  return { token, repo, branch, dbPath };
}

function getLocalFilePath(): { baseDir: string; resolvedFile: string; relativePath: string } {
  const rootDir = process.env.VERCEL ? '/tmp' : process.cwd();
  const baseDir = path.resolve(rootDir, 'data');
  const relativePath = sanitizeDbPath(process.env.GITHUB_DB_PATH);
  const fileName = path.basename(relativePath);
  const resolvedFile = path.resolve(baseDir, fileName);
  if (!resolvedFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid local database path.');
  }
  return { baseDir, resolvedFile, relativePath };
}

let cachedDb: StoreDatabase | null = null;
let cachedSha: string | null = null;
let lastSyncedAt: string | null = null;
let lastError: string | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function mergeWithDefaults(parsed: Partial<StoreDatabase>): StoreDatabase {
  const fallback = createInitialDatabase();
  return {
    version: typeof parsed.version === 'number' ? parsed.version : fallback.version,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
    settings: {
      ...fallback.settings,
      ...(parsed.settings || {}),
      shippingFees: {
        ...fallback.settings.shippingFees,
        ...(parsed.settings?.shippingFees || {}),
      },
    },
    products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
    orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
    adminAuth: parsed.adminAuth ?? null,
  };
}

async function fetchFromGitHub(
  cfg: GitHubConfig
): Promise<{ db: StoreDatabase | null; sha: string | null }> {
  const encodedPath = cfg.dbPath.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}?ref=${encodeURIComponent(
    cfg.branch
  )}`;

  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'mostafa-magic-store',
    },
  });

  if (res.status === 404) {
    return { db: null, sha: null };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub read failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const payload = (await res.json()) as { content?: string; sha?: string };
  if (!payload.content) {
    return { db: null, sha: payload.sha || null };
  }

  const decoded = Buffer.from(payload.content, 'base64').toString('utf8');
  const parsed = JSON.parse(decoded) as Partial<StoreDatabase>;
  return { db: mergeWithDefaults(parsed), sha: payload.sha || null };
}

async function commitToGitHub(
  cfg: GitHubConfig,
  db: StoreDatabase,
  sha: string | null,
  commitMessage: string
): Promise<string | null> {
  const encodedPath = cfg.dbPath.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}`;
  const serialized = JSON.stringify(db, null, 2);

  const body: Record<string, unknown> = {
    message: commitMessage,
    content: Buffer.from(serialized, 'utf8').toString('base64'),
    branch: cfg.branch,
  };
  if (sha) {
    body.sha = sha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'mostafa-magic-store',
    },
    body: JSON.stringify(body),
  });

  if (res.status === 409) {
    throw Object.assign(new Error('GitHub SHA conflict'), { status: 409 });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub write failed (${res.status}): ${errText.slice(0, 180)}`);
  }

  const result = (await res.json()) as { content?: { sha?: string } };
  return result.content?.sha || sha;
}

async function readLocalDb(): Promise<StoreDatabase> {
  const { baseDir, resolvedFile } = getLocalFilePath();
  await fs.mkdir(baseDir, { recursive: true });
  try {
    const raw = await fs.readFile(resolvedFile, 'utf8');
    return mergeWithDefaults(JSON.parse(raw) as Partial<StoreDatabase>);
  } catch {
    const initial = createInitialDatabase();
    await fs.writeFile(resolvedFile, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

async function writeLocalDb(db: StoreDatabase): Promise<void> {
  const { baseDir, resolvedFile } = getLocalFilePath();
  await fs.mkdir(baseDir, { recursive: true });
  const tempFile = path.resolve(baseDir, `.tmp-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
  if (!tempFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid temporary database path.');
  }
  await fs.writeFile(tempFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tempFile, resolvedFile);
}

export function getPublicSyncStatus(): PublicSyncStatus {
  const cfg = getGitHubConfig();
  return {
    mode: cfg ? 'github' : 'local',
    configured: Boolean(cfg),
    repoDisplay: cfg ? cfg.repo : null,
    branch: cfg ? cfg.branch : 'local',
    dbPath: sanitizeDbPath(process.env.GITHUB_DB_PATH),
    lastSyncedAt,
    lastError,
  };
}

export async function readDatabase(forceRefresh = false): Promise<StoreDatabase> {
  if (cachedDb && !forceRefresh) {
    return cachedDb;
  }

  const cfg = getGitHubConfig();
  if (cfg) {
    try {
      const { db, sha } = await fetchFromGitHub(cfg);
      if (db) {
        cachedDb = db;
        cachedSha = sha;
      } else {
        const initial = createInitialDatabase();
        const newSha = await commitToGitHub(
          cfg,
          initial,
          sha,
          'Initialize Mostafa Magic store database'
        );
        cachedDb = initial;
        cachedSha = newSha;
      }
      lastSyncedAt = new Date().toISOString();
      lastError = null;
      return cachedDb;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'GitHub sync error';
      // Fall back to cached or local store so the storefront remains available
      if (cachedDb) {
        return cachedDb;
      }
      const localDb = await readLocalDb();
      cachedDb = localDb;
      return localDb;
    }
  }

  const localDb = await readLocalDb();
  cachedDb = localDb;
  lastSyncedAt = new Date().toISOString();
  lastError = null;
  return localDb;
}

export async function mutateDatabase<T>(
  mutator: (db: StoreDatabase) => T | Promise<T>,
  commitMessage = 'Update Mostafa Magic store database'
): Promise<T> {
  const run = async (): Promise<T> => {
    const cfg = getGitHubConfig();
    if (cfg) {
      for (let attempt = 0; attempt < 2; attempt++) {
        const fresh = await fetchFromGitHub(cfg).catch((err) => {
          lastError = err instanceof Error ? err.message : 'GitHub read error';
          throw err;
        });
        const current = fresh.db ? mergeWithDefaults(fresh.db) : createInitialDatabase();
        const result = await mutator(current);
        current.updatedAt = new Date().toISOString();
        try {
          const nextSha = await commitToGitHub(cfg, current, fresh.sha, commitMessage);
          cachedDb = current;
          cachedSha = nextSha;
          lastSyncedAt = new Date().toISOString();
          lastError = null;
          // Mirror locally for resilience
          await writeLocalDb(current).catch(() => {});
          return result;
        } catch (err) {
          const status = (err as { status?: number })?.status;
          if (status === 409 && attempt === 0) {
            continue;
          }
          lastError = err instanceof Error ? err.message : 'GitHub write error';
          throw err;
        }
      }
    }

    const localDb = cachedDb ? mergeWithDefaults(cachedDb) : await readLocalDb();
    const result = await mutator(localDb);
    localDb.updatedAt = new Date().toISOString();
    await writeLocalDb(localDb);
    cachedDb = localDb;
    lastSyncedAt = new Date().toISOString();
    lastError = null;
    return result;
  };

  const task = writeQueue.then(run, run);
  writeQueue = task.catch(() => {});
  return task;
}

export async function forceSyncWithGitHub(): Promise<PublicSyncStatus> {
  const cfg = getGitHubConfig();
  if (!cfg) {
    await readDatabase(true);
    return getPublicSyncStatus();
  }

  try {
    const { db, sha } = await fetchFromGitHub(cfg);
    if (db) {
      cachedDb = db;
      cachedSha = sha;
      await writeLocalDb(db).catch(() => {});
    } else {
      const source = cachedDb || (await readLocalDb());
      const nextSha = await commitToGitHub(
        cfg,
        source,
        sha,
        'Sync Mostafa Magic store database to GitHub'
      );
      cachedDb = source;
      cachedSha = nextSha;
    }
    lastSyncedAt = new Date().toISOString();
    lastError = null;
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'GitHub sync failed';
    throw err;
  }
  return getPublicSyncStatus();
}

export function clearCachedSha(): void {
  cachedSha = null;
}
