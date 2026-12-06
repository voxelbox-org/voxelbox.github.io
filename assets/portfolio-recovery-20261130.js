(function(){
  "use strict";
  const PORTFOLIO_URL = "https://demos.voxelbox.org/portfolio.json";
  const esc=(s)=>String(s).replace(/[&<>"']/g,(m)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
  async function getJSON(){
    const response=await fetch(PORTFOLIO_URL,{cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(!response.ok) throw new Error(response.status);
    return response.json();
  }

  function initPortfolio(){
    const grid=document.querySelector("[data-portfolio-recovery-grid]");
    if(!grid) return;
    const fallback=document.querySelector("[data-portfolio-fallback]");
    const status=document.querySelector("[data-portfolio-status]");
    const retryControl=document.querySelector("[data-portfolio-retry-control]");
    const retry=document.querySelector("[data-portfolio-retry]");
    if(!fallback || !status || !retryControl || !retry) return;
    // The earlier deferred studio script skips this grid. Restore its layout hook here.
    grid.setAttribute("data-portfolio-grid","");
    let pending=false;

    async function load(){
      if(pending) return;
      pending=true;
      retry.setAttribute("aria-disabled","true");
      status.textContent="Fetching the live portfolio feed…";
      try {
        const data=await getJSON();
        if(!Array.isArray(data?.sites) || !data.sites.every((site)=>
          site && typeof site.url==="string" && /^https?:\/\//i.test(site.url) &&
          (site.title || site.slug) && (site.tags==null || Array.isArray(site.tags))
        )) throw new Error("Malformed portfolio feed");

        const sites=data.sites.slice().sort((a,b)=>String(b.updated||"").localeCompare(String(a.updated||"")));
        if(!sites.length){
          status.textContent="No live demos are listed yet.";
          if(document.activeElement===retry) fallback.querySelector("a").focus();
          retryControl.hidden=true;
          return;
        }
        grid.innerHTML=sites.map((s,i)=>`
          <a class="card holo" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="--f:${(i%4)*0.5}s;display:block">
            <span class="tag" style="margin-bottom:12px;display:inline-block">${esc(s.kind||"site")}</span>
            <h3>${esc(s.title||s.slug)}</h3>
            <p class="muted" style="margin-top:8px">${esc(s.description||"")}</p>
            ${(s.tags&&s.tags.length)?`<div class="holo-tags" style="margin-top:14px">${s.tags.map((t)=>`<span class="tag">${esc(t)}</span>`).join("")}</div>`:""}
            <div class="btn btn--ghost" style="margin-top:16px">Open live site →</div>
          </a>`).join("");
        if(fallback.contains(document.activeElement)) grid.querySelector("a").focus();
        fallback.hidden=true;
      } catch {
        status.textContent="Couldn't reach the live portfolio feed.";
        retryControl.hidden=false;
      } finally {
        pending=false;
        retry.removeAttribute("aria-disabled");
      }
    }

    retry.addEventListener("click",load);
    load();
  }

  initPortfolio();
})();
