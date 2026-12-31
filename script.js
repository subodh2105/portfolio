/* ============================================================
   SUBODH UMALE — PORTFOLIO INTERACTIONS & ANIMATIONS
   Lightweight vanilla JS with IntersectionObserver and
   prefers-reduced-motion support.
   ============================================================ */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 0. Animated 3D Parallax Starfield Canvas ---------------- */
  const starCanvas = document.getElementById("starfield");
  if (starCanvas && starCanvas.getContext) {
    const ctx = starCanvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let shootingStars = [];
    let rafId = null;
    let isPaused = false;
    let lastTime = 0;
    let nextShotDelay = 3200 + Math.random() * 4200;

    // Smooth mouse parallax offset (-1 to 1)
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    const getStarCount = () => {
      const area = window.innerWidth * window.innerHeight;
      if (window.innerWidth < 600) return Math.min(180, Math.max(95, Math.round(area / 4500)));
      if (window.innerWidth < 1024) return Math.min(280, Math.max(160, Math.round(area / 4200)));
      return Math.min(420, Math.max(240, Math.round(area / 4000)));
    };

    const createStar = () => {
      const depth = 0.25 + Math.random() * 1.15; // 3D parallax layer weight
      const baseAlpha = 0.3 + Math.random() * 0.7;
      const tintRoll = Math.random();
      let color = "255, 255, 255";
      if (tintRoll > 0.84) color = "186, 214, 255";      // subtle cool blue
      else if (tintRoll > 0.72) color = "216, 198, 255"; // subtle cosmic purple

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z: depth,
        radius: (0.45 + Math.random() * 1.45) * (0.65 + depth * 0.38),
        vx: (Math.random() - 0.5) * 0.16 * depth,
        vy: (-0.06 - Math.random() * 0.18) * depth,
        alpha: baseAlpha,
        baseAlpha,
        twinkleSpeed: 0.0009 + Math.random() * 0.0022,
        twinklePhase: Math.random() * Math.PI * 2,
        color,
      };
    };

    const spawnShootingStar = () => {
      const startX = Math.random() * width * 0.85;
      const startY = Math.random() * height * 0.45;
      const angle = (Math.PI / 180) * (22 + Math.random() * 20);
      const speed = 7 + Math.random() * 5;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 90 + Math.random() * 90,
        life: 0,
        maxLife: 48 + Math.random() * 26,
      });
    };

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      starCanvas.width = Math.floor(width * dpr);
      starCanvas.height = Math.floor(height * dpr);
      starCanvas.style.width = `${width}px`;
      starCanvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getStarCount();
      stars = Array.from({ length: targetCount }, createStar);
    };

    const drawFrame = (timestamp) => {
      const dt = lastTime ? Math.min(timestamp - lastTime, 50) : 16.67;
      lastTime = timestamp;

      // Pure deep black clear
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);

      // Ease mouse parallax smoothly
      pointer.x += (pointer.targetX - pointer.x) * 0.04;
      pointer.y += (pointer.targetY - pointer.y) * 0.04;

      const scaleFactor = dt / 16.67;

      // Draw & update stars
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!prefersReducedMotion) {
          s.x += s.vx * scaleFactor;
          s.y += s.vy * scaleFactor;

          // Wrap seamlessly across viewport edges
          if (s.x < -10) s.x = width + 10;
          else if (s.x > width + 10) s.x = -10;
          if (s.y < -10) s.y = height + 10;
          else if (s.y > height + 10) s.y = -10;
        }

        const twinkle = prefersReducedMotion
          ? 1
          : 0.58 + 0.42 * Math.sin(timestamp * s.twinkleSpeed + s.twinklePhase);
        const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * twinkle));

        const px = s.x + pointer.x * 26 * s.z;
        const py = s.y + pointer.y * 26 * s.z;

        // Soft glow for brighter/closer stars
        if (s.radius > 1.35) {
          ctx.beginPath();
          ctx.arc(px, py, s.radius * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.color}, ${alpha * 0.16})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
        ctx.fill();
      }

      // Draw & update occasional shooting stars
      if (!prefersReducedMotion) {
        nextShotDelay -= dt;
        if (nextShotDelay <= 0) {
          spawnShootingStar();
          nextShotDelay = 4200 + Math.random() * 5500;
        }

        for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
          const st = shootingStars[i];
          st.x += st.vx * scaleFactor;
          st.y += st.vy * scaleFactor;
          st.life += scaleFactor;

          const progress = st.life / st.maxLife;
          const opacity = Math.sin(progress * Math.PI) * 0.92;
          const mag = Math.hypot(st.vx, st.vy) || 1;
          const tailX = st.x - (st.vx / mag) * st.length;
          const tailY = st.y - (st.vy / mag) * st.length;

          const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
          grad.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
          grad.addColorStop(0.35, `rgba(147, 197, 253, ${opacity * 0.65})`);
          grad.addColorStop(1, "rgba(167, 139, 250, 0)");

          ctx.beginPath();
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(st.x, st.y, 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
          ctx.fill();

          if (st.life >= st.maxLife || st.x > width + 200 || st.y > height + 200) {
            shootingStars.splice(i, 1);
          }
        }
      }

      if (!prefersReducedMotion && !isPaused) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startLoop = () => {
      if (prefersReducedMotion || rafId !== null || isPaused) return;
      lastTime = 0;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeCanvas();
        if (prefersReducedMotion) drawFrame(0);
      }, 150);
    });

    if (!prefersReducedMotion) {
      window.addEventListener(
        "pointermove",
        (event) => {
          pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
          pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 2;
        },
        { passive: true }
      );
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        isPaused = true;
        stopLoop();
      } else {
        isPaused = false;
        startLoop();
      }
    });

    resizeCanvas();
    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      startLoop();
    }
  }

  /* ---------------- 1. Page Loader ---------------- */
  const loader = document.getElementById("page-loader");
  const hideLoader = () => {
    if (!loader) return;
    loader.classList.add("is-hidden");
    window.setTimeout(() => {
      if (loader.parentNode) loader.remove();
    }, 520);
  };

  if (document.readyState === "complete") {
    hideLoader();
  } else {
    window.addEventListener("load", () => {
      window.setTimeout(hideLoader, prefersReducedMotion ? 0 : 220);
    });
    // Fallback safety timer so loader never gets stuck
    window.setTimeout(hideLoader, 1800);
  }

  /* ---------------- 2. Sticky Header & Back to Top ---------------- */
  const header = document.querySelector(".site-header");
  const backToTopBtn = document.getElementById("back-to-top");

  const handleScrollUI = () => {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (backToTopBtn) backToTopBtn.classList.toggle("is-visible", y > 420);
  };

  window.addEventListener("scroll", handleScrollUI, { passive: true });
  handleScrollUI();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  }

  /* ---------------- 3. Mobile Hamburger Menu ---------------- */
  const navToggle = document.getElementById("nav-toggle");
  const navLinks = document.getElementById("nav-links");

  const closeMenu = () => {
    if (!navToggle || !navLinks) return;
    navToggle.setAttribute("aria-expanded", "false");
    navLinks.classList.remove("is-open");
  };

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      navLinks.classList.toggle("is-open", !isOpen);
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!navLinks.classList.contains("is-open")) return;
      if (!navLinks.contains(event.target) && !navToggle.contains(event.target)) {
        closeMenu();
      }
    });
  }

  /* ---------------- 4. Active Section Highlighting ---------------- */
  const sectionNavLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
  if (sectionNavLinks.length > 0 && "IntersectionObserver" in window) {
    const sections = sectionNavLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    const setActiveLink = (id) => {
      sectionNavLinks.forEach((link) => {
        const matches = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", matches);
        if (matches) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const navObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveLink(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  /* ---------------- 5. Typing Role Animation ---------------- */
  const typedEl = document.getElementById("typed-role");
  if (typedEl) {
    const roles = [
      "B.Tech IT Student",
      "Aspiring Software Developer",
      "C & Python Programmer",
      "HTML & CSS Developer",
      "Problem Solver",
    ];

    if (prefersReducedMotion) {
      typedEl.textContent = roles[0];
    } else {
      let roleIndex = 0;
      let charIndex = 0;
      let isDeleting = false;

      const typeLoop = () => {
        const current = roles[roleIndex];
        if (isDeleting) {
          charIndex -= 1;
          typedEl.textContent = current.slice(0, charIndex);
        } else {
          charIndex += 1;
          typedEl.textContent = current.slice(0, charIndex);
        }

        let delay = isDeleting ? 42 : 78;

        if (!isDeleting && charIndex === current.length) {
          delay = 1700;
          isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
          isDeleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          delay = 380;
        }

        window.setTimeout(typeLoop, delay);
      };

      typeLoop();
    }
  }

  /* ---------------- 6. Scroll Reveal & Animated Skill Bars ---------------- */
  const revealItems = document.querySelectorAll(".reveal");
  const skillFills = document.querySelectorAll(".skill-fill");

  const animateSkillFill = (el) => {
    const target = el.getAttribute("data-level") || "0";
    el.style.width = `${target}%`;
  };

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
    skillFills.forEach(animateSkillFill);
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          entry.target.querySelectorAll(".skill-fill").forEach(animateSkillFill);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    revealItems.forEach((el) => revealObserver.observe(el));

    // Safety fallback for skill bars outside .reveal containers
    const barObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateSkillFill(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.25 }
    );
    skillFills.forEach((el) => barObserver.observe(el));
  }

  /* ---------------- 7. Toast Helper & Copy Buttons ---------------- */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  };

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      const value = btn.getAttribute("data-copy");
      if (!value) return;

      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied: ${value}`);
      } catch (_err) {
        // Fallback for non-HTTPS file:// contexts
        const temp = document.createElement("textarea");
        temp.value = value;
        temp.setAttribute("readonly", "");
        temp.style.position = "absolute";
        temp.style.left = "-9999px";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
        showToast(`Copied: ${value}`);
      }
    });
  });

  /* ---------------- 8. Contact Form (mailto composer) ---------------- */
  const contactForm = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");

  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = contactForm.querySelector("#sender-name").value.trim();
      const email = contactForm.querySelector("#sender-email").value.trim();
      const subject = contactForm.querySelector("#sender-subject").value.trim();
      const message = contactForm.querySelector("#sender-message").value.trim();

      if (!name || !email || !message) {
        if (formStatus) formStatus.textContent = "Please fill in your name, email, and message.";
        return;
      }

      const mailSubject = encodeURIComponent(subject || `Portfolio Inquiry from ${name}`);
      const mailBody = encodeURIComponent(
        `Hi Subodh,\n\n${message}\n\nBest regards,\n${name}\n(${email})`
      );
      const mailtoUrl = `mailto:subodhumale500@gmail.com?subject=${mailSubject}&body=${mailBody}`;

      if (formStatus) {
        formStatus.textContent = "Opening your email app with your message ready to send…";
      }
      showToast("Opening email client…");
      window.location.href = mailtoUrl;
    });
  }

  /* ---------------- 9. Print Resume Button ---------------- */
  const printBtn = document.getElementById("print-resume-btn");
  if (printBtn) {
    printBtn.addEventListener("click", () => {
      window.print();
    });
  }

  /* ---------------- 10. Dynamic Year ---------------- */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
