const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const pageCurtain = document.querySelector(".page-curtain");
const pageShell = document.querySelector(".page-shell");
const navToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

function revealPage() {
  document.body.classList.remove("is-leaving");
  if (motionPreference.matches || !pageCurtain || !pageShell) {
    document.body.classList.add("is-visible");
    pageCurtain?.remove();
    return;
  }
  pageCurtain.classList.remove("is-closing", "is-open");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.body.classList.add("is-visible");
    pageCurtain.classList.add("is-open");
  }));
}

window.addEventListener("pageshow", revealPage);
window.addEventListener("popstate", revealPage);

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navLinks.classList.toggle("is-open", !expanded);
  });
  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      navToggle.setAttribute("aria-expanded", "false");
      navLinks.classList.remove("is-open");
    }
  });
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-page-link]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = new URL(link.href, window.location.href);
  if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname || motionPreference.matches || !pageCurtain) return;
  event.preventDefault();
  document.body.classList.remove("is-visible");
  document.body.classList.add("is-leaving");
  pageCurtain.classList.remove("is-open");
  pageCurtain.classList.add("is-closing");
  window.setTimeout(() => window.location.assign(destination.href), 620);
});

document.querySelectorAll("[data-carousel]").forEach((carousel) => {
  const slides = Array.from(carousel.querySelectorAll("[data-slide]"));
  const count = carousel.querySelector("[data-slide-count]");
  const previous = carousel.querySelector("[data-carousel-prev]");
  const next = carousel.querySelector("[data-carousel-next]");
  if (!slides.length || !count || !previous || !next) return;
  let activeIndex = 0;
  const showSlide = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== activeIndex;
    });
    count.textContent = `${activeIndex + 1} / ${slides.length}`;
  };
  previous.addEventListener("click", () => showSlide(activeIndex - 1));
  next.addEventListener("click", () => showSlide(activeIndex + 1));
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); showSlide(activeIndex - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); showSlide(activeIndex + 1); }
  });
  showSlide(0);
});

document.querySelectorAll("[data-enquiry-form]").forEach((form) => {
  const requestedService = new URLSearchParams(window.location.search).get("service");
  const serviceSelect = form.elements.service;
  if (requestedService && Array.from(serviceSelect.options).some((option) => option.value === requestedService)) {
    serviceSelect.value = requestedService;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const value = (name) => String(data.get(name) || "").trim();
    const message = [
      "Hello YK Studios, I’d like to discuss a project.",
      "",
      `Name: ${value("name")}`,
      `Email: ${value("email")}`,
      `Phone / WhatsApp: ${value("phone") || "Not provided"}`,
      `Service: ${value("service")}`,
      `Budget: ${value("budget")}`,
      `Timeline: ${value("timeline") || "Flexible"}`,
      "",
      `Project details: ${value("details")}`,
    ].join("\n");
    const status = form.querySelector("[data-form-status]");
    const whatsappDraft = form.querySelector("[data-whatsapp-draft]");
    const emailDraft = form.querySelector("[data-email-draft]");
    const channel = event.submitter?.dataset.channel || "whatsapp";
    if (channel === "email") {
      const subject = encodeURIComponent(`Project enquiry from ${value("name")}`);
      emailDraft.href = `mailto:yuvan2070@gmail.com?subject=${subject}&body=${encodeURIComponent(message)}`;
      emailDraft.hidden = false;
      whatsappDraft.hidden = true;
      status.textContent = "Your email draft is ready. Open it below to review and send.";
      emailDraft.focus();
      return;
    }
    whatsappDraft.href = `https://wa.me/918878672999?text=${encodeURIComponent(message)}`;
    whatsappDraft.hidden = false;
    emailDraft.hidden = true;
    status.textContent = "Your WhatsApp enquiry is ready. Open it below to review and send.";
    whatsappDraft.focus();
  });
});
