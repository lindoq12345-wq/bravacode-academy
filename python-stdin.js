const HEADER_BYTES = 8;
const MAX_BYTES = 4096;

export function createTerminalInput() {
  if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer !== "function") return null;
  return new SharedArrayBuffer(HEADER_BYTES + MAX_BYTES);
}

export function writeTerminalInput(buffer, value) {
  const header = new Int32Array(buffer, 0, 2);
  const bytes = new Uint8Array(buffer, HEADER_BYTES);
  const input = value === null ? null : new TextEncoder().encode(value);
  if (input && input.length > bytes.length) return false;
  bytes.fill(0);
  if (input) bytes.set(input);
  Atomics.store(header, 1, input?.length ?? 0);
  Atomics.store(header, 0, input === null ? 2 : 1);
  Atomics.notify(header, 0);
  return true;
}

export function readTerminalInput(buffer, requestInput) {
  const header = new Int32Array(buffer, 0, 2);
  Atomics.store(header, 0, 0);
  requestInput();
  Atomics.wait(header, 0, 0);
  if (Atomics.load(header, 0) === 2) return null;
  const length = Atomics.load(header, 1);
  const bytes = new Uint8Array(buffer, HEADER_BYTES, length).slice();
  return new TextDecoder().decode(bytes);
}
