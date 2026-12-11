import PageFlipPackage from "page-flip";
import * as pdfjsLib from "pdfjs-dist/build/pdf.mjs";

const { PageFlip } = PageFlipPackage;

pdfjsLib.GlobalWorkerOptions.workerSrc = "/assets/pdf.worker.min.mjs";

const pdfDocuments = new Map();
const fullPageRenders = new Map();
const thumbnailRenders = new Map();
const dialog = document.querySelector(".flipbook-dialog");
const bookElement = dialog?.querySelector(".flipbook-book");
const flipbookStage = dialog?.querySelector(".flipbook-stage");
const loadingStatus = dialog?.querySelector(".flipbook-status");
const errorPanel = dialog?.querySelector(".flipbook-error");
const errorMessage = dialog?.querySelector("[data-flipbook-error-message]");
const fallbackLink = dialog?.querySelector("[data-flipbook-fallback]");
const downloadLink = dialog?.querySelector("[data-flipbook-download]");
const titleElement = dialog?.querySelector("[data-flipbook-title]");
const pageCountElement = dialog?.querySelector("[data-flipbook-page-count]");
const previousButton = dialog?.querySelector("[data-flipbook-previous]");
const nextButton = dialog?.querySelector("[data-flipbook-next]");
const thumbnailsElement = dialog?.querySelector(".flipbook-thumbnails");
const fullscreenButton = dialog?.querySelector("[data-flipbook-fullscreen]");
const zoomOutButton = dialog?.querySelector("[data-flipbook-zoom-out]");
const zoomInButton = dialog?.querySelector("[data-flipbook-zoom-in]");
const zoomResetButton = dialog?.querySelector("[data-flipbook-zoom-reset]");
const pdfLoadingTasks = new Map();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let activeDocument = null;
let activePdfUrl = "";
let pageFlip = null;
let currentZoom = 100;
let thumbnailObserver = null;
const inlinePreviewStates = new WeakMap();

function getPdfDocument(url) {
  if (!pdfLoadingTasks.has(url)) {
    const task = pdfjsLib.getDocument({
      url,
      disableAutoFetch: true,
      disableStream: true,
      rangeChunkSize: 64 * 1024,
      isEvalSupported: false,
      useSystemFonts: true,
    });
    const promise = task.promise.catch((error) => {
      pdfLoadingTasks.delete(url);
      throw error;
    });
    pdfLoadingTasks.set(url, promise);
  }

  return pdfLoadingTasks.get(url);
}

function getCanvasContext(canvas) {
  return canvas.getContext("2d", { alpha: false, desynchronized: true });
}

async function renderPage(pdf, pageIndex, canvas, maxWidth, maxHeight, pixelRatioCap = 2) {
  const page = await pdf.getPage(pageIndex + 1);
  const baseViewport = page.getViewport({ scale: 1 });
  const bounds = canvas.parentElement?.getBoundingClientRect();
  const width = bounds?.width || maxWidth;
  const height = bounds?.height || maxHeight;
  const fitScale = Math.min(width / baseViewport.width, height / baseViewport.height);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, pixelRatioCap);
  const viewport = page.getViewport({ scale: fitScale * pixelRatio });

  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const context = getCanvasContext(canvas);
  const panelColor = getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();
  context.fillStyle = panelColor || "#fffdf8";
  context.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvas, canvasContext: context, viewport }).promise;
  page.cleanup();
  return page;
}

function renderCover(button) {
  const canvas = button.querySelector("canvas[data-cover-pdf]");
  const status = button.querySelector("[data-cover-status]");
  if (!canvas || button.dataset.coverState === "ready" || button.dataset.coverState === "loading") return;

  button.dataset.coverState = "loading";
  status.hidden = false;

  getPdfDocument(canvas.dataset.coverPdf)
    .then(async (pdf) => {
      await renderPage(pdf, 0, canvas, 900, 520, 1.5);
      return pdf.numPages;
    })
    .then((totalPages) => {
      button.dataset.coverState = "ready";
      status.hidden = true;
      const state = inlinePreviewStates.get(button);
      if (!state) return;
      state.totalPages = totalPages;
      state.count.textContent = `Slide 1 of ${totalPages}`;
      state.slideLabel.textContent = "Cover preview";
      updateInlinePreviewControls(state);
    })
    .catch(() => {
      button.dataset.coverState = "error";
      status.textContent = "Cover preview unavailable · open the PDF below";
      status.hidden = false;
      const state = inlinePreviewStates.get(button);
      if (state) state.count.textContent = "Slide preview unavailable";
    });
}

function updateInlinePreviewControls(state) {
  const hasPages = state.totalPages > 0;
  state.previous.disabled = state.isRendering || !hasPages || state.currentPage === 0;
  state.next.disabled = state.isRendering || !hasPages || state.currentPage >= state.totalPages - 1;
}

async function renderInlinePreviewPage(state, pageIndex) {
  if (state.isRendering || pageIndex < 0 || pageIndex >= state.totalPages) return;

  state.isRendering = true;
  state.count.textContent = `Loading slide ${pageIndex + 1}…`;
  updateInlinePreviewControls(state);

  try {
    const pdf = await getPdfDocument(state.pdfUrl);
    await renderPage(pdf, pageIndex, state.canvas, 900, 520, 1.5);
    state.currentPage = pageIndex;
    state.count.textContent = `Slide ${pageIndex + 1} of ${state.totalPages}`;
    state.slideLabel.textContent = pageIndex === 0 ? "Cover preview" : `Slide ${pageIndex + 1}`;
  } catch {
    state.count.textContent = `Could not load slide ${pageIndex + 1}`;
  } finally {
    state.isRendering = false;
    updateInlinePreviewControls(state);
  }
}

document.querySelectorAll("[data-presentation-slide-controls]").forEach((controls) => {
  const deck = controls.closest(".deck");
  const cover = deck?.querySelector(".presentation-cover[data-pdf-cover]");
  const canvas = cover?.querySelector("canvas[data-cover-pdf]");
  const previous = controls.querySelector("[data-slide-previous]");
  const next = controls.querySelector("[data-slide-next]");
  const count = controls.querySelector("[data-slide-count]");
  const slideLabel = cover?.querySelector("[data-presentation-slide-label]");
  if (!cover || !canvas || !previous || !next || !count || !slideLabel) return;

  const state = {
    pdfUrl: canvas.dataset.coverPdf,
    canvas,
    currentPage: 0,
    totalPages: 0,
    isRendering: false,
    previous,
    next,
    count,
    slideLabel,
  };
  inlinePreviewStates.set(cover, state);
  updateInlinePreviewControls(state);
  previous.addEventListener("click", () => renderInlinePreviewPage(state, state.currentPage - 1));
  next.addEventListener("click", () => renderInlinePreviewPage(state, state.currentPage + 1));
});

const coverObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        renderCover(entry.target);
        coverObserver.unobserve(entry.target);
      });
    }, { rootMargin: "160px 0px" })
  : null;

document.querySelectorAll("[data-pdf-cover]").forEach((button) => {
  if (coverObserver) coverObserver.observe(button);
  else renderCover(button);
});

function showLoading(message) {
  loadingStatus.querySelector("span:last-child").textContent = message;
  loadingStatus.hidden = false;
  errorPanel.hidden = true;
}

function showError(message, pdfUrl) {
  loadingStatus.hidden = true;
  errorMessage.textContent = message;
  fallbackLink.href = pdfUrl;
  fallbackLink.target = "_blank";
  fallbackLink.rel = "noopener noreferrer";
  errorPanel.hidden = false;
}

function setPage(index) {
  if (!activeDocument || !pageFlip) return;
  const currentIndex = Math.max(0, Math.min(index, activeDocument.numPages - 1));
  pageCountElement.textContent = `${currentIndex + 1} / ${activeDocument.numPages}`;
  previousButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === activeDocument.numPages - 1;

  thumbnailsElement.querySelectorAll(".flipbook-thumbnail").forEach((thumbnail, thumbnailIndex) => {
    if (thumbnailIndex === currentIndex) {
      thumbnail.setAttribute("aria-current", "page");
      if (thumbnail.dataset.userNavigation === "true") {
        thumbnail.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
        delete thumbnail.dataset.userNavigation;
      }
    } else {
      thumbnail.removeAttribute("aria-current");
    }
  });

  renderNearbyPages(currentIndex);
}

function renderNearbyPages(currentIndex) {
  if (!activeDocument) return;
  const pageElements = bookElement.querySelectorAll(".flipbook-page");
  [currentIndex - 1, currentIndex, currentIndex + 1, currentIndex + 2].forEach((index) => {
    if (index < 0 || index >= activeDocument.numPages || fullPageRenders.has(index)) return;
    const canvas = pageElements[index]?.querySelector("canvas");
    if (!canvas) return;

    const render = renderPage(activeDocument, index, canvas, 720, 720 / pageAspectRatio, 2)
      .catch(() => {
        fullPageRenders.delete(index);
      });
    fullPageRenders.set(index, render);
  });
}

function observeThumbnails(pdf) {
  thumbnailObserver?.disconnect();
  thumbnailObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const thumbnail = entry.target;
          renderThumbnail(pdf, Number(thumbnail.dataset.pageIndex), thumbnail);
          thumbnailObserver.unobserve(thumbnail);
        });
      }, { root: thumbnailsElement, rootMargin: "80px" })
    : null;

  thumbnailsElement.querySelectorAll(".flipbook-thumbnail").forEach((thumbnail) => {
    if (thumbnailObserver) thumbnailObserver.observe(thumbnail);
    else renderThumbnail(pdf, Number(thumbnail.dataset.pageIndex), thumbnail);
  });
}

function renderThumbnail(pdf, pageIndex, thumbnail) {
  if (thumbnailRenders.has(pageIndex)) return;
  const canvas = thumbnail.querySelector("canvas");
  const render = renderPage(pdf, pageIndex, canvas, 64, 42, 1.2).catch((error) => {
    thumbnailRenders.delete(pageIndex);
    throw error;
  });
  thumbnailRenders.set(pageIndex, render);
}

function buildPages(pdf) {
  bookElement.replaceChildren();
  thumbnailsElement.replaceChildren();
  fullPageRenders.clear();
  thumbnailRenders.clear();

  const pageElements = [];
  for (let index = 0; index < pdf.numPages; index += 1) {
    const page = document.createElement("div");
    page.className = "flipbook-page";
    page.setAttribute("aria-label", `Page ${index + 1} of ${pdf.numPages}`);
    if (index === 0 || index === pdf.numPages - 1) page.dataset.density = "hard";

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    page.append(canvas);
    pageElements.push(page);
    bookElement.append(page);

    const thumbnail = document.createElement("button");
    thumbnail.className = "flipbook-thumbnail";
    thumbnail.type = "button";
    thumbnail.dataset.pageIndex = String(index);
    thumbnail.setAttribute("aria-label", `Go to page ${index + 1}`);
    thumbnail.innerHTML = `<canvas aria-hidden="true"></canvas><span>${index + 1}</span>`;
    thumbnail.addEventListener("click", () => {
      thumbnail.dataset.userNavigation = "true";
      pageFlip?.turnToPage(index);
      setPage(index);
    });
    thumbnailsElement.append(thumbnail);
  }

  return pageElements;
}

function destroyPageFlip() {
  thumbnailObserver?.disconnect();
  thumbnailObserver = null;
  if (pageFlip) {
    pageFlip.destroy();
    pageFlip = null;
    if (!bookElement.isConnected) flipbookStage?.append(bookElement);
  }
  bookElement.replaceChildren();
  bookElement.className = "flipbook-book zoom-100";
  bookElement.removeAttribute("style");
  thumbnailsElement.replaceChildren();
}

async function openPresentation(button) {
  const pdfUrl = button.dataset.pdf;
  const title = button.dataset.title || "Presentation";
  activePdfUrl = pdfUrl;
  activeDocument = null;
  currentZoom = 100;
  bookElement.className = "flipbook-book zoom-100";
  setZoom(100);
  titleElement.textContent = title;
  pageCountElement.textContent = "—";
  downloadLink.href = pdfUrl;
  downloadLink.download = `${title.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "presentation"}.pdf`;
  fallbackLink.href = pdfUrl;
  fallbackLink.download = downloadLink.download;
  showLoading("Opening original PDF…");

  if (!dialog.open) dialog.showModal();
  destroyPageFlip();

  try {
    const pdf = await getPdfDocument(pdfUrl);
    activeDocument = pdf;
    const firstPage = await pdf.getPage(1);
    const firstViewport = firstPage.getViewport({ scale: 1 });
    pageAspectRatio = firstViewport.width / firstViewport.height;
    const pageWidth = 720;
    const pageHeight = Math.round(pageWidth / pageAspectRatio);
    const pages = buildPages(pdf);

    await Promise.all([
      renderPage(pdf, 0, pages[0].querySelector("canvas"), pageWidth, pageHeight, 2).then((result) => {
        fullPageRenders.set(0, Promise.resolve(result));
      }),
      pages[1]
        ? renderPage(pdf, 1, pages[1].querySelector("canvas"), pageWidth, pageHeight, 2).then((result) => {
            fullPageRenders.set(1, Promise.resolve(result));
          })
        : Promise.resolve(),
    ]);

    pageFlip = new PageFlip(bookElement, {
      width: pageWidth,
      height: pageHeight,
      size: "stretch",
      minWidth: window.innerWidth <= 380 ? 260 : 340,
      maxWidth: 660,
      minHeight: 190,
      maxHeight: 860,
      showCover: true,
      usePortrait: true,
      autoSize: true,
      drawShadow: true,
      maxShadowOpacity: 0.3,
      flippingTime: reducedMotion.matches ? 120 : 650,
      mobileScrollSupport: true,
      swipeDistance: 24,
      clickEventForward: true,
      useMouseEvents: true,
    });
    pageFlip.on("flip", (event) => setPage(Number(event.data)));
    pageFlip.on("init", (event) => setPage(Number(event.data?.page ?? 0)));
    pageFlip.loadFromHTML(pages);
    observeThumbnails(pdf);
    setPage(pageFlip.getCurrentPageIndex());
    loadingStatus.hidden = true;
    firstPage.cleanup();
  } catch {
    activeDocument = null;
    showError("This PDF could not be processed in the flipbook. You can still open or download the original file.", pdfUrl);
  }
}

let pageAspectRatio = 16 / 9;

document.querySelectorAll("[data-open-presentation]").forEach((button) => {
  button.addEventListener("click", () => openPresentation(button));
});

previousButton?.addEventListener("click", () => pageFlip?.flipPrev());
nextButton?.addEventListener("click", () => pageFlip?.flipNext());

dialog?.querySelector("[data-flipbook-close]")?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog?.addEventListener("close", () => {
  thumbnailObserver?.disconnect();
  if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
});
dialog?.addEventListener("keydown", (event) => {
  if (event.target.closest("button, a, input, textarea, select")) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    pageFlip?.flipPrev();
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    pageFlip?.flipNext();
  }
});

function setZoom(zoom) {
  currentZoom = Math.max(80, Math.min(120, zoom));
  bookElement.classList.remove("zoom-80", "zoom-90", "zoom-100", "zoom-110", "zoom-120");
  bookElement.classList.add(`zoom-${currentZoom}`);
  zoomOutButton.disabled = currentZoom === 80;
  zoomInButton.disabled = currentZoom === 120;
  zoomResetButton.textContent = `${currentZoom}%`;
}

zoomOutButton?.addEventListener("click", () => setZoom(currentZoom - 10));
zoomInButton?.addEventListener("click", () => setZoom(currentZoom + 10));
zoomResetButton?.addEventListener("click", () => setZoom(100));

function updateFullscreenState() {
  const isFullscreen = document.fullscreenElement === dialog || dialog.classList.contains("is-fullscreen");
  fullscreenButton.setAttribute("aria-pressed", String(isFullscreen));
  fullscreenButton.querySelector(".flipbook-tool-label").textContent = isFullscreen ? "Exit fullscreen" : "Fullscreen";
}

fullscreenButton?.addEventListener("click", async () => {
  if (document.fullscreenElement === dialog) {
    await document.exitFullscreen().catch(() => {});
  } else if (dialog.classList.contains("is-fullscreen")) {
    dialog.classList.remove("is-fullscreen");
  } else if (dialog.requestFullscreen) {
    try {
      await dialog.requestFullscreen();
    } catch {
      dialog.classList.add("is-fullscreen");
    }
  } else {
    dialog.classList.add("is-fullscreen");
  }
  updateFullscreenState();
});

document.addEventListener("fullscreenchange", updateFullscreenState);
