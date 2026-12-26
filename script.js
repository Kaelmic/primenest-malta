// --- Mobile navigation menu ---
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");
const mobileNavBackdrop = document.getElementById("mobileNavBackdrop");

function openMobileNav() {
  mobileNav.classList.add("open");
  mobileNavBackdrop.classList.add("open");
  mobileNav.setAttribute("aria-hidden", "false");
  menuToggle.setAttribute("aria-expanded", "true");
  menuToggle.setAttribute("aria-label", "Close menu");
  document.body.classList.add("nav-open");
}

function closeMobileNav() {
  mobileNav.classList.remove("open");
  mobileNavBackdrop.classList.remove("open");
  mobileNav.setAttribute("aria-hidden", "true");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
  document.body.classList.remove("nav-open");
}

if (menuToggle && mobileNav && mobileNavBackdrop) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mobileNav.classList.contains("open");
    isOpen ? closeMobileNav() : openMobileNav();
  });

  mobileNavBackdrop.addEventListener("click", closeMobileNav);

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMobileNav);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileNav.classList.contains("open")) {
      closeMobileNav();
    }
  });

  // Close the drawer automatically if the viewport is resized back to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860 && mobileNav.classList.contains("open")) {
      closeMobileNav();
    }
  });
}

// --- Scroll animation: the big wordmark shrinks into the header, photos settle ---
const wordmark = document.getElementById("wordmark");
const heroPhoto = document.getElementById("heroPhoto");
const propertyCards = document.querySelectorAll(".property-card");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let ticking = false;

if (!reducedMotion) document.body.classList.add("big-wordmark");

function render() {
  ticking = false;
  if (reducedMotion) return;

  const height = document.documentElement.clientHeight;
  // Start: full width under the header. End: 150px wide inside the header.
  const startY = 84;
  const endScale = 150 / wordmark.offsetWidth;
  const endY = (68 - wordmark.offsetHeight * endScale) / 2;
  // Shrinking over its own height keeps it clear of the content scrolling up below
  const progress = Math.min(window.scrollY / (startY + wordmark.offsetHeight - 68), 1);
  // Shrink early and move up late, so the big letters never cover the nav links
  const scale = 1 + (endScale - 1) * (1 - Math.pow(1 - progress, 3));
  const lift = Math.max((progress - 0.7) / 0.3, 0);
  wordmark.style.transform = `translateY(${startY + (endY - startY) * lift}px) scale(${scale})`;

  heroPhoto.style.transform = `scale(${1.14 - Math.min(window.scrollY / height, 1) * 0.14})`;

  propertyCards.forEach((card) => {
    const rect = card.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > height) return;
    const entered = Math.min(Math.max((height - rect.top) / height, 0), 1);
    card.querySelector(".photo").style.transform = `scale(${1.16 - entered * 0.16})`;
  });
}

function requestRender() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(render);
  }
}

window.addEventListener("scroll", requestRender, { passive: true });
window.addEventListener("resize", requestRender);
document.fonts.ready.then(render);
render();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  propertyCards.forEach((card) => observer.observe(card));
} else {
  propertyCards.forEach((card) => card.classList.add("in-view"));
}

// --- Filters ---
const filters = {
  status: document.getElementById("filterStatus"),
  location: document.getElementById("filterLocation"),
  type: document.getElementById("filterType"),
  bedrooms: document.getElementById("filterBedrooms"),
};
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");

function filterProperties() {
  let shown = 0;
  propertyCards.forEach((card) => {
    const match = ["status", "location", "type"].every(
      (key) => filters[key].value === "all" || card.dataset[key] === filters[key].value
    ) && (filters.bedrooms.value === "all" ||
      Number(card.dataset.bedrooms) >= Number(filters.bedrooms.value));

    card.hidden = !match;
    if (match) card.classList.toggle("wide", shown++ % 3 === 0);
  });
  resultCount.textContent = `${shown} ${shown === 1 ? "property" : "properties"}`;
  emptyState.hidden = shown > 0;
  requestRender();
}

Object.values(filters).forEach((filter) => filter.addEventListener("change", filterProperties));
document.getElementById("resetFilters").addEventListener("click", () => {
  Object.values(filters).forEach((filter) => (filter.value = "all"));
  filterProperties();
});
filterProperties();

// --- "View details" shows the chosen property ---
let selectedTitle = document.getElementById("previewTitle").textContent;
const previewPhoto = document.getElementById("previewPhoto");
const previewThumbs = document.getElementById("previewThumbs");

function showPhoto(src) {
  previewPhoto.style.backgroundImage = `url("${src}")`;
}

propertyCards.forEach((card) => {
  card.querySelector(".property-link").addEventListener("click", () => {
    const text = (selector) => card.querySelector(selector).textContent;
    selectedTitle = text("h3");
    document.getElementById("previewTitle").textContent = selectedTitle;
    document.getElementById("previewLocation").textContent = text(".location");
    document.getElementById("previewPrice").textContent = text(".price");
    document.getElementById("previewSpecs").innerHTML = card.querySelector(".specs").innerHTML;
    document.getElementById("previewDescription").textContent = card.dataset.description;
    previewPhoto.setAttribute("aria-label", selectedTitle);

    // Add more photos in data-photos, separated by "|", to get thumbnails
    const photos = card.dataset.photos.split("|");
    showPhoto(photos[0]);
    previewThumbs.replaceChildren(...(photos.length > 1 ? photos : []).map((src, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Photo ${i + 1}`);
      button.style.backgroundImage = `url("${src}")`;
      button.addEventListener("click", () => showPhoto(src));
      return button;
    }));
  });
});

document.getElementById("askBtn").addEventListener("click", () => {
  document.getElementById("f-message").value = `I'd like to know more about: ${selectedTitle}.`;
});

// --- Enquiry form ---
// Paste your form service or backend URL here. While it is empty, nothing is sent.
const FORM_ENDPOINT = "";
const inquiryForm = document.getElementById("inquiryForm");
const inquiryFeedback = document.getElementById("inquiryFeedback");

function showFeedback(message, ok) {
  inquiryFeedback.textContent = message;
  inquiryFeedback.className = `inquiry-feedback show ${ok ? "success" : "error"}`;
}

inquiryForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!FORM_ENDPOINT) {
    showFeedback("This form isn't connected yet, so your enquiry was not sent.", false);
    return;
  }

  const submitBtn = inquiryForm.querySelector(".inquiry-submit");
  submitBtn.disabled = true;
  submitBtn.textContent = "Sending...";

  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: new FormData(inquiryForm),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(response.status);
    showFeedback("Enquiry sent. We'll get back to you shortly.", true);
    inquiryForm.reset();
  } catch {
    showFeedback("Your enquiry couldn't be sent. Please try again.", false);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Send enquiry";
  }
});
