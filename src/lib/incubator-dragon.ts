/** Original low-resolution, pixel-aligned dragon animation for the Incubator.
 * Only visual data; no marketing content or external requests. */
export type DragonPalette = "ice" | "ember" | "violet";
const PALETTES: Record<DragonPalette, readonly string[]> = {
  ice: ["#081425", "#172d45", "#284b67", "#397696", "#68a8c1", "#a9e0e8"],
  ember: ["#291520", "#482a31", "#77463d", "#b55d3b", "#e7a267", "#ffe2ae"],
  violet: ["#15182c", "#2f2850", "#503a77", "#7a52a2", "#b894e0", "#e0caff"],
};
type Point = readonly [number, number];
const W = 80,
  H = 64;
const INTRO_MS = 3000;
export function drawIncubatorDragon(
  canvas: HTMLCanvasElement,
  elapsedMs: number,
  intro = false,
  palette: DragonPalette = "ice",
  reduced = false,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const colors = PALETTES[palette] ?? PALETTES.ice;
  const [ink, shadow, dark, mid, light, edge] = colors;
  const t = Math.max(0, elapsedMs),
    idle = intro ? Math.max(0, t - INTRO_MS) : t;
  const emergence = intro && !reduced ? Math.min(1, t / 700) : 1;
  const rise = Math.round((1 - emergence) * 13);
  const breathing = reduced ? 0 : Math.round((Math.sin(idle / 470) + 1) * 0.5);
  const dy = rise;
  const xShift = intro && !reduced ? Math.round((1 - emergence) * -5) : 0;
  const pix = (
    x: number,
    y: number,
    w: number,
    h: number,
    c: string,
    shift = true,
  ) => {
    ctx.fillStyle = c;
    ctx.fillRect(
      Math.round(x + (shift ? xShift : 0)),
      Math.round(y + (shift ? dy : 0)),
      w,
      h,
    );
  };
  const poly = (pts: readonly Point[], c: string) => {
    // Scan using pixel centres to avoid fractional antialiasing at edges.
    const minX = Math.floor(Math.min(...pts.map((p) => p[0]))),
      maxX = Math.ceil(Math.max(...pts.map((p) => p[0])));
    const minY = Math.floor(Math.min(...pts.map((p) => p[1]))),
      maxY = Math.ceil(Math.max(...pts.map((p) => p[1])));
    for (let y = minY; y < maxY; y++)
      for (let x = minX; x < maxX; x++) {
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i],
            [xj, yj] = pts[j];
          if (
            yi > y + 0.5 !== yj > y + 0.5 &&
            x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi
          )
            inside = !inside;
        }
        if (inside) pix(x, y, 1, 1, c);
      }
  };
  const line = (pts: readonly Point[], c: string) => {
    for (let i = 1; i < pts.length; i++) {
      let [x, y] = pts[i - 1];
      const [tx, ty] = pts[i];
      const dx = Math.abs(tx - x),
        dy2 = -Math.abs(ty - y),
        sx = x < tx ? 1 : -1,
        sy = y < ty ? 1 : -1;
      let err = dx + dy2;
      for (;;) {
        pix(x, y, 1, 1, c);
        if (x === tx && y === ty) break;
        let e = 2 * err;
        if (e >= dy2) {
          err += dy2;
          x += sx;
        }
        if (e <= dx) {
          err += dx;
          y += sy;
        }
      }
    }
  };
  // Static pedestal and fractured shell at the dragon's feet.
  pix(9, 55, 52, 1, "#213b55", false);
  pix(17, 56, 38, 1, "#152638", false);
  const wingLift =
    intro && t < 850 && !reduced
      ? Math.round(5 * Math.sin((Math.PI * t) / 850))
      : breathing;
  // Long tail curls around rear foot, with a split fin and dorsal ridges.
  poly(
    [
      [34, 43],
      [28, 39],
      [22, 45],
      [14, 48],
      [8, 45],
      [4, 40],
      [6, 35],
      [11, 33],
      [9, 38],
      [13, 42],
      [18, 42],
      [25, 36],
      [33, 36],
    ],
    ink,
  );
  poly(
    [
      [31, 42],
      [27, 41],
      [22, 46],
      [15, 47],
      [9, 44],
      [6, 40],
      [7, 37],
      [9, 36],
      [8, 38],
      [13, 44],
      [18, 44],
      [26, 39],
      [32, 38],
    ],
    mid,
  );
  line(
    [
      [8, 40],
      [12, 44],
      [17, 45],
      [24, 42],
      [27, 40],
    ],
    light,
  );
  poly(
    [
      [8, 34],
      [4, 30],
      [3, 37],
      [7, 39],
      [11, 34],
      [11, 31],
    ],
    dark,
  );
  line(
    [
      [4, 31],
      [4, 36],
      [7, 38],
    ],
    light,
  );
  // Folded bat-like wing, with a hooked tip, membranes and bright ribs.
  poly(
    [
      [34, 38],
      [26, 33],
      [20, 23 - wingLift],
      [12, 21 - wingLift],
      [7, 8 - wingLift],
      [14, 11 - wingLift],
      [24, 15 - wingLift],
      [36, 29],
      [40, 37],
    ],
    ink,
  );
  poly(
    [
      [35, 36],
      [27, 31],
      [18, 22 - wingLift],
      [14, 18 - wingLift],
      [10, 11 - wingLift],
      [16, 14 - wingLift],
      [23, 18 - wingLift],
      [31, 28 - wingLift],
      [38, 36],
    ],
    dark,
  );
  poly(
    [
      [13, 15 - wingLift],
      [17, 23 - wingLift],
      [19, 30],
      [23, 27],
      [26, 34],
      [31, 33],
      [36, 38],
      [29, 25 - wingLift],
      [23, 19 - wingLift],
    ],
    shadow,
  );
  line(
    [
      [10, 11 - wingLift],
      [24, 17 - wingLift],
      [32, 28 - wingLift],
      [36, 35],
    ],
    edge,
  );
  line(
    [
      [14, 16 - wingLift],
      [23, 24 - wingLift],
      [26, 33],
    ],
    mid,
  );
  line(
    [
      [20, 18 - wingLift],
      [30, 27 - wingLift],
      [31, 34],
    ],
    light,
  );
  poly(
    [
      [18, 23 - wingLift],
      [20, 29],
      [24, 27],
      [23, 25 - wingLift],
    ],
    mid,
  );
  // Hind leg, chest, neck. Large silhouette, angular plating, no cartoon eyes.
  poly(
    [
      [22, 43],
      [22, 35],
      [28, 29],
      [35, 29],
      [39, 25],
      [38, 19],
      [40, 14],
      [46, 13],
      [51, 18],
      [49, 28],
      [46, 35],
      [48, 43],
      [54, 47],
      [54, 53],
      [26, 54],
      [20, 50],
    ],
    ink,
  );
  poly(
    [
      [24, 43],
      [24, 36],
      [29, 31],
      [35, 31],
      [40, 26],
      [40, 20],
      [42, 16],
      [46, 15],
      [49, 19],
      [47, 28],
      [43, 36],
      [46, 43],
      [51, 48],
      [51, 51],
      [27, 52],
      [23, 49],
    ],
    dark,
  );
  poly(
    [
      [27, 34],
      [34, 32],
      [39, 28],
      [43, 20],
      [46, 20],
      [44, 30],
      [41, 37],
      [45, 44],
      [49, 48],
      [43, 49],
      [37, 45],
      [34, 39],
      [27, 42],
    ],
    mid,
  );
  poly(
    [
      [43, 26],
      [45, 29],
      [43, 34],
      [44, 37],
      [48, 43],
      [51, 48],
      [46, 51],
      [42, 47],
      [40, 41],
      [39, 35],
    ],
    light,
  );
  line(
    [
      [42, 27],
      [43, 31],
      [41, 35],
      [42, 41],
      [45, 45],
      [48, 48],
    ],
    edge,
  );
  for (let i = 0; i < 5; i++) {
    line(
      [
        [42 + (i % 2), 30 + i * 3],
        [45 + (i % 2), 31 + i * 3],
      ],
      dark,
    );
  }
  poly(
    [
      [24, 40],
      [29, 36],
      [34, 39],
      [37, 43],
      [33, 47],
      [34, 50],
      [28, 52],
      [21, 50],
      [21, 47],
    ],
    mid,
  );
  line(
    [
      [24, 41],
      [29, 38],
      [34, 40],
      [36, 43],
      [33, 47],
    ],
    light,
  );
  poly(
    [
      [23, 47],
      [28, 47],
      [30, 50],
      [26, 52],
      [22, 51],
    ],
    dark,
  );
  // Foreleg and claws; rear toe is folded, posture is seated.
  poly(
    [
      [42, 40],
      [46, 40],
      [48, 47],
      [55, 49],
      [55, 53],
      [44, 53],
      [41, 51],
      [43, 48],
    ],
    ink,
  );
  poly(
    [
      [43, 41],
      [45, 41],
      [46, 48],
      [53, 50],
      [53, 51],
      [46, 51],
      [44, 50],
      [45, 47],
    ],
    mid,
  );
  pix(50, 51, 2, 1, edge);
  pix(53, 52, 2, 1, edge);
  pix(26, 52, 2, 1, edge);
  pix(29, 52, 2, 1, edge);
  // Neck spines and scale highlights.
  poly(
    [
      [36, 30],
      [34, 26],
      [39, 28],
      [37, 23],
      [41, 24],
      [38, 18],
      [43, 20],
    ],
    ink,
  );
  line(
    [
      [35, 27],
      [38, 28],
      [37, 24],
      [40, 25],
      [39, 19],
      [42, 21],
    ],
    edge,
  );
  pix(29, 33, 2, 1, light);
  pix(31, 35, 2, 1, light);
  pix(26, 39, 2, 1, light);
  pix(34, 37, 1, 1, edge);
  // Head facing right: horns, sharp brow, amber eye, layered snout.
  poly(
    [
      [40, 20],
      [38, 14],
      [39, 10],
      [42, 13],
      [43, 6],
      [47, 10],
      [47, 13],
      [50, 12],
      [53, 15],
      [55, 20],
      [59, 23],
      [62, 23],
      [64, 26],
      [63, 29],
      [58, 30],
      [53, 28],
      [49, 30],
      [45, 27],
      [41, 26],
    ],
    ink,
  );
  poly(
    [
      [42, 19],
      [40, 14],
      [41, 13],
      [44, 15],
      [45, 10],
      [46, 11],
      [47, 15],
      [50, 14],
      [53, 17],
      [54, 21],
      [58, 24],
      [62, 25],
      [62, 27],
      [57, 28],
      [52, 26],
      [49, 28],
      [45, 25],
      [42, 25],
    ],
    mid,
  );
  poly(
    [
      [40, 12],
      [39, 8],
      [41, 10],
      [45, 14],
      [44, 16],
    ],
    edge,
  );
  poly(
    [
      [44, 12],
      [43, 6],
      [46, 9],
      [48, 13],
      [47, 15],
    ],
    light,
  );
  poly(
    [
      [42, 19],
      [46, 16],
      [50, 16],
      [53, 19],
      [50, 21],
      [47, 20],
      [43, 23],
    ],
    light,
  );
  line(
    [
      [43, 19],
      [46, 17],
      [50, 17],
    ],
    edge,
  );
  line(
    [
      [46, 21],
      [48, 20],
      [51, 20],
    ],
    ink,
  );
  pix(48, 21, 2, 1, "#ffcf72");
  pix(49, 21, 1, 1, "#ffeac0");
  poly(
    [
      [53, 22],
      [57, 24],
      [62, 25],
      [61, 26],
      [56, 26],
      [52, 24],
    ],
    light,
  );
  pix(60, 25, 1, 1, ink);
  line(
    [
      [53, 26],
      [56, 27],
      [61, 27],
    ],
    ink,
  );
  pix(58, 28, 1, 1, edge);
  // Glancing pixel scales give the sprite a hand-placed appearance.
  pix(46, 23, 1, 1, edge);
  pix(45, 24, 2, 1, dark);
  pix(37, 34, 2, 1, light);
  pix(33, 42, 2, 1, light);
  // Hatch sequence: shell shards, large expanding fire wipe, then a calm
  // intermittent nostril puff. All motion is pixel stepped at a low frame rate.
  if (intro && !reduced && t < 1050) {
    const f = t / 1050;
    const shards = [
      [17, 41, -1],
      [22, 44, -1],
      [30, 45, 1],
      [41, 44, 1],
      [52, 45, 1],
    ];
    for (const [x, y, d] of shards) {
      const xx = x + Math.round(d * f * 13),
        yy = y - Math.round(12 * Math.sin(f * Math.PI)) + Math.round(f * 6);
      pix(xx, yy, 5, 3, edge, false);
      pix(xx, yy + 3, 4, 2, mid, false);
    }
  }
  const flameTime =
    intro && t > 750 && t < 2400 && !reduced ? (t - 750) / 1650 : -1;
  if (flameTime >= 0) {
    const swell = Math.sin(Math.PI * Math.min(1, flameTime) * 0.98);
    let reach = Math.round(22 + 36 * swell);
    // Broad flame plume as layered tapered ribbons spilling past the frame.
    for (let i = 0; i < reach; i++) {
      const x = 62 + i - Math.round(flameTime * 16);
      const radius = Math.max(1, Math.round(swell * (i * 0.25 + 4)));
      const center =
        25 + Math.round(Math.sin(i * 0.35 - t / 140) * Math.max(1, i * 0.08));
      for (let y = -radius; y <= radius; y++) {
        if ((((i + y + Math.floor(t / 65)) % 7) + 7) % 7 === 0) continue;
        const r = Math.abs(y) / radius;
        pix(
          x,
          center + y,
          2,
          1,
          r > 0.78
            ? "#bf421d"
            : r > 0.48
              ? "#f58236"
              : r > 0.22
                ? "#ffc15b"
                : "#fff0a8",
          false,
        );
      }
    }
    // Filled flame bands sweep over the sprite then break apart like pixels.
    if (flameTime > 0.24 && flameTime < 0.84) {
      const cover = Math.sin((Math.PI * (flameTime - 0.24)) / 0.6);
      for (let y = 0; y < H; y += 2) {
        let front = Math.round(80 * cover + Math.sin(y * 0.49 + t / 80) * 8);
        for (let x = W - 1; x > W - front; x -= 2) {
          if ((x * 3 + y + Math.floor(t / 70)) % 13 < 2) continue;
          const c =
            x > W - front + 8
              ? y % 4 === 0
                ? "#f29a43"
                : "#e96d28"
              : y % 6 === 0
                ? "#ffd77a"
                : "#ffb751";
          pix(x, y, 2, 2, c, false);
        }
      }
    }
  } else if (!reduced) {
    const cycle = idle % 3600;
    if (cycle > 2400 && cycle < 3200) {
      let p = (cycle - 2400) / 800;
      for (let i = 0; i < 5; i++) {
        let x = 61 + i * 2 + Math.round(p * 5),
          y = 24 - Math.round(p * 5) - Math.round(Math.sin(i) * 2);
        pix(
          x,
          y,
          2,
          1,
          i < 2 ? "#ffd879" : i < 4 ? "#ef8837" : "#9b512e",
          false,
        );
      }
    }
  }
}
export function animateIncubatorDragon(
  canvas: HTMLCanvasElement,
  intro: boolean,
  palette: DragonPalette,
  reduced: boolean,
  onReveal?: () => void,
): () => void {
  let raf = 0,
    last = -100,
    started = performance.now(),
    shown = false;
  let stopped = false,
    visible = true;
  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
          },
          { rootMargin: "100px" },
        )
      : null;
  observer?.observe(canvas);
  const frame = (now: number) => {
    if (stopped || !canvas.isConnected) return;
    let elapsed = now - started;
    if ((!intro || elapsed >= 2350 || reduced) && !shown) {
      shown = true;
      onReveal?.();
    }
    if (now - last >= 100 && !document.hidden && visible) {
      drawIncubatorDragon(canvas, elapsed, intro, palette, reduced);
      last = now;
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  frame(started);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    observer?.disconnect();
  };
}
