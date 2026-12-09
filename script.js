const $ = (s) => document.querySelector(s);
const S = { data: [], cur: 1, view: "baca", focus: null };
const store = {
  get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const nf = new Intl.NumberFormat("id-ID");
const status = (m, err = false) => { const e = $("#status"); e.textContent = m; e.classList.toggle("err", err); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

function buildList(filter = "") {
  const f = norm(filter), ol = $("#list");
  ol.replaceChildren();
  S.data.filter((s) => !f || norm(s.name).includes(f) || String(s.number) === f).forEach((s) => {
    const li = el("li"), a = el("a");
    a.href = "#" + s.number;
    a.dataset.n = s.number;
    a.append(el("b", "", s.number), el("span", "", s.name), el("small", "", s.nameArabic));
    if (s.number === S.cur) a.classList.add("on");
    li.append(a); ol.append(li);
  });
}

function render() {
  const s = S.data[S.cur - 1];
  document.title = `${s.name} | Mushaf Nusantara`;
  $("#title").textContent = s.name;
  $("#meta").textContent = `Surah ke-${s.number} · ${s.ayahCount} ayat`;
  $("#arName").textContent = s.nameArabic;
  const box = $("#verses"), frag = document.createDocumentFragment();
  s.ayahs.forEach((a) => {
    const c = el("article", "v"); c.id = "a" + a.number;
    const top = el("div", "vt");
    top.append(el("span", "n", a.number), el("span", "", [a.juz && "Juz " + a.juz, a.page && "Halaman " + a.page].filter(Boolean).join(" · ")));
    const ar = el("p", "ar", a.arabic); ar.lang = "ar"; ar.dir = "rtl";
    c.append(top, ar, el("p", "lt", a.latin), el("p", "tr", a.translation || "Terjemahan belum tersedia."));
    if (a.footnotes) c.append(el("div", "fn", a.footnotes));
    frag.append(c);
  });
  box.replaceChildren(frag);
  $("#prev").disabled = S.cur === 1;
  $("#next").disabled = S.cur === 114;
  document.querySelectorAll("#list a").forEach((a) => a.classList.toggle("on", +a.dataset.n === S.cur));
  const on = $("#list a.on"); if (on) on.scrollIntoView({ block: "nearest" });
}

function route() {
  const m = location.hash.match(/^#(\d{1,3})(?::(\d{1,3}))?$/);
  const n = m ? +m[1] : 1;
  if (n < 1 || n > 114) return status("Nomor surah harus 1 sampai 114.", true);
  S.cur = n; S.focus = m && m[2] ? +m[2] : null;
  render(); setView("baca"); $("#side").classList.remove("open");
  if (S.focus) {
    const t = document.getElementById("a" + S.focus);
    if (t) { t.classList.add("hl"); t.scrollIntoView({ block: "center" }); status(`Surah ${S.data[n - 1].name}, ayat ${S.focus}.`); }
    else status("Ayat tidak ditemukan.", true);
  } else { window.scrollTo(0, 0); status(`Surah ${S.data[n - 1].name} dibuka.`); }
}

function setView(v) {
  S.view = v;
  $("#verses").hidden = v !== "baca";
  $("#tafsir").hidden = v !== "tafsir";
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
}

function search(e) {
  e.preventDefault();
  const q = $("#q").value.trim();
  if (!q) return;
  const m = q.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/);
  if (m) { location.hash = `${+m[1]}:${+m[2]}`; return route(); }
  const f = norm(q);
  const hit = S.data.find((s) => String(s.number) === q || norm(s.name).includes(f));
  if (!hit) return status(`Surah "${q}" tidak ditemukan.`, true);
  location.hash = String(hit.number);
}

function setFont(delta) {
  const px = Math.min(56, Math.max(22, +store.get("fs", 32) + delta));
  document.documentElement.style.setProperty("--fs", px + "px");
  store.set("fs", px);
}

function setup() {
  document.documentElement.dataset.theme = store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  setFont(0);
  $("#theme").onclick = () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t; store.set("theme", t);
  };
  $("#fPlus").onclick = () => setFont(2);
  $("#fMinus").onclick = () => setFont(-2);
  $("#menuBtn").onclick = () => $("#side").classList.toggle("open");
  $("#filter").oninput = (e) => buildList(e.target.value);
  $("#searchForm").onsubmit = search;
  document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => setView(b.dataset.v)));
  $("#oLatin").onchange = (e) => document.body.classList.toggle("noLatin", !e.target.checked);
  $("#oTrans").onchange = (e) => document.body.classList.toggle("noTrans", !e.target.checked);
  $("#prev").onclick = () => (location.hash = String(S.cur - 1));
  $("#next").onclick = () => (location.hash = String(S.cur + 1));
  window.addEventListener("hashchange", route);
}

async function init() {
  try {
    let res = null;
    for (const p of ["quran.json", "data/quran.json"]) {
      try { const r = await fetch(p); if (r.ok) { res = r; break; } } catch {}
    }
    if (!res) throw new Error("Berkas quran.json tidak ditemukan. Pastikan satu folder dengan index.html.");
    const d = await res.json();
    S.data = d.surahs;
    if (S.data.length !== 114) throw new Error("Data surah tidak lengkap.");
    setup(); buildList(); route();
    status(`Data dimuat: ${nf.format(d.surahCount)} surah, ${nf.format(d.ayahCount)} ayat.`);
  } catch (err) {
    console.error(err);
    status("Gagal memuat data: " + err.message + " (jika dibuka dari komputer, jalankan lewat server lokal / GitHub Pages)", true);
  }
}
init();
