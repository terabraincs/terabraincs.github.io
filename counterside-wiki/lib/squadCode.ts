export type SquadFormation = {
  shipId: number;
  operatorId: number;
  unitIds: number[];
  /** Zero-based employee slot, or -1 when no leader is selected. */
  leaderIndex: number;
};

// NKCPopupDeckCopy.MaskList, in the original UInt64 little-endian order.
// Provenance: scripts/fixtures/squad-code-original-dll-vectors.json.
const MASK_BYTES = new Uint8Array([
  0xa8, 0xe7, 0x25, 0xd9, 0x7a, 0x9b, 0x29, 0xe4,
  0x2c, 0xd8, 0xf7, 0xbe, 0x58, 0x01, 0xa6, 0xe4,
  0x51, 0x36, 0xdb, 0x60, 0x71, 0xe6, 0xe7, 0xc5,
  0x99, 0x75, 0xf5, 0x80, 0x57, 0x75, 0x01, 0xc4,
]);
const MAX_ID = 2_147_483_647;
// 18 ten-digit IDs, 18 commas and a two-character leader index, in Base64.
const MAX_CODE_LENGTH = Math.ceil((18 * 10 + 18 + 2) / 3) * 4;
const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const INTEGER_PATTERN = /^(?:0|[1-9][0-9]*)$/;

function transformSquadBytes(input: Uint8Array): Uint8Array {
  const output = new Uint8Array(input);
  const fullByteCount = output.length - (output.length % 8);
  for (let index = 0; index < fullByteCount; index += 1) {
    output[index] ^= MASK_BYTES[index % MASK_BYTES.length];
  }

  // Original Crypto.Encrypt repeats the selected UInt64's LOW BYTE for the
  // final 1..7 bytes. Repeating all 32 mask bytes produces incompatible codes.
  const tailMask = MASK_BYTES[fullByteCount % MASK_BYTES.length];
  for (let index = fullByteCount; index < output.length; index += 1) {
    output[index] ^= tailMask;
  }
  return output;
}

function validateId(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value > MAX_ID) {
    throw new Error(`${label} ID는 0부터 ${MAX_ID}까지의 정수여야 합니다.`);
  }
}

function validateFormation(formation: SquadFormation): void {
  if (!formation || typeof formation !== "object") {
    throw new Error("편성 정보를 확인해 주세요.");
  }
  validateId(formation.shipId, "함선");
  validateId(formation.operatorId, "오퍼레이터");
  if (!Array.isArray(formation.unitIds) || ![8, 16].includes(formation.unitIds.length)) {
    throw new Error("사원 슬롯은 일반 편성 8개 또는 레이드 편성 16개여야 합니다.");
  }
  for (let index = 0; index < formation.unitIds.length; index += 1) {
    validateId(formation.unitIds[index], `${index + 1}번 사원`);
  }
  const { leaderIndex, unitIds } = formation;
  if (!Number.isInteger(leaderIndex) || leaderIndex < -1 || leaderIndex >= unitIds.length) {
    throw new Error("리더 위치는 -1(선택 안 함) 또는 사원 슬롯 범위 안의 정수여야 합니다.");
  }
  if (leaderIndex !== -1 && unitIds[leaderIndex] === 0) {
    throw new Error("빈 사원 슬롯은 리더로 선택할 수 없습니다.");
  }
}

/** Generate the original client's UTF-8 / Crypto.Encrypt / Base64 deck code. */
export function encodeSquadCode(formation: SquadFormation): string {
  validateFormation(formation);
  const { shipId, operatorId, unitIds, leaderIndex } = formation;
  if (shipId === 0 && operatorId === 0 && unitIds.every((id) => id === 0)) {
    throw new Error("빈 편성은 공유코드를 만들 수 없습니다.");
  }
  const payload = [shipId, operatorId, ...unitIds, leaderIndex].join(",");
  const bytes = transformSquadBytes(new TextEncoder().encode(payload));
  return btoa(String.fromCharCode(...bytes));
}

/**
 * Inspect a code without looking up or replacing IDs in the site's catalog.
 * Unknown and repeated template IDs remain intact. The original client applies
 * ownership checks separately; malformed inputs are rejected here safely.
 */
export function decodeSquadCode(input: string): SquadFormation {
  if (typeof input !== "string" || input.trim().length === 0) {
    throw new Error("확인할 편성 공유코드를 입력해 주세요.");
  }
  const code = input.trim();
  if (code.length > MAX_CODE_LENGTH || !BASE64_PATTERN.test(code)) {
    throw new Error("올바른 편성 공유코드가 아닙니다. 코드 안의 공백이나 누락된 문자를 확인해 주세요.");
  }
  const binary = atob(code);
  // atob accepts non-zero padding bits; the client encoder never emits them.
  if (btoa(binary) !== code) {
    throw new Error("올바른 Base64 형식의 편성 공유코드가 아닙니다.");
  }
  const encryptedBytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  let payload: string;
  try {
    // Keep a BOM as a character so numeric validation rejects it too.
    payload = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      transformSquadBytes(encryptedBytes),
    );
  } catch {
    throw new Error("편성 공유코드의 내용을 읽을 수 없습니다.");
  }
  const fields = payload.split(",");
  if (fields.length !== 11 && fields.length !== 19) {
    throw new Error("편성 공유코드에는 일반 편성 8개 또는 레이드 편성 16개의 사원 슬롯이 있어야 합니다.");
  }
  const values = fields.map((field, index) => {
    if (index === fields.length - 1 && field === "-1") return -1;
    if (!INTEGER_PATTERN.test(field)) {
      throw new Error("편성 공유코드에 올바르지 않은 숫자가 포함되어 있습니다.");
    }
    return Number(field);
  });
  const formation: SquadFormation = {
    shipId: values[0],
    operatorId: values[1],
    unitIds: values.slice(2, -1),
    leaderIndex: values[values.length - 1],
  };
  validateFormation(formation);
  return formation;
}
