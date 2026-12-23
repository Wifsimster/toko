import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import aesjs from "aes-js";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const CACHE_KEY = "toko-query-cache";
const SECURE_KEY_NAME = "toko-cache-key";
const IV_BYTES = 16;
const KEY_BYTES = 32;

async function getOrCreateKey(): Promise<Uint8Array> {
  const existing = await SecureStore.getItemAsync(SECURE_KEY_NAME);
  if (existing) return aesjs.utils.hex.toBytes(existing);
  const key = await Crypto.getRandomBytesAsync(KEY_BYTES);
  await SecureStore.setItemAsync(SECURE_KEY_NAME, aesjs.utils.hex.fromBytes(key));
  return key;
}

let keyPromise: Promise<Uint8Array> | null = null;
function cacheKey(): Promise<Uint8Array> {
  return (keyPromise ??= getOrCreateKey());
}

async function encrypt(plaintext: string): Promise<string> {
  const key = await cacheKey();
  const iv = await Crypto.getRandomBytesAsync(IV_BYTES);
  const ctr = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(iv));
  const ciphertext = ctr.encrypt(aesjs.utils.utf8.toBytes(plaintext));
  return `${aesjs.utils.hex.fromBytes(iv)}:${aesjs.utils.hex.fromBytes(ciphertext)}`;
}

async function decrypt(payload: string): Promise<string> {
  const [ivHex, dataHex] = payload.split(":");
  if (!ivHex || !dataHex) throw new Error("malformed cache payload");
  const key = await cacheKey();
  const ctr = new aesjs.ModeOfOperation.ctr(
    key,
    new aesjs.Counter(aesjs.utils.hex.toBytes(ivHex)),
  );
  return aesjs.utils.utf8.fromBytes(ctr.decrypt(aesjs.utils.hex.toBytes(dataHex)));
}

export async function writeSecure(key: string, plaintext: string): Promise<void> {
  await AsyncStorage.setItem(key, await encrypt(plaintext));
}

export async function readSecure(key: string): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? await decrypt(raw) : null;
  } catch {
    await removeSecure(key);
    return null;
  }
}

export async function removeSecure(key: string): Promise<void> {
  await AsyncStorage.removeItem(key).catch(() => undefined);
}

function throttle(fn: () => void, waitMs: number): () => void {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  return () => {
    const run = () => {
      last = Date.now();
      timer = null;
      fn();
    };
    if (timer) return;
    const elapsed = Date.now() - last;
    if (elapsed >= waitMs) run();
    else timer = setTimeout(run, waitMs - elapsed);
  };
}

export function createSecurePersister(): Persister {
  let pending: PersistedClient | null = null;
  const flush = throttle(() => {
    const client = pending;
    if (!client) return;
    pending = null;
    void writeSecure(CACHE_KEY, JSON.stringify(client)).catch(() => undefined);
  }, 1000);

  return {
    persistClient(client) {
      pending = client;
      flush();
    },
    async restoreClient() {
      const raw = await readSecure(CACHE_KEY);
      if (!raw) return undefined;
      try {
        return JSON.parse(raw) as PersistedClient;
      } catch {
        await removeSecure(CACHE_KEY);
        return undefined;
      }
    },
    async removeClient() {
      await removeSecure(CACHE_KEY);
    },
  };
}
