/* app.js — Full frontend logic for My Homeland
   Works with backend endpoints:
   POST   /add
   GET    /all
   PUT    /update/:id
   DELETE /delete/:id
   GET    /analysis/nation
*/
const API_BASE = window.__API_BASE__ || "http://localhost:8000";

const elements = {
  openFormBtn: document.getElementById("openFormBtn"),
  modal: document.getElementById("modal"),
  closeModal: document.getElementById("closeModal"),
  homelandForm: document.getElementById("homelandForm"),
  cancelBtn: document.getElementById("cancelBtn"),
  recordsContainer: document.getElementById("recordsContainer"),
  globalSearch: document.getElementById("globalSearch"),
  refreshBtn: document.getElementById("refreshBtn"),
  totalCount: document.getElementById("totalCount"),
  totalCities: document.getElementById("totalCities"),
  avgPopulation: document.getElementById("avgPopulation"),
  uniqueNations: document.getElementById("uniqueNations"),
  nationChart: document.getElementById("nationChart"),
  nationLegend: document.getElementById("nationLegend"),
  pageInfo: document.getElementById("pageInfo"),
  prevPage: document.getElementById("prevPage"),
  nextPage: document.getElementById("nextPage"),
  sortBy: document.getElementById("sortBy"),
  filterCityType: document.getElementById("filterCityType"),
  refreshBtn: document.getElementById("refreshBtn"),
  toast: document.getElementById("toast")
};

let state = {
  data: [],
  filtered: [],
  page: 1,
  perPage: 8
};

// helper: show toast
function showToast(msg, type="info"){
  elements.toast.textContent = msg;
  elements.toast.style.borderColor = (type === "error") ? "rgba(255,92,124,0.12)" : "rgba(124,92,255,0.12)";
  elements.toast.classList.add("show");
  setTimeout(()=> elements.toast.classList.remove("show"), 2600);
}

// fetch all records
async function fetchAll(){
  try{
    const res = await fetch(`${API_BASE}/all`);
    if(!res.ok) throw new Error("Failed to fetch");
    const json = await res.json();
    state.data = Array.isArray(json) ? json : [];
    applyFiltersAndRender();
    populateSummary();
    fetchNationDistribution();
  }catch(err){
    console.error(err);
    showToast("Unable to contact server", "error");
  }
}

// populate small summary metrics
function populateSummary(){
  const total = state.data.length;
  elements.totalCount.textContent = total;
  const citiesSet = new Set(state.data.map(r => (r.city || "").trim()).filter(Boolean));
  elements.totalCities.textContent = citiesSet.size;
  const popVals = state.data.map(r => Number(r.population)||0).filter(n=>n>0);
  elements.avgPopulation.textContent = popVals.length ? Math.round(popVals.reduce((a,b)=>a+b,0)/popVals.length).toLocaleString() : "0";
  const nations = new Set(state.data.map(r=> (r.nation||"").trim()).filter(Boolean));
  elements.uniqueNations.textContent = nations.size;
  // populate city filter options
  const cityOptions = ["",...Array.from(citiesSet)];
  elements.filterCityType.innerHTML = cityOptions.map(c => `<option value="${escapeHtml(c)}">${c||"All Cities"}</option>`).join("");
}

// small utility to escape
function escapeHtml(s){ return (s||"").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

// render records (with pagination)
function renderRecords(){
  const start = (state.page-1)*state.perPage;
  const pageItems = state.filtered.slice(start, start + state.perPage);
  elements.recordsContainer.innerHTML = pageItems.map(r => {
    return `
      <div class="record" data-id="${r.id}">
        <div class="record-img">${ r.imageUrl ? `<img src="${escapeHtml(r.imageUrl)}" alt="${escapeHtml(r.name)}" style="width:100%;height:100%;object-fit:cover">` : (r.name ? r.name.charAt(0).toUpperCase() : "?") }</div>
        <div class="record-body">
          <h4>${escapeHtml(r.name)} <small style="color:var(--muted);font-weight:500"> — ${escapeHtml(r.nation)}</small></h4>
          <p><strong>City:</strong> ${escapeHtml(r.city || "-")} • <strong>Population:</strong> ${r.population ? Number(r.population).toLocaleString() : "-"}</p>
          <p style="font-size:13px;color:var(--muted)">
  ${r.culture ? `Culture: ${escapeHtml(r.culture)}<br>` : ""}
  ${r.food ? `Food: ${escapeHtml(r.food)}<br>` : ""}
  ${r.sports ? `Sports: ${escapeHtml(r.sports)}<br>` : ""}
  ${r.stars ? `Stars: ${escapeHtml(r.stars)}` : ""}
</p>

        </div>
        <div class="record-actions">
          <button class="btn ghost" data-action="edit">Edit</button>
          <button class="btn" data-action="delete" style="border-color:rgba(255,92,124,0.08)">Delete</button>
        </div>
      </div>`;
  }).join("") || `<div style="padding:22px;color:var(--muted)">No records found.</div>`;

  elements.pageInfo.textContent = `Page ${state.page} / ${Math.max(1, Math.ceil(state.filtered.length / state.perPage))}`;
  // attach handlers
  document.querySelectorAll(".record").forEach(node => {
    node.querySelector('[data-action="edit"]').addEventListener("click", () => openEditForm(node.dataset.id));
    node.querySelector('[data-action="delete"]').addEventListener("click", () => confirmDelete(node.dataset.id));
  });
}

// apply search / filter / sort
function applyFiltersAndRender(){
  const q = (elements.globalSearch.value || "").trim().toLowerCase();
  const cityFilter = elements.filterCityType.value;
  let arr = [...state.data];

  if(cityFilter) arr = arr.filter(r => (r.city||"").toLowerCase() === cityFilter.toLowerCase());

  if(q){
    arr = arr.filter(r => {
      return (r.name||"").toLowerCase().includes(q) ||
             (r.nation||"").toLowerCase().includes(q) ||
             (r.city||"").toLowerCase().includes(q) ||
             (r.food||"").toLowerCase().includes(q);
    });
  }

  // sort
  const sortVal = elements.sortBy.value;
  switch(sortVal){
    case "name_asc": arr.sort((a,b)=> (a.name||"").localeCompare(b.name||"")); break;
    case "name_desc": arr.sort((a,b)=> (b.name||"").localeCompare(a.name||"")); break;
    case "population_asc": arr.sort((a,b)=> (Number(a.population)||0) - (Number(b.population)||0)); break;
    case "population_desc": arr.sort((a,b)=> (Number(b.population)||0) - (Number(a.population)||0)); break;
  }

  state.filtered = arr;
  // reset page if out of range
  const pages = Math.max(1, Math.ceil(state.filtered.length / state.perPage));
  if(state.page > pages) state.page = pages;
  renderRecords();
}

// open modal for new record
function openCreateForm(){
  elements.modal.classList.add("show");
  elements.modal.setAttribute("aria-hidden", "false");
  document.getElementById("modalTitle").textContent = "Add Homeland";
  elements.homelandForm.reset();
  document.getElementById("recordId").value = "";
}

// open modal for edit
function openEditForm(id){
  const rec = state.data.find(r => String(r.id) === String(id));
  if(!rec) return showToast("Record not found", "error");
  elements.modal.classList.add("show");
  elements.modal.setAttribute("aria-hidden", "false");
  document.getElementById("modalTitle").textContent = "Edit Homeland";
  document.getElementById("recordId").value = rec.id;
  document.getElementById("name").value = rec.name || "";
  document.getElementById("nation").value = rec.nation || "";
  document.getElementById("birthday").value = rec.birthday ? rec.birthday.split("T")[0] : "";
  document.getElementById("population").value = rec.population || "";
  document.getElementById("city").value = rec.city || "";
  document.getElementById("food").value = rec.food || "";
  document.getElementById("culture").value = rec.culture || "";
  document.getElementById("sports").value = rec.sports || "";
  document.getElementById("stars").value = rec.stars || "";
  document.getElementById("imageUrl").value = rec.imageUrl || "";
}

// close modal
function closeModal(){
  elements.modal.classList.remove("show");
  elements.modal.setAttribute("aria-hidden", "true");
}

// delete confirmation and call
function confirmDelete(id){
  if(!confirm("Delete this record? This action cannot be undone.")) return;
  deleteRecord(id);
}

// add record (POST)
async function addRecord(payload){
  try{
    const res = await fetch(`${API_BASE}/add`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    if(!res.ok) throw new Error("Add failed");
    showToast("Added successfully", "success");
    await fetchAll();
    closeModal();
  }catch(err){
    console.error(err); showToast("Failed to add", "error");
  }
}

// update record (PUT)
async function updateRecord(id, payload){
  try{
    const res = await fetch(`${API_BASE}/update/${id}`, {
      method: "PUT",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    if(!res.ok) throw new Error("Update failed");
    showToast("Updated successfully", "success");
    await fetchAll();
    closeModal();
  }catch(err){
    console.error(err); showToast("Failed to update", "error");
  }
}

// delete
async function deleteRecord(id){
  try{
    const res = await fetch(`${API_BASE}/delete/${id}`, { method: "DELETE" });
    if(!res.ok) throw new Error("Delete failed");
    showToast("Deleted", "success");
    await fetchAll();
  }catch(err){
    console.error(err); showToast("Failed to delete", "error");
  }
}

// handle form submit
elements.homelandForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById("name").value.trim(),
    nation: document.getElementById("nation").value.trim(),
    birthday: document.getElementById("birthday").value || null,
    population: document.getElementById("population").value || 0,
    city: document.getElementById("city").value.trim(),
    food: document.getElementById("food").value.trim(),
    culture: document.getElementById("culture").value.trim(),
    sports: document.getElementById("sports").value.trim(),
    stars: document.getElementById("stars").value.trim(),
    imageUrl: document.getElementById("imageUrl").value.trim()
  };

  // basic validation
  if(!payload.name || !payload.nation){
    return showToast("Name and Nation are required", "error");
  }

  const id = document.getElementById("recordId").value;
  if(id){
    updateRecord(id, payload);
  }else{
    addRecord(payload);
  }
});

// nation distribution chart (simple SVG donut)
async function fetchNationDistribution(){
  try{
    const res = await fetch(`${API_BASE}/analysis/nation`);
    if(!res.ok) throw new Error("No analysis");
    const data = await res.json();
    drawNationChart(data);
  }catch(err){
    console.warn("Chart fetch failed", err);
  }
}

function drawNationChart(data){
  // data: [{nation, total}, ...]
  const total = data.reduce((s,d)=>s+(d.total||0),0) || 1;
  const container = elements.nationChart;
  container.innerHTML = "";
  const svgNS = "http://www.w3.org/2000/svg";
  const size = 150;
  const cx = size/2, cy = size/2, r = 56;
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  let start = 0;

  elements.nationLegend.innerHTML = "";
  const palette = ["#7c5cff","#00d4ff","#ffb86b","#f14a7f","#37d67a","#8ee0ff","#ffd1f0"];

  data.forEach((d,i)=>{
    const portion = (d.total/total) * Math.PI * 2;
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    start += portion;
    const x2 = cx + r * Math.cos(start);
    const y2 = cy + r * Math.sin(start);
    const large = portion > Math.PI ? 1 : 0;
    const path = document.createElementNS(svgNS, "path");
    const color = palette[i % palette.length];
    const dAttr = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
    path.setAttribute("d", dAttr);
    path.setAttribute("fill", color);
    path.setAttribute("stroke", "rgba(0,0,0,0.05)");
    svg.appendChild(path); 

    // legend
    const li = document.createElement("li");
    li.innerHTML = `<span class="legend-dot" style="background:${color}"></span> ${escapeHtml(d.nation)} (${d.total})`;
    elements.nationLegend.appendChild(li);
  });

  container.appendChild(svg);
}

// wire up UI interactions
elements.openFormBtn.addEventListener("click", openCreateForm);
elements.closeModal.addEventListener("click", closeModal);
elements.cancelBtn.addEventListener("click", closeModal);
elements.globalSearch.addEventListener("input", () => { state.page = 1; applyFiltersAndRender(); });
elements.sortBy.addEventListener("change", () => { applyFiltersAndRender(); });
elements.filterCityType.addEventListener("change", () => { state.page = 1; applyFiltersAndRender(); });
elements.prevPage.addEventListener("click", () => { if(state.page>1){ state.page--; renderRecords(); }});
elements.nextPage.addEventListener("click", () => { const pages = Math.max(1, Math.ceil(state.filtered.length / state.perPage)); if(state.page < pages){ state.page++; renderRecords(); }});
elements.refreshBtn.addEventListener("click", fetchAll);

// initial load
fetchAll();
