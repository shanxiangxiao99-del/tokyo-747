# fall.js 的 solve：有效的改法（周一合并）

来自 4080 测试者，`LAB.compare`，8 对，VALID，自动重飞 30 次：
- medianMs 14.2 -> 13.1（-7.7%，better）
- p95Ms 24.2 -> 21.3（no clear difference）
- worstMs 33.4 -> 30.4
- 总计 3844 -> 3510（-8.7%，better）

## 改两处
1. `weigh()` 的最后一行加 `F.wv = (F.wv || 0) + 1;`
2. 用下面的 `pack` 和 `solve` 换掉原来的 `solve`；`F.lk`、`F.ln`、`F.lj` 只有旧 solve 用，可以删。

## Claude 改了一行（重要）
原稿写 `C[c + 2] = L0[k] += d * 0.02;`。L0 是 Float32Array，这样写进 C 的是没取整的数，和 L0 里存的不一样。
拿新旧两版在 Node 里喂同样的数据，12000 次调用（断了 1497 根）：
- 原稿：第一次有构件弯了以后就开始不一样，最后最多差 3.6 厘米。
- 先写 L0 再从 L0 读回来（下面的版本）：12000 次每一位都相同。
速度（Node，11385 根构件）：每次 380-395 微秒降到 298-299，约 -23%。

合并后还要：4080 再跑一次 `LAB.compare` 和 `LAB.buildings`。这个改过的版本还没有在游戏里跑过。

```js
  /* the parts that still hold and can still move, packed one behind the other: rebuilt only when weigh() or the fixed storeys changed */
  const pack = (F) => {
    const { A, E, T, L0, LM, ON, w, nc } = F,
      fix = F.j0 ? (F.j0 + 1) * F.M : 0;
    F.sA ??= new Int32Array(nc * 3);
    F.sC ??= new Float64Array(nc * 4);
    const I = F.sA,
      C = F.sC;
    let n = 0;
    for (let k = F.j0 * F.per; k < nc; k++) {
      if (!ON[k]) continue;
      const i = A[k],
        j = E[k],
        t = T[k],
        wa = i < fix ? 0 : t === 0 ? w[i] * 0.4 : w[i],
        wb = j < fix ? 0 : w[j],
        ws = wa + wb;
      if (ws <= 0) continue;
      const o = n * 3,
        c = n * 4;
      I[o] = i * 3;
      I[o + 1] = j * 3;
      I[o + 2] = k;
      C[c] = (REL[t] * wa) / ws;
      C[c + 1] = (REL[t] * wb) / ws;
      C[c + 2] = L0[k];
      C[c + 3] = LM[k];
      n++;
    }
    F.sn = n;
    F.sv = F.wv;
    F.sj = F.j0;
  };
  const solve = (F, first) => {
    if (F.sv !== F.wv || F.sj !== F.j0) pack(F);
    const { P, T, ON, L0, sA: I, sC: C } = F,
      n = F.sn;
    let br = 0;
    for (let y = 0, o = 0, c = 0; y < n; y++, o += 3, c += 4) {
      const a = I[o],
        b = I[o + 1],
        dx = P[b] - P[a],
        dy = P[b + 1] - P[a + 1],
        dz = P[b + 2] - P[a + 2],
        l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
        l0 = C[c + 2],
        d = l - l0;
      if (d < 1e-5 && d > -1e-5) continue;
      if (first) {
        const m = l0 * C[c + 3];
        /* 0.0099 is the smallest limit of all (0.022 x 0.45): most parts are far below it */
        if (d > 0.0099 * m || d < -0.0099 * m) {
          const k = I[o + 2],
            t = T[k],
            s = d / m;
          if (s > TEN[t] || s < -CMP[t]) {
            ON[k] = 0;
            br++;
            if (F.nb < 6) {
              F.nb++;
              F.bp = a / 3;
            }
            continue;
          }
          /* bent steel stays bent */
          if (s > TEN[t] * 0.45 || s < -CMP[t] * 0.45) {
            L0[k] += d * 0.02;
            C[c + 2] = L0[k];
          }
        }
      }
      const g = d / l,
        ga = g * C[c],
        gb = g * C[c + 1];
      P[a] += dx * ga;
      P[a + 1] += dy * ga;
      P[a + 2] += dz * ga;
      P[b] -= dx * gb;
      P[b + 1] -= dy * gb;
      P[b + 2] -= dz * gb;
    }
    /* what broke leaves the list */
    if (br) F.sv = -1;
    return br;
  };
```
