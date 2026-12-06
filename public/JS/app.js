(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = "resumecraft-v1";
  const form = $("#resumeForm");
  const toast = $("#toast");
  const topbar = $(".topbar");
  const mobileMenuToggle = $("#mobileMenuToggle");
  let zoom = 100;
  let editMode = true;
  let mobileSectionIndex = 0;
  let mobilePreviewVisible = false;
  let fitFrame = 0;
  let toastTimer;
  let photoData = "";
  let photoLoadId = 0;
  let compressPdfFile = null;
  let compressedPdfUrl = null;
  let compressingPdf = false;

  const DEFAULT_SECTION_NAMES = {
    personalDetails: "Personal details",
    summary: "Professional summary",
    profile: "Profile",
    education: "Education",
    experience: "Experience",
    skills: "Skills",
    technicalSkills: "Technical skills",
    softSkills: "Soft skills",
    languages: "Languages",
    hobbies: "Hobbies",
    hobbiesField: "Hobbies / interests",
    projects: "Projects",
    certifications: "Certifications",
    customSections: "Custom sections",
    design: "Customize design"
  };

  const DEFAULT_SECTION_ORDER = [
    "summary", "skills", "experience", "education", "projects",
    "certifications", "awards", "languages", "achievements", "hobbies"
  ];
  const MANAGED_SECTION_LABELS = {
    summary: "Summary",
    skills: "Skills",
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    certifications: "Certifications",
    awards: "Awards",
    languages: "Languages",
    achievements: "Achievements",
    hobbies: "Hobbies"
  };
  let sectionSettings = { order: [...DEFAULT_SECTION_ORDER], hidden: [] };
  const MOBILE_EDITOR_SECTIONS = [
    { key: "personalDetails", label: "Personal Details" },
    { key: "summary", label: "Professional Summary" },
    { key: "education", label: "Education" },
    { key: "technicalSkills", label: "Technical Skills" },
    { key: "softSkills", label: "Soft Skills" },
    { key: "experience", label: "Experience" },
    { key: "projects", label: "Projects" },
    { key: "certifications", label: "Certifications" },
    { key: "achievements", label: "Achievements" },
    { key: "languages", label: "Languages" },
    { key: "hobbies", label: "Hobbies" },
    { key: "design", label: "Design & layout" }
  ];

  const emptyResume = {
    fullName: "",
    jobTitle: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    summary: "",
    technicalSkills: "",
    softSkills: "",
    languages: "",
    hobbies: "",
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    customSections: [],
    sectionNames: { ...DEFAULT_SECTION_NAMES },
    sectionSettings: { order: [...DEFAULT_SECTION_ORDER], hidden: [] },
    template: "modern",
    accent: "#5865e8"
  };

  const TEMPLATES = [
    { id: "modern", name: "Modern Pro", category: "Professional", recommended: true, tags: ["professional", "ats"] },
    { id: "classic", name: "Classic", category: "Professional", recommended: false, tags: ["professional", "ats", "one-column", "without-photo"] },
    { id: "minimal", name: "Minimal", category: "Minimal", recommended: true, tags: ["minimal", "ats"] },
    { id: "executive", name: "Executive", category: "Professional", recommended: false, tags: ["professional"] },
    { id: "sidebar", name: "Sidebar", category: "Professional", recommended: false, tags: ["professional"] },
    { id: "two-column", name: "Two Column", category: "Professional", recommended: true, tags: ["professional"] },
    { id: "professional", name: "ATS Professional", category: "ATS Friendly", recommended: true, tags: ["professional", "ats"] },
    { id: "peach", name: "Peach", category: "Creative", recommended: false, tags: ["creative"] },
    { id: "editorial", name: "Editorial", category: "Creative", recommended: false, tags: ["creative", "minimal"] },
    { id: "creative", name: "Creative", category: "Creative", recommended: true, tags: ["creative"] },
    { id: "student", name: "Student", category: "Student / Fresher", recommended: false, tags: ["student", "ats"] },
    { id: "technical", name: "Technical", category: "Technical", recommended: false, tags: ["technical", "ats"] },
    { id: "harvard", name: "Harvard", category: "ATS Friendly", recommended: false, tags: ["professional", "ats"] },
    { id: "swiss", name: "Swiss", category: "Minimal", recommended: false, tags: ["minimal", "professional", "ats"] },
    { id: "elegant", name: "Elegant", category: "Creative", recommended: false, tags: ["creative", "professional"] },
    { id: "fusion", name: "Fusion", category: "Creative", recommended: true, tags: ["creative", "professional"] },
    { id: "prism", name: "Prism", category: "Professional", recommended: false, tags: ["professional", "creative"] },
    { id: "ignite", name: "Ignite", category: "Professional", recommended: true, tags: ["professional", "ats"] },
    { id: "horizon", name: "Horizon", category: "Minimal", recommended: false, tags: ["minimal", "professional"] },
    { id: "essential", name: "Essential", category: "ATS Friendly", recommended: true, tags: ["ats", "professional", "minimal"] },
    { id: "magnetic", name: "Magnetic", category: "Creative", recommended: false, tags: ["creative", "professional"] },
    { id: "maverick", name: "Maverick", category: "Creative", recommended: false, tags: ["creative"] },
    { id: "visionary", name: "Visionary", category: "Professional", recommended: true, tags: ["professional", "creative"] },
    { id: "smart", name: "Smart", category: "Technical", recommended: false, tags: ["technical", "ats"] }
  ];
  const SAMPLE_PHOTO = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#dce8f3"/><circle cx="60" cy="43" r="22" fill="#8ea5bb"/><path d="M18 120c3-29 19-44 42-44s39 15 42 44" fill="#627f9b"/></svg>'
  )}`;
  const templatePreviewData = {
    fullName: "AWADHESH KUMAR",
    jobTitle: "Civil Engineering Student",
    email: "awadhesh@example.com",
    phone: "+91 9999999900",
    location: "India",
    summary: "Civil Engineering student interested in construction, building projects, AutoCAD and modern construction technology.",
    education: [{ degree: "Diploma in Civil Engineering" }],
    projects: [{ name: "Academic Civil Engineering Projects" }],
    certifications: [{ name: "AutoCAD Certification" }],
    technicalSkills: ["AutoCAD", "MS Excel", "Technical Drawing", "Basic Construction Knowledge"],
    softSkills: ["Communication"]
  };
  const TEMPLATE_COLORS = [
    { name: "Royal blue", hex: "#5865e8" },
    { name: "Navy", hex: "#244a78" },
    { name: "Teal", hex: "#16817a" },
    { name: "Forest", hex: "#3d7556" },
    { name: "Burgundy", hex: "#9b4657" }
  ];
  let selectedTemplateFilter = "all";
  let activePreviewTemplate = null;

  const legacySample = {
    fullName: "Awdhesh Kumar",
    jobTitle: "Civil Engineering Student",
    email: "awdhesh@example.com",
    location: "Sonbhadra, Uttar Pradesh, India",
    summary: "Motivated civil engineering student with a strong interest in building planning, AutoCAD drafting, and modern construction technology. Eager to apply technical knowledge, learn from experienced professionals, and contribute to practical engineering projects.",
    technicalSkills: "AutoCAD, Building Planning, Technical Drawing, MS Excel",
    softSkills: "Teamwork, Problem Solving, Communication",
    hobbies: "Reading, Travel, Photography",
    education: [{ degree: "Diploma / B.Tech in Civil Engineering", school: "Your College Name", date: "2024 – Present", details: "Relevant coursework: Building Materials, Engineering Drawing, Surveying." }],
    experience: [{ role: "Student Trainee", company: "Academic / Personal Projects", date: "2025 – Present", details: "Practiced technical drafting and explored digital tools for civil engineering planning." }],
    projects: [{ name: "Civil-3D-Planner", date: "Personal Project", details: "Developing a web-based concept to turn 2D building layouts into interactive 3D views." }],
    skills: "AutoCAD, Building Planning, Technical Drawing, MS Excel, Teamwork, Problem Solving, Communication"
  };
  const legacySamplePhones = ["+91 98765 43210", "+91 0000000000"];

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function removeLegacySample(data) {
    const isLegacySample = legacySamplePhones.includes(data.phone) &&
      Object.entries(legacySample).every(([key, value]) => JSON.stringify(data[key]) === JSON.stringify(value));
    if (!isLegacySample) return data;

    const cleaned = { ...data };
    Object.entries(legacySample).forEach(([key, value]) => {
      cleaned[key] = Array.isArray(value) ? [] : "";
    });
    cleaned.phone = "";
    return cleaned;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  const VIEW_HASHES = {
    home: "#home",
    templates: "#resume-templates",
    resume: "#resume-builder",
    compressPdf: "#compress-pdf",
    splitPdf: "#split-pdf",
    jpgToPdf: "#jpg-to-pdf",
    calculators: "#calculators",
    planner: "#study-planner",
    mergePdf: "#merge-pdf"
  };

  function viewFromLocation() {
    return Object.entries(VIEW_HASHES).find(([, hash]) => hash === window.location.hash)?.[0] || "home";
  }

  function showView(view, focusHeading = false) {
    const activeView = Object.prototype.hasOwnProperty.call(VIEW_HASHES, view) ? view : "home";
    document.body.dataset.activeView = activeView;
    $$("[data-view-page]").forEach(page => {
      page.hidden = page.dataset.viewPage !== activeView;
    });
    $$("[data-view-link]").forEach(link => {
      if (link.dataset.viewLink === activeView) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (activeView === "templates") renderTemplateGallery();
    if (focusHeading) {
      const heading = $(`#${{
        home: "welcomeTitle",
        templates: "templateGalleryTitle",
        resume: "resumeTitle",
        compressPdf: "compressPdfTitle",
        splitPdf: "splitPdfTitle",
        jpgToPdf: "jpgToPdfTitle",
        calculators: "calculatorsTitle",
        planner: "plannerTitle",
        mergePdf: "mergePdfTitle"
      }[activeView]}`);
      heading?.focus({ preventScroll: true });
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    }
  }

  function navigateToView(view) {
    const hash = VIEW_HASHES[view];
    if (!hash) return;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    showView(view, true);
  }

  function makeTemplateClone(templateId) {
    const preview = $("#resumePaper").cloneNode(true);
    const sample = templatePreviewData;
    preview.removeAttribute("data-inline-editing");
    preview.querySelectorAll("[contenteditable], [data-inline-editable]").forEach(element => {
      element.removeAttribute("contenteditable");
      element.removeAttribute("data-inline-editable");
    });
    preview.querySelector("#previewName").textContent = sample.fullName;
    preview.querySelector("#previewTitle").textContent = sample.jobTitle;
    const contact = preview.querySelector("#previewContact");
    contact.innerHTML = (templateId === "peach"
      ? [sample.phone, sample.email, sample.location]
      : [sample.email, sample.phone, sample.location])
      .map(value => `<span>${escapeHTML(value)}</span>`).join("");
    contact.hidden = false;
    const photo = preview.querySelector("#previewPhoto");
    const photoTemplate = ["fusion", "magnetic", "maverick", "visionary"].includes(templateId);
    photo.hidden = !photoTemplate;
    photo.alt = photoTemplate ? "Sample profile photo placeholder" : "";
    if (photoTemplate) photo.src = SAMPLE_PHOTO;
    else photo.removeAttribute("src");
    preview.querySelector("#previewSummary").textContent = sample.summary;
    preview.querySelector("#previewEducation").innerHTML = renderEntries(sample.education, "education");
    preview.querySelector("#previewExperience").replaceChildren();
    preview.querySelector("#previewProjects").innerHTML = renderEntries(sample.projects, "project");
    preview.querySelector("#previewCertifications").innerHTML = renderEntries(sample.certifications, "certification");
    preview.querySelector("#previewTechnicalSkills").innerHTML = sample.technicalSkills
      .map(skill => `<li>${escapeHTML(skill)}</li>`).join("");
    preview.querySelector("#previewSoftSkills").innerHTML = sample.softSkills
      .map(skill => `<li>${escapeHTML(skill)}</li>`).join("");
    preview.querySelector("#previewLanguages").replaceChildren();
    preview.querySelector("#previewHobbies").replaceChildren();
    preview.querySelector("#customSectionsPreview").replaceChildren();
    ["summarySection", "educationSection", "technicalSkillsSection", "softSkillsSection", "projectsSection", "certificationsSection"]
      .forEach(id => { preview.querySelector(`#${id}`).hidden = false; });
    ["experienceSection", "languagesSection", "hobbiesSection"].forEach(id => {
      preview.querySelector(`#${id}`).hidden = true;
    });
    preview.querySelector("#summarySection h2").textContent = getSummaryHeading(templateId, DEFAULT_SECTION_NAMES);
    ["education", "experience", "technicalSkills", "softSkills", "languages", "hobbies", "projects", "certifications"]
      .forEach(section => {
        preview.querySelector(`#${section}Section h2`).textContent = DEFAULT_SECTION_NAMES[section];
      });
    preview.id = "";
    preview.className = `resume-paper template-${templateId}`;
    preview.style.removeProperty("transform");
    preview.style.removeProperty("--resume-fit-scale");
    preview.removeAttribute("aria-label");
    const sectionIds = {
      summarySection: "summary",
      educationSection: "education",
      experienceSection: "experience",
      technicalSkillsSection: "technicalSkills",
      softSkillsSection: "softSkills",
      languagesSection: "languages",
      hobbiesSection: "hobbies",
      projectsSection: "projects",
      certificationsSection: "certifications",
      customSectionsPreview: "custom"
    };
    preview.querySelectorAll("[id]").forEach(element => {
      if (sectionIds[element.id]) element.dataset.templateSection = sectionIds[element.id];
      element.removeAttribute("id");
    });
    return preview;
  }

  function renderColorOptions(target, templateId) {
    const currentAccent = $("#accentColor").value.toLowerCase();
    target.innerHTML = TEMPLATE_COLORS.map(color => `
      <button type="button" class="template-color-swatch${color.hex === currentAccent ? " is-current" : ""}"
        data-template-accent="${color.hex}" aria-label="${color.name} accent"
        aria-pressed="${color.hex === currentAccent}" title="${color.name}" style="--swatch-color:${color.hex}"></button>
    `).join("");
    target.dataset.templateId = templateId;
  }

  function renderTemplateGallery() {
    const grid = $("#templateGrid");
    if (!grid) return;
    const templates = selectedTemplateFilter === "all"
      ? TEMPLATES
      : TEMPLATES.filter(template => template.tags.includes(selectedTemplateFilter));
    $("#templateResultsCount").textContent = `${templates.length} ${templates.length === 1 ? "template" : "templates"}`;
    grid.innerHTML = templates.map(template => {
      const selected = $("#templateSelect").value === template.id;
      return `
        <article class="template-card${selected ? " is-selected" : ""}" data-template-card="${template.id}">
          <div class="template-card-preview">
            ${template.recommended ? '<span class="template-recommended">Recommended</span>' : ""}
            <div class="template-thumbnail" data-template-thumbnail="${template.id}"></div>
          </div>
          <div class="template-card-details">
            <div class="template-card-title-row">
              <h2>${template.name}</h2>
              <span class="template-category-badge">${template.category}</span>
            </div>
            <div class="template-card-footer">
              <div class="template-color-options" data-template-colors="${template.id}" aria-label="${template.name} accent color"></div>
              <div class="template-card-actions">
                <button class="button button-quiet template-preview-button" type="button" data-template-preview="${template.id}">Preview</button>
                <button class="button button-primary template-use-button" type="button" data-template-use="${template.id}">Use This Template</button>
              </div>
            </div>
          </div>
        </article>`;
    }).join("");

    templates.forEach(template => {
      $(`[data-template-thumbnail="${template.id}"]`, grid).appendChild(makeTemplateClone(template.id));
      renderColorOptions($(`[data-template-colors="${template.id}"]`, grid), template.id);
    });
  }

  function openTemplatePreview(templateId) {
    const template = TEMPLATES.find(item => item.id === templateId);
    if (!template) return;
    activePreviewTemplate = templateId;
    $("#templatePreviewTitle").textContent = template.name;
    $("#templatePreviewCategory").textContent = `${template.category} template`;
    $("#templatePreviewStage").replaceChildren(makeTemplateClone(templateId));
    renderColorOptions($("#previewColorOptions"), templateId);
    const dialog = $("#templatePreviewDialog");
    if (!dialog.open) dialog.showModal();
  }

  function setTemplateAccent(color) {
    if (!TEMPLATE_COLORS.some(option => option.hex === color)) return;
    $("#accentColor").value = color;
    refresh();
    $$(".template-color-swatch").forEach(button => {
      const isCurrent = button.dataset.templateAccent === color;
      button.classList.toggle("is-current", isCurrent);
      button.setAttribute("aria-pressed", String(isCurrent));
    });
    $$("[data-template-thumbnail]").forEach(thumbnail => {
      thumbnail.replaceChildren(makeTemplateClone(thumbnail.dataset.templateThumbnail));
    });
    if (activePreviewTemplate && $("#templatePreviewDialog").open) {
      $("#templatePreviewStage").replaceChildren(makeTemplateClone(activePreviewTemplate));
      renderColorOptions($("#previewColorOptions"), activePreviewTemplate);
    }
  }

  function useTemplate(templateId) {
    if (!TEMPLATES.some(template => template.id === templateId)) return;
    $("#templateSelect").value = templateId;
    refresh();
    if ($("#templatePreviewDialog").open) $("#templatePreviewDialog").close();
    activePreviewTemplate = null;
    renderTemplateGallery();
    navigateToView("resume");
  }

  function setNavigationMenuOpen(isOpen) {
    topbar.classList.toggle("menu-open", isOpen);
    mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
    mobileMenuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
  }

  const resumeSectionHeadings = [
    { key: "summary", names: ["summary", "professional summary", "profile", "professional profile", "career objective", "objective"] },
    { key: "experience", names: ["experience", "work experience", "professional experience", "employment history", "work history"] },
    { key: "education", names: ["education", "academic background", "qualifications"] },
    { key: "technicalSkills", names: ["skills", "technical skills", "key skills", "core skills", "technical proficiencies", "core competencies", "competencies"] },
    { key: "softSkills", names: ["soft skills", "personal skills", "interpersonal skills"] },
    { key: "languages", names: ["languages", "language skills"] },
    { key: "hobbies", names: ["hobbies", "interests", "hobbies and interests"] },
    { key: "projects", names: ["projects", "personal projects", "selected projects"] },
    { key: "certifications", names: ["certifications", "certificates", "licenses", "licenses and certifications"] },
    { key: "customSections", names: ["awards", "honors", "volunteer experience", "volunteering", "publications"] }
  ];

  function normalizeHeading(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function createSectionId() {
    return window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `section-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function getManagedSectionKey(section) {
    const title = normalizeHeading(section.title || "");
    if (title === "award" || title === "awards") return "awards";
    if (title === "achievement" || title === "achievements") return "achievements";
    return `custom:${section.id}`;
  }

  function normalizeCustomSections(sections) {
    const usedIds = new Set();
    return sections.map(section => {
      let id = typeof section.id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(section.id)
        ? section.id
        : "";
      if (!id || usedIds.has(id)) id = createSectionId();
      usedIds.add(id);
      return { ...section, id };
    });
  }

  function normalizeSectionSettings(settings, sections) {
    const customKeys = sections.map(getManagedSectionKey);
    const availableKeys = new Set([...DEFAULT_SECTION_ORDER, ...customKeys]);
    const order = Array.isArray(settings?.order)
      ? settings.order.filter((key, index, list) => availableKeys.has(key) && list.indexOf(key) === index)
      : [];
    [...DEFAULT_SECTION_ORDER, ...customKeys].forEach(key => {
      if (!order.includes(key)) order.push(key);
    });
    const hidden = Array.isArray(settings?.hidden)
      ? [...new Set(settings.hidden.filter(key => availableKeys.has(key)))]
      : [];
    return { order, hidden };
  }

  function matchResumeHeading(line) {
    const colon = line.indexOf(":");
    const heading = normalizeHeading(colon >= 0 ? line.slice(0, colon) : line);
    const match = resumeSectionHeadings.find(section => section.names.includes(heading));
    if (!match) return null;
    return {
      key: match.key,
      title: match.key === "customSections" ? line.slice(0, colon >= 0 ? colon : line.length).trim() : "",
      remainder: colon >= 0 ? line.slice(colon + 1).trim() : ""
    };
  }

  function splitImportedList(lines) {
    return [...new Set(lines
      .join(",")
      .split(/[,;|•●▪]+/)
      .map(value => value.replace(/^[\s\-–—]+|[\s\-–—]+$/g, "").trim())
      .filter(value => value && value.length < 100))];
  }

  function parseResumeEntries(lines, type) {
    const cleanedLines = lines.map(line => line.replace(/^\s*[•●▪◦\-–—]\s*/, "").trim()).filter(Boolean);
    if (!cleanedLines.length) return [];

    const datePattern = /\b(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:19|20)\d{2}(?:\s*(?:-|–|—|to)\s*(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:(?:19|20)\d{2}|present|current))?/i;
    const dateOnlyPattern = /^(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:19|20)\d{2}(?:\s*(?:-|–|—|to)\s*(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:(?:19|20)\d{2}|present|current))?$/i;
    const starts = [];
    cleanedLines.forEach((line, index) => {
      if (!datePattern.test(line)) return;
      const start = dateOnlyPattern.test(line) && index > 0 ? index - 1 : index;
      if (!starts.includes(start)) starts.push(start);
    });

    const groups = starts.length
      ? starts.map((start, index) => cleanedLines.slice(start, starts[index + 1] ?? cleanedLines.length))
      : [cleanedLines];
    if (starts.length && starts[0] > 0) groups[0] = [...cleanedLines.slice(0, starts[0]), ...groups[0]];

    return groups.slice(0, 10).map(group => {
      const dateLine = group.find(line => datePattern.test(line)) || "";
      const date = dateLine.match(datePattern)?.[0] || "";
      const contentLines = group
        .map(line => line.replace(datePattern, "").replace(/^[\s|,;:–—-]+|[\s|,;:–—-]+$/g, "").trim())
        .filter(line => line && !dateOnlyPattern.test(line));
      let title = contentLines.shift() || "";
      let organization = "";
      const titleParts = title.split(/\s+(?:at|@|\||–|—|-)\s+/i);
      if (titleParts.length > 1) {
        title = titleParts.shift().trim();
        organization = titleParts.join(" ").trim();
      } else if (contentLines.length && contentLines[0].length < 80 && !/[.!]/.test(contentLines[0])) {
        organization = contentLines.shift();
      }
      const details = contentLines.join(" ").replace(/\s+/g, " ").trim();

      if (type === "education") return { degree: title, school: organization, date, details };
      if (type === "experience") return { role: title, company: organization, date, details };
      if (type === "certifications") return { name: title, issuer: organization, date, details };
      return { name: title, date, details: [organization, ...contentLines].filter(Boolean).join(" ").replace(/\s+/g, " ").trim() };
    }).filter(item => Object.values(item).some(Boolean));
  }

  function parseResumeText(text) {
    const lines = text.replace(/\r/g, "\n").split("\n")
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(line => line && !/^(?:page\s+)?\d+(?:\s+of\s+\d+)?$/i.test(line));
    const sections = { top: [] };
    const customSectionStarts = [];
    let activeSection = "top";
    lines.forEach(line => {
      const heading = matchResumeHeading(line);
      if (heading) {
        activeSection = heading.key;
        if (!sections[activeSection]) sections[activeSection] = [];
        if (heading.key === "customSections") {
          customSectionStarts.push({
            title: heading.title,
            start: sections.customSections.length
          });
        }
        if (heading.remainder) sections[activeSection].push(heading.remainder);
      } else {
        sections[activeSection].push(line);
      }
    });

    const result = {};
    const allText = lines.join("\n");
    const email = allText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
    if (email) result.email = email;

    const explicitLocation = allText.match(/(?:location|address|based in)\s*:\s*([^\n]+)/i)?.[1];
    if (explicitLocation) result.location = explicitLocation.trim();

    const explicitPhone = allText.match(/(?:phone|mobile|telephone|tel)\s*[:.]?\s*([+()\d][+()\d\s.-]{6,}\d)/i)?.[1];
    const phone = explicitPhone || lines.slice(0, 15)
      .filter(line => !/\b(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}\b/.test(line))
      .map(line => line.match(/(?:\+?\d[\d\s().-]{6,}\d)/)?.[0])
      .find(candidate => candidate && candidate.replace(/\D/g, "").length >= 7 && candidate.replace(/\D/g, "").length <= 15);
    if (phone) result.phone = phone.trim();

    const website = allText.match(/(?:https?:\/\/|www\.)[^\s,;]+|linkedin\.com\/[^\s,;]+/i)?.[0];
    if (website) result.website = website.replace(/[.)]+$/, "");

    const ignoredTopLine = /^(?:resume|curriculum vitae|cv|contact(?: information)?|personal details?)$/i;
    const nameLine = sections.top.find(line =>
      !ignoredTopLine.test(line) &&
      /^[\p{L}][\p{L} .'-]{1,60}$/u.test(line) &&
      line.split(/\s+/).length >= 2 &&
      !matchResumeHeading(line));
    if (nameLine) result.fullName = nameLine;

    const titleLine = sections.top.find(line =>
      line !== nameLine &&
      !ignoredTopLine.test(line) &&
      !/@|https?:\/\/|www\.|linkedin\.com/i.test(line) &&
      !/(?:\+?\d[\d\s().-]{6,}\d)/.test(line) &&
      !/^(?:email|phone|mobile|location|address)\s*:/i.test(line) &&
      /^[\p{L}][\p{L} .,'&()/-]{1,70}$/u.test(line)
    );
    if (titleLine) result.jobTitle = titleLine;

    const summaryLines = sections.summary || [];
    if (summaryLines.length) result.summary = summaryLines.join(" ").replace(/\s+/g, " ").trim();

    ["education", "experience", "projects", "certifications"].forEach(key => {
      if (sections[key]?.length) result[key] = parseResumeEntries(sections[key], key);
    });
    ["technicalSkills", "softSkills", "languages", "hobbies"].forEach(key => {
      if (sections[key]?.length) result[key] = splitImportedList(sections[key]).join(", ");
    });
    if (sections.customSections?.length) {
      result.customSections = customSectionStarts.map((section, index) => ({
        title: section.title || "Additional information",
        content: sections.customSections
          .slice(section.start, customSectionStarts[index + 1]?.start ?? sections.customSections.length)
          .join(" ").replace(/\s+/g, " ").trim()
      })).filter(section => section.content);
    }

    return result;
  }

  function setImportStatus(message, error = null) {
    const status = $("#resumeImportStatus");
    status.hidden = !message;
    status.textContent = message;
    if (error === null) status.removeAttribute("data-error");
    else status.dataset.error = String(error);
  }

  function loadExternalScript(id, source, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    return new Promise((resolve, reject) => {
      let script = document.getElementById(id);
      if (!script) {
        script = document.createElement("script");
        script.id = id;
        script.src = source;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", () => window[globalName]
        ? resolve(window[globalName])
        : reject(new Error("The document processing library did not load correctly.")), { once: true });
      script.addEventListener("error", () => {
        script.remove();
        reject(new Error("Could not load document processing tools. Check your internet connection and try again."));
      }, { once: true });
    });
  }

  async function createOcrWorker() {
    const tesseract = await loadExternalScript(
      "tesseractScript",
      "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
      "Tesseract"
    );
    return tesseract.createWorker("eng", 1, {
      logger: progress => {
        if (progress.status === "recognizing text") {
          setImportStatus(`Reading text with OCR… ${Math.round((progress.progress || 0) * 100)}%`);
        } else if (progress.status) {
          setImportStatus("Preparing OCR…");
        }
      }
    });
  }

  async function extractPdfText(file) {
    const pdfjs = await loadExternalScript(
      "pdfJsScript",
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
      "pdfjsLib"
    );
    pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    const pdfDocument = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    if (pdfDocument.numPages > 15) {
      await pdfDocument.destroy();
      throw new Error("This PDF has more than 15 pages. Upload a shorter resume.");
    }

    const pageTexts = [];
    let ocrWorker = null;
    try {
      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
        setImportStatus(`Reading PDF page ${pageNumber} of ${pdfDocument.numPages}…`);
        const page = await pdfDocument.getPage(pageNumber);
        const content = await page.getTextContent();
        const linesByY = new Map();
        content.items.filter(item => item.str?.trim()).forEach(item => {
          const y = Math.round(item.transform?.[5] || 0);
          const line = linesByY.get(y) || [];
          line.push({ x: item.transform?.[4] || 0, text: item.str });
          linesByY.set(y, line);
        });
        const text = [...linesByY.entries()]
          .sort((a, b) => b[0] - a[0])
          .map(([, line]) => line.sort((a, b) => a.x - b.x).map(item => item.text).join(" ").trim())
          .filter(Boolean)
          .join("\n");
        if (text.replace(/\s/g, "").length >= 30) {
          pageTexts.push(text);
          continue;
        }

        if (!ocrWorker) ocrWorker = await createOcrWorker();
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 1800 / Math.max(baseViewport.width, baseViewport.height));
        const viewport = page.getViewport({ scale });
        const canvas = window.document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("PDF image processing is not available in this browser.");
        await page.render({ canvasContext: context, viewport }).promise;
        setImportStatus(`Reading scanned PDF page ${pageNumber} of ${pdfDocument.numPages} with OCR…`);
        const result = await ocrWorker.recognize(canvas);
        pageTexts.push(result.data.text);
        canvas.width = 0;
        canvas.height = 0;
      }
    } finally {
      if (ocrWorker) await ocrWorker.terminate();
      await pdfDocument.destroy();
    }
    return pageTexts.join("\n");
  }

  async function extractImageText(file) {
    const worker = await createOcrWorker();
    try {
      const result = await worker.recognize(file);
      return result.data.text;
    } finally {
      await worker.terminate();
    }
  }

  async function importResume(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    const isPdf = file.type === "application/pdf" || extension === "pdf";
    const allowedImages = ["image/jpeg", "image/png", "image/webp"];
    const isImage = allowedImages.includes(file.type) ||
      (!file.type && ["jpg", "jpeg", "png", "webp"].includes(extension));
    if (!isPdf && !isImage) throw new Error("Choose a PDF, JPG, PNG, or WebP resume.");
    if (file.size > 10 * 1024 * 1024) throw new Error("Choose a file smaller than 10 MB.");

    const text = isPdf ? await extractPdfText(file) : await extractImageText(file);
    if (!text.trim()) throw new Error("No readable text was found. Try a clearer image or a text-based PDF.");
    const imported = parseResumeText(text);
    if (!Object.keys(imported).length) throw new Error("Text was read, but no resume details could be identified. Try a clearer file.");

    const current = getData();
    const merged = { ...current };
    Object.entries(imported).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length) merged[key] = value;
      } else if (value) {
        merged[key] = value;
      }
    });
    populateForm(merged);
    setImportStatus("Resume details imported. Please review and correct anything that wasn't recognized accurately.", false);
    showToast("Resume details imported. Please review them.");
  }

  function createField(label, key, value, options = {}) {
    const type = options.type || "text";
    const tag = options.multiline ? "textarea" : "input";
    const inputAttrs = tag === "input" ? `type="${type}"` : `rows="${options.rows || 2}"`;
    const placeholder = options.placeholder || label;
    const safeValue = escapeHTML(value || "");
    const inputValue = tag === "input" ? `value="${safeValue}"` : "";
    return `<label class="field ${options.full ? "full" : ""}"><span>${escapeHTML(label)}</span><${tag} ${inputAttrs} data-key="${key}" placeholder="${escapeHTML(placeholder)}" ${inputValue}>${tag === "textarea" ? safeValue : ""}</${tag}></label>`;
  }

  function renderRepeatList(type, items) {
    const target = $(`#${type}List`);
    const labels = { education: "Education", experience: "Experience", project: "Project", certification: "Certification" };
    target.innerHTML = items.map((item, index) => {
      let fields = "";
      if (type === "education") {
        fields = createField("Degree / qualification", "degree", item.degree) +
          createField("School / institution", "school", item.school) +
          createField("Dates", "date", item.date) +
          createField("Details", "details", item.details, { full: true, multiline: true });
      } else if (type === "experience") {
        fields = createField("Job title", "role", item.role) +
          createField("Company", "company", item.company) +
          createField("Dates", "date", item.date) +
          createField("What you did", "details", item.details, { full: true, multiline: true });
      } else if (type === "certification") {
        fields = createField("Certification name", "name", item.name) +
          createField("Issuing organization", "issuer", item.issuer) +
          createField("Date", "date", item.date) +
          createField("Details", "details", item.details, { full: true, multiline: true });
      } else {
        fields = createField("Project name", "name", item.name) +
          createField("Date / type", "date", item.date) +
          createField("Project details", "details", item.details, { full: true, multiline: true });
      }
      return `<div class="repeat-card" data-type="${type}" data-index="${index}">
        <div class="repeat-card-head">
          <strong>${labels[type]} ${index + 1}</strong>
          <span class="repeat-card-actions">
            <button type="button" class="repeat-order-button" data-repeat-move="up" data-type="${type}" data-index="${index}" aria-label="Move ${labels[type].toLowerCase()} ${index + 1} up"${index === 0 ? " disabled" : ""}>↑</button>
            <button type="button" class="repeat-order-button" data-repeat-move="down" data-type="${type}" data-index="${index}" aria-label="Move ${labels[type].toLowerCase()} ${index + 1} down"${index === items.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" class="remove-item" aria-label="Remove ${labels[type].toLowerCase()} ${index + 1}" data-remove="${type}" data-index="${index}">×</button>
          </span>
        </div>
        <div class="repeat-fields">${fields}</div>
      </div>`;
    }).join("");
  }

  function readCustomSections() {
    return $$("#customSectionList .custom-section-card").map(card => ({
      id: card.dataset.customId,
      title: $("[data-custom-title]", card).value.trim(),
      content: $("[data-custom-content]", card).value.trim()
    }));
  }

  function renderCustomSections(sections) {
    $("#customSectionList").innerHTML = sections.map((section, index) => `
      <div class="repeat-card custom-section-card" data-custom-index="${index}" data-custom-id="${escapeHTML(section.id || "")}">
        <div class="repeat-card-head">
          <strong>Custom section ${index + 1}</strong>
          <button type="button" class="remove-item" aria-label="Remove custom section" data-custom-remove="${index}">×</button>
        </div>
        <div class="repeat-fields custom-section-fields">
          <label class="field full"><span>Section title</span><input type="text" data-custom-title placeholder="e.g. Awards" value="${escapeHTML(section.title || "")}"></label>
          <label class="field full"><span>Section details</span><textarea rows="3" data-custom-content placeholder="Add details for this section">${escapeHTML(section.content || "")}</textarea></label>
        </div>
      </div>
    `).join("");
  }

  function getFormValue(name) {
    return form.elements.namedItem(name)?.value?.trim() || "";
  }

  function readRepeat(type) {
    return $$(`#${type}List .repeat-card`).map(card => {
      const item = {};
      $$("[data-key]", card).forEach(field => item[field.dataset.key] = field.value.trim());
      return item;
    });
  }

  function parseSkills(value) {
    return String(value || "").split(",").map(skill => skill.trim()).filter(Boolean);
  }

  function renderTagGroup(groupName, values) {
    const list = $(`#${groupName}List`);
    if (!list) return;
    const uniqueValues = [...new Map(values.map(item => [item.toLowerCase(), item])).values()];
    list.innerHTML = uniqueValues.map(item => `
      <span class="tag-pill">
        <span>${escapeHTML(item)}</span>
        <button type="button" aria-label="Remove ${escapeHTML(item)}" data-tag-remove="${groupName}" data-tag-value="${escapeHTML(item)}">×</button>
      </span>
    `).join("");
  }

  function syncTagGroup(groupName) {
    const field = form.elements.namedItem(groupName);
    if (!field) return;
    const values = parseSkills(field.value);
    renderTagGroup(groupName, values);
  }

  function addTagToGroup(groupName) {
    const input = form.querySelector(`[data-tag-input="${groupName}"]`);
    if (!input) return;
    const rawValue = input.value.trim();
    if (!rawValue) return;
    const field = form.elements.namedItem(groupName);
    if (!field) return;
    const values = parseSkills(field.value);
    const newValues = rawValue.split(",").map(value => value.trim()).filter(Boolean);
    const merged = [...new Set([...values, ...newValues].map(value => value.trim()).filter(Boolean))];
    field.value = merged.join(", ");
    renderTagGroup(groupName, merged);
    input.value = "";
    refresh();
  }

  function removeTagFromGroup(groupName, value) {
    const field = form.elements.namedItem(groupName);
    if (!field) return;
    const values = parseSkills(field.value).filter(item => item.toLowerCase() !== String(value).toLowerCase());
    field.value = values.join(", ");
    renderTagGroup(groupName, values);
    refresh();
  }

  function readSectionNames() {
    const names = { ...DEFAULT_SECTION_NAMES };
    $$("[data-section-name]").forEach(input => {
      const key = input.dataset.sectionName;
      const value = input.value.trim();
      if (key && value) names[key] = value;
    });
    return names;
  }

  function getData() {
    const technicalSkills = getFormValue("technicalSkills");
    const softSkills = getFormValue("softSkills");
    const languages = getFormValue("languages");
    const hobbies = getFormValue("hobbies");
    return {
      fullName: getFormValue("fullName"),
      jobTitle: getFormValue("jobTitle"),
      email: getFormValue("email"),
      phone: getFormValue("phone"),
      location: getFormValue("location"),
      website: getFormValue("website"),
      summary: getFormValue("summary"),
      technicalSkills,
      softSkills,
      languages,
      hobbies,
      skills: [technicalSkills, softSkills].filter(Boolean).join(", "),
      education: readRepeat("education"),
      experience: readRepeat("experience"),
      projects: readRepeat("project"),
      certifications: readRepeat("certification"),
      customSections: readCustomSections(),
      sectionNames: readSectionNames(),
      sectionSettings: { order: [...sectionSettings.order], hidden: [...sectionSettings.hidden] },
      template: $("#templateSelect").value,
      accent: $("#accentColor").value,
      photoData
    };
  }

  function renderEntries(items, type) {
    const fields = {
      education: ["degree", "school", "date", "details"],
      experience: ["role", "company", "date", "details"],
      project: ["name", "date", "details"],
      certification: ["name", "issuer", "date", "details"]
    }[type];
    const titleField = { education: "degree", experience: "role", project: "name", certification: "name" }[type];
    return items.map((item, index) => ({ item, index }))
      .filter(({ item }) => fields.some(field => item[field]?.trim()))
      .map(({ item, index }) => {
      const title = item.degree || item.role || item.name || "";
      const subtitle = item.school || item.company || item.issuer || "";
      const date = item.date || "";
      const details = item.details || "";
      return `<div class="resume-entry">
        <div class="entry-top"><strong data-inline-entry="${type}" data-inline-index="${index}" data-inline-key="${titleField}">${escapeHTML(title)}</strong><span class="entry-date" data-inline-entry="${type}" data-inline-index="${index}" data-inline-key="date">${escapeHTML(date)}</span></div>
        ${subtitle ? `<p class="entry-subtitle" data-inline-entry="${type}" data-inline-index="${index}" data-inline-key="${type === "education" ? "school" : type === "certification" ? "issuer" : "company"}">${escapeHTML(subtitle)}</p>` : ""}
        ${details ? `<p class="entry-description" data-inline-entry="${type}" data-inline-index="${index}" data-inline-key="details">${escapeHTML(details)}</p>` : ""}
      </div>`;
    }).join("");
  }

  function setSectionVisibility(id, visible) {
    $(`#${id}`).hidden = !visible;
  }

  function isSectionEnabled(key) {
    return !sectionSettings.hidden.includes(key);
  }

  function getSectionTip(key) {
    const tips = {
      personalDetails: ["Make it easy to reach you", "Use a professional email, a current phone number, and one clean location line. Add a LinkedIn or portfolio URL only if it is up to date."],
      summary: ["Lead with your strengths", "Write two or three concise sentences with your discipline, strongest skills, and the kind of role you want. Civil engineering students can name a focus such as structures, transportation, or construction."],
      skills: ["Make skills specific", "List tools and methods you can confidently discuss. Civil engineering examples include AutoCAD, Revit, ETABS, surveying, quantity takeoffs, and project scheduling."],
      experience: ["Show your contribution", "Start bullets with action verbs and add scope or outcomes. For site placements, describe the project stage, safety practices, drawings, inspections, or quantities you supported."],
      education: ["Keep relevant study visible", "Include your qualification, institution, and dates. Add relevant coursework, design studios, or a strong grade when it supports the role."],
      projects: ["Explain the engineering challenge", "Describe the goal, your role, tools, constraints, and result. For civil projects, include scale, materials, codes, safety, or a measured design outcome where relevant."],
      certifications: ["Include recognized credentials", "Use the official certification name, issuing body, and date. List software training only when it is relevant and you can explain what you learned."],
      awards: ["Give the award context", "Name the awarding organization and date, then add a short note explaining the achievement or selection criteria."],
      languages: ["Be clear about proficiency", "List each language separately and use an honest, consistent level such as conversational, professional, or fluent."],
      achievements: ["Keep achievements verifiable", "Choose relevant results, leadership, competitions, or community contributions. Use numbers or evidence when you can."],
      hobbies: ["Keep interests brief", "Include a few genuine interests that add context or show useful qualities. Leave out details that do not support your professional story."],
      custom: ["Make the section purposeful", "Choose a familiar heading and keep its content focused on evidence that strengthens your application."]
    };
    return tips[key] || tips.custom;
  }

  function updateSectionTip(key = "general") {
    const content = key === "general"
      ? ["Start with the essentials", "Use clear, specific language. Lead with relevant experience and add measurable results where you can."]
      : getSectionTip(key);
    $("#sectionTipTitle").textContent = content[0];
    $("#sectionTipText").textContent = content[1];
  }

  function getManageableSections(data = getData()) {
    const presetSections = DEFAULT_SECTION_ORDER.map(key => {
      const customSection = data.customSections.find(section => getManagedSectionKey(section) === key);
      return {
        key,
        title: customSection?.title || MANAGED_SECTION_LABELS[key],
        customId: customSection?.id || "",
        custom: !!customSection,
        enabled: key !== "awards" && key !== "achievements" || !!customSection
      };
    });
    const customSections = data.customSections
      .filter(section => !["awards", "achievements"].includes(getManagedSectionKey(section)))
      .map(section => ({
        key: getManagedSectionKey(section),
        title: section.title || "Untitled section",
        customId: section.id,
        custom: true,
        enabled: true
      }));
    return [...presetSections, ...customSections]
      .map(section => ({
        ...section,
        checked: section.enabled && isSectionEnabled(section.key)
      }))
      .sort((left, right) => sectionSettings.order.indexOf(left.key) - sectionSettings.order.indexOf(right.key));
  }

  function renderManageSections(data = getData()) {
    const list = $("#manageSectionList");
    if (!list) return;
    const sections = getManageableSections(data);
    const signature = JSON.stringify(sections.map(section => [
      section.key,
      section.title,
      section.customId,
      section.custom,
      section.enabled,
      section.checked
    ]));
    if (list.dataset.sectionSignature === signature) return;
    list.dataset.sectionSignature = signature;
    list.innerHTML = sections.map((section, index) => `
      <li class="manage-section-item" draggable="true" data-managed-section="${escapeHTML(section.key)}">
        <span class="manage-section-grip" aria-hidden="true" title="Drag to reorder">⠿</span>
        <div class="manage-section-main">
          <div class="manage-section-title-row">
            <strong title="${escapeHTML(section.title)}">${escapeHTML(section.title)}</strong>
            <div class="section-switch">
              <button type="button" class="section-switch-track" role="switch" data-section-toggle="${escapeHTML(section.key)}" aria-label="Show ${escapeHTML(section.title)} in resume" aria-checked="${section.checked}"></button>
            </div>
          </div>
          <div class="manage-section-actions">
            <button type="button" class="section-order-button" data-section-move="up" data-section-key="${escapeHTML(section.key)}" aria-label="Move ${escapeHTML(section.title)} up"${index === 0 ? " disabled" : ""}>↑</button>
            <button type="button" class="section-order-button" data-section-move="down" data-section-key="${escapeHTML(section.key)}" aria-label="Move ${escapeHTML(section.title)} down"${index === sections.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" class="section-edit-button" data-section-edit="${escapeHTML(section.key)}">Edit</button>
            ${section.custom ? `<button type="button" class="section-delete-button" data-section-delete="${escapeHTML(section.key)}" aria-label="Delete ${escapeHTML(section.title)}">×</button>` : ""}
          </div>
        </div>
      </li>
    `).join("");
  }

  function focusEditorSection(key) {
    updateSectionTip(key === "personalDetails" ? key : key.startsWith("custom:") ? "custom" : key);
    if (window.matchMedia("(max-width: 760px)").matches) {
      const mobileKey = key.startsWith("custom:") || key === "customSections" ||
        key === "awards" || key === "achievements" ? "achievements" :
        key === "skills" ? "technicalSkills" : key;
      const mobileIndex = MOBILE_EDITOR_SECTIONS.findIndex(section => section.key === mobileKey);
      if (mobileIndex >= 0) setActiveMobileSection(mobileIndex);
    }
    const fieldTargets = {
      personalDetails: '[name="fullName"]',
      summary: '[name="summary"]',
      skills: '[data-tag-input="technicalSkills"]',
      experience: "#experienceList [data-key='role']",
      education: "#educationList [data-key='degree']",
      projects: "#projectList [data-key='name']",
      certifications: "#certificationList [data-key='name']",
      languages: '[data-tag-input="languages"]',
      hobbies: '[data-tag-input="hobbies"]'
    };
    if (key === "awards" || key === "achievements" || key.startsWith("custom:")) {
      const sectionId = key.startsWith("custom:") ? key.slice("custom:".length) :
        readCustomSections().find(section => getManagedSectionKey(section) === key)?.id;
      const sectionCard = $$("#customSectionList .custom-section-card")
        .find(card => card.dataset.customId === sectionId);
      const titleField = sectionCard && $("[data-custom-title]", sectionCard);
      if (titleField) {
        titleField.focus();
        return;
      }
      if (key === "awards" || key === "achievements") {
        const preset = { id: createSectionId(), title: MANAGED_SECTION_LABELS[key], content: "" };
        const sections = readCustomSections();
        sections.push(preset);
        sectionSettings.order.push(key);
        renderCustomSections(sections);
        refresh();
        $$("#customSectionList .custom-section-card").find(card => card.dataset.customId === preset.id)?.querySelector("[data-custom-title]")?.focus();
      } else {
        focusEditorSection("customSections");
      }
      return;
    }

    let target = fieldTargets[key] ? $(fieldTargets[key]) : null;
    if (!target && key === "experience") target = $("#addExperience");
    if (!target && key === "education") target = $("#addEducation");
    if (!target && key === "projects") target = $("#addProject");
    if (!target && key === "certifications") target = $("#addCertification");
    if (!target && key === "languages") target = $('[data-tag-input="languages"]');
    if (!target && key === "hobbies") target = $('[data-tag-input="hobbies"]');
    if (!target && key === "customSections") target = $("#addCustomSection");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus({ preventScroll: true });
    } else {
      $(`#editor${key.charAt(0).toUpperCase()}${key.slice(1)}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function setSectionEnabled(key, enabled) {
    const customSections = readCustomSections();
    const existing = customSections.find(section => getManagedSectionKey(section) === key);
    if (enabled && (key === "awards" || key === "achievements") && !existing) {
      customSections.push({ id: createSectionId(), title: MANAGED_SECTION_LABELS[key], content: "" });
      sectionSettings.order.push(key);
      renderCustomSections(customSections);
    }
    if (enabled) sectionSettings.hidden = sectionSettings.hidden.filter(item => item !== key);
    else if (!sectionSettings.hidden.includes(key)) sectionSettings.hidden.push(key);
    refresh();
  }

  function reorderSections(sourceKey, targetKey) {
    if (!sourceKey || !targetKey || sourceKey === targetKey) return;
    const order = [...sectionSettings.order];
    const sourceIndex = order.indexOf(sourceKey);
    const targetIndex = order.indexOf(targetKey);
    if (sourceIndex < 0 || targetIndex < 0) return;
    order.splice(sourceIndex, 1);
    order.splice(targetIndex, 0, sourceKey);
    sectionSettings.order = order;
    refresh();
  }

  function moveManagedSection(key, direction) {
    const index = sectionSettings.order.indexOf(key);
    const destination = index + direction;
    if (index < 0 || destination < 0 || destination >= sectionSettings.order.length) return;
    reorderSections(key, sectionSettings.order[destination]);
    $(`[data-section-move="up"][data-section-key="${key}"]`)?.focus();
  }

  function applySectionOrder(data) {
    const paper = $("#resumePaper");
    const body = $(".resume-body", paper);
    const customContainer = $("#customSectionsPreview");
    const customOrder = new Map(sectionSettings.order.map((key, index) => [key, index]));
    [...customContainer.children]
      .sort((left, right) => (customOrder.get(left.dataset.sectionKey) ?? Number.MAX_SAFE_INTEGER) -
        (customOrder.get(right.dataset.sectionKey) ?? Number.MAX_SAFE_INTEGER))
      .forEach(section => customContainer.append(section));

    const sectionNodes = {
      summary: [$("#summarySection")],
      skills: [$("#technicalSkillsSection"), $("#softSkillsSection")],
      experience: [$("#experienceSection")],
      education: [$("#educationSection")],
      projects: [$("#projectsSection")],
      certifications: [$("#certificationsSection")],
      awards: [customContainer],
      languages: [$("#languagesSection")],
      achievements: [customContainer],
      hobbies: [$("#hobbiesSection")]
    };
    const nodes = [];
    sectionSettings.order.forEach(key => {
      const mapped = sectionNodes[key] || (key.startsWith("custom:") ? [customContainer] : []);
      mapped.forEach(node => {
        if (node !== customContainer || !nodes.includes(customContainer)) {
          if (!nodes.includes(node)) nodes.push(node);
        }
      });
    });
    [...body.children].forEach(node => {
      if (!nodes.includes(node)) nodes.push(node);
    });
    body.append(...nodes);

    const defaultOrder = [...DEFAULT_SECTION_ORDER, ...data.customSections
      .map(getManagedSectionKey)
      .filter(key => !DEFAULT_SECTION_ORDER.includes(key))];
    const hasManualOrder = defaultOrder.join("|") !== sectionSettings.order.join("|");
    paper.toggleAttribute("data-manual-section-order", hasManualOrder);
  }

  function getSummaryHeading(template, sectionNames) {
    if (sectionNames.summary !== DEFAULT_SECTION_NAMES.summary) return sectionNames.summary;
    if (sectionNames.profile !== DEFAULT_SECTION_NAMES.profile) return sectionNames.profile;
    if (template === "peach") return "Career Objective";
    if (template === "professional") return "Professional Summary";
    return DEFAULT_SECTION_NAMES.profile;
  }

  function setInlineEditingEnabled(paper, enabled) {
    paper.toggleAttribute("data-inline-editing", enabled);
    $$("[data-inline-field], [data-inline-entry], [data-inline-skill], [data-inline-section-name], [data-inline-custom]", paper)
      .forEach(element => {
        element.toggleAttribute("data-inline-editable", enabled);
        element.contentEditable = String(enabled);
        element.spellcheck = enabled;
      });
    $("#inlineEditHint").hidden = !enabled;
    const toggle = $("#inlineEditToggle");
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "Editing on" : "Click to edit";
  }

  function readInlineText(element) {
    return element.innerText.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").replace(/\n+$/, "");
  }

  function syncInlineText(element) {
    const value = readInlineText(element);
    const fieldName = element.dataset.inlineField;
    if (fieldName) {
      const field = form.elements.namedItem(fieldName);
      if (field && "value" in field) field.value = value;
    }

    const entryType = element.dataset.inlineEntry;
    if (entryType) {
      const index = Number(element.dataset.inlineIndex);
      const card = $(`#${entryType}List .repeat-card[data-index="${index}"]`);
      const field = card && $(`[data-key="${element.dataset.inlineKey}"]`, card);
      if (field) field.value = value;
    }

    const skillGroup = element.dataset.inlineSkill;
    if (skillGroup) {
      const field = form.elements.namedItem(skillGroup);
      const index = Number(element.dataset.inlineIndex);
      const skills = parseSkills(field?.value || "");
      if (field && Number.isInteger(index) && index >= 0 && index < skills.length) {
        skills.splice(index, 1, ...parseSkills(value));
        field.value = skills.join(", ");
        syncTagGroup(skillGroup);
      }
    }

    const sectionName = element.dataset.inlineSectionName;
    if (sectionName) {
      const field = form.querySelector(`[data-section-name="${sectionName}"]`);
      if (field) field.value = value;
    }

    const customField = element.dataset.inlineCustom;
    if (customField) {
      const index = Number(element.dataset.inlineIndex);
      const card = $(`#customSectionList [data-custom-index="${index}"]`);
      const field = card && $(`[data-custom-${customField}]`, card);
      if (field) field.value = value;
    }

    saveData();
    updateProgress(getData());
  }

  function renderPreview(data) {
    const sectionNames = { ...DEFAULT_SECTION_NAMES, ...(data.sectionNames || {}) };
    const paper = $("#resumePaper");
    paper.className = `resume-paper template-${data.template}`;
    paper.style.setProperty("--resume-accent", data.accent);
    document.documentElement.style.setProperty("--accent", data.accent);
    $("#colorHex").textContent = data.accent.toUpperCase();
    $("#previewName").textContent = data.fullName || "Your Name";
    $("#previewTitle").textContent = data.jobTitle || "Professional Title";
    $("#previewName").dataset.inlineField = "fullName";
    $("#previewTitle").dataset.inlineField = "jobTitle";
    const hasPhoto = !!data.photoData;
    $("#previewPhoto").hidden = !hasPhoto;
    $("#photoEditorPreview").hidden = !hasPhoto;
    $("#removePhoto").hidden = !hasPhoto;
    if (hasPhoto) {
      $("#previewPhoto").src = data.photoData;
      $("#photoEditorPreview").src = data.photoData;
    } else {
      $("#previewPhoto").removeAttribute("src");
      $("#photoEditorPreview").removeAttribute("src");
    }
    $("#previewSummary").textContent = data.summary;
    $("#previewSummary").dataset.inlineField = "summary";
    setSectionVisibility("summarySection", !!data.summary && isSectionEnabled("summary"));
    const contactDetails = data.template === "peach"
      ? [["phone", data.phone], ["email", data.email], ["location", data.location], ["website", data.website]]
      : [["email", data.email], ["phone", data.phone], ["location", data.location], ["website", data.website]];
    const contact = contactDetails.filter(([, value]) => value);
    $("#previewContact").innerHTML = contact.map(([key, value]) => `<span data-inline-field="${key}">${escapeHTML(value)}</span>`).join("");
    $("#previewContact").hidden = contact.length === 0;
    $("#previewEducation").innerHTML = renderEntries(data.education, "education");
    $("#previewExperience").innerHTML = renderEntries(data.experience, "experience");
    $("#previewProjects").innerHTML = renderEntries(data.projects, "project");
    $("#previewCertifications").innerHTML = renderEntries(data.certifications, "certification");
    const visibleCustomSections = data.customSections
      .map((section, index) => ({ section, index }))
      .filter(({ section }) => (section.title || section.content) && isSectionEnabled(getManagedSectionKey(section)))
      .sort((left, right) => sectionSettings.order.indexOf(getManagedSectionKey(left.section)) -
        sectionSettings.order.indexOf(getManagedSectionKey(right.section)));
    $("#customSectionsPreview").innerHTML = visibleCustomSections
      .map(({ section, index }) => {
        const key = getManagedSectionKey(section);
        return `<section class="resume-section custom-resume-section" data-section-key="${escapeHTML(key)}" data-preview-section="${escapeHTML(key)}"><h2 data-inline-custom="title" data-inline-index="${index}">${escapeHTML(section.title || "Additional information")}</h2>${section.content ? `<p data-inline-custom="content" data-inline-index="${index}">${escapeHTML(section.content)}</p>` : ""}</section>`;
      })
      .join("");
    setSectionVisibility("customSectionsPreview", visibleCustomSections.length > 0);
    setSectionVisibility("educationSection", isSectionEnabled("education") && data.education.some(item => Object.values(item).some(Boolean)));
    setSectionVisibility("experienceSection", isSectionEnabled("experience") && data.experience.some(item => Object.values(item).some(Boolean)));
    setSectionVisibility("projectsSection", isSectionEnabled("projects") && data.projects.some(item => Object.values(item).some(Boolean)));
    setSectionVisibility("certificationsSection", isSectionEnabled("certifications") && data.certifications.some(item => Object.values(item).some(Boolean)));

    const technicalSkills = parseSkills(data.technicalSkills || data.skills || "");
    $("#previewTechnicalSkills").innerHTML = technicalSkills.map((skill, index) => `<li data-inline-skill="technicalSkills" data-inline-index="${index}">${escapeHTML(skill)}</li>`).join("");
    setSectionVisibility("technicalSkillsSection", isSectionEnabled("skills") && technicalSkills.length > 0);

    const softSkills = parseSkills(data.softSkills || "");
    $("#previewSoftSkills").innerHTML = softSkills.map((skill, index) => `<li data-inline-skill="softSkills" data-inline-index="${index}">${escapeHTML(skill)}</li>`).join("");
    setSectionVisibility("softSkillsSection", isSectionEnabled("skills") && softSkills.length > 0);

    const languages = parseSkills(data.languages || "");
    $("#previewLanguages").innerHTML = languages.map((language, index) => `<li data-inline-skill="languages" data-inline-index="${index}">${escapeHTML(language)}</li>`).join("");
    setSectionVisibility("languagesSection", isSectionEnabled("languages") && languages.length > 0);

    const hobbies = parseSkills(data.hobbies || "");
    $("#previewHobbies").innerHTML = hobbies.map((item, index) => `<li data-inline-skill="hobbies" data-inline-index="${index}">${escapeHTML(item)}</li>`).join("");
    setSectionVisibility("hobbiesSection", isSectionEnabled("hobbies") && hobbies.length > 0);

    $("#summarySection h2").textContent = getSummaryHeading(data.template, sectionNames);
    $("#educationSection h2").textContent = sectionNames.education || DEFAULT_SECTION_NAMES.education;
    $("#experienceSection h2").textContent = sectionNames.experience || DEFAULT_SECTION_NAMES.experience;
    $("#technicalSkillsSection h2").textContent = sectionNames.technicalSkills || DEFAULT_SECTION_NAMES.technicalSkills;
    $("#softSkillsSection h2").textContent = data.template === "peach" && sectionNames.softSkills === DEFAULT_SECTION_NAMES.softSkills
      ? "Personal Skills"
      : sectionNames.softSkills || DEFAULT_SECTION_NAMES.softSkills;
    $("#languagesSection h2").textContent = sectionNames.languages || DEFAULT_SECTION_NAMES.languages;
    $("#hobbiesSection h2").textContent = sectionNames.hobbies || DEFAULT_SECTION_NAMES.hobbies;
    $("#projectsSection h2").textContent = sectionNames.projects || DEFAULT_SECTION_NAMES.projects;
    $("#certificationsSection h2").textContent = sectionNames.certifications || DEFAULT_SECTION_NAMES.certifications;

    [
      ["summary", "#summarySection h2"],
      ["education", "#educationSection h2"],
      ["experience", "#experienceSection h2"],
      ["technicalSkills", "#technicalSkillsSection h2"],
      ["softSkills", "#softSkillsSection h2"],
      ["languages", "#languagesSection h2"],
      ["hobbies", "#hobbiesSection h2"],
      ["projects", "#projectsSection h2"],
      ["certifications", "#certificationsSection h2"]
    ].forEach(([key, selector]) => {
      $(selector).dataset.inlineSectionName = key;
    });
    applySectionOrder(data);
    setInlineEditingEnabled(paper, false);
    updateProgress(data);
  }

  function fitResumeToPage() {
    const paper = $("#resumePaper");
    const pageIndicator = $("#pageIndicator");
    const minimumScale = 0.55;
    const bottomSpacing = 12;
    const previewTransform = paper.style.transform;
    const previewTransition = paper.style.transition;
    let scale = 1;

    paper.style.transition = "none";
    paper.style.transform = "none";
    paper.style.setProperty("--resume-fit-scale", "1");
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const paperTop = paper.getBoundingClientRect().top;
      const contentElements = [
        ...paper.querySelectorAll(".resume-header, .resume-section:not([hidden])")
      ];
      const contentBottom = Math.max(
        ...contentElements.map(element => element.getBoundingClientRect().bottom - paperTop)
      );
      const availableBottom = paper.clientHeight - parseFloat(getComputedStyle(paper).paddingBottom) - bottomSpacing;
      if (contentBottom <= availableBottom) break;

      const nextScale = Math.max(minimumScale, scale * availableBottom / contentBottom * 0.995);
      if (nextScale === scale) break;
      scale = nextScale;
      paper.style.setProperty("--resume-fit-scale", String(scale));
    }

    const paperTop = paper.getBoundingClientRect().top;
    const contentBottom = Math.max(
      ...[...paper.querySelectorAll(".resume-header, .resume-section:not([hidden])")]
        .map(element => element.getBoundingClientRect().bottom - paperTop)
    );
    const availableBottom = paper.clientHeight - parseFloat(getComputedStyle(paper).paddingBottom) - bottomSpacing;
    const fits = contentBottom <= availableBottom;
    const percentage = Math.round(scale * 100);
    pageIndicator.textContent = fits
      ? scale < 0.995 ? `A4 · Auto-fit ${percentage}%` : "A4 · 1 page"
      : "A4 · Shorten content";
    pageIndicator.title = fits
      ? "All resume sections fit on one A4 page."
      : "Some content exceeds one page. Shorten descriptions or remove entries to keep the resume readable.";
    pageIndicator.dataset.fit = fits ? "true" : "false";
    paper.style.transform = previewTransform;
    paper.style.transition = previewTransition;
  }

  function scheduleResumeFit() {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(fitResumeToPage);
  }

  function updateProgress(data) {
    const checks = [
      !!data.fullName, !!data.jobTitle, !!data.email || !!data.phone, !!data.summary,
      data.education.some(item => item.degree || item.school), !!(data.technicalSkills || data.softSkills || data.skills),
      data.experience.some(item => item.role || item.company), !!data.languages, !!data.hobbies,
      data.projects.some(item => item.name)
    ];
    if (data.certifications.some(item => Object.values(item).some(Boolean))) {
      checks.push(data.certifications.some(item => item.name && item.issuer));
    }
    if (data.customSections.some(section => section.title || section.content)) {
      checks.push(data.customSections.some(section => section.title && section.content));
    }
    const percent = Math.round(checks.filter(Boolean).length / checks.length * 100);
    $("#progressPercent").textContent = `${percent}%`;
    $("#progressBar").style.width = `${percent}%`;
    $("#progressHint").textContent = percent === 0 ? "Add your details to get started." :
      percent >= 88 ? "Great work — your resume is taking shape!" :
      percent >= 63 ? "Nice progress. Add any remaining details." :
      "A few details can make a big difference.";
  }

  function setMobileEditorSections() {
    const mark = (key, selectors) => selectors.forEach(selector => {
      const element = $(selector);
      if (element) element.dataset.mobileSection = key;
    });

    mark("personalDetails", [
      "#editorPersonalDetails",
      "#resumeImport",
      "#resumeForm > .form-grid:first-child"
    ]);
    mark("summary", ["#editorSummary", '[name="summary"]']);
    mark("education", ["#editorEducation", "#educationList"]);
    mark("experience", ["#editorExperience", "#experienceList"]);
    mark("projects", ["#editorProjects", "#projectList"]);
    mark("certifications", ["#editorCertifications", "#certificationList"]);
    mark("technicalSkills", [
      "#editorSkills",
      '[data-section-name="technicalSkills"]',
      '[name="technicalSkills"]'
    ]);
    mark("softSkills", [
      '[data-section-name="softSkills"]',
      '[name="softSkills"]'
    ]);
    mark("languages", ["#editorLanguages", '[name="languages"]']);
    mark("hobbies", ["#editorHobbies", '[data-section-name="hobbiesField"]', '[name="hobbies"]']);

    const customHeading = $('[data-section-name="customSections"]')?.closest(".section-heading");
    if (customHeading) customHeading.dataset.mobileSection = "achievements";
    const customHelp = $("#customSectionList")?.previousElementSibling;
    if (customHelp?.classList.contains("section-help")) customHelp.dataset.mobileSection = "achievements";
    mark("achievements", ["#customSectionList"]);

    const designHeading = $('[data-section-name="design"]')?.closest(".section-heading");
    if (designHeading) designHeading.dataset.mobileSection = "design";
    mark("design", ["#resumeForm > .customize-grid", "#resumeForm > .editor-actions"]);
    $$("#resumeForm > .form-divider").forEach(divider => divider.dataset.mobileSeparator = "true");

    const summaryField = $('[name="summary"]');
    const directFields = [
      summaryField,
      $('[name="technicalSkills"]'),
      $('[name="softSkills"]'),
      $('[name="languages"]'),
      $('[name="hobbies"]')
    ];
    directFields.forEach(field => {
      const label = field?.closest("label");
      if (label?.classList.contains("field")) {
        label.dataset.mobileSection = field.name === "summary" ? "summary" :
          field.name === "technicalSkills" ? "technicalSkills" :
          field.name === "softSkills" ? "softSkills" :
          field.name === "languages" ? "languages" : "hobbies";
      }
    });
    $('[data-section-name="technicalSkills"]')?.closest("label")?.setAttribute("data-mobile-section", "technicalSkills");
    $('[data-section-name="softSkills"]')?.closest("label")?.setAttribute("data-mobile-section", "softSkills");
    $('[data-section-name="hobbiesField"]')?.closest("label")?.setAttribute("data-mobile-section", "hobbies");
  }

  function isMobileEditorSectionComplete(key, data) {
    if (key === "personalDetails") return !!data.fullName && !!(data.email || data.phone);
    if (key === "summary") return !!data.summary;
    if (key === "education") return data.education.some(item => item.degree || item.school);
    if (key === "technicalSkills") return !!data.technicalSkills.trim();
    if (key === "softSkills") return !!data.softSkills.trim();
    if (key === "experience") return data.experience.some(item => item.role || item.company);
    if (key === "projects") return data.projects.some(item => item.name);
    if (key === "certifications") return data.certifications.some(item => item.name);
    if (key === "achievements") return data.customSections.some(section =>
      /award|achievement/i.test(section.title) && !!section.content
    );
    if (key === "languages") return !!data.languages.trim();
    if (key === "hobbies") return !!data.hobbies.trim();
    return true;
  }

  function setActiveMobileSection(index) {
    mobileSectionIndex = Math.max(0, Math.min(index, MOBILE_EDITOR_SECTIONS.length - 1));
    const activeKey = MOBILE_EDITOR_SECTIONS[mobileSectionIndex].key;
    $$("[data-mobile-section]").forEach(element => {
      element.classList.toggle("is-mobile-section-hidden", element.dataset.mobileSection !== activeKey);
    });
    renderMobileSectionNavigation(getData());
  }

  function renderMobileSectionNavigation(data = getData()) {
    const list = $("#mobileSectionList");
    if (!list) return;
    list.innerHTML = MOBILE_EDITOR_SECTIONS.map((section, index) => {
      const complete = isMobileEditorSectionComplete(section.key, data);
      return `<li><button type="button" class="mobile-section-link${index === mobileSectionIndex ? " is-active" : ""}" data-mobile-section-index="${index}"${index === mobileSectionIndex ? ' aria-current="step"' : ""}>
        <span>${escapeHTML(section.label)}</span>
        <small class="${complete ? "is-complete" : ""}">${complete ? "Complete" : "Needs info"}</small>
      </button></li>`;
    }).join("");
    $("#mobileSectionCount").textContent = `${mobileSectionIndex + 1} of ${MOBILE_EDITOR_SECTIONS.length}`;
    $("#mobileSectionPrevious").disabled = mobileSectionIndex === 0;
    $("#mobileSectionNext").disabled = mobileSectionIndex === MOBILE_EDITOR_SECTIONS.length - 1;
  }

  function setEditMode(enabled) {
    editMode = enabled;
    const workspace = $("#resume-workspace");
    workspace.dataset.editMode = enabled ? "on" : "off";
    const toggle = $("#editModeToggle");
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = `Edit Mode: ${enabled ? "On" : "Off"}`;
    const mobileToggle = $("#mobileEditModeToggle");
    mobileToggle.setAttribute("aria-pressed", String(enabled));
    mobileToggle.textContent = `Edit Mode: ${enabled ? "On" : "Off"}`;
    if (!enabled) {
      setInlineEditingEnabled($("#resumePaper"), false);
      mobilePreviewVisible = true;
      $("#resumeExportMenu").hidden = true;
    } else {
      mobilePreviewVisible = false;
    }
    updateResponsiveControls();
  }

  function updateResponsiveControls() {
    const isMobile = window.matchMedia("(max-width: 760px)").matches;
    const previewHidden = isMobile && editMode && !mobilePreviewVisible;
    $("#resume-workspace").toggleAttribute("data-mobile-preview-hidden", previewHidden);
    $("#previewVisibilityToggle").setAttribute("aria-expanded", String(!previewHidden));
    $("#previewVisibilityToggle").textContent = previewHidden ? "Show Preview" : "Hide Preview";
    if (!isMobile || !editMode) mobilePreviewVisible = !isMobile || !editMode;
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getData()));
      $("#saveStatus").textContent = "Saved locally";
    } catch {
      $("#saveStatus").textContent = "Session only";
    }
  }

  function refresh() {
    ["technicalSkills", "softSkills", "languages", "hobbies"].forEach(syncTagGroup);
    const data = getData();
    sectionSettings = normalizeSectionSettings(sectionSettings, data.customSections);
    data.sectionSettings = { order: [...sectionSettings.order], hidden: [...sectionSettings.hidden] };
    renderPreview(data);
    scheduleResumeFit();
    renderManageSections(data);
    renderMobileSectionNavigation(data);
    saveData();
  }

  function populateForm(data) {
    ["fullName", "jobTitle", "email", "phone", "location", "website", "summary", "technicalSkills", "softSkills", "languages", "hobbies"].forEach(name => {
      if (form.elements.namedItem(name)) form.elements.namedItem(name).value = data[name] ?? "";
    });
    const sectionNames = { ...DEFAULT_SECTION_NAMES, ...(data.sectionNames || {}) };
    $$("[data-section-name]").forEach(input => {
      const key = input.dataset.sectionName;
      input.value = sectionNames[key] || DEFAULT_SECTION_NAMES[key] || "";
    });
    if (!data.technicalSkills && data.skills) {
      form.elements.namedItem("technicalSkills").value = data.skills;
    }
    $("#templateSelect").value = TEMPLATES.some(template => template.id === data.template) ? data.template : "modern";
    $("#accentColor").value = data.accent || "#5865e8";
    photoData = typeof data.photoData === "string" &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(data.photoData) ? data.photoData : "";
    $("#photoInput").value = "";
    ["technicalSkills", "softSkills", "languages", "hobbies"].forEach(syncTagGroup);
    renderRepeatList("education", Array.isArray(data.education) ? data.education : []);
    renderRepeatList("experience", Array.isArray(data.experience) ? data.experience : []);
    renderRepeatList("project", Array.isArray(data.projects) ? data.projects : []);
    renderRepeatList("certification", Array.isArray(data.certifications) ? data.certifications : []);
    const customSections = normalizeCustomSections(Array.isArray(data.customSections) ? data.customSections : []);
    sectionSettings = normalizeSectionSettings(data.sectionSettings, customSections);
    renderCustomSections(customSections);
    refresh();
  }

  function addItem(type) {
    const existing = readRepeat(type);
    if (existing.length >= 10) {
      showToast("You can add up to 10 items in each section.");
      return;
    }
    const empty = type === "education" ? { degree: "", school: "", date: "", details: "" } :
      type === "experience" ? { role: "", company: "", date: "", details: "" } :
      type === "certification" ? { name: "", issuer: "", date: "", details: "" } :
      { name: "", date: "", details: "" };
    existing.push(empty);
    renderRepeatList(type, existing);
    refresh();
  }

  function removeItem(type, index) {
    const existing = readRepeat(type);
    existing.splice(index, 1);
    renderRepeatList(type, existing);
    refresh();
  }

  function moveRepeatItem(type, index, direction) {
    const items = readRepeat(type);
    const destination = index + direction;
    if (destination < 0 || destination >= items.length) return;
    [items[index], items[destination]] = [items[destination], items[index]];
    renderRepeatList(type, items);
    refresh();
    $(`#${type}List .repeat-card[data-index="${destination}"] [data-key]`)?.focus();
  }

  function addCustomSection() {
    const sections = readCustomSections();
    if (sections.length >= 10) {
      showToast("You can add up to 10 custom sections.");
      return;
    }
    const section = { id: createSectionId(), title: "", content: "" };
    sections.push(section);
    sectionSettings.order.push(getManagedSectionKey(section));
    renderCustomSections(sections);
    refresh();
    const titleInput = $("#customSectionList .custom-section-card:last-child [data-custom-title]");
    titleInput?.focus();
  }

  function removeCustomSection(index) {
    const sections = readCustomSections();
    const [removed] = sections.splice(index, 1);
    if (removed) {
      const key = getManagedSectionKey(removed);
      sectionSettings.order = sectionSettings.order.filter(item => item !== key);
      sectionSettings.hidden = sectionSettings.hidden.filter(item => item !== key);
    }
    renderCustomSections(sections);
    refresh();
  }

  function addSubjectRow(focus = true) {
    const rows = $("#subjectRows");
    const row = document.createElement("div");
    row.className = "subject-row";
    row.innerHTML = `
      <label class="tool-field"><span>Grade point</span><input class="subject-grade" type="number" min="0" max="10" step="0.01" placeholder="0–10" inputmode="decimal" required></label>
      <label class="tool-field"><span>Credits</span><input class="subject-credit" type="number" min="0.01" step="any" placeholder="e.g. 3" inputmode="decimal" required></label>
      <button type="button" class="remove-subject" aria-label="Remove subject">×</button>`;
    rows.appendChild(row);
    if (focus) row.querySelector(".subject-grade").focus();
  }

  function setToolResult(element, message, isError = false) {
    element.textContent = message;
    if (isError) element.dataset.error = "true";
    else delete element.dataset.error;
  }

  function calculateWeightedCgpa() {
    const rows = $$(".subject-row", $("#subjectRows"));
    const result = $("#cgpaResult");
    if (!rows.length) {
      setToolResult(result, "Add at least one subject to calculate your CGPA.", true);
      return;
    }

    let weightedTotal = 0;
    let creditTotal = 0;
    for (const row of rows) {
      const grade = $(".subject-grade", row).valueAsNumber;
      const credits = $(".subject-credit", row).valueAsNumber;
      if (!Number.isFinite(grade) || grade < 0 || grade > 10 || !Number.isFinite(credits) || credits <= 0) {
        setToolResult(result, "Enter a grade point from 0 to 10 and a credit value above 0 for every subject.", true);
        return;
      }
      weightedTotal += grade * credits;
      creditTotal += credits;
    }
    setToolResult(result, `Weighted CGPA: ${(weightedTotal / creditTotal).toFixed(2)} / 10 · ${creditTotal} total credits`);
  }

  function convertCgpaToPercentage() {
    const cgpa = $("#conversionCgpa").valueAsNumber;
    const factor = $("#conversionFactor").valueAsNumber;
    const result = $("#conversionResult");
    if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10 || !Number.isFinite(factor) || factor <= 0 || factor > 10) {
      setToolResult(result, "Enter a CGPA from 0 to 10 and a multiplier above 0.", true);
      return;
    }
    setToolResult(result, `Estimated percentage: ${(cgpa * factor).toFixed(2)}%`);
  }

  function calculateMarksPercentage() {
    const obtained = $("#marksObtained").valueAsNumber;
    const total = $("#marksTotal").valueAsNumber;
    const result = $("#percentageResult");
    if (!Number.isFinite(obtained) || !Number.isFinite(total) || total <= 0 || obtained < 0 || obtained > total) {
      setToolResult(result, "Enter valid marks, with marks obtained no greater than the total.", true);
      return;
    }
    setToolResult(result, `Percentage: ${(obtained / total * 100).toFixed(2)}%`);
  }

  const PLANNER_STORAGE_KEY = "resumecraft-study-plan-v1";
  let studyTasks = [];

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function saveStudyTasks() {
    const status = $("#plannerSaveStatus");
    try {
      localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(studyTasks));
      status.textContent = "Saved on this device";
      delete status.dataset.error;
    } catch {
      status.textContent = "Could not save your plan. Check available browser storage.";
      status.dataset.error = "true";
    }
  }

  function renderStudyTasks() {
    const list = $("#plannerTasks");
    const empty = $("#plannerEmpty");
    const clearButton = $("#clearCompleted");
    const remaining = studyTasks.filter(task => !task.completed);
    const completed = studyTasks.filter(task => task.completed);
    const minutes = remaining.reduce((sum, task) => sum + task.minutes, 0);

    $("#plannerRemaining").textContent = String(remaining.length);
    $("#plannerCompleted").textContent = String(completed.length);
    $("#plannerMinutes").textContent = String(minutes);
    empty.hidden = studyTasks.length > 0;
    clearButton.hidden = completed.length === 0;

    const sortedTasks = [...studyTasks].sort((a, b) =>
      Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate)
    );
    list.innerHTML = sortedTasks.map(task => {
      const dueDate = new Date(`${task.dueDate}T12:00:00`);
      const dateLabel = Number.isNaN(dueDate.getTime())
        ? task.dueDate
        : dueDate.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
      const overdue = !task.completed && task.dueDate < localDateString();
      return `<article class="planner-task${task.completed ? " is-complete" : ""}">
        <button type="button" class="task-check" data-task-toggle="${escapeHTML(task.id)}" aria-label="${task.completed ? "Reopen" : "Complete"} ${escapeHTML(task.task)}" aria-pressed="${task.completed}">${task.completed ? "✓" : ""}</button>
        <div class="planner-task-copy"><strong>${escapeHTML(task.task)}</strong><span>${escapeHTML(task.subject)} · ${task.minutes} min</span></div>
        <time class="planner-task-date${overdue ? " is-overdue" : ""}" datetime="${escapeHTML(task.dueDate)}">${overdue ? "Overdue · " : ""}${escapeHTML(dateLabel)}</time>
        <button type="button" class="planner-task-remove" data-task-remove="${escapeHTML(task.id)}" aria-label="Remove ${escapeHTML(task.task)}">×</button>
      </article>`;
    }).join("");
  }

  function loadStudyTasks() {
    const status = $("#plannerSaveStatus");
    try {
      const saved = localStorage.getItem(PLANNER_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) throw new Error("Saved plan is not a list.");
      studyTasks = parsed.filter(task =>
        task && typeof task === "object" &&
        typeof task.subject === "string" && typeof task.task === "string" &&
        typeof task.dueDate === "string" && Number.isFinite(task.minutes) && task.minutes > 0
      ).map(task => ({
        id: typeof task.id === "string" ? task.id : `${Date.now()}-${Math.random()}`,
        subject: task.subject.slice(0, 60),
        task: task.task.slice(0, 120),
        dueDate: task.dueDate,
        minutes: Math.min(1440, Math.max(1, Math.round(task.minutes))),
        completed: task.completed === true
      }));
    } catch {
      studyTasks = [];
      status.textContent = "Your saved plan could not be read. You can start a new one.";
      status.dataset.error = "true";
    }
    renderStudyTasks();
  }

  function sanitizeFileName(value) {
    return String(value || "resume").replace(/[^a-zA-Z0-9-_ ]/g, "").trim().replace(/\s+/g, "-") || "resume";
  }

  function formatPdfFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function setCompressStatus(message, state = "info") {
    const status = $("#compressStatus");
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = !message;
  }

  function clearCompressedPdf() {
    if (compressedPdfUrl) URL.revokeObjectURL(compressedPdfUrl);
    compressedPdfUrl = null;
    $("#compressDownloadButton").hidden = true;
    $("#compressDownloadButton").removeAttribute("href");
    $("#compressResult").hidden = true;
  }

  function clearCompressSelection() {
    compressPdfFile = null;
    $("#compressPdfInput").value = "";
    $("#compressPdfInput").disabled = false;
    $("#compressLevel").disabled = false;
    $("#compressFilePanel").hidden = true;
    $("#compressFileName").textContent = "";
    $("#compressFileSize").textContent = "";
    $("#compressStartButton").disabled = true;
    clearCompressedPdf();
    setCompressStatus("");
  }

  function selectCompressPdf(file) {
    clearCompressSelection();
    if (!file) return;

    const validMimeTypes = ["application/pdf", "application/x-pdf", "application/octet-stream"];
    if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && !validMimeTypes.includes(file.type))) {
      setCompressStatus("Choose a valid PDF file.", "error");
      return;
    }
    if (!file.size) {
      setCompressStatus("The selected PDF is empty.", "error");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setCompressStatus("Choose a PDF smaller than 25 MB.", "error");
      return;
    }

    compressPdfFile = file;
    $("#compressFileName").textContent = file.name;
    $("#compressFileSize").textContent = formatPdfFileSize(file.size);
    $("#compressFilePanel").hidden = false;
    $("#compressStartButton").disabled = false;
    setCompressStatus("PDF ready. Choose a compression level and start.");
  }

  async function compressSelectedPdf() {
    if (!compressPdfFile || compressingPdf) return;

    const profiles = {
      balanced: { dpi: 150, quality: 0.76 },
      strong: { dpi: 120, quality: 0.62 },
      maximum: { dpi: 96, quality: 0.48 }
    };
    const profile = profiles[$("#compressLevel").value];
    if (!profile) {
      setCompressStatus("Choose a valid compression level.", "error");
      return;
    }

    const selectedFile = compressPdfFile;
    let sourceDocument;
    let canvas;
    compressingPdf = true;
    clearCompressedPdf();
    $("#compressPdfInput").disabled = true;
    $("#compressLevel").disabled = true;
    $("#compressRemoveButton").disabled = true;
    $("#compressStartButton").disabled = true;
    setCompressStatus("Loading PDF tools…");

    try {
      const [pdfjs, pdfLib] = await Promise.all([
        loadExternalScript(
          "pdfJsScript",
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
          "pdfjsLib"
        ),
        loadExternalScript("pdfLibScript", "/vendor/pdf-lib.min.js", "PDFLib")
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      sourceDocument = await pdfjs.getDocument({
        data: new Uint8Array(await selectedFile.arrayBuffer()),
        isEvalSupported: false,
        useSystemFonts: true
      }).promise;

      if (!sourceDocument.numPages) throw new Error("This PDF does not contain any pages.");
      if (sourceDocument.numPages > 50) throw new Error("This tool supports PDFs with up to 50 pages.");

      const compressedDocument = await pdfLib.PDFDocument.create();
      for (let pageNumber = 1; pageNumber <= sourceDocument.numPages; pageNumber += 1) {
        setCompressStatus(`Compressing page ${pageNumber} of ${sourceDocument.numPages}…`);
        await new Promise(resolve => requestAnimationFrame(resolve));

        const sourcePage = await sourceDocument.getPage(pageNumber);
        const requestedScale = profile.dpi / 72;
        const requestedViewport = sourcePage.getViewport({ scale: requestedScale });
        const pixelLimitScale = Math.min(
          1,
          Math.sqrt(12000000 / (requestedViewport.width * requestedViewport.height)),
          4000 / requestedViewport.width,
          4000 / requestedViewport.height
        );
        const renderScale = requestedScale * pixelLimitScale;
        const viewport = sourcePage.getViewport({ scale: renderScale });
        canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas processing is not available in this browser.");

        try {
          await sourcePage.render({ canvasContext: context, viewport, background: "#ffffff" }).promise;
          const jpegBlob = await new Promise((resolve, reject) => {
            canvas.toBlob(blob => blob
              ? resolve(blob)
              : reject(new Error("A PDF page could not be compressed.")), "image/jpeg", profile.quality);
          });
          const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
          const image = await compressedDocument.embedJpg(jpegBytes);
          const outputPage = compressedDocument.addPage([
            viewport.width / renderScale,
            viewport.height / renderScale
          ]);
          outputPage.drawImage(image, {
            x: 0,
            y: 0,
            width: outputPage.getWidth(),
            height: outputPage.getHeight()
          });
        } finally {
          canvas.width = 0;
          canvas.height = 0;
          canvas = null;
          sourcePage.cleanup();
        }
      }

      await sourceDocument.destroy();
      sourceDocument = null;
      const compressedBytes = await compressedDocument.save({ useObjectStreams: true });
      if (!compressedBytes.length) throw new Error("The compressed PDF could not be generated.");

      compressedPdfUrl = URL.createObjectURL(new Blob([compressedBytes], { type: "application/pdf" }));
      const download = $("#compressDownloadButton");
      const fileBaseName = selectedFile.name.replace(/\.pdf$/i, "");
      download.href = compressedPdfUrl;
      download.download = `${sanitizeFileName(fileBaseName)}-compressed.pdf`;
      download.hidden = false;

      const reduction = Math.round((1 - compressedBytes.length / selectedFile.size) * 100);
      $("#compressOriginalSize").textContent = formatPdfFileSize(selectedFile.size);
      $("#compressOutputSize").textContent = formatPdfFileSize(compressedBytes.length);
      $("#compressSavings").textContent = reduction > 0
        ? `${reduction}% smaller`
        : `${Math.abs(reduction)}% larger`;
      $("#compressSavings").dataset.state = reduction > 0 ? "saved" : "warning";
      $("#compressResult").hidden = false;
      setCompressStatus(
        reduction > 0
          ? `Compression complete. The file is ${reduction}% smaller.`
          : "This PDF is already highly optimized at this level. Try a stronger compression setting.",
        reduction > 0 ? "success" : "warning"
      );
    } catch (error) {
      const message = error?.name === "PasswordException"
        ? "Unlock the password-protected PDF before compressing it."
        : error instanceof Error ? error.message : "The PDF could not be compressed.";
      setCompressStatus(message, "error");
    } finally {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (sourceDocument) await sourceDocument.destroy();
      compressingPdf = false;
      $("#compressPdfInput").disabled = false;
      $("#compressLevel").disabled = false;
      $("#compressRemoveButton").disabled = false;
      $("#compressStartButton").disabled = !compressPdfFile;
    }
  }

  function buildWordDocument() {
    const data = getData();
    const sectionNames = { ...DEFAULT_SECTION_NAMES, ...(data.sectionNames || {}) };
    const sections = [];
    const addSection = (heading, items) => {
      if (!items || !items.length) return;
      sections.push(`<h2>${escapeHTML(heading)}</h2><ul>${items.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`);
    };

    const technicalSkills = parseSkills(data.technicalSkills || data.skills || "");
    const softSkills = parseSkills(data.softSkills || "");
    const languages = parseSkills(data.languages || "");
    const hobbies = parseSkills(data.hobbies || "");
    const education = (data.education || []).filter(item => Object.values(item).some(Boolean));
    const experience = (data.experience || []).filter(item => Object.values(item).some(Boolean));
    const projects = (data.projects || []).filter(item => Object.values(item).some(Boolean));
    const certifications = (data.certifications || []).filter(item => Object.values(item).some(Boolean));
    const customSections = (data.customSections || []).filter(section => section.title || section.content);

    const summary = data.summary ? `<p>${escapeHTML(data.summary)}</p>` : "";
    const contact = [data.email, data.phone, data.location, data.website].filter(Boolean).map(item => `<div>${escapeHTML(item)}</div>`).join("");

    const educationHtml = education.map(item => `
      <div>
        <strong>${escapeHTML(item.degree || "")}</strong>
        ${item.school ? `<div>${escapeHTML(item.school)}</div>` : ""}
        ${item.date ? `<div>${escapeHTML(item.date)}</div>` : ""}
        ${item.details ? `<div>${escapeHTML(item.details)}</div>` : ""}
      </div>
    `).join("");

    const experienceHtml = experience.map(item => `
      <div>
        <strong>${escapeHTML(item.role || "")}</strong>
        ${item.company ? `<div>${escapeHTML(item.company)}</div>` : ""}
        ${item.date ? `<div>${escapeHTML(item.date)}</div>` : ""}
        ${item.details ? `<div>${escapeHTML(item.details)}</div>` : ""}
      </div>
    `).join("");

    const projectsHtml = projects.map(item => `
      <div>
        <strong>${escapeHTML(item.name || "")}</strong>
        ${item.date ? `<div>${escapeHTML(item.date)}</div>` : ""}
        ${item.details ? `<div>${escapeHTML(item.details)}</div>` : ""}
      </div>
    `).join("");

    const certificationsHtml = certifications.map(item => `
      <div>
        <strong>${escapeHTML(item.name || "")}</strong>
        ${item.issuer ? `<div>${escapeHTML(item.issuer)}</div>` : ""}
        ${item.date ? `<div>${escapeHTML(item.date)}</div>` : ""}
        ${item.details ? `<div>${escapeHTML(item.details)}</div>` : ""}
      </div>
    `).join("");

    const customSectionsHtml = customSections.map(section => `
      <section><h2>${escapeHTML(section.title || "Additional information")}</h2>
        ${section.content ? `<p>${escapeHTML(section.content).replace(/\r?\n/g, "<br>")}</p>` : ""}
      </section>
    `).join("");

    addSection(sectionNames.technicalSkills || DEFAULT_SECTION_NAMES.technicalSkills, technicalSkills);
    addSection(sectionNames.softSkills || DEFAULT_SECTION_NAMES.softSkills, softSkills);
    addSection(sectionNames.languages || DEFAULT_SECTION_NAMES.languages, languages);
    addSection(sectionNames.hobbies || DEFAULT_SECTION_NAMES.hobbies, hobbies);

    return `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${escapeHTML(data.fullName || "Resume")}</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body { font-family: Arial, Helvetica, sans-serif; color: #222; font-size: 10pt; line-height: 1.4; margin: 0; }
          h1 { font-size: 22pt; line-height: 1.15; margin: 0 0 5pt; }
          h2 { font-size: 11pt; line-height: 1.2; color: #111; margin: 12pt 0 5pt; padding-bottom: 3pt; border-bottom: 1px solid #777; text-transform: uppercase; }
          p, div, li { font-size: 10pt; }
          section { break-inside: auto; }
          ul { margin: 4pt 0 0; padding-left: 18pt; }
          li { margin-bottom: 2pt; }
          .header { border-bottom: 1px solid #555; padding-bottom: 8pt; margin-bottom: 8pt; }
          .contact { display: flex; flex-wrap: wrap; gap: 4pt 10pt; font-size: 9pt; margin-top: 4pt; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${escapeHTML(data.fullName || "Your Name")}</h1>
          ${data.jobTitle ? `<div>${escapeHTML(data.jobTitle)}</div>` : ""}
          <div class="contact">${contact}</div>
        </div>
        ${summary ? `<section><h2>${escapeHTML(getSummaryHeading(data.template, sectionNames))}</h2>${summary}</section>` : ""}
        ${experienceHtml ? `<section><h2>${escapeHTML(sectionNames.experience || DEFAULT_SECTION_NAMES.experience)}</h2>${experienceHtml}</section>` : ""}
        ${educationHtml ? `<section><h2>${escapeHTML(sectionNames.education || DEFAULT_SECTION_NAMES.education)}</h2>${educationHtml}</section>` : ""}
        ${technicalSkills.length ? `<section><h2>${escapeHTML(sectionNames.technicalSkills || DEFAULT_SECTION_NAMES.technicalSkills)}</h2><ul>${technicalSkills.map(skill => `<li>${escapeHTML(skill)}</li>`).join("")}</ul></section>` : ""}
        ${softSkills.length ? `<section><h2>${escapeHTML(sectionNames.softSkills || DEFAULT_SECTION_NAMES.softSkills)}</h2><ul>${softSkills.map(skill => `<li>${escapeHTML(skill)}</li>`).join("")}</ul></section>` : ""}
        ${languages.length ? `<section><h2>${escapeHTML(sectionNames.languages || DEFAULT_SECTION_NAMES.languages)}</h2><ul>${languages.map(language => `<li>${escapeHTML(language)}</li>`).join("")}</ul></section>` : ""}
        ${hobbies.length ? `<section><h2>${escapeHTML(sectionNames.hobbies || DEFAULT_SECTION_NAMES.hobbies)}</h2><ul>${hobbies.map(item => `<li>${escapeHTML(item)}</li>`).join("")}</ul></section>` : ""}
        ${certificationsHtml ? `<section><h2>${escapeHTML(sectionNames.certifications || DEFAULT_SECTION_NAMES.certifications)}</h2>${certificationsHtml}</section>` : ""}
        ${projectsHtml ? `<section><h2>${escapeHTML(sectionNames.projects || DEFAULT_SECTION_NAMES.projects)}</h2>${projectsHtml}</section>` : ""}
        ${customSectionsHtml}
      </body>
    </html>`;
  }

  function downloadPDF() {
    const name = getFormValue("fullName");
    if (!name) {
      form.elements.namedItem("fullName").focus();
      showToast("Please enter your name before downloading.");
      return;
    }
    showToast("Choose “Save as PDF” in the print window.");
    window.setTimeout(() => window.print(), 180);
  }

  async function downloadResumeImage(format) {
    const name = getFormValue("fullName");
    if (!name) {
      form.elements.namedItem("fullName").focus();
      showToast("Please enter your name before downloading.");
      return;
    }

    const exportMenu = $("#resumeExportMenu");
    const paper = $("#resumePaper");
    const inlineEditing = paper.hasAttribute("data-inline-editing");
    const styleProperties = ["width", "max-width", "min-height", "height", "aspect-ratio", "zoom", "transform", "transition", "box-shadow", "--resume-fit-scale"];
    const previousStyles = new Map(styleProperties.map(property => [property, paper.style.getPropertyValue(property)]));
    const button = $(`[data-image-format="${format}"]`, exportMenu);
    button.disabled = true;
    button.textContent = "Preparing image…";
    setInlineEditingEnabled(paper, false);

    try {
      const renderCanvas = await loadExternalScript("html2canvasScript", "/vendor/html2canvas.min.js", "html2canvas");
      if (document.fonts?.ready) await document.fonts.ready;
      const resumeImages = [...paper.querySelectorAll("img")].filter(image => image.hasAttribute("src"));
      await Promise.all(resumeImages.map(image => image.decode()));

      paper.style.setProperty("width", "595px");
      paper.style.setProperty("max-width", "none");
      paper.style.setProperty("min-height", "842px");
      paper.style.setProperty("height", "auto");
      paper.style.setProperty("aspect-ratio", "auto");
      paper.style.setProperty("zoom", "1");
      paper.style.setProperty("transform", "none");
      paper.style.setProperty("transition", "none");
      paper.style.setProperty("box-shadow", "none");
      paper.style.setProperty("--resume-fit-scale", "1");
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const { width, height } = paper.getBoundingClientRect();
      const maxCanvasSide = 16000;
      const maxCanvasArea = 16000000;
      const scale = Math.min(
        3,
        maxCanvasSide / Math.max(width, height),
        Math.sqrt(maxCanvasArea / (width * height))
      );
      const canvas = await renderCanvas(paper, {
        scale,
        backgroundColor: "#ffffff",
        useCORS: true,
        allowTaint: false,
        logging: false,
        windowWidth: 1100,
        windowHeight: Math.max(1400, paper.scrollHeight + 100)
      });
      const mimeType = format === "jpeg" ? "image/jpeg" : "image/png";
      const blob = await new Promise((resolve, reject) => canvas.toBlob(
        result => result ? resolve(result) : reject(new Error("The browser could not create the resume image.")),
        mimeType,
        format === "jpeg" ? 0.96 : undefined
      ));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${sanitizeFileName(name)}-resume.${format === "jpeg" ? "jpg" : "png"}`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(`Resume downloaded as ${format === "jpeg" ? "JPG" : "PNG"}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The resume image could not be created.";
      showToast(`Image export failed: ${message}`);
    } finally {
      styleProperties.forEach(property => {
        const previousValue = previousStyles.get(property);
        if (previousValue) paper.style.setProperty(property, previousValue);
        else paper.style.removeProperty(property);
      });
      setInlineEditingEnabled(paper, inlineEditing && editMode);
      button.disabled = false;
      button.textContent = format === "jpeg" ? "Download as JPG" : "Download as PNG";
      scheduleResumeFit();
    }
  }

  function downloadWord() {
    const data = getData();
    const name = data.fullName || "resume";
    const html = buildWordDocument();
    const blob = new Blob([html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${sanitizeFileName(name)}-A1Resumecraft.doc`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast("Word file downloaded.");
  }

  $("#resumeImportInput").addEventListener("change", async event => {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    const uploadButton = $(".resume-import-button");
    input.disabled = true;
    uploadButton.textContent = "Reading…";
    setImportStatus("Preparing to read your resume…");
    try {
      await importResume(file);
    } catch (error) {
      const message = error.message || "The selected resume could not be read.";
      setImportStatus(message, true);
      showToast(message);
    } finally {
      input.value = "";
      input.disabled = false;
      uploadButton.textContent = "Upload resume";
    }
  });

  form.addEventListener("input", event => {
    if (event.target.matches("[data-key]")) {
      refresh();
      return;
    }
    if (event.target.matches("[data-tag-input]")) {
      return;
    }
    refresh();
  });
  form.addEventListener("change", event => {
    if (event.target.matches("[data-tag-input]")) {
      return;
    }
    refresh();
  });
  $("#resumePaper").addEventListener("input", event => {
    if (!(event.target instanceof Element)) return;
    const editable = event.target.closest("[data-inline-editable]");
    if (editable) syncInlineText(editable);
  });
  $("#resumePaper").addEventListener("focusout", event => {
    if (!(event.target instanceof Element)) return;
    const editable = event.target.closest("[data-inline-editable]");
    if (!editable) return;
    editable.textContent = readInlineText(editable);
    refresh();
  });
  $("#inlineEditToggle").addEventListener("click", event => {
    const enabled = event.currentTarget.getAttribute("aria-pressed") !== "true";
    setInlineEditingEnabled($("#resumePaper"), enabled);
    if (enabled) $("#inlineEditHint").hidden = false;
  });
  $("#editModeToggle").addEventListener("click", () => setEditMode(!editMode));
  $("#mobileEditModeToggle").addEventListener("click", () => setEditMode(!editMode));
  $("#previewVisibilityToggle").addEventListener("click", () => {
    mobilePreviewVisible = !mobilePreviewVisible;
    updateResponsiveControls();
  });
  $("#mobileSectionList").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-mobile-section-index]");
    if (button) setActiveMobileSection(Number(button.dataset.mobileSectionIndex));
  });
  $("#mobileSectionPrevious").addEventListener("click", () => setActiveMobileSection(mobileSectionIndex - 1));
  $("#mobileSectionNext").addEventListener("click", () => setActiveMobileSection(mobileSectionIndex + 1));
  $("#resumeExportMenu").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-image-format]");
    if (!button) return;
    downloadResumeImage(button.dataset.imageFormat);
  });
  $("#resumePaper").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    $("#resumeExportMenu").hidden = false;
    const paper = $("#resumePaper");
    const editable = event.target.closest("[data-inline-field], [data-inline-entry], [data-inline-skill], [data-inline-section-name], [data-inline-custom]");
    if (editable) {
      if (!editMode) return;
      if (!paper.hasAttribute("data-inline-editing")) setInlineEditingEnabled(paper, true);
      editable.focus();
      const section = editable.closest("[data-preview-section]");
      if (section) updateSectionTip(section.dataset.previewSection.startsWith("custom:") ? "custom" : section.dataset.previewSection);
      return;
    }
    const section = event.target.closest("[data-preview-section]");
    if (section && editMode) focusEditorSection(section.dataset.previewSection);
  });
  $("#resumePaper").addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && event.target === $("#resumePaper")) {
      event.preventDefault();
      $("#resumeExportMenu").hidden = false;
    }
  });
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    if (!event.target.closest("#resumePaper, #resumeExportMenu")) $("#resumeExportMenu").hidden = true;
  });
  $("#saveChangesButton").addEventListener("click", () => {
    refresh();
    showToast("Resume changes saved on this device.");
  });
  $("#manageAddSection").addEventListener("click", addCustomSection);
  $("#manageSectionList").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const toggle = event.target.closest("[data-section-toggle]");
    if (toggle) {
      const key = toggle.dataset.sectionToggle;
      updateSectionTip(key.startsWith("custom:") ? "custom" : key);
      setSectionEnabled(key, toggle.getAttribute("aria-checked") !== "true");
      return;
    }
    const editButton = event.target.closest("[data-section-edit]");
    if (editButton) {
      focusEditorSection(editButton.dataset.sectionEdit);
      return;
    }
    const moveButton = event.target.closest("[data-section-move]");
    if (moveButton) {
      moveManagedSection(moveButton.dataset.sectionKey, moveButton.dataset.sectionMove === "up" ? -1 : 1);
      return;
    }
    const deleteButton = event.target.closest("[data-section-delete]");
    if (deleteButton) {
      const key = deleteButton.dataset.sectionDelete;
      const sectionId = key.startsWith("custom:") ? key.slice("custom:".length) :
        readCustomSections().find(section => getManagedSectionKey(section) === key)?.id;
      const sectionIndex = readCustomSections().findIndex(section => section.id === sectionId);
      if (sectionIndex >= 0) removeCustomSection(sectionIndex);
    }
  });
  $("#manageSectionList").addEventListener("dragstart", event => {
    const item = event.target instanceof Element ? event.target.closest("[data-managed-section]") : null;
    if (!item || event.target.closest("button, input")) return;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.dataset.managedSection);
    }
    item.classList.add("is-dragging");
  });
  $("#manageSectionList").addEventListener("dragover", event => {
    const item = event.target instanceof Element ? event.target.closest("[data-managed-section]") : null;
    if (item) event.preventDefault();
  });
  $("#manageSectionList").addEventListener("drop", event => {
    const item = event.target instanceof Element ? event.target.closest("[data-managed-section]") : null;
    if (!item) return;
    event.preventDefault();
    const sourceKey = event.dataTransfer?.getData("text/plain");
    reorderSections(sourceKey, item.dataset.managedSection);
  });
  $("#manageSectionList").addEventListener("dragend", event => {
    if (event.target instanceof Element) event.target.closest("[data-managed-section]")?.classList.remove("is-dragging");
  });
  $("#manageSectionList").addEventListener("focusin", event => {
    if (!(event.target instanceof Element)) return;
    const item = event.target.closest("[data-managed-section]");
    if (item) updateSectionTip(item.dataset.managedSection.startsWith("custom:") ? "custom" : item.dataset.managedSection);
  });
  $("#templateFilters").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const filterButton = event.target.closest("[data-template-filter]");
    if (!filterButton) return;
    selectedTemplateFilter = filterButton.dataset.templateFilter;
    $$(".template-filter", $("#templateFilters")).forEach(button => {
      const isActive = button === filterButton;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    renderTemplateGallery();
  });
  $("#templateGrid").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const colorButton = event.target.closest("[data-template-accent]");
    if (colorButton) {
      setTemplateAccent(colorButton.dataset.templateAccent);
      return;
    }
    const previewButton = event.target.closest("[data-template-preview]");
    if (previewButton) {
      useTemplate(previewButton.dataset.templatePreview);
      return;
    }
    const useButton = event.target.closest("[data-template-use]");
    if (useButton) {
      useTemplate(useButton.dataset.templateUse);
      return;
    }
    const templateCard = event.target.closest("[data-template-card]");
    if (templateCard) useTemplate(templateCard.dataset.templateCard);
  });
  $("#previewColorOptions").addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const colorButton = event.target.closest("[data-template-accent]");
    if (colorButton) setTemplateAccent(colorButton.dataset.templateAccent);
  });
  $("#closeTemplatePreview").addEventListener("click", () => $("#templatePreviewDialog").close());
  $("#usePreviewTemplate").addEventListener("click", () => {
    if (activePreviewTemplate) useTemplate(activePreviewTemplate);
  });
  $("#templateSelect").addEventListener("change", () => {
    refresh();
    renderTemplateGallery();
  });
  $("#compressPdfInput").addEventListener("change", event => {
    selectCompressPdf(event.currentTarget.files[0]);
  });
  $("#compressDropzone").addEventListener("dragover", event => {
    event.preventDefault();
    $("#compressDropzone").classList.add("is-dragging");
  });
  $("#compressDropzone").addEventListener("dragleave", () => {
    $("#compressDropzone").classList.remove("is-dragging");
  });
  $("#compressDropzone").addEventListener("drop", event => {
    event.preventDefault();
    $("#compressDropzone").classList.remove("is-dragging");
    selectCompressPdf(event.dataTransfer.files[0]);
  });
  $("#compressRemoveButton").addEventListener("click", clearCompressSelection);
  $("#compressLevel").addEventListener("change", () => {
    clearCompressedPdf();
    if (compressPdfFile) setCompressStatus("Settings updated. Compress the PDF again to apply them.");
  });
  $("#compressStartButton").addEventListener("click", compressSelectedPdf);
  $("#accentColor").addEventListener("input", refresh);
  $("#photoInput").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      event.target.value = "";
      showToast("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      event.target.value = "";
      showToast("Choose an image smaller than 10 MB.");
      return;
    }

    const loadId = ++photoLoadId;
    const imageUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("The selected photo could not be opened."));
        image.src = imageUrl;
      });
      if (loadId !== photoLoadId) return;
      const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Photo processing is not available in this browser.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      photoData = canvas.toDataURL("image/jpeg", 0.82);
      refresh();
    } catch (error) {
      if (loadId === photoLoadId) {
        event.target.value = "";
        showToast(error.message || "The selected photo could not be processed.");
      }
    } finally {
      URL.revokeObjectURL(imageUrl);
    }
  });
  $("#removePhoto").addEventListener("click", () => {
    photoLoadId += 1;
    photoData = "";
    $("#photoInput").value = "";
    refresh();
  });
  $("#addEducation").addEventListener("click", () => addItem("education"));
  $("#addExperience").addEventListener("click", () => addItem("experience"));
  $("#addProject").addEventListener("click", () => addItem("project"));
  $("#addCertification").addEventListener("click", () => addItem("certification"));
  $("#addCustomSection").addEventListener("click", addCustomSection);
  $("#addSubject").addEventListener("click", addSubjectRow);
  $("#calculateCgpa").addEventListener("click", calculateWeightedCgpa);
  $("#convertCgpa").addEventListener("click", convertCgpaToPercentage);
  $("#calculatePercentage").addEventListener("click", calculateMarksPercentage);
  $("#plannerForm").addEventListener("submit", event => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!formElement.reportValidity()) return;
    const subject = $("#plannerSubject").value.trim();
    const task = $("#plannerTask").value.trim();
    const minutes = $("#plannerMinutesInput").valueAsNumber;
    if (!subject) {
      $("#plannerSubject").setCustomValidity("Please enter a subject.");
      $("#plannerSubject").reportValidity();
      return;
    }
    if (!task) {
      $("#plannerTask").setCustomValidity("Please enter a study task.");
      $("#plannerTask").reportValidity();
      return;
    }
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      $("#plannerMinutesInput").setCustomValidity("Enter focus time between 1 and 1,440 minutes.");
      $("#plannerMinutesInput").reportValidity();
      return;
    }
    studyTasks.push({
      id: window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      subject,
      task,
      dueDate: $("#plannerDueDate").value,
      minutes: Math.round(minutes),
      completed: false
    });
    formElement.reset();
    $("#plannerMinutesInput").value = "30";
    renderStudyTasks();
    saveStudyTasks();
    $("#plannerSubject").focus();
  });
  ["plannerSubject", "plannerTask", "plannerMinutesInput"].forEach(id => {
    $(`#${id}`).addEventListener("input", event => event.currentTarget.setCustomValidity(""));
  });
  $("#plannerDueDate").min = localDateString();
  $("#clearCompleted").addEventListener("click", () => {
    studyTasks = studyTasks.filter(task => !task.completed);
    renderStudyTasks();
    saveStudyTasks();
  });
  document.addEventListener("click", event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const removeSubject = target.closest(".remove-subject");
    if (removeSubject) {
      removeSubject.closest(".subject-row").remove();
      return;
    }
    const toggleTask = target.closest("[data-task-toggle]");
    if (toggleTask) {
      const task = studyTasks.find(item => item.id === toggleTask.dataset.taskToggle);
      if (task) task.completed = !task.completed;
      renderStudyTasks();
      saveStudyTasks();
      return;
    }
    const removeTask = target.closest("[data-task-remove]");
    if (removeTask) {
      studyTasks = studyTasks.filter(task => task.id !== removeTask.dataset.taskRemove);
      renderStudyTasks();
      saveStudyTasks();
      return;
    }
    const addButton = event.target.closest("[data-tag-add]");
    if (addButton) {
      addTagToGroup(addButton.dataset.tagAdd);
      return;
    }
    const removeButton = event.target.closest("[data-tag-remove]");
    if (removeButton) {
      removeTagFromGroup(removeButton.dataset.tagRemove, removeButton.dataset.tagValue);
      return;
    }
    const itemRemoveButton = event.target.closest("[data-remove]");
    if (itemRemoveButton) {
      removeItem(itemRemoveButton.dataset.remove, Number(itemRemoveButton.dataset.index));
      return;
    }
    const repeatMoveButton = event.target.closest("[data-repeat-move]");
    if (repeatMoveButton) {
      moveRepeatItem(repeatMoveButton.dataset.type, Number(repeatMoveButton.dataset.index), repeatMoveButton.dataset.repeatMove === "up" ? -1 : 1);
      return;
    }
    const customRemoveButton = event.target.closest("[data-custom-remove]");
    if (customRemoveButton) removeCustomSection(Number(customRemoveButton.dataset.customRemove));
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    const input = event.target.closest("[data-tag-input]");
    if (!input) return;
    event.preventDefault();
    addTagToGroup(input.dataset.tagInput);
  });
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const templateLaunch = event.target.closest("[data-template-launch]");
    if (templateLaunch) {
      event.preventDefault();
      useTemplate(templateLaunch.dataset.templateLaunch);
      setNavigationMenuOpen(false);
      return;
    }
    const link = event.target.closest("[data-view-link]");
    if (!link) return;
    event.preventDefault();
    navigateToView(link.dataset.viewLink);
    setNavigationMenuOpen(false);
  });
  mobileMenuToggle.addEventListener("click", () => {
    setNavigationMenuOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true");
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !$("#resumeExportMenu").hidden) {
      $("#resumeExportMenu").hidden = true;
      return;
    }
    if (event.key === "Escape" && $("#templatePreviewDialog").open) {
      $("#templatePreviewDialog").close();
      activePreviewTemplate = null;
      return;
    }
    if (event.key === "Escape" && mobileMenuToggle.getAttribute("aria-expanded") === "true") {
      setNavigationMenuOpen(false);
      mobileMenuToggle.focus();
    }
  });
  window.addEventListener("popstate", () => {
    setNavigationMenuOpen(false);
    showView(viewFromLocation(), true);
  });
  $("#downloadTop").addEventListener("click", downloadPDF);
  $("#downloadBottom").addEventListener("click", downloadPDF);
  $("#exportWordTop").addEventListener("click", downloadWord);
  $("#exportWordBottom").addEventListener("click", downloadWord);
  $("#zoomIn").addEventListener("click", () => {
    zoom = Math.min(120, zoom + 10);
    applyZoom();
  });
  $("#zoomOut").addEventListener("click", () => {
    zoom = Math.max(70, zoom - 10);
    applyZoom();
  });
  function applyZoom() {
    $("#resumePaper").style.transform = `scale(${zoom / 100})`;
    $("#zoomLabel").textContent = `${zoom}%`;
  }
  window.addEventListener("afterprint", scheduleResumeFit);
  window.addEventListener("resize", () => {
    scheduleResumeFit();
    updateResponsiveControls();
  });
  $("#resetButton").addEventListener("click", () => {
    if (confirm("Clear all resume details? Your current edits will be replaced.")) {
      populateForm(emptyResume);
      showToast("Resume cleared.");
    }
  });

  $("#copyrightYear").textContent = String(new Date().getFullYear());

  setMobileEditorSections();
  setActiveMobileSection(0);
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const savedData = saved ? removeLegacySample(JSON.parse(saved)) : emptyResume;
    populateForm({ ...emptyResume, ...savedData });
  } catch {
    populateForm(emptyResume);
  }
  addSubjectRow(false);
  addSubjectRow(false);
  setEditMode(true);
  loadStudyTasks();
  const initialView = viewFromLocation();
  showView(initialView, initialView !== "home");
})();