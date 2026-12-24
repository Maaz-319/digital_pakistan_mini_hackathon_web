const T = {
 en:{tag:"Report it. Fix it. Verify it together.",report:"Report a problem",issues:"Community issues",score:"Ward scorecard",
  ward:"Ward / UC number",block:"Block or street, e.g. Block C",desc:"What is wrong? Mention a landmark",photo:"Photo of the problem",
  submit:"Submit report",refresh:"Refresh",all:"All statuses",open:"Open",pending:"Waiting for verification",closed:"Verified fixed",
  garbage:"Garbage",road:"Broken road",light:"Streetlight",water:"Water leak",other:"Other",
  s1:"Reported",s2:"Marked fixed",s3:"Citizens verified",reports:"Reports",up:"Upvote",photos:"Show photos",
  drive:"Organize 30-min volunteer drive",join:"Join drive",vols:"Volunteers",staff:"Staff: mark resolved",pin:"Staff PIN",
  yes:"It is fixed",no:"Not fixed",when:"Date and time",place:"Meeting place",ok:"Confirm",cancel:"Cancel",
  merged:"Added to an existing report for this block",done:"Saved",none:"No issues found. Report the first one above.",
  total:"Issues",fixed:"Verified fixed",hours:"Avg. hours to fix",pct:"Fix claims verified",report_:"Report photo",fixed_:"Proof: fixed",notfixed_:"Proof: not fixed"},
 ur:{tag:"اطلاع دیں۔ ٹھیک کروائیں۔ مل کر تصدیق کریں۔",report:"مسئلہ درج کریں",issues:"محلے کے مسائل",score:"وارڈ کارکردگی",
  ward:"وارڈ / یونین کونسل نمبر",block:"بلاک یا گلی",desc:"مسئلہ کیا ہے؟ قریبی جگہ بتائیں",photo:"مسئلے کی تصویر",
  submit:"رپورٹ بھیجیں",refresh:"تازہ کریں",all:"تمام",open:"حل طلب",pending:"تصدیق کا انتظار",closed:"تصدیق شدہ حل",
  garbage:"کچرا",road:"ٹوٹی سڑک",light:"اسٹریٹ لائٹ",water:"پانی کا رساؤ",other:"دیگر",
  s1:"رپورٹ ہوئی",s2:"حل کا دعویٰ",s3:"شہریوں کی تصدیق",reports:"رپورٹس",up:"حمایت کریں",photos:"تصاویر دیکھیں",
  drive:"30 منٹ کی صفائی مہم بنائیں",join:"مہم میں شامل ہوں",vols:"رضاکار",staff:"عملہ: حل شدہ کریں",pin:"عملے کا پن",
  yes:"ٹھیک ہو گیا",no:"ٹھیک نہیں ہوا",when:"تاریخ اور وقت",place:"ملنے کی جگہ",ok:"تصدیق",cancel:"منسوخ",
  merged:"اس بلاک کی موجودہ رپورٹ میں شامل کر دیا گیا",done:"محفوظ ہو گیا",none:"کوئی مسئلہ نہیں ملا۔ اوپر پہلا مسئلہ درج کریں۔",
  total:"مسائل",fixed:"حل شدہ",hours:"اوسط گھنٹے",pct:"تصدیق شدہ دعوے",report_:"رپورٹ کی تصویر",fixed_:"ثبوت: ٹھیک",notfixed_:"ثبوت: ٹھیک نہیں"}
};
Object.assign(T.en,{home:"Home",nReport:"Report",nIssues:"Issues",nScore:"Scorecard",nAbout:"How it works",hero:"Your street. Your duty. Your proof.",sub:"Report civic problems, join neighbours to fix them, and close them only when citizens agree.",wardsN:"Active wards",
h1:"Submit",d1:"Add a photo, category and location.",h2:"Cluster",d2:"Duplicate reports from one block become one hotspot.",h3:"Mobilize",d3:"Upvote, or organize a 30-minute clean-up drive.",h4:"Verify",d4:"Two citizens confirm the fix with photos before it closes.",
principle:"Discipline and Duty",ptext:"Civic duty is more than complaining. Residents report, take part and check the results, so no problem is closed on paper only."});
Object.assign(T.ur,{home:"ہوم",nReport:"رپورٹ",nIssues:"مسائل",nScore:"کارکردگی",nAbout:"طریقہ کار",hero:"آپ کی گلی، آپ کا فرض، آپ کی تصدیق",sub:"مسئلہ درج کریں، پڑوسیوں کے ساتھ حل کریں، اور شہریوں کی تصدیق پر ہی بند کریں۔",wardsN:"فعال وارڈز",
h1:"درج کریں",d1:"تصویر، قسم اور جگہ شامل کریں۔",h2:"یکجا",d2:"ایک بلاک کی ملتی رپورٹس ایک ہو جاتی ہیں۔",h3:"متحرک",d3:"حمایت کریں یا صفائی مہم بنائیں۔",h4:"تصدیق",d4:"دو شہری تصویر کے ساتھ تصدیق کریں۔",
principle:"نظم و ضبط اور فرض",ptext:"شہری فرض صرف شکایت نہیں۔ لوگ رپورٹ کرتے، حصہ لیتے اور نتیجہ خود جانچتے ہیں۔"});
const $ = s => document.querySelector(s);
let lang = localStorage.lang || "en", tickets = [], wards = [];
const t = k => T[lang][k];
const device = localStorage.device || (localStorage.device = Date.now().toString(36) + Math.random().toString(36).slice(2));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

// API: every read and write goes to the Supabase REST API
async function api(path, body) {
  const res = await fetch(SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: body && JSON.stringify(body)
  });
  const text = await res.text(), data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || "Request failed");
  return data;
}

function say(m) { const el = $("#msg"); el.textContent = m; el.hidden = false; clearTimeout(say.timer); say.timer = setTimeout(() => el.hidden = true, 5000); }

// Shrink photos on the phone so they upload on 2G/3G
async function shrink(file) {
  const img = await createImageBitmap(file);
  let size = 800, out;
  do {
    const k = Math.min(1, size / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * k; c.height = img.height * k;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", 0.6); size *= 0.75;
  } while (out.length > 200000);
  return out;
}

function ask(fields) {
  const d = $("#dlg"), f = $("#dform");
  f.innerHTML = fields.map(([n, label, type]) => `<label>${t(label)}<input name="${n}" type="${type}" ${type === "file" ? 'accept="image/*"' : ""} required></label>`).join("")
    + `<button value="ok">${t("ok")}</button> <button value="no" class="alt" formnovalidate>${t("cancel")}</button>`;
  d.returnValue = ""; d.showModal();
  return new Promise(done => d.onclose = () => done(d.returnValue === "ok" ? f.elements : null));
}

function card(x) {
  const b = (act, label, alt = "alt") => `<button class="${alt}" data-act="${act}" data-id="${x.id}">${label}</button>`;
  const step = x.status === "closed" ? 3 : x.status === "pending" ? 2 : 1;
  let actions = b("up", `${t("up")} (${x.upvotes})`) + b("photos", t("photos"));
  if (x.status === "open") {
    if (x.drive_at) actions += b("join", t("join"), "");
    else if (["garbage", "other"].includes(x.category)) actions += b("drive", t("drive"), "");
    actions += b("staff", t("staff"));
  }
  if (x.status === "pending") actions += b("yes", `${t("yes")} (${x.confirms}/2)`, "") + b("no", `${t("no")} (${x.rejects}/2)`);
  return `<article class="${x.status}">
    <span class="icon">${{garbage:"🗑️",road:"🚧",light:"💡",water:"💧",other:"📌"}[x.category]}</span> <strong>#${x.id} ${t(x.category)}</strong>, ${t("ward")} ${x.ward}, <bdi>${esc(x.block)}</bdi>
    <p dir="auto">${esc(x.description)}</p>
    <div>${t(x.status)}. ${t("reports")}: ${x.report_count}</div>
    <div class="track">${[1, 2, 3].map(i => `<span class="${i <= step ? "on" : ""}">${t("s" + i)}</span>`).join("")}</div>
    ${x.drive_at ? `<p><bdi>${esc(x.drive_at)}</bdi>, <bdi>${esc(x.drive_place)}</bdi>. ${t("vols")}: ${x.volunteers}</p>` : ""}
    ${actions}<div id="p${x.id}"></div></article>`;
}

function draw() {
  const s = $("#fStatus")?.value, w = $("#fWard")?.value;
  const shown = tickets.filter(x => (!s || x.status === s) && (!w || x.ward == w));
  if ($("#stats")) { const n = k => wards.reduce((a, r) => a + Number(r[k]), 0); $("#stats").innerHTML = [[n("total"), "total"], [n("closed"), "fixed"], [wards.length, "wardsN"]].map(([v, k]) => `<div><b>${v}</b>${t(k)}</div>`).join(""); }
  if ($("#list")) $("#list").innerHTML = shown.map(card).join("") || `<p>${t("none")}</p>`;
  if ($("#score")) $("#score").innerHTML = `<table><tr>${["ward", "total", "fixed", "hours", "pct"].map(k => `<th>${t(k)}</th>`).join("")}</tr>${wards.map(r =>
    `<tr><td>${r.ward}</td><td>${r.total}</td><td>${r.closed}</td><td>${r.avg_hours ?? "-"}</td><td>${r.verified_pct == null ? "-" : r.verified_pct + "%"}</td></tr>`).join("")}</table>`;
}

async function load() {
  const cols = "id,category,ward,block,description,status,report_count,upvotes,volunteers,drive_at,drive_place,confirms,rejects";
  try {
    [tickets, wards] = await Promise.all([api(`tickets?select=${cols}&order=priority.desc,created_at.desc`), api("rpc/scorecard", {})]);
    draw();
  } catch (e) { say("Could not load: " + e.message); }
}

function translate() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  document.querySelectorAll("[data-t]").forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll("[data-p]").forEach(e => e.placeholder = t(e.dataset.p));
  $("#lang").textContent = lang === "en" ? "اردو" : "English";
  const fill = (sel, keys, first) => { const v = sel.value; sel.innerHTML = (first ? `<option value="">${t(first)}</option>` : "") + keys.map(k => `<option value="${k}">${t(k)}</option>`).join(""); if (v) sel.value = v; };
  if ($("#form")) fill($("#form").elements.category, ["garbage", "road", "light", "water", "other"]);
  if ($("#fStatus")) fill($("#fStatus"), ["open", "pending", "closed"], "all");
  draw();
}

$("#lang").onclick = () => { lang = localStorage.lang = lang === "en" ? "ur" : "en"; translate(); };
if ($("#refresh")) { $("#refresh").onclick = load; $("#fStatus").onchange = $("#fWard").oninput = draw; }

if ($("#form")) $("#form").onsubmit = async e => {
  e.preventDefault();
  const f = e.target.elements, btn = e.target.querySelector("button");
  btn.disabled = true;
  try {
    const r = await api("rpc/submit_report", { p_category: f.category.value, p_ward: +f.ward.value, p_block: f.block.value,
      p_description: f.description.value, p_photo: await shrink(f.photo.files[0]), p_device: device });
    say(t(r.merged ? "merged" : "done")); e.target.reset(); await load();
  } catch (err) { say(err.message); }
  btn.disabled = false;
};

if ($("#list")) $("#list").onclick = async e => {
  const { act, id } = e.target.dataset;
  if (!act) return;
  const p = { p_ticket: +id, p_device: device };
  try {
    if (act === "photos") {
      const photos = await api("rpc/get_photos", { p_ticket: +id });
      $("#p" + id).innerHTML = photos.map(x => `<figure><img src="${esc(x.photo)}" alt=""><figcaption>${t(x.kind + "_")}</figcaption></figure>`).join("");
      return;
    }
    if (act === "up") await api("rpc/upvote", p);
    if (act === "join") await api("rpc/join_drive", p);
    if (act === "drive") {
      const f = await ask([["when", "when", "text"], ["place", "place", "text"]]);
      if (!f) return;
      await api("rpc/organize_drive", { ...p, p_when: f.when.value, p_place: f.place.value });
    }
    if (act === "staff") {
      const f = await ask([["pin", "pin", "password"]]);
      if (!f) return;
      await api("rpc/mark_resolved", { p_ticket: +id, p_pin: f.pin.value });
    }
    if (act === "yes" || act === "no") {
      const f = await ask([["photo", "photo", "file"]]);
      if (!f) return;
      await api("rpc/verify_fix", { ...p, p_fixed: act === "yes", p_photo: await shrink(f.photo.files[0]) });
    }
    say(t("done")); await load();
  } catch (err) { say(err.message); }
};

translate();
if (SUPABASE_URL.startsWith("PASTE")) say("Add your Supabase URL and key in config.js");
else load();
