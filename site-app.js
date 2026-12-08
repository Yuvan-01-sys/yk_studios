document.querySelectorAll("link[data-deferred-stylesheet]").forEach((stylesheet) => {
  const enableStylesheet = () => {
    stylesheet.media = "all";
  };

  if (stylesheet.sheet?.cssRules.length) {
    enableStylesheet();
  } else {
    stylesheet.addEventListener("load", enableStylesheet, { once: true });
  }
});

document.querySelectorAll(".deck").forEach((deck) => {
  const slides = [...deck.querySelectorAll(".slide")];
  const counter = deck.querySelector(".ct");
  const viewer = deck.querySelector(".viewer");
  const previous = deck.querySelector(".prev");
  const next = deck.querySelector(".next");

  if (!slides.length || !counter || !viewer || !previous || !next) return;

  let activeIndex = slides.findIndex((slide) => slide.classList.contains("on"));
  if (activeIndex < 0) activeIndex = 0;

  const showSlide = (nextIndex) => {
    slides[activeIndex].classList.remove("on");
    activeIndex = (nextIndex + slides.length) % slides.length;
    slides[activeIndex].classList.add("on");
    counter.textContent = `${activeIndex + 1} / ${slides.length}`;
  };

  previous.addEventListener("click", () => showSlide(activeIndex - 1));
  next.addEventListener("click", () => showSlide(activeIndex + 1));
  viewer.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(activeIndex + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(activeIndex - 1);
    }
  });
});

const buildInquiryWhatsAppUrl = (message) => `https://wa.me/918878672999?text=${encodeURIComponent(message)}`;
window.buildInquiryWhatsAppUrl = buildInquiryWhatsAppUrl;

const serviceSelect = document.getElementById("service");
document.querySelectorAll("[data-service]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!serviceSelect) return;
    serviceSelect.value = button.dataset.service;
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => document.getElementById("name")?.focus({ preventScroll: true }), 500);
  });
});

const form = document.getElementById("f");
if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const service = serviceSelect.value;
    const preferredTime = document.getElementById("when").value.trim();
    const message = `Hi Yuvan, I’d like to book: ${service}.\nName: ${name}\nPhone: ${phone}\nPreferred time: ${preferredTime}`;

    document.getElementById("okmsg").textContent = `Thanks, ${name}. Your request is ready. Send it on WhatsApp to confirm your preferred slot.`;
    document.getElementById("okwa").href = buildInquiryWhatsAppUrl(message);
    document.getElementById("ok").classList.add("show");
    document.getElementById("ok").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

const processTimeline = document.querySelector(".process-stages");
if (processTimeline) {
  const processDescriptions = [...processTimeline.querySelectorAll("[data-presentation]")];
  const processSummary = document.querySelector("[data-process-summary]");
  const serviceSummaries = {
    presentation: "A clear story, thoughtful slide structure and a polished deck designed around your message.",
    video: "A considered edit with purposeful pacing, polished sound and a clear story across every frame.",
  };

  document.querySelectorAll("[data-process-service]").forEach((button) => {
    button.addEventListener("click", () => {
      const selectedService = button.dataset.processService;
      document.querySelectorAll("[data-process-service]").forEach((option) => {
        const isSelected = option === button;
        option.classList.toggle("is-selected", isSelected);
        option.setAttribute("aria-pressed", String(isSelected));
      });
      processDescriptions.forEach((description) => {
        description.textContent = description.dataset[selectedService];
      });
      processSummary.textContent = serviceSummaries[selectedService];
    });
  });

  if ("IntersectionObserver" in window) {
    const stages = [...processTimeline.querySelectorAll("[data-process-stage]")];
    processTimeline.dataset.revealReady = "true";
    const stageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-visible");
      });
    }, { rootMargin: "-15% 0px -25% 0px", threshold: [0.15, 0.5, 0.85] });

    stages.forEach((stage) => stageObserver.observe(stage));

    let progressFrame = 0;
    const updateProgress = () => {
      progressFrame = 0;
      const timelineBounds = processTimeline.getBoundingClientRect();
      const timelineProgress = Math.min(1, Math.max(0,
        (window.innerHeight - timelineBounds.top) / (window.innerHeight + timelineBounds.height),
      ));
      const activeStage = 1 + Math.round(timelineProgress * (stages.length - 1));
      processTimeline.dataset.activeStage = String(activeStage);
      stages.forEach((stage, index) => {
        stage.classList.toggle("is-active", index + 1 === activeStage);
        stage.classList.toggle("is-complete", index + 1 < activeStage);
      });
    };
    const scheduleProgressUpdate = () => {
      if (!progressFrame) progressFrame = window.requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
    window.addEventListener("resize", scheduleProgressUpdate);
    updateProgress();
  }
}
