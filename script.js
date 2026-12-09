const $ = (s) => document.querySelector(s);
const S = { data: [], cur: 1, view: "baca", focus: null, tafsir: null, book: null, juz: null, tsurah: null };
const JUZ = { 30: { from: 78, to: 114 } };
const TF = {
  mishbah: { title: "Tafsir Al-Mishbah", author: "M. Quraish Shihab", url: "https://archive.org/details/tafsir-al-mishbah-prof-dr.-m.-quraish-shihab-" },
  azhar: { title: "Tafsir Al-Azhar", author: "Haji Abdul Malik Karim Amrullah (Hamka)", url: "https://archive.org/details/tafsir-al-azhar-10" }
};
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

function srcLink(v, label) {
  const a = el("a", "srclink", label);
  a.href = v.url; a.target = "_blank"; a.rel = "noopener noreferrer";
  return a;
}

function tfItems(book, n) {
  return ((S.tafsir && S.tafsir[book] && S.tafsir[book][n]) || []).filter((x) => x.teks && x.teks.trim());
}

function renderTafsir() {
  const bc = $("#tfCrumb"), body = $("#tfBody");
  bc.replaceChildren(); body.replaceChildren();
  const path = [["Kitab Tafsir", () => go(null, null, null)]];
  if (S.book) path.push([TF[S.book].title, () => go(S.book, null, null)]);
  if (S.juz) path.push(["Juz " + S.juz, () => go(S.book, S.juz, null)]);
  if (S.tsurah) path.push([S.data[S.tsurah - 1].name, null]);
  path.forEach(([label, fn], i) => {
    if (i) bc.append(el("span", "sep"));
    if (fn && i < path.length - 1) { const b = el("button", "crumb", label); b.onclick = fn; bc.append(b); }
    else bc.append(el("span", "", label));
  });
  const card = (title, sub, fn, off) => { const b = el("button", "card"); b.append(el("b", "", title), el("small", "", sub)); b.disabled = !!off; if (fn) b.onclick = fn; return b; };
  const t = S.book && TF[S.book];
  $("#tfTitle").textContent = !S.book ? "Kitab Tafsir" : !S.juz ? t.title : !S.tsurah ? `${t.title} · Juz ${S.juz}` : `${t.title} · Surah ${S.data[S.tsurah - 1].name}`;
  $("#tfAuthor").textContent = !S.book ? "Pilih kitab tafsir yang ingin dibaca." : "Karya " + t.author;

  if (!S.book) {
    const g = el("div", "cards");
    Object.entries(TF).forEach(([k, v]) => {
      const w = el("div", "bookwrap");
      w.append(card(v.title, v.author + " · Juz 30", () => go(k, null, null)), srcLink(v, "Buka sumber buku ↗"));
      g.append(w);
    });
    body.append(g);
  } else if (!S.juz) {
    const g = el("div", "cards");
    g.append(card("Juz 30", "Surah 78-114 (An-Naba' sampai An-Nas)", () => go(S.book, 30, null)));
    g.append(card("Juz lainnya", "Segera hadir", null, true));
    body.append(g);
    const p = el("p", "note"); p.append("Sumber buku: ", srcLink(t, t.title + " ↗")); body.append(p);
  } else if (!S.tsurah) {
    const g = el("div", "sgrid"), r = JUZ[S.juz];
    for (let n = r.from; n <= r.to; n++) {
      const c = card(`${n}. ${S.data[n - 1].name}`, S.data[n - 1].ayahCount + " ayat", () => go(S.book, S.juz, n));
      if (tfItems(S.book, n).length) c.querySelector("b").append(el("span", "tick", "✓"));
      g.append(c);
    }
    body.append(g);
  } else {
    const list = tfItems(S.book, S.tsurah);
    if (!list.length) body.append(el("p", "note", "Isi penafsiran surah ini belum dimasukkan di website ini. Silakan baca langsung di sumber buku melalui tautan di bawah."));
    list.forEach((x) => {
      const c = el("article", "tf");
      c.append(el("h3", "", "Ayat " + x.ayat));
      x.teks.split("\n").forEach((p) => p.trim() && c.append(el("p", "", p)));
      c.append(el("p", "ref", "Rujukan: " + (x.rujukan || "-")));
      body.append(c);
    });
    const a = el("a", "crumb", "Baca teks surah ini →"); a.href = "#" + S.tsurah;
    const l = el("p", "note"); l.append("Sumber digital: ");
    const src = el("a", "", "Internet Archive"); src.href = t.url; src.target = "_blank"; src.rel = "noopener";
    l.append(src, " · ", a); body.append(l);
  }
}

function go(book, juz, surah) { S.book = book; S.juz = juz; S.tsurah = surah; renderTafsir(); window.scrollTo(0, 0); }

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
    try { const t = await fetch("tafsir-juz30.json"); if (t.ok) S.tafsir = await t.json(); } catch {}
    setup(); buildList(); renderTafsir(); route();
    status(`Data dimuat: ${nf.format(d.surahCount)} surah, ${nf.format(d.ayahCount)} ayat.`);
  } catch (err) {
    console.error(err);
    status("Gagal memuat data: " + err.message + " (jika dibuka dari komputer, jalankan lewat server lokal / GitHub Pages)", true);
  }
}
init();
