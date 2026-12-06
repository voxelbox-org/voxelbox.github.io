(() => {
  "use strict";

  const content = document.querySelector("[data-cs-content]");
  const id = new URLSearchParams(location.search).get("id");
  const project = window.VOXELBOX_DATA?.PROJECTS.find(entry => entry.id === id);
  const studies = (window.VOXELBOX_DATA && window.VOXELBOX_DATA.CASE_STUDIES) || {};
  const study = project && Object.prototype.hasOwnProperty.call(studies, id) ? studies[id] : null;

  if (!content) return;
  if (!project || !study) {
    if (id) {
      const heading = content.querySelector("h1");
      if (heading) {
        heading.textContent = "Case study not found";
      } else {
        content.innerHTML = '<div class="modal-body"><h1>Case study not found</h1></div>';
      }
    }
    return;
  }

  const escape = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
  const section = (title, body) => '<section class="cs-block"><h2>' + title + "</h2>" + body + "</section>";
  const results = study.results.map(result => "<li>" + escape(result) + "</li>").join("");
  const tools = study.tools.map(tool => '<span class="tag">' + escape(tool) + "</span>").join("");
  const accent = /^#[\da-f]{6}$/i.test(project.accent) ? project.accent : "#4b4272";

  content.dataset.caseProject = project.id;
  document.title = project.title + " — VoxelBox (Demo Case Study)";
  content.innerHTML =
    '<div class="modal-hero" style="background:linear-gradient(135deg,' + accent + ',rgba(61,139,255,.55))">' +
      '<span class="badge-demo" style="position:static;display:inline-block">Demo Case Study</span>' +
      '<h1 id="case-study-title" style="font-size:clamp(1.8rem,5vw,3.5rem);margin-block:12px">' + escape(project.title) + "</h1>" +
      '<p style="color:rgba(255,255,255,.92);max-width:60ch">' + escape(project.blurb) + "</p>" +
    "</div>" +
    '<div class="modal-body">' +
      section("Problem", "<p>" + escape(study.problem) + "</p>") +
      section("Solution", "<p>" + escape(study.solution) + "</p>") +
      section("Results", '<ul class="cs-results">' + results + "</ul>" +
        '<p class="cs-note">Results shown are illustrative demo figures to show the shape of an engagement — not measured outcomes from a real client.</p>') +
      section("Tools Used", '<div class="tags">' + tools + "</div>") +
      '<a class="btn btn--primary" href="index.html#contact">Start a project like this</a>' +
    "</div>";
})();
