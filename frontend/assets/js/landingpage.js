document.addEventListener("DOMContentLoaded", () => {

  // ===================== NAVBAR SCROLL =====================
  const navbar = document.getElementById("navbar");

  window.addEventListener("scroll", () => {
    if (window.scrollY > 40) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  });

  // ===================== MOBILE MENU =====================
  const menuBtn    = document.getElementById("menuBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      mobileMenu.classList.toggle("open");
      const icon = menuBtn.querySelector("i");
      if (mobileMenu.classList.contains("open")) {
        icon.className = "fa-solid fa-xmark";
      } else {
        icon.className = "fa-solid fa-bars";
      }
    });

    // Close on mobile link click
    mobileMenu.querySelectorAll(".mobile-link, .mobile-cta").forEach(link => {
      link.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        menuBtn.querySelector("i").className = "fa-solid fa-bars";
      });
    });
  }

  // ===================== ACTIVE NAV LINK ON SCROLL =====================
  const sections  = document.querySelectorAll("section[id]");
  const navLinks  = document.querySelectorAll(".nav-link");

  const observerOptions = { rootMargin: "-40% 0px -40% 0px", threshold: 0 };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.remove("active");
          if (link.getAttribute("href") === "#" + entry.target.id) {
            link.classList.add("active");
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach(section => sectionObserver.observe(section));

  // ===================== SCROLL REVEAL =====================
  const revealEls = document.querySelectorAll(".reveal");
  const cardEls   = document.querySelectorAll(".reveal-card");

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealEls.forEach(el => revealObserver.observe(el));

  // Stagger card reveals
  const cardObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add("visible");
        }, i * 120);
        cardObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  cardEls.forEach(el => cardObserver.observe(el));

  // ===================== SMOOTH SCROLL FOR ANCHOR LINKS =====================
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener("click", (e) => {
      const target = document.querySelector(anchor.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // ===================== FLIP CARD CLICK =====================
  const flipCard = document.querySelector(".ui-flip-card");
  if (flipCard) {
    flipCard.addEventListener("click", () => {
      const inner = flipCard.querySelector(".ui-flip-inner");
      if (inner) {
        inner.style.animation = "none";
        inner.style.transform = inner.style.transform === "rotateY(180deg)"
          ? "rotateY(0deg)"
          : "rotateY(180deg)";
      }
    });
  }

  // ===================== CAROUSEL PAUSE/RESUME =====================
  const brandCarousel = document.querySelector('.brand-carousel');
  const carouselTrack = document.querySelector('.carousel-track');
  if (brandCarousel && carouselTrack) {
    // Create a seamless, gap-free infinite loop by duplicating the original
    // set of items until the track is wide enough, then animate by the
    // pixel width of one original set. Wait for images to load for accurate widths.
    const initCarousel = () => {
      if (carouselTrack.dataset.initialized) return;

      const originalItems = Array.from(carouselTrack.children);
      if (!originalItems.length) return;

      const style = getComputedStyle(carouselTrack);
      const gap = parseFloat(style.gap) || 0;

      // Compute width of one original set (sum of item widths + gaps between)
      const originalWidth = originalItems.reduce((sum, el) => sum + el.offsetWidth, 0) + gap * (originalItems.length - 1);

      // Duplicate the original set repeatedly until the track is at least twice the viewport width
      // (this ensures there's no empty space during the animation)
      const minWidth = window.innerWidth * 2;
      let attempts = 0;
      while (carouselTrack.scrollWidth < minWidth && attempts < 10) {
        originalItems.forEach(item => carouselTrack.appendChild(item.cloneNode(true)));
        attempts++;
      }

      // Create a unique keyframe rule that moves by exactly one original set's width
      const distance = originalWidth;
      const speedPxPerSec = 60; // adjust this value to change scroll speed (px per second)
      const duration = Math.max(8, Math.round(distance / speedPxPerSec));

      // Remove any inline animation first
      carouselTrack.style.animation = 'none';

      // Insert dynamic keyframes into a style element so we can use pixel values
      const styleId = 'carousel-scroll-js';
      let dynStyle = document.getElementById(styleId);
      if (dynStyle) dynStyle.remove();
      dynStyle = document.createElement('style');
      dynStyle.id = styleId;
      dynStyle.innerHTML = `@keyframes carousel-scroll-js { 0% { transform: translateX(0); } 100% { transform: translateX(-${distance}px); } }`;
      document.head.appendChild(dynStyle);

      // Apply the animation inline to override existing CSS
      carouselTrack.style.animation = `carousel-scroll-js ${duration}s linear infinite`;
      carouselTrack.dataset.initialized = 'true';
    };

    // Ensure images are loaded before measuring widths
    const imgs = carouselTrack.querySelectorAll('img');
    if (imgs.length === 0) {
      initCarousel();
    } else {
      let loaded = 0;
      imgs.forEach(img => {
        if (img.complete) {
          loaded++;
        } else {
          img.addEventListener('load', () => {
            loaded++;
            if (loaded === imgs.length) initCarousel();
          }, { once: true });
          img.addEventListener('error', () => {
            loaded++;
            if (loaded === imgs.length) initCarousel();
          }, { once: true });
        }
      });
      if (loaded === imgs.length) initCarousel();
    }

    // Pause on touch start for mobile
    brandCarousel.addEventListener('touchstart', () => {
      carouselTrack.style.animationPlayState = 'paused';
    }, { passive: true });

    // Resume on touch end
    brandCarousel.addEventListener('touchend', () => {
      carouselTrack.style.animationPlayState = 'running';
    });
  }

});