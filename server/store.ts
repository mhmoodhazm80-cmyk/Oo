import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createInitialDatabase, DEFAULT_SITE_CONTENT } from '../src/shared/constants.ts';
import type { PublicSyncStatus, StoreDatabase } from '../src/shared/types.ts';

const REPO_PATTERN = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const BRANCH_PATTERN = /^[A-Za-z0-9._/-]+$/;
const MEDIA_FILENAME_PATTERN = /^[a-z0-9_-]{4,28}\.(webp|jpg|jpeg|png)$/;

const MIME_BY_EXT: Record<string, string> = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

interface GitHubConfig {
  token: string;
  repo: string;
  branch: string;
  dbPath: string;
  uploadsDir: string;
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
  const dbDir = path.posix.dirname(dbPath);
  const uploadsDir = dbDir === '.' ? 'uploads' : `${dbDir}/uploads`;

  if (!token || !repo || !REPO_PATTERN.test(repo)) {
    return null;
  }

  return { token, repo, branch, dbPath, uploadsDir };
}

function getLocalDirs(): {
  baseDir: string;
  uploadsDir: string;
  resolvedFile: string;
  relativePath: string;
} {
  const rootDir = process.env.VERCEL ? '/tmp' : process.cwd();
  const baseDir = path.resolve(rootDir, 'data');
  const uploadsDir = path.resolve(baseDir, 'uploads');
  const relativePath = sanitizeDbPath(process.env.GITHUB_DB_PATH);
  const fileName = path.basename(relativePath);
  const resolvedFile = path.resolve(baseDir, fileName);
  if (!resolvedFile.startsWith(baseDir + path.sep)) {
    throw new Error('Invalid local database path.');
  }
  return { baseDir, uploadsDir, resolvedFile, relativePath };
}

let cachedDb: StoreDatabase | null = null;
let cachedSha: string | null = null;
let lastSyncedAt: string | null = null;
let lastError: string | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();
const mediaCache = new Map<string, { buffer: Buffer; mime: string }>();

function mergeWithDefaults(parsed: Partial<StoreDatabase>): StoreDatabase {
  const fallback = createInitialDatabase();
  return {
    version: typeof parsed.version === 'number' ? parsed.version : fallback.version,
    cacheVersion:
      typeof parsed.cacheVersion === 'string' && parsed.cacheVersion
        ? parsed.cacheVersion
        : String(Date.now()),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
    settings: {
      ...fallback.settings,
      ...(parsed.settings || {}),
      shippingFees: {
        ...fallback.settings.shippingFees,
        ...(parsed.settings?.shippingFees || {}),
      },
      content: {
        ...DEFAULT_SITE_CONTENT,
        ...(parsed.settings?.content || {}),
      },
    },
    categories: Array.isArray(parsed.categories) ? parsed.categories : fallback.categories,
    products: Array.isArray(parsed.products) ? parsed.products : fallback.products,
    orders: Array.isArray(parsed.orders) ? parsed.orders : fallback.orders,
    adminAuth: parsed.adminAuth ?? null,
  };
}

async function fetchFromGitHub(
  cfg: GitHubConfig
): Promise<{ db: StoreDatabase | null; sha: string | null }> {
  const encodedPath = cfg.dbPath.split('/').map(encodeURIComponent).join('/');
  // Bust GitHub API intermediary cache with timestamp query param
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}?ref=${encodeURIComponent(
    cfg.branch
  )}&_t=${Date.now()}`;

  const res = await fetch(url, {
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'mustafa-story-store',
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
      'User-Agent': 'mustafa-story-store',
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
  const { baseDir, resolvedFile } = getLocalDirs();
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
  const { baseDir, resolvedFile } = getLocalDirs();
  await fs.mkdir(baseDir, { recursive: true });
  const tempFile = path.resolve(
    baseDir,
    `.tmp-${Date.now()}-${Math.random().toString(16).slice(2)}.json`
  );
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
    cacheVersion: cachedDb?.cacheVersion || undefined,
  };
}

export function clearMemoryCache(): void {
  cachedDb = null;
  cachedSha = null;
  mediaCache.clear();
}

export async function readDatabase(forceRefresh = true): Promise<StoreDatabase> {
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
          'Initialize mustafa story store database'
        );
        cachedDb = initial;
        cachedSha = newSha;
      }
      lastSyncedAt = new Date().toISOString();
      lastError = null;
      return cachedDb;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'GitHub sync error';
      if (cachedDb) return cachedDb;
      const localDb = await readLocalDb();
      cachedDb = localDb;
      return localDb;
    }
  }

  // Always re-read local file on forceRefresh so deletes/updates reflect immediately
  const localDb = await readLocalDb();
  cachedDb = localDb;
  lastSyncedAt = new Date().toISOString();
  lastError = null;
  return localDb;
}

export async function mutateDatabase<T>(
  mutator: (db: StoreDatabase) => T | Promise<T>,
  commitMessage = 'Update mustafa story store database'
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
        current.cacheVersion = String(Date.now());
        try {
          const nextSha = await commitToGitHub(cfg, current, fresh.sha, commitMessage);
          cachedDb = current;
          cachedSha = nextSha;
          lastSyncedAt = new Date().toISOString();
          lastError = null;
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

    const localDb = await readLocalDb();
    const result = await mutator(localDb);
    localDb.updatedAt = new Date().toISOString();
    localDb.cacheVersion = String(Date.now());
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

export async function forceSyncWithGitHub(bumpCacheVersion = false): Promise<PublicSyncStatus> {
  clearMemoryCache();
  if (bumpCacheVersion) {
    await mutateDatabase((db) => {
      db.cacheVersion = String(Date.now());
    }, 'Bump cache version and sync');
    return getPublicSyncStatus();
  }
  await readDatabase(true);
  return getPublicSyncStatus();
}

// =========================================================================
// Short-URL Compressed Image Storage (stored separately from store-db.json)
// =========================================================================

export async function saveMediaImage(
  buffer: Buffer,
  ext: 'webp' | 'jpg' | 'png'
): Promise<{ filename: string; url: string; bytes: number }> {
  const shortId = crypto.randomBytes(4).toString('hex');
  const filename = `m-${shortId}.${ext}`;
  const mime = MIME_BY_EXT[ext] || 'image/webp';
  const cfg = getGitHubConfig();

  // Always cache locally/in-memory for instant response
  const { uploadsDir } = getLocalDirs();
  await fs.mkdir(uploadsDir, { recursive: true }).catch(() => {});
  const localPath = path.resolve(uploadsDir, filename);
  if (localPath.startsWith(uploadsDir + path.sep)) {
    await fs.writeFile(localPath, buffer).catch(() => {});
  }
  mediaCache.set(filename, { buffer, mime });

  if (cfg) {
    const repoPath = `${cfg.uploadsDir}/${filename}`.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.github.com/repos/${cfg.repo}/contents/${repoPath}`;
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'mustafa-story-store',
      },
      body: JSON.stringify({
        message: `Upload image ${filename}`,
        content: buffer.toString('base64'),
        branch: cfg.branch,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`فشل رفع الصورة على GitHub (${res.status}): ${errText.slice(0, 140)}`);
    }
  }

  return {
    filename,
    url: `/api/media/${filename}`,
    bytes: buffer.length,
  };
}

export async function readMediaImage(
  filename: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  if (!MEDIA_FILENAME_PATTERN.test(filename)) {
    return null;
  }

  const cached = mediaCache.get(filename);
  if (cached) return cached;

  const ext = path.extname(filename).slice(1).toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'application/octet-stream';

  // Try local file first
  const { uploadsDir } = getLocalDirs();
  const localPath = path.resolve(uploadsDir, filename);
  if (localPath.startsWith(uploadsDir + path.sep)) {
    try {
      const buf = await fs.readFile(localPath);
      mediaCache.set(filename, { buffer: buf, mime });
      return { buffer: buf, mime };
    } catch {
      // fall through to GitHub
    }
  }

  const cfg = getGitHubConfig();
  if (!cfg) return null;

  const repoPath = `${cfg.uploadsDir}/${filename}`.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${repoPath}?ref=${encodeURIComponent(
    cfg.branch
  )}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'mustafa-story-store',
    },
  });

  if (!res.ok) return null;
  const payload = (await res.json()) as { content?: string; download_url?: string };
  if (payload.content) {
    const buffer = Buffer.from(payload.content, 'base64');
    mediaCache.set(filename, { buffer, mime });
    return { buffer, mime };
  }
  if (payload.download_url) {
    const dl = await fetch(payload.download_url);
    if (dl.ok) {
      const buffer = Buffer.from(await dl.arrayBuffer());
      mediaCache.set(filename, { buffer, mime });
      return { buffer, mime };
    }
  }
  return null;
}
