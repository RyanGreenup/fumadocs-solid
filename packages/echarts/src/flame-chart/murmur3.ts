// oxlint-disable no-bitwise, no-magic-numbers, unicorn/number-literal-case -- MurmurHash3 is defined by its bit operations and constants

// MurmurHash3 x86 32-bit, after Gary Court's JavaScript version (MIT).
const C1 = 0xcc_9e_2d_51;
const C2 = 0x1b_87_35_93;
const LOW_16 = 0xff_ff;
const LOW_32 = 0xff_ff_ff_ff;
const BLOCK_BYTES = 4;
const WORD_BITS = 32;

// 32-bit multiply that does not lose precision in a double
const multiply = (left: number, right: number): number =>
  ((left & LOW_16) * right + ((((left >>> 16) * right) & LOW_16) << 16)) &
  LOW_32;

const rotate = (value: number, bits: number): number =>
  (value << bits) | (value >>> (WORD_BITS - bits));

const scramble = (block: number): number =>
  multiply(rotate(multiply(block, C1), 15), C2);

const mixBlock = (hash: number, block: number): number => {
  const mixed = multiply(rotate(hash ^ scramble(block), 13), 5);
  return (
    (mixed & LOW_16) + 0x6b_64 + ((((mixed >>> 16) + 0xe6_54) & LOW_16) << 16)
  );
};

const finalize = (hash: number, length: number): number => {
  let mixed = hash ^ length;
  mixed ^= mixed >>> 16;
  mixed = multiply(mixed, 0x85_eb_ca_6b);
  mixed ^= mixed >>> 13;
  mixed = multiply(mixed, 0xc2_b2_ae_35);
  mixed ^= mixed >>> 16;
  return mixed >>> 0;
};

/**
 * Hashes a string to an unsigned 32-bit integer. Only the low byte of each
 * character is used, as in the reference implementation.
 */
function murmurhash3(key: string, seed = 0): number {
  // The reference hashes UTF-16 code units, not code points
  // oxlint-disable-next-line unicorn/prefer-code-point -- see above
  const byteAt = (index: number): number => key.charCodeAt(index) & 0xff;
  const remainder = key.length % BLOCK_BYTES;
  const blocksEnd = key.length - remainder;
  let hash = seed;
  for (let index = 0; index < blocksEnd; index += BLOCK_BYTES) {
    const block =
      byteAt(index) |
      (byteAt(index + 1) << 8) |
      (byteAt(index + 2) << 16) |
      (byteAt(index + 3) << 24);
    hash = mixBlock(hash, block);
  }
  let tail = 0;
  for (let offset = remainder - 1; offset >= 0; offset -= 1) {
    tail ^= byteAt(blocksEnd + offset) << (8 * offset);
  }
  return finalize(hash ^ scramble(tail), key.length);
}

export { murmurhash3 };
