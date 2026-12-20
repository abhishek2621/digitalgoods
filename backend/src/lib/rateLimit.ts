/**
 * ============================================================================
 * FILE: backend/src/lib/rateLimit.ts
 * PURPOSE: Distributed Upstash Redis REST rate limiter + atomic OTP challenge
 *          guard (with bounded in-memory fallback when Upstash keys are unset).
 *          Enforces:
 *          - IP window limit (15 requests / 15m)
 *          - Phone OTP anti-SMS-pumping (45s cooldown, 3 / 15m, 8 / 24h)
 *          - Email Magic Link cooldown (45s, 4 / 15m)
 *          - Atomic OTP challenge attempts (max 5 wrong attempts, 5m TTL)
 * ============================================================================
 */
import crypto from "node:crypto";
import { isRedisConfigured, type BackendEnv } from "../config/env.js";

const PHONE_COOLDOWN_SECONDS = 45;
const PHONE_COOLDOWN_MS = PHONE_COOLDOWN_SECONDS * 1000;
const PHONE_WINDOW_15M_SECONDS = 15 * 60;
const PHONE_WINDOW_15M_MS = PHONE_WINDOW_15M_SECONDS * 1000;
const PHONE_WINDOW_24H_SECONDS = 24 * 60 * 60;
const PHONE_WINDOW_24H_MS = PHONE_WINDOW_24H_SECONDS * 1000;
const MAX_PHONE_PER_15M = 3;
const MAX_PHONE_PER_24H = 8;

const IP_WINDOW_15M_SECONDS = 15 * 60;
const IP_WINDOW_15M_MS = IP_WINDOW_15M_SECONDS * 1000;
const MAX_IP_PER_15M = 15;

const MAX_EMAIL_PER_15M = 4;

const OTP_CHALLENGE_TTL_SECONDS = 5 * 60;
const OTP_CHALLENGE_TTL_MS = OTP_CHALLENGE_TTL_SECONDS * 1000;
const OTP_MAX_ATTEMPTS = 5;
const ADMIN_TX_TTL_SECONDS = 10 * 60;
const ADMIN_TX_TTL_MS = ADMIN_TX_TTL_SECONDS * 1000;
const ADMIN_TX_APPROVED_TTL_SECONDS = 2 * 60;
const MAX_TRACKED_KEYS = 10_000;

export interface AdminLoginTxRecord {
  txId: string;
  emailNormalized: string;
  pollSecretHash: string;
  status: "pending" | "approved";
  encryptedSession: string | null;
  expiresAt: number;
}

export interface OtpChallengeRecord {
  id: string;
  phoneE164: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
  consumed: boolean;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
  reason?: string;
}

export interface SecurityStoreOptions {
  env?: BackendEnv;
  fetchFn?: typeof fetch;
}

interface UpstashCommandResult {
  result?: unknown;
  error?: string;
}

function pruneOlderThan(timestamps: number[], cutoff: number): number[] {
  return timestamps.filter((ts) => ts >= cutoff);
}

function enforceMapCapacity<V>(map: Map<string, V>) {
  if (map.size < MAX_TRACKED_KEYS) return;
  const oldestKey = map.keys().next().value;
  if (oldestKey !== undefined) {
    map.delete(oldestKey);
  }
}

async function runUpstashPipeline(
  env: BackendEnv,
  commands: (string | number)[][],
  fetchFn: typeof fetch
): Promise<UpstashCommandResult[]> {
  const baseUrl = env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, "");
  const res = await fetchFn(`${baseUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });

  if (!res.ok) {
    throw new Error(`Upstash pipeline error (${res.status})`);
  }

  return (await res.json()) as UpstashCommandResult[];
}

export function createAuthSecurityStore(options: SecurityStoreOptions = {}) {
  const env = options.env;
  const fetchFn = options.fetchFn ?? fetch;
  const redisEnabled = env ? isRedisConfigured(env) : false;

  // Bounded in-memory store (used in local dev/tests or as emergency fallback)
  const phoneSendEvents = new Map<string, number[]>();
  const emailSendEvents = new Map<string, number[]>();
  const ipEvents = new Map<string, number[]>();
  const otpChallenges = new Map<string, OtpChallengeRecord>();
  const adminLoginTxs = new Map<string, AdminLoginTxRecord>();
  const latestAdminTxByEmail = new Map<string, string>();

  const checkIpLimitMemory = (
    ipHash: string,
    now = Date.now()
  ): RateLimitCheckResult => {
    const recent = pruneOlderThan(
      ipEvents.get(ipHash) ?? [],
      now - IP_WINDOW_15M_MS
    );
    enforceMapCapacity(ipEvents);
    ipEvents.set(ipHash, recent);

    if (recent.length >= MAX_IP_PER_15M) {
      const oldest = recent[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + IP_WINDOW_15M_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: "Too many auth requests from this network. Please wait.",
      };
    }

    recent.push(now);
    ipEvents.set(ipHash, recent);
    return { allowed: true, retryAfterSeconds: 0 };
  };

  const checkIpLimit = async (
    ipHash: string,
    now = Date.now()
  ): Promise<RateLimitCheckResult> => {
    if (!redisEnabled || !env) {
      return checkIpLimitMemory(ipHash, now);
    }

    try {
      const key = `kv:rl:ip:${ipHash}`;
      const results = await runUpstashPipeline(
        env,
        [
          ["INCR", key],
          ["EXPIRE", key, IP_WINDOW_15M_SECONDS, "NX"],
          ["TTL", key],
        ],
        fetchFn
      );
      const count = Number(results[0]?.result ?? 0);
      const ttl = Math.max(1, Number(results[2]?.result ?? IP_WINDOW_15M_SECONDS));
      if (count > MAX_IP_PER_15M) {
        return {
          allowed: false,
          retryAfterSeconds: ttl,
          reason: "Too many auth requests from this network. Please wait.",
        };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    } catch {
      return checkIpLimitMemory(ipHash, now);
    }
  };

  const checkPhoneOtpSendLimitMemory = (
    phoneE164: string,
    now = Date.now()
  ): RateLimitCheckResult => {
    const history = pruneOlderThan(
      phoneSendEvents.get(phoneE164) ?? [],
      now - PHONE_WINDOW_24H_MS
    );
    enforceMapCapacity(phoneSendEvents);
    phoneSendEvents.set(phoneE164, history);

    const lastSent = history[history.length - 1];
    if (lastSent && now - lastSent < PHONE_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((lastSent + PHONE_COOLDOWN_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
      };
    }

    const recent15m = pruneOlderThan(history, now - PHONE_WINDOW_15M_MS);
    if (recent15m.length >= MAX_PHONE_PER_15M) {
      const oldest15 = recent15m[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest15 + PHONE_WINDOW_15M_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: "OTP limit reached for this phone number. Try again shortly.",
      };
    }

    if (history.length >= MAX_PHONE_PER_24H) {
      const oldest24 = history[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest24 + PHONE_WINDOW_24H_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: "Daily OTP quota reached for this number.",
      };
    }

    history.push(now);
    phoneSendEvents.set(phoneE164, history);
    return { allowed: true, retryAfterSeconds: 0 };
  };

  const checkPhoneOtpSendLimit = async (
    phoneE164: string,
    now = Date.now()
  ): Promise<RateLimitCheckResult> => {
    if (!redisEnabled || !env) {
      return checkPhoneOtpSendLimitMemory(phoneE164, now);
    }

    try {
      const cdKey = `kv:rl:phone:cd:${phoneE164}`;
      const k15 = `kv:rl:phone:15m:${phoneE164}`;
      const k24 = `kv:rl:phone:24h:${phoneE164}`;

      const state = await runUpstashPipeline(
        env,
        [
          ["TTL", cdKey],
          ["GET", k15],
          ["TTL", k15],
          ["GET", k24],
          ["TTL", k24],
        ],
        fetchFn
      );

      const cdTtl = Number(state[0]?.result ?? -2);
      if (cdTtl > 0) {
        return {
          allowed: false,
          retryAfterSeconds: cdTtl,
          reason: `Please wait ${cdTtl}s before requesting another OTP.`,
        };
      }

      const count15 = Number(state[1]?.result ?? 0);
      if (count15 >= MAX_PHONE_PER_15M) {
        const ttl15 = Math.max(1, Number(state[2]?.result ?? 60));
        return {
          allowed: false,
          retryAfterSeconds: ttl15,
          reason: "OTP limit reached for this phone number. Try again shortly.",
        };
      }

      const count24 = Number(state[3]?.result ?? 0);
      if (count24 >= MAX_PHONE_PER_24H) {
        const ttl24 = Math.max(1, Number(state[4]?.result ?? 3600));
        return {
          allowed: false,
          retryAfterSeconds: ttl24,
          reason: "Daily OTP quota reached for this number.",
        };
      }

      await runUpstashPipeline(
        env,
        [
          ["SET", cdKey, "1", "EX", PHONE_COOLDOWN_SECONDS],
          ["INCR", k15],
          ["EXPIRE", k15, PHONE_WINDOW_15M_SECONDS, "NX"],
          ["INCR", k24],
          ["EXPIRE", k24, PHONE_WINDOW_24H_SECONDS, "NX"],
        ],
        fetchFn
      );

      return { allowed: true, retryAfterSeconds: 0 };
    } catch {
      return checkPhoneOtpSendLimitMemory(phoneE164, now);
    }
  };

  const checkEmailMagicLinkLimitMemory = (
    email: string,
    now = Date.now()
  ): RateLimitCheckResult => {
    const history = pruneOlderThan(
      emailSendEvents.get(email) ?? [],
      now - PHONE_WINDOW_15M_MS
    );
    enforceMapCapacity(emailSendEvents);
    emailSendEvents.set(email, history);

    const lastSent = history[history.length - 1];
    if (lastSent && now - lastSent < PHONE_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((lastSent + PHONE_COOLDOWN_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: `Please wait ${retryAfterSeconds}s before sending another link.`,
      };
    }

    if (history.length >= MAX_EMAIL_PER_15M) {
      const oldest = history[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + PHONE_WINDOW_15M_MS - now) / 1000)
      );
      return {
        allowed: false,
        retryAfterSeconds,
        reason: "Too many sign-in emails sent recently.",
      };
    }

    history.push(now);
    emailSendEvents.set(email, history);
    return { allowed: true, retryAfterSeconds: 0 };
  };

  const checkEmailMagicLinkLimit = async (
    email: string,
    now = Date.now()
  ): Promise<RateLimitCheckResult> => {
    if (!redisEnabled || !env) {
      return checkEmailMagicLinkLimitMemory(email, now);
    }

    try {
      const cdKey = `kv:rl:email:cd:${email}`;
      const k15 = `kv:rl:email:15m:${email}`;

      const state = await runUpstashPipeline(
        env,
        [
          ["TTL", cdKey],
          ["GET", k15],
          ["TTL", k15],
        ],
        fetchFn
      );

      const cdTtl = Number(state[0]?.result ?? -2);
      if (cdTtl > 0) {
        return {
          allowed: false,
          retryAfterSeconds: cdTtl,
          reason: `Please wait ${cdTtl}s before sending another link.`,
        };
      }

      const count15 = Number(state[1]?.result ?? 0);
      if (count15 >= MAX_EMAIL_PER_15M) {
        const ttl15 = Math.max(1, Number(state[2]?.result ?? 60));
        return {
          allowed: false,
          retryAfterSeconds: ttl15,
          reason: "Too many sign-in emails sent recently.",
        };
      }

      await runUpstashPipeline(
        env,
        [
          ["SET", cdKey, "1", "EX", PHONE_COOLDOWN_SECONDS],
          ["INCR", k15],
          ["EXPIRE", k15, PHONE_WINDOW_15M_SECONDS, "NX"],
        ],
        fetchFn
      );

      return { allowed: true, retryAfterSeconds: 0 };
    } catch {
      return checkEmailMagicLinkLimitMemory(email, now);
    }
  };

  const createOtpChallengeMemory = (
    phoneE164: string,
    now = Date.now()
  ): OtpChallengeRecord => {
    for (const [key, existing] of otpChallenges.entries()) {
      if (existing.phoneE164 === phoneE164 || existing.expiresAt < now) {
        otpChallenges.delete(key);
      }
    }

    const record: OtpChallengeRecord = {
      id: crypto.randomUUID(),
      phoneE164,
      createdAt: now,
      expiresAt: now + OTP_CHALLENGE_TTL_MS,
      attempts: 0,
      consumed: false,
    };
    otpChallenges.set(record.id, record);
    return record;
  };

  const createOtpChallenge = async (
    phoneE164: string,
    now = Date.now()
  ): Promise<OtpChallengeRecord> => {
    const record = createOtpChallengeMemory(phoneE164, now);
    if (!redisEnabled || !env) {
      return record;
    }

    try {
      const chKey = `kv:otp:ch:${record.id}`;
      const activeKey = `kv:otp:active:${phoneE164}`;
      await runUpstashPipeline(
        env,
        [
          ["SET", chKey, JSON.stringify(record), "EX", OTP_CHALLENGE_TTL_SECONDS],
          ["SET", activeKey, record.id, "EX", OTP_CHALLENGE_TTL_SECONDS],
        ],
        fetchFn
      );
    } catch {
      // Fallback already persisted in memory
    }
    return record;
  };

  const consumeOrFailOtpChallengeMemory = (
    challengeId: string,
    phoneE164: string,
    now = Date.now()
  ):
    | { ok: true; record: OtpChallengeRecord }
    | { ok: false; status: 400 | 429; reason: string } => {
    const record = otpChallenges.get(challengeId);
    if (!record || record.phoneE164 !== phoneE164) {
      return {
        ok: false,
        status: 400,
        reason: "Verification session not found. Please request a new OTP.",
      };
    }

    if (record.consumed) {
      return {
        ok: false,
        status: 400,
        reason: "This OTP has already been used or invalidated.",
      };
    }

    if (now > record.expiresAt) {
      record.consumed = true;
      return {
        ok: false,
        status: 400,
        reason: "OTP expired. Please request a new code.",
      };
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      record.consumed = true;
      return {
        ok: false,
        status: 429,
        reason: "Too many incorrect attempts. Please request a new OTP.",
      };
    }

    record.attempts += 1;
    return { ok: true, record };
  };

  const consumeOrFailOtpChallenge = async (
    challengeId: string,
    phoneE164: string,
    now = Date.now()
  ): Promise<
    | { ok: true; record: OtpChallengeRecord }
    | { ok: false; status: 400 | 429; reason: string }
  > => {
    if (!redisEnabled || !env) {
      return consumeOrFailOtpChallengeMemory(challengeId, phoneE164, now);
    }

    try {
      const chKey = `kv:otp:ch:${challengeId}`;
      const activeKey = `kv:otp:active:${phoneE164}`;
      const attKey = `kv:otp:att:${challengeId}`;
      const consumedKey = `kv:otp:consumed:${challengeId}`;

      const state = await runUpstashPipeline(
        env,
        [
          ["GET", chKey],
          ["GET", activeKey],
          ["GET", consumedKey],
        ],
        fetchFn
      );

      const rawChallenge = state[0]?.result;
      const activeId = state[1]?.result;
      const isConsumed = state[2]?.result;

      if (typeof rawChallenge !== "string") {
        return {
          ok: false,
          status: 400,
          reason: "Verification session not found. Please request a new OTP.",
        };
      }

      const record = JSON.parse(rawChallenge) as OtpChallengeRecord;
      if (record.phoneE164 !== phoneE164 || activeId !== challengeId) {
        return {
          ok: false,
          status: 400,
          reason: "Verification session superseded. Please use your latest OTP.",
        };
      }

      if (isConsumed) {
        return {
          ok: false,
          status: 400,
          reason: "This OTP has already been used or invalidated.",
        };
      }

      // Atomic distributed attempt counter blocks parallel brute-force race replays
      const attRes = await runUpstashPipeline(
        env,
        [
          ["INCR", attKey],
          ["EXPIRE", attKey, OTP_CHALLENGE_TTL_SECONDS, "NX"],
        ],
        fetchFn
      );
      const attemptCount = Number(attRes[0]?.result ?? 1);
      if (attemptCount > OTP_MAX_ATTEMPTS) {
        await runUpstashPipeline(
          env,
          [["SET", consumedKey, "1", "EX", OTP_CHALLENGE_TTL_SECONDS]],
          fetchFn
        );
        return {
          ok: false,
          status: 429,
          reason: "Too many incorrect attempts. Please request a new OTP.",
        };
      }

      record.attempts = attemptCount;
      return { ok: true, record };
    } catch {
      return consumeOrFailOtpChallengeMemory(challengeId, phoneE164, now);
    }
  };

  const markChallengeConsumed = async (challengeId: string) => {
    const record = otpChallenges.get(challengeId);
    if (record) {
      record.consumed = true;
    }

    if (redisEnabled && env) {
      try {
        await runUpstashPipeline(
          env,
          [
            [
              "SET",
              `kv:otp:consumed:${challengeId}`,
              "1",
              "EX",
              OTP_CHALLENGE_TTL_SECONDS,
            ],
          ],
          fetchFn
        );
      } catch {
        // Ignore Redis cleanup failure
      }
    }
  };

  const hashEmailKey = (email: string) =>
    crypto
      .createHash("sha256")
      .update(email.trim().toLowerCase(), "utf8")
      .digest("hex")
      .slice(0, 32);

  const hashesEqual = (aHex: string, bHex: string) => {
    const a = Buffer.from(aHex, "hex");
    const b = Buffer.from(bHex, "hex");
    return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const createAdminLoginTx = async (
    email: string,
    pollSecretHash: string,
    now = Date.now()
  ): Promise<AdminLoginTxRecord> => {
    const txId = crypto.randomUUID();
    const emailNormalized = email.trim().toLowerCase();
    const emailKey = hashEmailKey(emailNormalized);
    const record: AdminLoginTxRecord = {
      txId,
      emailNormalized,
      pollSecretHash,
      status: "pending",
      encryptedSession: null,
      expiresAt: now + ADMIN_TX_TTL_MS,
    };

    enforceMapCapacity(adminLoginTxs);
    adminLoginTxs.set(txId, record);
    enforceMapCapacity(latestAdminTxByEmail);
    latestAdminTxByEmail.set(emailKey, txId);

    if (redisEnabled && env) {
      try {
        await runUpstashPipeline(
          env,
          [
            [
              "SET",
              `kv:admintx:${txId}`,
              JSON.stringify(record),
              "EX",
              ADMIN_TX_TTL_SECONDS,
            ],
            [
              "SET",
              `kv:admintx:email:${emailKey}`,
              txId,
              "EX",
              ADMIN_TX_TTL_SECONDS,
            ],
          ],
          fetchFn
        );
      } catch {
        // Fall back to in-memory map on Redis outage
      }
    }

    return record;
  };

  const readAdminLoginTx = async (
    txId: string,
    now = Date.now()
  ): Promise<AdminLoginTxRecord | null> => {
    if (redisEnabled && env) {
      try {
        const res = await runUpstashPipeline(
          env,
          [["GET", `kv:admintx:${txId}`]],
          fetchFn
        );
        const raw = res[0]?.result;
        if (typeof raw === "string") {
          const parsed = JSON.parse(raw) as AdminLoginTxRecord;
          if (parsed.expiresAt > now) return parsed;
          return null;
        }
      } catch {
        // Fall back to memory
      }
    }

    const mem = adminLoginTxs.get(txId);
    if (!mem || mem.expiresAt <= now) {
      if (mem) adminLoginTxs.delete(txId);
      return null;
    }
    return mem;
  };

  const deleteAdminLoginTx = async (txId: string, emailNormalized?: string) => {
    adminLoginTxs.delete(txId);
    const emailKey = emailNormalized ? hashEmailKey(emailNormalized) : null;
    if (emailKey && latestAdminTxByEmail.get(emailKey) === txId) {
      latestAdminTxByEmail.delete(emailKey);
    }

    if (redisEnabled && env) {
      try {
        const cmds: (string | number)[][] = [["DEL", `kv:admintx:${txId}`]];
        if (emailKey) {
          cmds.push(["DEL", `kv:admintx:email:${emailKey}`]);
        }
        await runUpstashPipeline(env, cmds, fetchFn);
      } catch {
        // Ignore Redis cleanup failure
      }
    }
  };

  const findPendingAdminLoginTx = async (
    txId: string | undefined,
    email: string,
    now = Date.now()
  ): Promise<AdminLoginTxRecord | null> => {
    const emailNormalized = email.trim().toLowerCase();
    const emailKey = hashEmailKey(emailNormalized);

    if (txId) {
      const byId = await readAdminLoginTx(txId, now);
      if (
        byId &&
        byId.status === "pending" &&
        byId.emailNormalized === emailNormalized
      ) {
        return byId;
      }
    }

    let fallbackTxId: string | null = null;
    if (redisEnabled && env) {
      try {
        const res = await runUpstashPipeline(
          env,
          [["GET", `kv:admintx:email:${emailKey}`]],
          fetchFn
        );
        if (typeof res[0]?.result === "string") {
          fallbackTxId = res[0].result;
        }
      } catch {
        // Fall back to memory
      }
    }
    if (!fallbackTxId) {
      fallbackTxId = latestAdminTxByEmail.get(emailKey) ?? null;
    }
    if (!fallbackTxId) return null;

    const byEmail = await readAdminLoginTx(fallbackTxId, now);
    if (
      byEmail &&
      byEmail.status === "pending" &&
      byEmail.emailNormalized === emailNormalized
    ) {
      return byEmail;
    }
    return null;
  };

  const approveAdminLoginTx = async (params: {
    txId?: string;
    email: string;
    encryptedSession: string;
    now?: number;
  }): Promise<boolean> => {
    const now = params.now ?? Date.now();
    const record = await findPendingAdminLoginTx(params.txId, params.email, now);
    if (!record) return false;

    const updated: AdminLoginTxRecord = {
      ...record,
      status: "approved",
      encryptedSession: params.encryptedSession,
      expiresAt: now + ADMIN_TX_APPROVED_TTL_SECONDS * 1000,
    };

    adminLoginTxs.set(updated.txId, updated);
    if (redisEnabled && env) {
      try {
        await runUpstashPipeline(
          env,
          [
            [
              "SET",
              `kv:admintx:${updated.txId}`,
              JSON.stringify(updated),
              "EX",
              ADMIN_TX_APPROVED_TTL_SECONDS,
            ],
          ],
          fetchFn
        );
      } catch {
        // Memory store still holds approved session
      }
    }
    return true;
  };

  const pollOrConsumeAdminLoginTx = async (
    txId: string,
    pollSecretHash: string,
    now = Date.now()
  ): Promise<
    | { status: "pending" }
    | { status: "approved"; encryptedSession: string }
    | { status: "missing" }
  > => {
    const record = await readAdminLoginTx(txId, now);
    if (!record || !hashesEqual(record.pollSecretHash, pollSecretHash)) {
      return { status: "missing" };
    }

    if (record.status === "pending" || !record.encryptedSession) {
      return { status: "pending" };
    }

    // Consume atomically in Redis so the approved session cannot be claimed twice
    let encryptedSession = record.encryptedSession;
    if (redisEnabled && env) {
      try {
        const res = await runUpstashPipeline(
          env,
          [
            ["GETDEL", `kv:admintx:${txId}`],
            ["DEL", `kv:admintx:email:${hashEmailKey(record.emailNormalized)}`],
          ],
          fetchFn
        );
        const raw = res[0]?.result;
        if (typeof raw === "string") {
          const parsed = JSON.parse(raw) as AdminLoginTxRecord;
          encryptedSession = parsed.encryptedSession ?? encryptedSession;
        } else if (raw === null) {
          // Already consumed by another parallel poll request
          return { status: "missing" };
        }
      } catch {
        // Fall back to memory consume
      }
    }

    adminLoginTxs.delete(txId);
    const emailKey = hashEmailKey(record.emailNormalized);
    if (latestAdminTxByEmail.get(emailKey) === txId) {
      latestAdminTxByEmail.delete(emailKey);
    }

    return { status: "approved", encryptedSession };
  };

  return {
    isRedisActive: redisEnabled,
    checkIpLimit,
    checkPhoneOtpSendLimit,
    checkEmailMagicLinkLimit,
    createOtpChallenge,
    consumeOrFailOtpChallenge,
    markChallengeConsumed,
    createAdminLoginTx,
    findPendingAdminLoginTx,
    approveAdminLoginTx,
    deleteAdminLoginTx,
    pollOrConsumeAdminLoginTx,
    OTP_COOLDOWN_SECONDS: PHONE_COOLDOWN_SECONDS,
    OTP_TTL_SECONDS: OTP_CHALLENGE_TTL_SECONDS,
    OTP_MAX_ATTEMPTS,
  };
}

export type AuthSecurityStore = ReturnType<typeof createAuthSecurityStore>;
