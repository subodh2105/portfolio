/* ============================================================
   SUBODH UMALE â€” PORTFOLIO INTERACTIONS & ANIMATIONS
   Lightweight vanilla JS with IntersectionObserver and
   prefers-reduced-motion support.
   ============================================================ */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
        formStatus.textContent = "Opening your email app with your message ready to sendâ€¦";
      }
      showToast("Opening email clientâ€¦");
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
