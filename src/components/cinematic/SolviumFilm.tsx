import { useEffect, useRef } from "react";

type FilmProps = {
  progress: number;
  paused?: boolean;
};

type Point = {
  x: number;
  y: number;
};

type Particle = {
  angle: number;
  radius: number;
  speed: number;
  size: number;
  phase: number;
  u: number;
  v: number;
};

const TAU = Math.PI * 2;

const palette = [
  "#71efd2",
  "#82adff",
  "#c5a3ff",
  "#65e8c3",
  "#82c7ff",
];

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function mix(a: number, b: number, amount: number) {
  return a + (b - a) * amount;
}

function smooth(value: number) {
  const x = clamp(value);

  return x * x * (3 - 2 * x);
}

function randomGenerator(seed: number) {
  let state = seed >>> 0;

  return () => {
    state =
      (Math.imul(state, 1664525) + 1013904223) >>>
      0;

    return state / 4294967296;
  };
}

function makeParticles(count: number) {
  const random = randomGenerator(18427);

  return Array.from(
    { length: count },
    (): Particle => ({
      angle: random() * TAU,
      radius: 0.25 + random() * 0.75,
      speed: 0.2 + random() * 0.8,
      size: 0.45 + random() * 1.3,
      phase: random() * TAU,
      u: random(),
      v: random(),
    })
  );
}

function rounded(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(
    radius,
    width / 2,
    height / 2
  );

  context.beginPath();

  context.moveTo(x + r, y);

  context.arcTo(
    x + width,
    y,
    x + width,
    y + height,
    r
  );

  context.arcTo(
    x + width,
    y + height,
    x,
    y + height,
    r
  );

  context.arcTo(
    x,
    y + height,
    x,
    y,
    r
  );

  context.arcTo(
    x,
    y,
    x + width,
    y,
    r
  );

  context.closePath();
}

function particleTarget(
  particle: Particle,
  scene: number,
  time: number
): Point {
  const angle =
    particle.angle +
    time * particle.speed * 0.15;

  if (scene === 0) {
    const ring =
      105 +
      particle.radius * 90 +
      Math.sin(particle.phase + time) * 7;

    const x = Math.cos(angle) * ring;
    const y = Math.sin(angle) * ring * 0.46;

    const rotation =
      Math.floor(particle.u * 3) *
        (Math.PI / 3) +
      0.3;

    return {
      x:
        x * Math.cos(rotation) -
        y * Math.sin(rotation),

      y:
        x * Math.sin(rotation) +
        y * Math.cos(rotation),
    };
  }

  if (scene === 1) {
    const layer = Math.floor(particle.u * 3);

    return {
      x:
        (particle.v - 0.5) * 192 +
        (layer - 1) * 38,

      y:
        (particle.radius - 0.62) * 330 +
        (layer - 1) * 21,
    };
  }

  if (scene === 2) {
    return {
      x: (particle.u - 0.5) * 330,

      y:
        (particle.v - 0.5) * 200 +
        Math.sin(particle.u * 12 + time) * 5,
    };
  }

  if (scene === 3) {
    return {
      x: (particle.u - 0.5) * 205,

      y: (particle.v - 0.5) * 290,
    };
  }

  const ring =
    108 +
    Math.sin(particle.phase * 3) * 25 +
    particle.radius * 53;

  return {
    x: Math.cos(angle) * ring,
    y: Math.sin(angle) * ring,
  };
}

function drawAtom(
  ctx: CanvasRenderingContext2D,
  time: number,
  opacity: number,
  expansion: number
) {
  if (opacity <= 0.001) {
    return;
  }

  ctx.save();

  ctx.globalAlpha = opacity;

  const scale = 1 + expansion * 0.25;

  ctx.scale(scale, scale);

  for (let i = 0; i < 3; i++) {
    ctx.save();

    const rotation =
      i * (Math.PI / 3) +
      time * 0.055;

    ctx.rotate(rotation);

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      175,
      69,
      0,
      0,
      TAU
    );

    ctx.strokeStyle =
      i === 0
        ? "rgba(104,239,204,0.48)"
        : "rgba(117,169,255,0.33)";

    ctx.lineWidth = 1;

    ctx.stroke();

    const angle =
      time * (0.48 + i * 0.13) +
      i * 2.2;

    const x = Math.cos(angle) * 175;
    const y = Math.sin(angle) * 69;

    ctx.beginPath();
    ctx.arc(x, y, 4, 0, TAU);

    ctx.shadowBlur = 16;
    ctx.shadowColor = "#67efd1";

    ctx.fillStyle = "#c1fff0";
    ctx.fill();

    ctx.restore();
  }

  ctx.save();

  const glow = ctx.createRadialGradient(
    0,
    0,
    8,
    0,
    0,
    100
  );

  glow.addColorStop(
    0,
    "rgba(100,237,205,0.25)"
  );

  glow.addColorStop(
    1,
    "rgba(100,237,205,0)"
  );

  ctx.fillStyle = glow;

  ctx.beginPath();
  ctx.arc(0, 0, 100, 0, TAU);
  ctx.fill();

  ctx.restore();

  rounded(ctx, -48, -48, 96, 96, 26);

  const gradient = ctx.createLinearGradient(
    -48,
    -48,
    48,
    48
  );

  gradient.addColorStop(0, "#24463f");
  gradient.addColorStop(1, "#0d1726");

  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.strokeStyle = "rgba(125,255,220,0.7)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#94ffe3";
  ctx.font = "600 45px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText("Sv", 0, 2);

  ctx.restore();
}

function drawDocuments(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  progress: number
) {
  if (opacity <= 0.001) {
    return;
  }

  ctx.save();

  ctx.globalAlpha = opacity;

  for (let i = -1; i <= 1; i++) {
    ctx.save();

    const spread = 28 + progress * 46;

    ctx.translate(
      i * spread,
      i * 11
    );

    ctx.rotate(i * (0.08 + progress * 0.18));

    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;

    rounded(
      ctx,
      -88,
      -115,
      176,
      230,
      12
    );

    const paper = ctx.createLinearGradient(
      -88,
      -115,
      88,
      115
    );

    paper.addColorStop(0, "#203c60");
    paper.addColorStop(1, "#101d30");

    ctx.fillStyle = paper;
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.strokeStyle =
      "rgba(134,187,255,0.55)";

    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#9cc8ff";
    ctx.font = "600 12px sans-serif";

    ctx.fillText(
      "DOCUMENT 0" + (i + 2),
      -66,
      -81
    );

    for (let j = 0; j < 11; j++) {
      const width =
        j % 4 === 3
          ? 76
          : 129 - (j % 3) * 10;

      rounded(
        ctx,
        -66,
        -60 + j * 13,
        width,
        4,
        2
      );

      ctx.fillStyle =
        j % 4 === 0
          ? "rgba(152,196,255,0.66)"
          : "rgba(140,176,225,0.26)";

      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
}

function drawImage(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  progress: number,
  time: number
) {
  if (opacity <= 0.001) {
    return;
  }

  ctx.save();

  ctx.globalAlpha = opacity;

  const width = 320;
  const height = 212;

  const x = -width / 2;
  const y = -height / 2;

  ctx.save();

  rounded(ctx, x, y, width, height, 16);

  ctx.clip();

  const sky = ctx.createLinearGradient(
    0,
    y,
    0,
    y + height
  );

  sky.addColorStop(0, "#34285c");
  sky.addColorStop(0.6, "#7761ad");
  sky.addColorStop(1, "#eb9b80");

  ctx.fillStyle = sky;

  ctx.fillRect(x, y, width, height);

  const sunX = 62;
  const sunY = -39;

  ctx.beginPath();
  ctx.arc(sunX, sunY, 24, 0, TAU);

  ctx.fillStyle = "#ffdca4";
  ctx.fill();

  for (let layer = 0; layer < 4; layer++) {
    ctx.beginPath();

    ctx.moveTo(x, 120);

    for (
      let position = -165;
      position <= 170;
      position += 3
    ) {
      const mountain =
        Math.abs(
          Math.sin(
            position * 0.017 +
              layer * 1.3 +
              progress * 0.35
          )
        ) * 39;

      const detail =
        Math.sin(position * 0.058 + layer) *
        8;

      ctx.lineTo(
        position,
        16 + layer * 26 - mountain + detail
      );
    }

    ctx.lineTo(165, 120);
    ctx.closePath();

    ctx.fillStyle =
      [
        "#695789",
        "#473c6d",
        "#2a3459",
        "#142638",
      ][layer] ?? "#142638";

    ctx.fill();
  }

  const scanX =
    -145 +
    (0.5 + Math.sin(time * 0.7) * 0.5) *
      290;

  ctx.fillStyle = "rgba(144,255,234,0.07)";

  ctx.fillRect(
    -160,
    -106,
    scanX + 160,
    212
  );

  ctx.fillStyle = "rgba(190,255,246,0.8)";

  ctx.fillRect(scanX, -106, 1, 212);

  ctx.restore();

  rounded(ctx, x, y, width, height, 16);

  ctx.strokeStyle = "rgba(216,195,255,0.7)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const crop = 12 + progress * 23;

  const left = x + crop;
  const top = y + crop;
  const right = -x - crop;
  const bottom = -y - crop;

  ctx.strokeStyle = "#e8dcff";
  ctx.lineWidth = 2;

  const corners = [
    { x: left, y: top, dx: 1, dy: 1 },
    { x: right, y: top, dx: -1, dy: 1 },
    { x: left, y: bottom, dx: 1, dy: -1 },
    { x: right, y: bottom, dx: -1, dy: -1 },
  ];

  for (const corner of corners) {
    ctx.beginPath();

    ctx.moveTo(
      corner.x + 17 * corner.dx,
      corner.y
    );

    ctx.lineTo(corner.x, corner.y);

    ctx.lineTo(
      corner.x,
      corner.y + 17 * corner.dy
    );

    ctx.stroke();
  }

  ctx.restore();
}

function drawCareer(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  time: number
) {
  if (opacity <= 0.001) {
    return;
  }

  ctx.save();

  ctx.globalAlpha = opacity;

  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 30;

  rounded(ctx, -108, -145, 216, 290, 10);

  ctx.fillStyle = "#e9eff2";
  ctx.fill();

  ctx.shadowBlur = 0;

  ctx.fillStyle = "#172b3a";
  ctx.font = "700 20px sans-serif";

  ctx.fillText("YOUR NAME", -85, -110);

  ctx.fillStyle = "#516776";
  ctx.font = "10px sans-serif";

  ctx.fillText(
    "Professional profile",
    -85,
    -93
  );

  const headings = [
    "PROFILE",
    "EXPERIENCE",
    "EDUCATION",
    "SKILLS",
  ];

  headings.forEach((heading, index) => {
    const y = -62 + index * 47;

    ctx.fillStyle = "#17695e";

    ctx.font = "700 10px sans-serif";

    ctx.fillText(heading, -85, y);

    for (let j = 0; j < 3; j++) {
      rounded(
        ctx,
        -85,
        y + 8 + j * 7,
        j === 2 ? 95 : 166 - j * 12,
        3,
        1.5
      );

      ctx.fillStyle = "#b1c2cb";
      ctx.fill();
    }
  });

  const scan =
    -128 +
    (Math.sin(time * 0.9) * 0.5 + 0.5) *
      256;

  const gradient = ctx.createLinearGradient(
    0,
    scan - 34,
    0,
    scan
  );

  gradient.addColorStop(
    0,
    "rgba(30,205,165,0)"
  );

  gradient.addColorStop(
    1,
    "rgba(30,205,165,0.25)"
  );

  ctx.fillStyle = gradient;

  ctx.fillRect(
    -105,
    Math.max(-144, scan - 34),
    210,
    Math.min(34, scan + 144)
  );

  ctx.fillStyle = "#1dc49f";

  ctx.fillRect(-115, scan, 230, 2);

  ctx.restore();
}

function drawFinal(
  ctx: CanvasRenderingContext2D,
  opacity: number,
  time: number
) {
  if (opacity <= 0.001) {
    return;
  }

  ctx.save();

  ctx.globalAlpha = opacity;

  for (let i = 0; i < 5; i++) {
    ctx.save();

    ctx.rotate(
      time * 0.1 * (i % 2 === 0 ? 1 : -1)
    );

    ctx.beginPath();

    ctx.setLineDash([4 + i, 7 + i]);

    ctx.arc(
      0,
      0,
      76 + i * 23,
      0,
      TAU
    );

    ctx.strokeStyle =
      "rgba(127,194,255," +
      (0.5 - i * 0.065) +
      ")";

    ctx.lineWidth = 1;

    ctx.stroke();

    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#b8edff";
  ctx.font = "600 79px sans-serif";

  ctx.fillText("Sv", 0, 3);

  ctx.restore();
}

export default function SolviumFilm({
  progress,
  paused = false,
}: FilmProps) {
  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const progressRef = useRef(progress);

  const pausedRef = useRef(paused);

  const redraw = useRef<
    (() => void) | null
  >(null);

  useEffect(() => {
    progressRef.current = clamp(progress);

    redraw.current?.();
  }, [progress]);

  useEffect(() => {
    pausedRef.current = paused;

    redraw.current?.();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      return;
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const particles = makeParticles(330);

    let width = 0;
    let height = 0;
    let ratio = 1;

    let visible = true;
    let disposed = false;

    let animationFrame = 0;
    let previousTime = 0;
    let elapsed = 0;

    function paint() {
      if (
        !ctx ||
        width === 0 ||
        height === 0
      ) {
        return;
      }

      ctx.setTransform(
        ratio,
        0,
        0,
        ratio,
        0,
        0
      );

      ctx.clearRect(0, 0, width, height);

      ctx.save();

      ctx.translate(width / 2, height / 2);

      const scale = Math.min(
        width / 440,
        height / 440
      );

      ctx.scale(scale, scale);

      const progress = clamp(
        progressRef.current
      );

      const timeline = progress * 4;

      const scene = Math.min(
        4,
        Math.floor(timeline)
      );

      const next = Math.min(4, scene + 1);

      const amount = smooth(timeline - scene);

      const time = reduced.matches
        ? 0
        : elapsed;

      const color =
        palette[scene] ?? "#71efd2";

      const background =
        ctx.createRadialGradient(
          0,
          0,
          5,
          0,
          0,
          215
        );

      background.addColorStop(
        0,
        color + "16"
      );

      background.addColorStop(
        1,
        color + "00"
      );

      ctx.fillStyle = background;

      ctx.fillRect(-220, -220, 440, 440);

      const count =
        width < 500 ? 175 : particles.length;

      for (let i = 0; i < count; i++) {
        const particle = particles[i];

        if (!particle) {
          continue;
        }

        const a = particleTarget(
          particle,
          scene,
          time
        );

        const b = particleTarget(
          particle,
          next,
          time
        );

        const x = mix(a.x, b.x, amount);

        const y = mix(a.y, b.y, amount);

        const alpha =
          0.24 +
          (Math.sin(
            particle.phase + time * 0.8
          ) *
            0.5 +
            0.5) *
            0.43;

        ctx.globalAlpha = alpha;

        ctx.fillStyle =
          i % 5 === 0 ? "#d0eaff" : color;

        ctx.beginPath();

        ctx.arc(
          x,
          y,
          particle.size,
          0,
          TAU
        );

        ctx.fill();
      }

      ctx.globalAlpha = 1;

      function opacity(index: number) {
        return smooth(
          1 - Math.abs(timeline - index)
        );
      }

      drawAtom(
        ctx,
        time,
        opacity(0),
        clamp(timeline)
      );

      drawDocuments(
        ctx,
        opacity(1),
        clamp(timeline - 0.5)
      );

      drawImage(
        ctx,
        opacity(2),
        clamp(timeline - 1.5),
        time
      );

      drawCareer(
        ctx,
        opacity(3),
        time
      );

      drawFinal(
        ctx,
        opacity(4),
        time
      );

      ctx.restore();
    }

    function animate(now: number) {
      animationFrame = 0;

      if (
        disposed ||
        !visible ||
        document.hidden
      ) {
        return;
      }

      const stopped =
        pausedRef.current || reduced.matches;

      const delta = previousTime
        ? Math.min(now - previousTime, 60)
        : 0;

      previousTime = now;

      if (!stopped) {
        elapsed += delta / 1000;
      }

      paint();

      if (!stopped) {
        animationFrame =
          requestAnimationFrame(animate);
      }
    }

    function requestPaint() {
      if (
        disposed ||
        animationFrame ||
        !visible ||
        document.hidden
      ) {
        return;
      }

      animationFrame =
        requestAnimationFrame(animate);
    }

    function resize() {
      if (!canvas) {
        return;
      }

      const rect =
        canvas.getBoundingClientRect();

      width = Math.max(
        1,
        Math.round(rect.width)
      );

      height = Math.max(
        1,
        Math.round(rect.height)
      );

      ratio = Math.min(
        window.devicePixelRatio || 1,
        1.5
      );

      canvas.width = Math.round(width * ratio);

      canvas.height = Math.round(height * ratio);

      requestPaint();
    }

    function visibilityChanged() {
      previousTime = 0;

      if (document.hidden) {
        cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        requestPaint();
      }
    }

    const intersection =
      new IntersectionObserver(
        ([entry]) => {
          visible =
            entry?.isIntersecting ?? false;

          if (!visible) {
            cancelAnimationFrame(animationFrame);
            animationFrame = 0;
          } else {
            previousTime = 0;
            requestPaint();
          }
        },
        {
          threshold: 0.01,
        }
      );

    const observer = new ResizeObserver(resize);

    observer.observe(canvas);
    intersection.observe(canvas);

    document.addEventListener(
      "visibilitychange",
      visibilityChanged
    );

    reduced.addEventListener(
      "change",
      requestPaint
    );

    redraw.current = requestPaint;

    resize();

    return () => {
      disposed = true;

      cancelAnimationFrame(animationFrame);

      observer.disconnect();
      intersection.disconnect();

      document.removeEventListener(
        "visibilitychange",
        visibilityChanged
      );

      reduced.removeEventListener(
        "change",
        requestPaint
      );

      redraw.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="film-canvas"
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
      }}
    />
  );
}