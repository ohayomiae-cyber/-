// 오락기의 비밀 코드를 확인하는 자물쇠. 코드 글자는 어디에도 적어 두지 않는다. 여기 있는 것은 코드를 되돌릴 수 없게 갈아 버린 결과(SEAL)뿐이다.
// 한 번 확인하는 데 일부러 시간이 걸리게 해서, 아무 글자나 차례로 넣어 보는 것도 느리게 만든다.
// 코드를 바꾸려면: node tools/lock.mjs 새코드 → 나온 값을 SEAL 에 붙여 넣는다.
const SEAL = '41c08ff7a421f48034bf91bce52a34e70ad050b8ad94562868b5c0500636f300';
const SALT = 'embers/막차/첫차 전까지', ROUNDS = 400000;

// ── SHA-256 ──  보안 연결이 아닌 곳에서도 돌아가도록 브라우저 기능 대신 직접 계산한다
const K = new Int32Array(64), IV = new Int32Array(8), W = new Int32Array(64);
{ let n = 2, i = 0; const frac = v => (v - Math.floor(v)) * 4294967296 | 0; while (i < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (i < 8) IV[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); } n++; } }
/** W[0..15] 에 담긴 한 덩어리를 H 에 섞는다 */
function mix(H) {
  for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3) + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ b >>> 10) | 0; }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) { const t = h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0; h = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0; }
  H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
}
/** 글의 SHA-256. 32비트 여덟 칸으로 돌려준다 */
export function sha(s) {
  const b = new TextEncoder().encode(s), n = (b.length + 72 >> 6) * 16, m = new Int32Array(n), H = IV.slice(); for (let i = 0; i < b.length; i++) m[i >> 2] |= b[i] << 24 - (i & 3) * 8;
  m[b.length >> 2] |= 0x80 << 24 - (b.length & 3) * 8; m[n - 1] = b.length * 8; for (let i = 0; i < n; i += 16) { W.set(m.subarray(i, i + 16)); mix(H); } return H;
}
export const hex = H => [...H].map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');

/** 코드를 아주 여러 번 갈아 열쇠로 만든다. 게임이 멈칫하지 않게 조금씩 나누어 계산한다: yield 는 진행된 정도(0..1), return 은 열쇠 */
export function* forge(code) {
  const H = sha(SALT + '|' + code);
  for (let i = 1; i <= ROUNDS; i++) { W.set(H); W[8] = i; W[9] = 1 << 31; W.fill(0, 10, 15); W[15] = 288; H.set(IV); mix(H); if (i % 500 === 0) yield i / ROUNDS; } return hex(H);
}
export const seal = key => hex(sha('seal|' + key));
/** 이 열쇠가 맞는가. 저장된 열쇠도 불러올 때 다시 확인한다 */
export const fits = key => !!key && seal(key) === SEAL;
