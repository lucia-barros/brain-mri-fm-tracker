/* Foundation Models for Brain MRI: Model Tracker.
   Plain JavaScript, no build step. Data come from assets/data.js (window.TRACKER_DATA),
   which scripts/build_site.py generates from the review's extraction tables.
   Every value from the data is inserted as text, never as HTML. */
(function () {
  "use strict";
  const DATA = window.TRACKER_DATA;
  if (!DATA) { document.querySelector("main").prepend("The data file assets/data.js could not be loaded."); return; }
  const PAGE = 100;
  const $ = id => document.getElementById(id);

  // ---------- helpers ----------
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v);
    }
    for (const k of kids) if (k != null && k !== "") e.append(k);
    return e;
  }
  const URL_RE = /(https?:\/\/[^\s,;)'"\]]+|(?:github\.com|huggingface\.co|zenodo\.org)\/[^\s,;)'"\]]+)/g;
  function linkify(text) {
    const frag = document.createDocumentFragment();
    if (!text) return frag;
    let last = 0;
    text.replace(URL_RE, (m, _g, idx) => {
      frag.append(text.slice(last, idx));
      const url = m.replace(/[.]+$/, "");
      frag.append(el("a", { href: /^https?:/.test(url) ? url : "https://" + url, target: "_blank", rel: "noopener noreferrer", text: url }));
      last = idx + url.length;
      return m;
    });
    frag.append(text.slice(last));
    return frag;
  }
  function recordLink(r) {
    if (r.doi) return "https://doi.org/" + r.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
    const s = r.record_ids + " " + r.full_text_source;
    let m = s.match(/arXiv[ :_]?(\d{4}\.\d{4,5})/i); if (m) return "https://arxiv.org/abs/" + m[1];
    m = s.match(/PMID[ :]?(\d+)/i); if (m) return "https://pubmed.ncbi.nlm.nih.gov/" + m[1] + "/";
    m = s.match(/PMC\d+/); if (m) return "https://pmc.ncbi.nlm.nih.gov/articles/" + m[0] + "/";
    m = s.match(/OpenAlex:(W\d+)/i); if (m) return "https://openalex.org/" + m[1];
    return "";
  }
  const extLink = (href, text) => el("a", { href, target: "_blank", rel: "noopener noreferrer", text });
  const kind = c => c === "core" ? "k-core" : c === "adjacent_FM-02" ? "k-adj" : (c || "").startsWith("borderline") ? "k-bord" : c === "benchmark_or_dataset" ? "k-bench" : "k-muted";
  const badge = c => el("span", { class: "badge " + kind(c), text: DATA.classes[c] || c || "—" });
  const human = s => (s || "").replace(/_/g, " ");
  const norm = s => (s || "").toLowerCase();
  const catTop = c => (c || "").charAt(0);
  const catLabel = c => DATA.categories[c] || DATA.categories[catTop(c)] || c || "—";
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  function avail(v) {
    if (!v) return el("span", { class: "small empty", text: "not extracted" });
    return el("span", { class: "avail" + (v === "public" ? " public" : ""), text: human(v) });
  }
  const KCOL = { "k-core": "var(--core-c)", "k-adj": "var(--adj-c)", "k-bord": "var(--bord-c)", "k-bench": "var(--bench-c)", "k-muted": "#b5b9bf" };
  const KLAB = { "k-core": "Core FM", "k-adj": "Adjacent (FM-02)", "k-bord": "Borderline B1–B5", "k-bench": "Benchmark / dataset", "k-muted": "Other" };

  // ---------- indexes ----------
  const fams = DATA.families;
  const famById = Object.fromEntries(fams.map(f => [f.family_id, f]));
  const C = Object.fromEntries(DATA.extraction_columns.map((c, i) => [c, i]));
  const recByFam = new Map(), extByFam = new Map();
  for (const r of DATA.records) { if (!recByFam.has(r.family_id)) recByFam.set(r.family_id, []); recByFam.get(r.family_id).push(r); }
  for (const x of DATA.extraction) { const f = x[C.family_id]; if (!extByFam.has(f)) extByFam.set(f, []); extByFam.get(f).push(x); }
  const listedRecords = f => new Set((f.records || "").split(/[;,\s]+/).filter(Boolean));
  const famCite = f => { const own = listedRecords(f); const rs = recByFam.get(f.family_id) || []; return rs.find(r => own.has(r.record_id) && r.cite) || rs.find(r => r.cite); };
  const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  const byClass = countBy(fams, f => f.family_classification);
  const classOrder = Object.keys(DATA.classes).filter(k => byClass[k]).concat(Object.keys(byClass).filter(k => !DATA.classes[k]));
  const kinds = Object.keys(KCOL).filter(k => fams.some(f => kind(f.family_classification) === k));

  // ---------- shared header and meta ----------
  if (DATA.review_title && $("companion")) {
    $("companion").append("Companion to the manuscript in preparation: ", el("em", { text: DATA.review_title }), ".");
    $("companion").hidden = false;
  }
  const verified = fams.filter(f => f.human_verified === "yes").length + DATA.extraction.filter(x => x[C.human_verified] === "yes").length;
  const setText = (id, t) => { if ($(id)) $(id).textContent = t; };
  setText("m-built", DATA.built);
  setText("b-built", DATA.built);
  setText("m-fam", fams.length);
  setText("m-rec", DATA.records.length);
  setText("m-ext", DATA.extraction.length.toLocaleString("en"));
  setText("m-ver", verified ? verified.toLocaleString("en") + " items" : "audit in progress");
  setText("m-src", Object.values(DATA.sources).filter(Boolean).map(s => s.file + (s.commit ? " (commit " + s.commit + ")" : "")).join(", "));

  function legend(id) { if ($(id)) for (const k of kinds) $(id).append(el("span", null, el("i", { style: "background:" + KCOL[k] }), KLAB[k])); }
  function stackedBars(boxId, groups) {
    const box = $(boxId); if (!box) return;
    const max = Math.max(...groups.map(g => g.items.length));
    for (const g of groups) {
      const bar = el("div", { class: "bar", style: `width:${(100 * g.items.length / max).toFixed(1)}%`, role: "img",
        "aria-label": g.label + ": " + kinds.map(k => KLAB[k] + " " + g.items.filter(f => kind(f.family_classification) === k).length).join(", ") });
      for (const k of kinds) {
        const n = g.items.filter(f => kind(f.family_classification) === k).length;
        if (n) bar.append(el("i", { style: `width:${(100 * n / g.items.length).toFixed(2)}%;background:${KCOL[k]}`, title: `${KLAB[k]}: ${n}` }));
      }
      box.append(el("span", { text: g.label }), el("div", null, bar), el("span", { class: "n", text: g.items.length }));
    }
  }

  // Label each cell with its column header, for the stacked layout on small screens.
  function labelCells(table) {
    const heads = [...table.querySelectorAll("thead th")].map(th => th.childNodes[0] ? th.childNodes[0].textContent.trim() : "");
    for (const tr of table.querySelectorAll("tbody tr.row")) [...tr.children].forEach((td, i) => td.setAttribute("data-l", heads[i] || ""));
  }

  // ---------- extracted values ----------
  function valueList(rows) {
    const box = el("div");
    for (const x of rows) {
      const st = x[C.value_status], v = x[C.value];
      const onlyStatus = st && st !== "reported" && (v === st || v === "");
      box.append(el("div", { class: "val", title: [x[C.record_id], x[C.locator], x[C.notes]].filter(Boolean).join(" | ") },
        st && st !== "reported" ? el("span", { class: "status" + (/not_accessible|unclear/.test(st) ? " bad" : ""), text: human(st.split(" (")[0]) }) : null,
        onlyStatus ? null : linkify(v + (x[C.unit] ? " " + x[C.unit] : "")),
        el("span", { class: "src", text: [human(x[C.source_type]), x[C.locator]].filter(Boolean).join(" · ") + (x[C.human_verified] === "yes" ? " · human-verified" : "") })));
    }
    return box;
  }

  // ---------- tracker page ----------
  function initTracker() {
    for (const [n, label, cls] of [
      [fams.length, "model families", "all"],
      [byClass.core || 0, "core FMs (provisional)", "core"],
      [byClass["adjacent_FM-02"] || 0, "adjacent stratum (FM\u201102)", "adj"],
      [fams.filter(f => (f.family_classification || "").startsWith("borderline")).length, "borderline (B1–B5)", "bord"],
      [byClass.benchmark_or_dataset || 0, "benchmarks and datasets", "bench"],
      [fams.filter(f => f.family_classification === "core" && f.code === "public" && f.weights === "public").length, "core FMs with public code and weights", "core"],
    ]) $("stats").append(el("div", { class: "stat " + cls }, el("b", { text: n.toLocaleString("en") }), el("span", { text: label })));

    const searchText = new Map(fams.map(f => [f.family_id, norm([
      Object.values(f).join(" "), catLabel(f.category), DATA.classes[f.family_classification],
      (recByFam.get(f.family_id) || []).map(r => [r.title, r.model_name, r.downstream_tasks, r.architecture, r.cite, r.venue, r.cite_key].join(" ")).join(" "),
    ].join(" "))]));

    const fill = (id, values, labelFn) => { for (const v of values) $(id).append(el("option", { value: v, text: labelFn ? labelFn(v) : v })); };
    fill("f-class", classOrder, v => `${DATA.classes[v] || v} (${byClass[v]})`);
    fill("f-scope", Object.keys(countBy(fams, f => f.brain_scope)).filter(Boolean).sort(), human);
    fill("f-cons", Object.keys(countBy(fams, f => f.consulted)).filter(Boolean).sort(), v => "Read: " + human(v));

    const DEFAULT = { cat: "", q: "", cls: "", scope: "", code: "", cons: "", sort: "first_year", dir: -1 };
    const state = Object.assign({}, DEFAULT, { open: new Set(), all: false });
    const tops = [...new Set(fams.map(f => catTop(f.category)))].sort();

    function renderChips() {
      const box = $("cat-chips"); box.textContent = "";
      const mk = (v, label, n) => {
        const b = el("button", { class: "chip" + (state.cat === v ? " active" : ""), "aria-pressed": String(state.cat === v) }, label, el("span", { class: "n", text: n }));
        b.addEventListener("click", () => { state.cat = v; state.all = false; renderChips(); render(); });
        box.append(b);
      };
      mk("", "All categories", fams.length);
      for (const c of tops) mk(c, DATA.categories[c] || c, fams.filter(f => catTop(f.category) === c).length);
    }
    function filtered() {
      const q = norm(state.q).split(/\s+/).filter(Boolean);
      return fams.filter(f =>
        (!state.cat || catTop(f.category) === state.cat) &&
        (!state.cls || f.family_classification === state.cls) &&
        (!state.scope || f.brain_scope === state.scope) &&
        (!state.cons || f.consulted === state.cons) &&
        (!state.code || (state.code === "code" ? f.code === "public" : state.code === "weights" ? f.weights === "public" : f.code === "public" && f.weights === "public")) &&
        q.every(w => searchText.get(f.family_id).includes(w)));
    }
    function citeLine(r) {
      if (!r) return null;
      const link = recordLink(r), txt = r.cite + (r.venue ? " · " + r.venue : "");
      return el("span", { class: "cite" }, link ? extLink(link, txt) : txt);
    }
    function detail(f) {
      const box = el("div", { class: "detail" });
      box.append(el("a", { class: "permalink", href: "#" + encodeURIComponent(f.family_id), text: "Link to this family" }));
      const all = recByFam.get(f.family_id) || [];
      const listed = listedRecords(f);
      const own = all.filter(r => listed.has(r.record_id)), other = all.filter(r => !listed.has(r.record_id));
      const groups = [];
      if (own.length) groups.push([plural(own.length, "record") + " describing this family", own]);
      if (other.length) groups.push([plural(other.length, "other linked record") + ", not counted as records of this family (for example, studies that apply the model)", other]);
      if (!all.length) box.append(el("p", { class: "small", text: "Records: " + f.records }));
      for (const [h, rs] of groups) {
        box.append(el("h3", { text: h }));
        for (const r of rs) {
          const link = recordLink(r);
          const rec = el("div", { class: "rec" },
            el("div", { class: "title" }, link ? extLink(link, r.title) : r.title),
            r.cite ? el("div", { class: "small", text: r.cite + (r.venue ? ". " + r.venue : "") }) : null,
            el("div", { class: "small", text: [r.record_id, r.model_name, r.first_public_year, human(r.relation), "read: " + (human(r.consulted) || "—")].filter(Boolean).join(" · ") }),
            el("div", null, el("span", { class: "small", text: "Classification of this record: " }), badge(r.fm_classification)));
          const crit = el("div", { class: "crit" });
          for (const k of ["c1", "c2", "c3", "c4"]) {
            if (!r[k] && !r[k + "_evidence"]) continue;
            crit.append(el("span", { class: "small", text: k.toUpperCase() }), el("span", { class: r[k] === "yes" ? "yes" : r[k] === "no" ? "no" : "small", text: r[k] || "—" }),
                        el("span", { class: "ev small", text: r[k + "_evidence"] }));
          }
          if (crit.childNodes.length) rec.append(crit);
          const dl = el("dl", { class: "fields" });
          for (const [k, label] of [["architecture", "Architecture"], ["pretraining_objective", "Pretraining objective"], ["downstream_tasks", "Downstream tasks"],
                                    ["code_url", "Code"], ["weights_statement", "Weights"], ["notes", "Extraction notes"]])
            if (r[k]) dl.append(el("dt", { text: label }), el("dd", null, linkify(r[k])));
          if (dl.childNodes.length) rec.append(dl);
          box.append(rec);
        }
      }
      const ext = extByFam.get(f.family_id) || [];
      if (!ext.length) box.append(el("p", { class: "small", text: "Detailed extraction covers core and adjacent families; none for this family." }));
      for (const [g, gl] of DATA.field_groups) {
        const rows = ext.filter(x => x[C.field_id].startsWith(g));
        if (!rows.length) continue;
        box.append(el("h3", { text: gl }));
        const dl = el("dl", { class: "fields" });
        for (const id of [...new Set(rows.map(x => x[C.field_id]))].sort())
          dl.append(el("dt", { text: human(DATA.field_names[id] || id).replace(/^./, c => c.toUpperCase()), title: id }), el("dd", null, valueList(rows.filter(x => x[C.field_id] === id))));
        box.append(dl);
      }
      return box;
    }
    const AVAIL_RANK = ["public", "on_request", "restricted", "none_stated", "not_reported", "not_accessible"];
    const rank = (k, f) => {
      if (k === "family_classification") { const i = classOrder.indexOf(f[k]); return i < 0 ? 99 : i; }
      if (k === "code" || k === "weights") { const i = AVAIL_RANK.indexOf(f[k]); return i < 0 ? 50 : i; }
      return null;
    };
    function compare(a, b, k) {
      const ra = rank(k, a), rb = rank(k, b);
      if (ra !== null) return ra - rb;
      const va = (a[k] || "").replace(/^["'~≈]+/, ""), vb = (b[k] || "").replace(/^["'~≈]+/, "");
      return va.localeCompare(vb, undefined, { numeric: true, sensitivity: "base" });
    }
    function render() {
      const rows = filtered(), k = state.sort;
      // Blank values go last in both directions; ties fall back to the model name.
      rows.sort((a, b) => ((!a[k]) - (!b[k])) || (compare(a, b, k) * state.dir) || a.model_names.localeCompare(b.model_names));
      const shown = state.all ? rows : rows.slice(0, PAGE);
      const body = $("fam-body"); body.textContent = "";
      for (const f of shown) {
        const open = state.open.has(f.family_id);
        const tr = el("tr", { class: "row" + (open ? " open" : ""), id: "row-" + f.family_id, tabindex: "0", "aria-expanded": String(open) },
          el("td", { class: "year", text: f.first_year }),
          el("td", null, el("span", { class: "name", text: f.model_names || f.family_id }), citeLine(famCite(f)),
             el("span", { class: "sub", text: plural(+f.n_records || 0, "record") + " · read: " + (human(f.consulted) || "—") + (f.self_described_fm === "yes" ? " · self-described FM" : "") })),
          el("td", { class: "small", text: catLabel(f.category) }),
          el("td", null, badge(f.family_classification)),
          el("td", null, human(f.brain_scope), el("span", { class: "sub", text: [f.mri_types, f.population].filter(Boolean).map(human).join(" · ") })),
          el("td", { text: f.pretraining_data }),
          el("td", { class: "nowrap" }, avail(f.code)),
          el("td", { class: "nowrap" }, avail(f.weights)));
        const toggle = () => { open ? state.open.delete(f.family_id) : state.open.add(f.family_id); render(); };
        tr.addEventListener("click", e => { if (!e.target.closest("a")) toggle(); });
        tr.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
        body.append(tr);
        if (open) body.append(el("tr", { class: "detail" }, el("td", { colspan: "8" }, detail(f))));
      }
      labelCells($("fam-table"));
      $("fam-empty").hidden = rows.length > 0;
      $("count-line").textContent = `Showing ${shown.length} of ${rows.length} matching families (${fams.length} in total)`;
      $("more").hidden = shown.length >= rows.length;
      document.querySelectorAll("#fam-table th").forEach(th => {
        th.querySelector(".arrow")?.remove();
        th.removeAttribute("aria-sort");
        if (th.dataset.key === state.sort) { th.append(el("span", { class: "arrow", text: state.dir > 0 ? "▲" : "▼" })); th.setAttribute("aria-sort", state.dir > 0 ? "ascending" : "descending"); }
      });
    }
    $("more").addEventListener("click", () => { state.all = true; render(); });
    $("reset").addEventListener("click", () => {
      Object.assign(state, DEFAULT, { all: false }); state.open.clear();
      $("q").value = ""; for (const id of ["f-class", "f-scope", "f-code", "f-cons"]) $(id).value = "";
      history.replaceState(null, "", location.pathname); renderChips(); render();
    });
    document.querySelectorAll("#fam-table th[data-key]").forEach(th => th.addEventListener("click", () => {
      if (state.sort === th.dataset.key) state.dir *= -1; else { state.sort = th.dataset.key; state.dir = 1; }
      render();
    }));
    $("q").addEventListener("input", e => { state.q = e.target.value; state.all = false; render(); });
    for (const [id, key] of [["f-class", "cls"], ["f-scope", "scope"], ["f-code", "code"], ["f-cons", "cons"]])
      $(id).addEventListener("change", e => { state[key] = e.target.value; state.all = false; render(); });

    // CSV of the current (filtered) table.
    $("csv").addEventListener("click", () => {
      const cols = [["family_id", "Family ID"], ["model_names", "Model family"], ["first_year", "First year"], ["category", "Category"],
                    ["family_classification", "Classification"], ["brain_scope", "Scope"], ["mri_types", "MRI"], ["population", "Population"],
                    ["pretraining_data", "Pretraining data"], ["code", "Code"], ["weights", "Weights"], ["records", "Records"],
                    ["consulted", "Depth of reading"], ["human_verified", "Human-verified"]];
      const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const lines = [cols.map(c => q(c[1])).concat(q("Reference")).join(",")];
      for (const f of filtered()) { const r = famCite(f); lines.push(cols.map(c => q(f[c[0]])).concat(q(r ? r.cite + (r.venue ? ", " + r.venue : "") : "")).join(",")); }
      const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      const a = el("a", { href: URL.createObjectURL(blob), download: "brain-mri-fm-tracker-" + DATA.built + ".csv" });
      document.body.append(a); a.click(); a.remove();
    });

    // Open a family from the address (#family_id), e.g. links from the readiness page.
    function openFromHash() {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!famById[id]) return;
      Object.assign(state, DEFAULT, { all: true }); state.q = famById[id].model_names; $("q").value = state.q;
      for (const s of ["f-class", "f-scope", "f-code", "f-cons"]) $(s).value = "";
      state.open.add(id); renderChips(); render();
      $("row-" + id)?.scrollIntoView({ block: "start" });
    }
    renderChips(); render();
    addEventListener("hashchange", openFromHash);
    openFromHash();

    legend("legend1"); legend("legend2");
    stackedBars("cat-bars", tops.map(c => ({ label: DATA.categories[c] || c, items: fams.filter(f => catTop(f.category) === c) })));
    stackedBars("year-bars", [...new Set(fams.map(f => f.first_year).filter(Boolean))].sort().map(y => ({ label: y, items: fams.filter(f => f.first_year === y) })));
  }

  // ---------- readiness page ----------
  function initReadiness() {
    const skipped = [];
    for (const c of classOrder) for (const what of ["code", "weights"]) {
      const fs = fams.filter(f => f.family_classification === c && f[what]);
      if (fs.length < 0.5 * (byClass[c] || 0) || !fs.length) { if (what === "code") skipped.push(DATA.classes[c] || c); continue; }
      const n = fs.filter(f => f[what] === "public").length;
      $("ready-bars").append(el("span", { text: `${DATA.classes[c] || c}: ${what}` }),
        el("div", { class: "bar", role: "img", "aria-label": `${n} of ${fs.length}` }, el("i", { style: `width:${(100 * n / fs.length).toFixed(2)}%;background:var(--core-c)` })),
        el("span", { class: "n", text: `${n}/${fs.length}` }));
    }
    if (skipped.length) $("ready-note").textContent = "Code and weights were extracted in detail for core and adjacent families; other classifications are not shown (" + skipped.join(", ") + "). ";

    const RL = { H01: "Code", H02: "Weights", H03: "Licence", H06: "Weights host", D03: "Preprocessing needed for new data", D05: "Input requirements", D06: "Data already preprocessed by provider" };
    const FIELDS = Object.keys(RL).filter(id => DATA.extraction.some(x => x[C.field_id] === id));
    $("ready-head").append(el("th", { text: "Model family" }));
    for (const id of FIELDS) $("ready-head").append(el("th", { text: RL[id], title: id }));
    const sel = $("r-class");
    for (const v of classOrder.filter(c => fams.some(f => f.family_classification === c && extByFam.has(f.family_id)))) sel.append(el("option", { value: v, text: DATA.classes[v] || v }));
    const ids = [...extByFam.keys()].filter(id => famById[id]).sort((a, b) => norm(famById[a].model_names).localeCompare(norm(famById[b].model_names)));
    const rowText = new Map(ids.map(id => [id, norm(famById[id].model_names + " " + extByFam.get(id).filter(x => FIELDS.includes(x[C.field_id])).map(x => x[C.value] + " " + x[C.notes]).join(" "))]));
    let all = false;
    function render() {
      const q = norm($("rq").value).split(/\s+/).filter(Boolean), cls = sel.value;
      const match = ids.filter(id => (!cls || famById[id].family_classification === cls) && q.every(w => rowText.get(id).includes(w)));
      const shown = all ? match : match.slice(0, PAGE);
      const body = $("ready-body"); body.textContent = "";
      for (const id of shown) {
        const f = famById[id];
        const tr = el("tr", { class: "row", tabindex: "0" },
          el("td", null, el("a", { class: "name", href: "index.html#" + encodeURIComponent(id), text: f.model_names }), el("span", { class: "sub" }, badge(f.family_classification))));
        for (const fid of FIELDS) {
          const rows = extByFam.get(id).filter(x => x[C.field_id] === fid);
          tr.append(rows.length ? el("td", null, valueList(rows)) : el("td", { class: "empty", text: "—" }));
        }
        const go = () => { location.href = "index.html#" + encodeURIComponent(id); };
        tr.addEventListener("click", e => { if (!e.target.closest("a")) go(); });
        tr.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
        body.append(tr);
      }
      labelCells($("ready-table"));
      $("r-count").textContent = `Showing ${shown.length} of ${match.length} families with full-text extraction`;
      $("r-more").hidden = shown.length >= match.length;
    }
    $("r-more").addEventListener("click", () => { all = true; render(); });
    $("rq").addEventListener("input", () => { all = false; render(); });
    sel.addEventListener("change", () => { all = false; render(); });
    render();
  }

  // ---------- methods page ----------
  function initMethods() {
    const list = $("cat-list");
    if (list) for (const [code, label] of Object.entries(DATA.categories).sort((a, b) => a[0].localeCompare(b[0])))
      if (code.length === 1 && fams.some(f => catTop(f.category) === code)) {
        const subs = Object.entries(DATA.categories).filter(([c]) => c.length > 1 && c.charAt(0) === code && fams.some(f => f.category === c)).map(([, l]) => l);
        list.append(el("li", null, el("strong", { text: label }), subs.length ? ": " + subs.join("; ") : ""));
      }
    if ($("cite-line") && DATA.review_title)
      $("cite-line").append("Accompanying manuscript (in preparation): ", el("em", { text: DATA.review_title }), ". Citation details will be added on publication.");
  }

  const page = document.body.dataset.page;
  if (page === "tracker") initTracker();
  else if (page === "readiness") initReadiness();
  else if (page === "methods") initMethods();
})();
