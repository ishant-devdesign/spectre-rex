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
  // Slender, angular wing and long curled tail echo the studio's dragon mark.
  poly([[34,42],[28,42],[23,46],[15,49],[9,47],[5,43],[4,37],[5,31],[9,27],[8,33],[7,38],[9,42],[14,44],[20,43],[26,38],[33,36]], ink);
  poly([[32,40],[26,40],[20,45],[14,47],[9,45],[6,41],[6,35],[8,31],[8,36],[8,41],[13,45],[18,45],[26,40]], mid);
  line([[8,32],[6,38],[8,43],[13,46],[18,46],[25,42]],light);
  poly([[5,35],[3,29],[7,27],[10,22],[9,30],[7,35]],dark);
  line([[4,29],[7,27],[9,24]],edge);

  // Large, tapered swept wing; scallops and spars build a readable bat profile.
  poly([[34,37],[29,30],[24,21-wingLift],[17,17-wingLift],[11,10-wingLift],[5,5-wingLift],[13,6-wingLift],[22,10-wingLift],[31,15-wingLift],[37,24],[42,32],[39,39]],ink);
  poly([[34,34],[29,26],[24,18-wingLift],[15,14-wingLift],[8,7-wingLift],[14,8-wingLift],[23,12-wingLift],[30,17-wingLift],[35,25],[39,32],[37,36]],dark);
  poly([[11,9-wingLift],[16,16-wingLift],[18,22-wingLift],[19,30],[24,25],[26,34],[31,30],[34,38],[38,36],[33,26],[28,18-wingLift],[21,13-wingLift]],dark);
  line([[7,7-wingLift],[14,8-wingLift],[23,12-wingLift],[30,17-wingLift],[35,25],[38,34]],edge);
  line([[15,10-wingLift],[20,19-wingLift],[19,30]],mid);
  line([[22,13-wingLift],[27,23-wingLift],[26,34]],mid);
  line([[29,17-wingLift],[33,27],[34,37]],light);

  // Long narrow body and neck, with defined hip instead of a round belly.
  poly([[25,47],[25,41],[28,36],[34,33],[39,31],[43,26],[44,20],[43,15],[46,11],[51,13],[52,19],[50,26],[46,34],[41,40],[37,43],[35,47],[37,50],[40,51],[40,54],[27,54],[23,51]],ink);
  poly([[27,47],[27,42],[30,37],[35,35],[40,32],[45,26],[46,20],[45,16],[47,13],[50,14],[50,20],[48,27],[44,34],[39,39],[35,42],[33,47],[35,51],[38,52],[28,52],[25,50]],dark);
  poly([[30,38],[35,36],[40,32],[45,25],[46,17],[48,17],[48,24],[46,29],[42,34],[38,38],[34,40],[32,44],[29,44]],mid);
  line([[46,18],[47,23],[45,28],[42,33],[38,38],[35,40]],light);
  // Narrow chest plating, spaced scales and lean tucked hindleg.
  line([[47,25],[48,26]],edge);
  line([[44,30],[46,31]],light);
  line([[40,35],[42,36]],light);
  poly([[26,45],[29,40],[33,41],[35,44],[31,49],[34,51],[32,53],[25,51]],mid);
  line([[28,44],[30,42],[33,43],[33,45],[30,48]],light);
  pix(30,52,2,1,edge); pix(33,53,2,1,edge);

  // Braced, slim forelegs, toes and hooked talons.
  poly([[39,36],[42,34],[45,38],[44,46],[46,50],[52,51],[53,54],[44,54],[41,51],[41,44]],ink);
  poly([[41,37],[43,37],[43,43],[42,47],[44,51],[49,52],[50,53],[45,53],[43,51]],mid);
  line([[42,37],[43,42],[42,47],[44,51]],light);
  pix(49,53,2,1,edge); pix(51,53,2,1,edge);

  // Spines slope backward along the stretched neck.
  poly([[37,33],[34,28],[40,30],[39,24],[43,26],[41,19],[45,21],[43,15],[47,17]],ink);
  line([[35,29],[39,30],[39,25],[43,27],[42,20],[45,21]],edge);
  pix(35,35,2,1,light); pix(33,37,2,1,light);

  // Narrow raptor-like muzzle and wedge-shaped horned head; no rounded snout.
  poly([[44,19],[43,14],[40,9],[46,12],[46,7],[49,4],[50,11],[53,12],[55,15],[58,18],[62,19],[64,21],[63,23],[58,24],[54,22],[50,23],[46,21]],ink);
  poly([[46,18],[45,14],[43,11],[47,14],[48,12],[49,8],[50,13],[53,14],[55,17],[58,20],[62,20],[62,22],[58,22],[54,20],[50,21],[47,20]],mid);
  poly([[45,13],[41,9],[44,10],[48,15],[47,16]],light);
  poly([[47,12],[46,7],[49,4],[50,10],[49,13]],edge);
  poly([[46,17],[49,14],[52,14],[54,16],[51,17],[48,18]],light);
  line([[47,16],[49,15],[52,15]],edge);
  line([[49,18],[51,17],[54,17]],ink);
  pix(51,18,2,1,"#ffcf72"); pix(52,18,1,1,"#ffeac0");
  poly([[55,18],[58,20],[61,20],[60,21],[57,21]],light);
  pix(61,20,1,1,ink);
  line([[55,21],[58,22],[62,22]],ink);
  pix(57,23,1,1,edge);
  pix(47,19,1,1,edge);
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
        21 + Math.round(Math.sin(i * 0.35 - t / 140) * Math.max(1, i * 0.08));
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
          y = 20 - Math.round(p * 5) - Math.round(Math.sin(i) * 2);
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
  idleOffsetMs = 0,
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
      drawIncubatorDragon(canvas, elapsed + (intro ? 0 : idleOffsetMs), intro, palette, reduced);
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
