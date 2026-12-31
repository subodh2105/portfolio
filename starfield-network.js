/* ============================================================
   STAR-NETWORK BACKGROUND MODULE (HTML5 Canvas)
   Programmatic pure-black & dark-navy futuristic digital universe
   with independent moving stars, twinkling glows, dynamic blue
   constellation lines, cursor interaction, 3D parallax, and
   occasional shooting stars. No static images or CSS animations.
   ============================================================ */

(function (global) {
  "use strict";

  function initStarNetwork(canvasId) {
    const canvas = document.getElementById(canvasId || "starfield");
    if (!canvas || !canvas.getContext) return null;

    const ctx = canvas.getContext("2d", { alpha: false });
    const prefersReducedMotion =
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let isPaused = false;
    let isDestroyed = false;
    let lastTime = 0;
    let resizeTimer = null;

    let deepStars = [];
    let nodes = [];
    let shootingStars = [];
    let nextShotDelay = 2800 + Math.random() * 4200;

    // Cursor state for both gentle parallax and local node interaction
    const pointer = {
      active: false,
      x: 0,
      y: 0,
      normX: 0,
      normY: 0,
      targetNormX: 0,
      targetNormY: 0,
    };

    const configForViewport = () => {
      const w = global.innerWidth;
      const area = w * global.innerHeight;
      if (w < 600) {
        return {
          deepCount: Math.min(130, Math.max(80, Math.round(area / 4500))),
          nodeCount: 42,
          linkDist: 108,
          mouseRadius: 110,
        };
      }
      if (w < 1024) {
        return {
          deepCount: Math.min(220, Math.max(130, Math.round(area / 4200))),
          nodeCount: 68,
          linkDist: 132,
          mouseRadius: 135,
        };
      }
      return {
        deepCount: Math.min(340, Math.max(200, Math.round(area / 3800))),
        nodeCount: 98,
        linkDist: 155,
        mouseRadius: 165,
      };
    };

    let cfg = configForViewport();

    const createDeepStar = () => {
      const depth = 0.2 + Math.random() * 0.65;
      const blueTint = Math.random() > 0.45;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z: depth,
        vx: (Math.random() - 0.5) * 0.1 * depth,
        vy: (Math.random() - 0.5) * 0.1 * depth,
        radius: 0.4 + Math.random() * 1.15,
        baseAlpha: 0.22 + Math.random() * 0.68,
        twinkleSpeed: 0.0007 + Math.random() * 0.002,
        twinklePhase: Math.random() * Math.PI * 2,
        color: blueTint ? "190, 222, 255" : "255, 255, 255",
      };
    };

    const createNode = () => {
      const z = 0.45 + Math.random() * 0.85;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.14 + Math.random() * 0.34) * z;
      const important = Math.random() > 0.78;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: important ? 1.9 + Math.random() * 1.25 : 0.95 + Math.random() * 1.15,
        baseAlpha: important ? 0.88 : 0.48 + Math.random() * 0.42,
        important,
        twinkleSpeed: important
          ? 0.002 + Math.random() * 0.0022
          : 0.001 + Math.random() * 0.0016,
        twinklePhase: Math.random() * Math.PI * 2,
        color: important ? "224, 242, 255" : Math.random() > 0.3 ? "96, 165, 250" : "56, 189, 248",
      };
    };

    const spawnShootingStar = () => {
      const startX = Math.random() * width * 0.82;
      const startY = Math.random() * height * 0.42;
      const angle = (Math.PI / 180) * (20 + Math.random() * 24);
      const speed = 7.5 + Math.random() * 5.5;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 95 + Math.random() * 95,
        life: 0,
        maxLife: 46 + Math.random() * 28,
      });
    };

    const paintBackdrop = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      // Extremely subtle dark-navy cosmic depth gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.52,
        height * 0.38,
        Math.min(width, height) * 0.05,
        width * 0.52,
        height * 0.45,
        Math.max(width, height) * 0.82
      );
      bgGrad.addColorStop(0, "rgba(7, 20, 48, 0.52)");
      bgGrad.addColorStop(0.55, "rgba(3, 9, 24, 0.32)");
      bgGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    };

    const drawGlowDot = (x, y, radius, rgb, alpha, glowScale) => {
      const outer = radius * glowScale;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, outer);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(0.28, `rgba(96, 165, 250, ${alpha * 0.42})`);
      grad.addColorStop(1, "rgba(30, 64, 175, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, outer, 0, Math.PI * 2);
      ctx.fill();
    };

    const resize = () => {
      dpr = Math.min(global.devicePixelRatio || 1, 2);
      width = Math.max(1, global.innerWidth);
      height = Math.max(1, global.innerHeight);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cfg = configForViewport();
      deepStars = Array.from({ length: cfg.deepCount }, createDeepStar);
      nodes = Array.from({ length: cfg.nodeCount }, createNode);
    };

    const renderFrame = (timestamp) => {
      if (isDestroyed) return;
      const dt = lastTime ? Math.min(timestamp - lastTime, 50) : 16.67;
      lastTime = timestamp;
      const step = dt / 16.67;

      // Ease parallax smoothly
      pointer.normX += (pointer.targetNormX - pointer.normX) * 0.04;
      pointer.normY += (pointer.targetNormY - pointer.normY) * 0.04;

      paintBackdrop();

      // 1. Distant twinkling stars
      for (let i = 0; i < deepStars.length; i += 1) {
        const s = deepStars[i];
        if (!prefersReducedMotion) {
          s.x += s.vx * step;
          s.y += s.vy * step;
          if (s.x < -8) s.x = width + 8;
          else if (s.x > width + 8) s.x = -8;
          if (s.y < -8) s.y = height + 8;
          else if (s.y > height + 8) s.y = -8;
        }

        const twinkle = prefersReducedMotion
          ? 1
          : 0.52 + 0.48 * Math.sin(timestamp * s.twinkleSpeed + s.twinklePhase);
        const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * twinkle));

        const sx = s.x + pointer.normX * 14 * s.z;
        const sy = s.y + pointer.normY * 14 * s.z;

        ctx.beginPath();
        ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
        ctx.fill();
      }

      // 2. Move constellation nodes & apply gentle cursor interaction
      const rendered = new Array(nodes.length);
      const mouseRadSq = cfg.mouseRadius * cfg.mouseRadius;

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (!prefersReducedMotion) {
          n.x += n.vx * step;
          n.y += n.vy * step;

          // Gentle wrap around boundaries (continuous, never suddenly resets)
          if (n.x < -24) n.x = width + 24;
          else if (n.x > width + 24) n.x = -24;
          if (n.y < -24) n.y = height + 24;
          else if (n.y > height + 24) n.y = -24;
        }

        let rx = n.x + pointer.normX * 24 * n.z;
        let ry = n.y + pointer.normY * 24 * n.z;

        // Subtle repulsion when cursor passes close
        if (!prefersReducedMotion && pointer.active) {
          const dx = rx - pointer.x;
          const dy = ry - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.01 && distSq < mouseRadSq) {
            const dist = Math.sqrt(distSq);
            const push = (1 - dist / cfg.mouseRadius) * 18 * n.z;
            rx += (dx / dist) * push;
            ry += (dy / dist) * push;
          }
        }

        rendered[i] = { x: rx, y: ry };
      }

      // 3. Dynamic thin blue connecting lines between nearby stars
      const maxDist = cfg.linkDist;
      const maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 0.85;

      for (let i = 0; i < nodes.length; i += 1) {
        const a = rendered[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = rendered[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > maxDistSq) continue;

          const ratio = 1 - Math.sqrt(distSq) / maxDist;
          const lineAlpha = ratio * ratio * 0.48;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(96, 165, 250, ${lineAlpha})`;
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Subtle interactive links from cursor to nearby nodes
      if (!prefersReducedMotion && pointer.active) {
        ctx.lineWidth = 0.9;
        for (let i = 0; i < nodes.length; i += 1) {
          const p = rendered[i];
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > mouseRadSq) continue;
          const ratio = 1 - Math.sqrt(distSq) / cfg.mouseRadius;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(147, 197, 253, ${ratio * 0.36})`;
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }

      // 4. Draw glowing blue & white constellation points
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const p = rendered[i];
        const pulse = prefersReducedMotion
          ? 1
          : 0.56 + 0.44 * Math.sin(timestamp * n.twinkleSpeed + n.twinklePhase);
        const alpha = Math.max(0.16, Math.min(1, n.baseAlpha * pulse));

        if (n.important) {
          drawGlowDot(p.x, p.y, n.radius, n.color, alpha, 5.2);
        } else {
          drawGlowDot(p.x, p.y, n.radius, n.color, alpha, 3.6);
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${n.color}, ${alpha})`;
        ctx.fill();
      }

      // 5. Occasional shooting stars with smooth glowing trails
      if (!prefersReducedMotion) {
        nextShotDelay -= dt;
        if (nextShotDelay <= 0) {
          spawnShootingStar();
          nextShotDelay = 3800 + Math.random() * 5200;
        }

        for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
          const st = shootingStars[i];
          st.x += st.vx * step;
          st.y += st.vy * step;
          st.life += step;

          const progress = st.life / st.maxLife;
          if (progress >= 1 || st.x > width + 220 || st.y > height + 220) {
            shootingStars.splice(i, 1);
            continue;
          }

          const opacity = Math.sin(progress * Math.PI) * 0.92;
          const mag = Math.hypot(st.vx, st.vy) || 1;
          const tailX = st.x - (st.vx / mag) * st.length;
          const tailY = st.y - (st.vy / mag) * st.length;

          const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
          grad.addColorStop(0.32, `rgba(96, 165, 250, ${opacity * 0.7})`);
          grad.addColorStop(1, "rgba(30, 64, 175, 0)");

          ctx.beginPath();
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(st.x, st.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
          ctx.fill();
        }
      }

      if (!prefersReducedMotion && !isPaused) {
        rafId = global.requestAnimationFrame(renderFrame);
      }
    };

    const start = () => {
      if (isDestroyed || prefersReducedMotion || rafId !== null || isPaused) return;
      lastTime = 0;
      rafId = global.requestAnimationFrame(renderFrame);
    };

    const stop = () => {
      if (rafId !== null) {
        global.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onResize = () => {
      global.clearTimeout(resizeTimer);
      resizeTimer = global.setTimeout(() => {
        if (isDestroyed) return;
        resize();
        if (prefersReducedMotion) renderFrame(0);
      }, 140);
    };

    const onPointerMove = (event) => {
      pointer.active = true;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.targetNormX = (event.clientX / width - 0.5) * 2;
      pointer.targetNormY = (event.clientY / height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.targetNormX = 0;
      pointer.targetNormY = 0;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        isPaused = true;
        stop();
      } else {
        isPaused = false;
        start();
      }
    };

    global.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (!prefersReducedMotion) {
      global.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("pointerleave", onPointerLeave);
    }

    resize();
    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      start();
    }

    return {
      destroy() {
        isDestroyed = true;
        stop();
        global.clearTimeout(resizeTimer);
        global.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        global.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("pointerleave", onPointerLeave);
      },
    };
  }

  global.StarNetworkBackground = { init: initStarNetwork };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => initStarNetwork("starfield"));
  } else {
    initStarNetwork("starfield");
  }
})(window);
