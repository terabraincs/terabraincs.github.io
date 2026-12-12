import { speakerMatrixConstants, speakerMatrixProgram } from "./characterSpineSoundSpeakerProgram.ts";

type Reference = { index: number };
type Word = number | Reference;
type Register = bigint | Reference | { words: [Word, Word] };
type Expression = { operation: "input" | "mulss" | "addss" | "sqrtss"; a: Word; b: Word };
type Plan = { expressions: Expression[]; writes: [number, Word][]; columns: number; required: number };
const instructions = speakerMatrixProgram.split("\n").map(line => {
  const [address, operation, ...operands] = line.split(" ");
  return { address: parseInt(address, 16), operation, operands: operands.join(" ").split(",") };
});
const addresses = new Map(instructions.map((line, index) => [line.address, index]));
const cache = new Map<string, Plan>();
const aliases: Record<string, string> = { eax: "rax", ebx: "rbx", ecx: "rcx", edx: "rdx", esi: "rsi", edi: "rdi", esp: "rsp", ebp: "rbp" };
const stack = 0x100000, output = 0x200000, columnsPointer = 0x100800;

/** Specialize only integer branches of the verified pure native function. Gain
 * bits never choose a branch. The cached plan retains each SSE operation and
 * every output write, including repeated rows for arbitrary channel counts.
 * No native addresses or instructions are executed by the browser. */
function compile(mode: number, channels: number, format: number, capacity: number): Plan {
  const memory = new Map<number, Word>(speakerMatrixConstants), registers = new Map<string, Register>();
  const vectors = Array.from({ length: 8 }, () => [0, 0, 0, 0] as Word[]);
  const expressions: Expression[] = [], writes: [number, Word][] = [];
  const reference = (operation: Expression["operation"], a: Word, b: Word = 0): Reference => {
    expressions.push({ operation, a, b }); return { index: expressions.length - 1 };
  };
  const fail = (reason: string): never => { throw new Error(`Speaker matrix program: ${reason}`); };
  const integer = (word: Register): bigint => typeof word === "bigint" ? word : fail("gain-dependent integer operation");
  const number = (word: Word): number => typeof word === "number" ? word : fail("gain-dependent integer memory");
  const name = (register: string): string => aliases[register] ?? register.replace(/^(r\d+)d$/, "$1");
  const width = (register: string): number => register in aliases || /^r\d+d$/.test(register) ? 32 : 64;
  const get = (register: string): Register => {
    const v = registers.get(name(register)) ?? BigInt(0);
    if (typeof v === "bigint") return BigInt.asUintN(width(register), v);
    if (width(register) === 32 && "words" in v) return typeof v.words[0] === "number" ? BigInt(v.words[0]) : v.words[0];
    return v;
  };
  const put = (register: string, v: Register): void => { registers.set(name(register), typeof v === "bigint" ? BigInt.asUintN(width(register), v) : v); };
  const literal = (operand: string): bigint => operand.endsWith("h") ? BigInt("0x" + operand.slice(0, -1)) : BigInt(operand);
  const address = (operand: string): number => {
    const match = operand.match(/\[([^\]]+)\]/); if (!match) return fail("missing address " + operand);
    const terms = match[1].replaceAll("-", "+-").split("+"); let total = BigInt(0);
    for (let term of terms) {
      const sign = term.startsWith("-") ? -BigInt(1) : BigInt(1); if (sign < BigInt(0)) term = term.slice(1);
      const [base, scale] = term.split("*");
      const v = /^[re]/.test(base) ? integer(get(base)) : literal(base);
      total += sign * v * (scale ? literal(scale) : BigInt(1));
    }
    return Number(BigInt.asIntN(64, total));
  };
  const read = (a: number): Word => memory.get(a) ?? fail("uninitialized read " + a.toString(16));
  const write = (a: number, value: Word): void => {
    if (a >= output) {
      const index = (a - output) / 4;
      if (!Number.isInteger(index) || index >= capacity) fail("destination too small");
      writes.push([index, value]);
    } else if (a < stack - 0x200 || a >= stack + 0x100 && a !== columnsPointer) fail("unexpected write " + a.toString(16));
    memory.set(a, value);
  };
  const loadInteger = (operand: string, size: number): Register => {
    if (!operand.includes("[")) return /^[re]/.test(operand) ? get(operand) : literal(operand);
    const a = address(operand), low = read(a);
    if (size === 32) return typeof low === "number" ? BigInt(low) : low;
    const high = read(a + 4);
    return typeof low === "number" && typeof high === "number" ? BigInt(low) | (BigInt(high) << BigInt(32)) : { words: [low, high] };
  };
  const storeInteger = (operand: string, value: Register, size: number): void => {
    if (!operand.includes("[")) { put(operand, value); return; }
    const a = address(operand);
    if (typeof value !== "bigint" && "words" in value) { write(a, value.words[0]); if (size === 64) write(a + 4, value.words[1]); return; }
    write(a, typeof value === "bigint" ? Number(BigInt.asUintN(32, value)) : value);
    if (size === 64) write(a + 4, Number(BigInt.asUintN(32, integer(value) >> BigInt(32))));
  };
  const lanes = (operand: string, count: number): Word[] => operand.startsWith("xmm") ? vectors[Number(operand.slice(3))].slice(0, count) : Array.from({ length: count }, (_, i) => read(address(operand) + i * 4));
  const setLanes = (operand: string, values: Word[], clear = false): void => {
    if (operand.startsWith("xmm")) {
      const target = vectors[Number(operand.slice(3))]; if (clear) target.fill(0);
      values.forEach((v, i) => { target[i] = v; });
    } else values.forEach((v, i) => write(address(operand) + i * 4, v));
  };
  put("rsp", BigInt(stack));
  for (let i = 0; i < 8; i++) {
    const ref = reference("input", i);
    if (i < 4) vectors[i][0] = ref; else memory.set(stack + 0x28 + (i - 4) * 8, ref);
  }
  for (const [offset, value] of [[0x48, mode], [0x50, channels], [0x58, format], [0x60, output], [0x68, columnsPointer]]) {
    memory.set(stack + offset, value >>> 0); memory.set(stack + offset + 4, 0);
  }
  let zero = false, below = false, less = false, pc = 0, steps = 0;
  const flags = (a: bigint, b: bigint, size: number): void => {
    zero = BigInt.asUintN(size, a) === BigInt.asUintN(size, b);
    below = BigInt.asUintN(size, a) < BigInt.asUintN(size, b);
    less = BigInt.asIntN(size, a) < BigInt.asIntN(size, b);
  };
  while (true) {
    if (++steps > 10000 + capacity * 64) fail("nonterminating integer path");
    const line = instructions[pc++]; if (!line) fail("invalid instruction pointer");
    const { operation: op, operands: [a, b] } = line;
    const jump = (): void => {
      const target = /^[re]/.test(a) ? Number(integer(get(a))) : Number(literal(a.replace(/^short /, "")));
      const next = addresses.get(target); if (next === undefined) fail("unknown branch target"); pc = next!;
    };
    if (op === "ret") break;
    if (op === "nop") continue;
    if (op === "jmp") { jump(); continue; }
    if (["je", "jne", "jg", "ja", "jle", "jl", "jge"].includes(op)) {
      if (op === "je" ? zero : op === "jne" ? !zero : op === "jg" ? !less && !zero : op === "ja" ? !below && !zero : op === "jle" ? less || zero : op === "jl" ? less : !less) jump();
      continue;
    }
    if (op === "push") { put("rsp", integer(get("rsp")) - BigInt(8)); storeInteger("[rsp]", get(a), 64); continue; }
    if (op === "pop") { put(a, loadInteger("[rsp]", 64)); put("rsp", integer(get("rsp")) + BigInt(8)); continue; }
    if (op === "lea") { put(a, BigInt(address(b))); continue; }
    if (op === "mov" || op === "movsxd") {
      const size = op === "movsxd" || a.startsWith("dword") ? 32 : a.startsWith("qword") ? 64 : a.includes("[") ? width(b) : width(a);
      let v = loadInteger(b, size);
      if (op === "movsxd" && typeof v === "bigint") v = BigInt.asIntN(32, v);
      storeInteger(a, v, op === "movsxd" ? 64 : size); continue;
    }
    if (["movss", "movaps", "movups", "movsd"].includes(op)) {
      setLanes(a, lanes(b, op === "movss" ? 1 : op === "movsd" ? 2 : 4), op === "movss" && b.includes("[")); continue;
    }
    if (op === "xorps") { if (a !== b) fail("unexpected vector xor"); setLanes(a, [0, 0, 0, 0]); continue; }
    if (op === "unpcklps") { const x = lanes(a, 2), y = lanes(b, 2); setLanes(a, [x[0], y[0], x[1], y[1]]); continue; }
    if (op === "mulss" || op === "addss" || op === "sqrtss") {
      setLanes(a, [reference(op, op === "sqrtss" ? lanes(b, 1)[0] : lanes(a, 1)[0], op === "sqrtss" ? 0 : lanes(b, 1)[0])]); continue;
    }
    if (op === "rep") {
      if (a !== "stosd [rdi]") fail("unexpected repeat");
      const count = Number(integer(get("rcx"))), start = Number(integer(get("rdi"))), v = get("eax");
      if (count > capacity) fail("destination too small");
      if (typeof v !== "bigint" && "words" in v) fail("invalid repeated DWORD");
      for (let i = 0; i < count; i++) write(start + i * 4, typeof v === "bigint" ? Number(v) : v as Reference);
      put("rdi", BigInt(start + count * 4)); put("rcx", BigInt(0)); continue;
    }
    if (op === "xor" && a === b) { put(a, BigInt(0)); zero = true; below = false; less = false; continue; }
    const size = width(a), x = integer(get(a)), y = b ? integer(loadInteger(b, size)) : BigInt(1);
    if (op === "cmp") { flags(x, y, size); continue; }
    if (op === "test") { flags(x & y, BigInt(0), size); continue; }
    const result = op === "add" || op === "inc" ? x + y : op === "sub" ? x - y : op === "xor" ? x ^ y : op === "and" ? x & y : op === "shl" ? x << y : op === "shr" ? BigInt.asUintN(size, x) >> y : fail("unsupported opcode " + op);
    put(a, result);
    // Only zero is consumed after native arithmetic; signed/unsigned branches
    // in this program immediately follow CMP or TEST.
    zero = BigInt.asUintN(size, result) === BigInt(0);
  }
  if (Number(integer(get("rax"))) !== 0 || Number(integer(get("rsp"))) !== stack) fail("invalid return");
  return { expressions, writes, columns: number(read(columnsPointer)) | 0, required: writes.reduce((max, [i]) => Math.max(max, i + 1), 0) };
}

const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const bits = (v: number): number => { storage.setFloat32(0, v, true); return storage.getUint32(0, true); };
const nan = (v: number): boolean => (v & 0x7fffffff) > 0x7f800000;

/** Original16DFDE0. Eight raw float32 gains, native mode/channel/format integers,
 * and caller-owned raw DWORD destination. Unsupported native configurations
 * leave the destination untouched and return columns=0. Destination capacity
 * is checked before any write; out-of-bounds native calls are not emulated. */
export function buildNativeSoundSpeakerMatrix(levels: readonly number[], mode: number, channels: number, format: number, destination: number[] | Uint32Array): { result: number; columns: number } {
  if (levels.length !== 8) throw new Error("Speaker matrix requires eight gain words");
  for (const v of [mode, channels, format]) if (!Number.isInteger(v) || v < -0x80000000 || v > 0x7fffffff) throw new Error("Speaker metadata must be int32");
  const key = `${mode}:${channels}:${format}`;
  let plan = cache.get(key);
  if (!plan) {
    plan = compile(mode, channels, format, destination.length);
    if (cache.size >= 64) cache.delete(cache.keys().next().value!);
    cache.set(key, plan);
  }
  if (destination.length < plan.required) throw new Error("Speaker matrix destination too small");
  const results: number[] = [], resolve = (word: Word): number => typeof word === "number" ? word : results[word.index];
  for (const expression of plan.expressions) {
    if (expression.operation === "input") { results.push(levels[expression.a as number] >>> 0); continue; }
    const a = resolve(expression.a), b = resolve(expression.b);
    if (nan(a)) { results.push((a | 0x400000) >>> 0); continue; }
    if (expression.operation !== "sqrtss" && nan(b)) { results.push((b | 0x400000) >>> 0); continue; }
    const v = expression.operation === "sqrtss" ? Math.sqrt(value(a)) : expression.operation === "addss" ? value(a) + value(b) : value(a) * value(b);
    results.push(Number.isNaN(v) ? 0xffc00000 : bits(v));
  }
  for (const [index, word] of plan.writes) destination[index] = resolve(word);
  return { result: 0, columns: plan.columns };
}
