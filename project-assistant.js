const projectChoices = [
  "Presentation Design",
  "Video Editing",
  "Both Services",
  "Not Sure Yet",
];

const budgetChoices = [
  "Below ₹1,000",
  "₹1,000–₹3,000",
  "₹3,000–₹5,000",
  "Above ₹5,000",
  "Not Sure Yet",
];

const deadlineChoices = [
  "Within 2–3 days",
  "Within a week",
  "Within 2 weeks",
  "Flexible Deadline",
];

const portfolioExamples = {
  presentations: [
    { label: "The Future of Sustainable Fashion", href: "/presentations.html" },
    { label: "Financial Statement Analysis", href: "/presentations.html" },
  ],
  videos: [
    { label: "September in Frames", href: "/work.html" },
    { label: "Home Gives Comfort, Friends Give Memories", href: "/work.html" },
  ],
};

class ProjectAssistant extends HTMLElement {
  constructor() {
    super();
    this.step = 0;
    this.answers = { service: "", description: "", budget: "", deadline: "", details: "" };
    this.handleClick = this.handleClick.bind(this);
  }

  connectedCallback() {
    if (this.hasAttribute("data-ready")) return;
    this.setAttribute("data-ready", "true");
    this.innerHTML = `
      <button class="project-assistant-launch" type="button" aria-haspopup="dialog" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v17M3.5 12h17"/><circle cx="12" cy="12" r="9"/></svg>
        <span>Start a Project</span>
      </button>
      <dialog class="project-assistant-dialog" aria-labelledby="project-assistant-title">
        <div class="project-assistant-panel">
          <header class="project-assistant-header">
            <div><span class="eyebrow">YK Studios · Project planner</span><h2 id="project-assistant-title">Let&apos;s shape your idea.</h2></div>
            <button class="project-assistant-close" type="button" aria-label="Close project assistant">&times;</button>
          </header>
          <div class="project-assistant-progress-wrap">
            <div class="project-assistant-progress-copy"><span data-progress-label>Step 1 of 5</span><span>Project details</span></div>
            <div class="project-assistant-progress" role="progressbar" aria-label="Project inquiry progress" aria-valuemin="1" aria-valuemax="5" aria-valuenow="1"><span></span></div>
          </div>
          <div class="project-assistant-content" aria-live="polite" aria-atomic="false"></div>
          <div class="project-assistant-footer">
            <button class="project-assistant-back" type="button" data-action="back" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Back</span></button>
            <p class="project-assistant-status" role="status" aria-live="polite"></p>
          </div>
        </div>
      </dialog>
    `;

    this.launch = this.querySelector(".project-assistant-launch");
    this.dialog = this.querySelector("dialog");
    this.content = this.querySelector(".project-assistant-content");
    this.progress = this.querySelector(".project-assistant-progress");
    this.progressLabel = this.querySelector("[data-progress-label]");
    this.backButton = this.querySelector("[data-action='back']");
    this.status = this.querySelector(".project-assistant-status");

    this.addEventListener("click", this.handleClick);
    this.dialog.addEventListener("close", () => {
      this.launch.setAttribute("aria-expanded", "false");
      this.launch.focus({ preventScroll: true });
    });
    this.dialog.addEventListener("click", (event) => {
      if (event.target === this.dialog) this.dialog.close();
    });
    this.render();
  }

  open() {
    if (!this.dialog.open) this.dialog.showModal();
    this.launch.setAttribute("aria-expanded", "true");
    this.status.textContent = "";
    requestAnimationFrame(() => {
      this.content.querySelector("button, textarea, a")?.focus({ preventScroll: true });
    });
  }

  setStep(step) {
    this.step = step;
    this.status.textContent = "";
    this.render();
    this.content.querySelector("button, textarea, a")?.focus({ preventScroll: true });
  }

  handleClick(event) {
    const action = event.target.closest("[data-action]")?.dataset.action;
    const selection = event.target.closest("[data-answer-key]");
    const submitLink = event.target.closest("[data-whatsapp-submit]");

    if (event.target.closest(".project-assistant-launch")) {
      this.open();
      return;
    }

    if (event.target.closest(".project-assistant-close")) {
      this.dialog.close();
      return;
    }

    if (action === "back") {
      this.setStep(Math.max(0, this.step - 1));
      return;
    }

    if (selection) {
      this.answers[selection.dataset.answerKey] = selection.dataset.answerValue;
      this.setStep(this.step + 1);
      return;
    }

    if (action === "continue") {
      this.saveTextAnswer();
      return;
    }

    if (action === "review") {
      const details = this.content.querySelector("#assistant-details");
      this.answers.details = details.value.trim();
      this.setStep(5);
      return;
    }

    if (submitLink) {
      this.status.textContent = "WhatsApp opened with your project brief. Send the pre-filled message there to complete your inquiry.";
    }
  }

  saveTextAnswer() {
    if (this.step === 1) {
      const description = this.content.querySelector("#assistant-description").value.trim();
      if (description.length < 10) {
        this.status.textContent = "Please share a little more detail (at least 10 characters).";
        this.content.querySelector("#assistant-description").focus();
        return;
      }
      this.answers.description = description;
      this.setStep(2);
      return;
    }

    if (this.step === 4) {
      this.answers.details = this.content.querySelector("#assistant-details").value.trim();
      this.setStep(5);
    }
  }

  renderChoiceStep({ title, prompt, key, options, selected }) {
    const buttons = options.map((option) => `
      <button class="project-assistant-choice${selected === option ? " is-selected" : ""}" type="button" data-answer-key="${key}" data-answer-value="${option}" aria-pressed="${selected === option}">${option}</button>
    `).join("");
    this.content.innerHTML = `
      <div class="project-assistant-message"><span class="project-assistant-mark" aria-hidden="true">YK</span><div><p class="project-assistant-prompt">${prompt}</p><p class="project-assistant-hint">${title}</p></div></div>
      <div class="project-assistant-choices">${buttons}</div>
    `;
  }

  render() {
    const questionStep = Math.min(this.step, 4) + 1;
    const labels = ["Choose a service", "Your project", "Estimated budget", "Your timing", "Anything else?"];
    this.progress.setAttribute("aria-valuenow", String(questionStep));
    this.progressLabel.textContent = this.step < 5 ? `Step ${questionStep} of 5` : "Review your inquiry";
    this.backButton.hidden = this.step === 0;
    this.backButton.setAttribute("aria-label", this.step === 5 ? "Return to additional information" : `Go back to ${labels[Math.max(0, this.step - 1)]}`);
    this.progress.classList.toggle("is-review", this.step === 5);

    if (this.step === 0) {
      this.renderChoiceStep({
        title: "We&apos;ll tailor the next questions to your project.",
        prompt: "What do you need?",
        key: "service",
        options: projectChoices,
        selected: this.answers.service,
      });
      return;
    }

    if (this.step === 1) {
      this.content.innerHTML = `
        <div class="project-assistant-message"><span class="project-assistant-mark" aria-hidden="true">YK</span><div><p class="project-assistant-prompt">Tell me about your project.</p><p class="project-assistant-hint">What are you making, who is it for, and what should it help you achieve?</p></div></div>
        <label class="project-assistant-field" for="assistant-description">Project description <span>Required</span></label>
        <textarea id="assistant-description" maxlength="1600" minlength="10" required placeholder="A few sentences about your idea, audience and goals...">${this.escapeText(this.answers.description)}</textarea>
        <div class="project-assistant-field-meta"><span>At least 10 characters</span><span data-character-count>${this.answers.description.length}/1600</span></div>
        <button class="project-assistant-continue" type="button" data-action="continue">Continue <span aria-hidden="true">→</span></button>
      `;
      const description = this.content.querySelector("#assistant-description");
      description.addEventListener("input", () => {
        this.content.querySelector("[data-character-count]").textContent = `${description.value.length}/1600`;
      });
      return;
    }

    if (this.step === 2) {
      this.renderChoiceStep({
        title: "A rough range is absolutely fine.",
        prompt: "What is your estimated budget?",
        key: "budget",
        options: budgetChoices,
        selected: this.answers.budget,
      });
      return;
    }

    if (this.step === 3) {
      this.renderChoiceStep({
        title: "We&apos;ll confirm the schedule together.",
        prompt: "When do you need it?",
        key: "deadline",
        options: deadlineChoices,
        selected: this.answers.deadline,
      });
      return;
    }

    if (this.step === 4) {
      this.content.innerHTML = `
        <div class="project-assistant-message"><span class="project-assistant-mark" aria-hidden="true">YK</span><div><p class="project-assistant-prompt">Anything else I should know?</p><p class="project-assistant-hint">Add reference links, extra instructions or any details that will help shape the work. This is optional.</p></div></div>
        <label class="project-assistant-field" for="assistant-details">Additional information <span>Optional</span></label>
        <textarea id="assistant-details" maxlength="1200" placeholder="Links, formats, references, notes...">${this.escapeText(this.answers.details)}</textarea>
        <div class="project-assistant-field-meta"><span>Optional · up to 1,200 characters</span><span data-character-count>${this.answers.details.length}/1200</span></div>
        <button class="project-assistant-continue" type="button" data-action="review">Review inquiry <span aria-hidden="true">→</span></button>
      `;
      const details = this.content.querySelector("#assistant-details");
      details.addEventListener("input", () => {
        this.content.querySelector("[data-character-count]").textContent = `${details.value.length}/1200`;
      });
      return;
    }

    this.renderReview();
  }

  renderReview() {
    const service = this.answers.service;
    const message = [
      "Hi Yuvan, I’d like to start a project.",
      `Service: ${service}`,
      `Project: ${this.answers.description}`,
      `Estimated budget: ${this.answers.budget}`,
      `Needed: ${this.answers.deadline}`,
      this.answers.details ? `Additional information: ${this.answers.details}` : "",
    ].filter(Boolean).join("\n");
    const whatsappUrl = typeof window.buildInquiryWhatsAppUrl === "function"
      ? window.buildInquiryWhatsAppUrl(message)
      : `https://wa.me/918878672999?text=${encodeURIComponent(message)}`;
    const examples = this.getExamples(service);

    this.content.innerHTML = `
      <div class="project-assistant-message"><span class="project-assistant-mark" aria-hidden="true">YK</span><div><p class="project-assistant-prompt">Here&apos;s your project brief.</p><p class="project-assistant-hint">Check the details, then send them through the studio&apos;s existing WhatsApp inquiry channel.</p></div></div>
      <dl class="project-assistant-summary">
        <div><dt>Service</dt><dd data-summary="service"></dd></div>
        <div><dt>Project</dt><dd data-summary="description"></dd></div>
        <div><dt>Budget</dt><dd data-summary="budget"></dd></div>
        <div><dt>Timing</dt><dd data-summary="deadline"></dd></div>
        <div data-summary-row="details"><dt>Additional information</dt><dd data-summary="details"></dd></div>
      </dl>
      <div class="project-assistant-recommendation"><span class="eyebrow">A helpful next step</span><p data-recommendation></p></div>
      <div class="project-assistant-examples"><span class="project-assistant-field">Relevant work</span><div data-examples></div></div>
      <a class="project-assistant-submit" data-whatsapp-submit href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Submit Inquiry <span aria-hidden="true">↗</span></a>
      <p class="project-assistant-disclaimer">Your brief opens as a pre-filled WhatsApp message. Press Send in WhatsApp to complete the inquiry.</p>
    `;
    this.setSummary("service", this.answers.service);
    this.setSummary("description", this.answers.description);
    this.setSummary("budget", this.answers.budget);
    this.setSummary("deadline", this.answers.deadline);
    this.setSummary("details", this.answers.details);
    this.content.querySelector("[data-summary-row='details']").hidden = !this.answers.details;
    this.content.querySelector("[data-recommendation]").textContent = this.getRecommendation(service);

    const examplesContainer = this.content.querySelector("[data-examples]");
    examples.forEach((example) => {
      const link = document.createElement("a");
      link.href = example.href;
      link.textContent = example.label;
      examplesContainer.append(link);
    });
  }

  getRecommendation(service) {
    const recommendations = {
      "Presentation Design": "A presentation design project fits your brief. We can shape the story, slide structure and visual direction around your audience.",
      "Video Editing": "A video edit fits your brief. We can shape the pacing, format and finishing details around where it will be shared.",
      "Both Services": "Your brief calls for both services. We can coordinate the presentation and video so the message stays consistent across formats.",
      "Not Sure Yet": "A short conversation is the best next step. We can help choose the format that fits your audience and goals.",
    };
    return recommendations[service];
  }

  getExamples(service) {
    if (service === "Presentation Design") return portfolioExamples.presentations;
    if (service === "Video Editing") return portfolioExamples.videos;
    return [...portfolioExamples.presentations, ...portfolioExamples.videos];
  }

  setSummary(key, value) {
    this.content.querySelector(`[data-summary="${key}"]`).textContent = value;
  }

  escapeText(value) {
    return value.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }
}

if (!customElements.get("project-assistant")) {
  customElements.define("project-assistant", ProjectAssistant);
}
