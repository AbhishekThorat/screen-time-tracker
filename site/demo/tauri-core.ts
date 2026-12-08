// Stands in for "@tauri-apps/api/core" when the app's frontend is built for the website
// (see site/vite.config.ts). The app's code calls `invoke` exactly as it does in the real
// app; here the call goes to the in-page demo backend instead of Rust.
import { sharedBackend } from "./backend";

export async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const result = sharedBackend().invoke(cmd, args);
  // The backend may live in the parent page; copy the result into this frame's own objects.
  return (result === null || result === undefined ? result : structuredClone(result)) as T;
}
