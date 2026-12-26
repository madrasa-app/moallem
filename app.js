/* ============================================================
   معلّم — صفحة معلّم، طلب انضمام، ولوحة متابعة
   كل حاجة على الجهاز. مفيش حساب ولا سيرفر ولا رقم بيتسجل عندنا.
   الكود هو اللي بينقل البيانات: كود طلب، وكود ولي أمر.
   ============================================================ */
(() => {
  "use strict";

  const KEY = "moallem.v1";
  const app = document.getElementById("app");
  const AR = "٠١٢٣٤٥٦٧٨٩";
  const ar = n => String(n).replace(/[0-9]/g, d => AR[+d]);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const b64d = s => { try { return decodeURIComponent(escape(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")))); } catch (e) { return ""; } };
  const enc = o => b64e(JSON.stringify(o));
  const dec = s => { try { return JSON.parse(b64d(s) || "null"); } catch (e) { return null; } };
  const two = n => (n < 10 ? "0" : "") + n;
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  const uid = () => Math.random().toString(36).slice(2, 8);
  const money = n => ar(Number(n || 0)) + " ج";
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return ar(+m[3]) + " " + MONTHS[+m[2] - 1] + " " + ar(m[1]);
  }

  /* ---------------- البيانات ---------------- */
  const seed = () => ({
    teacher: {
      name: "أ. محمد سعيد", subject: "رياضيات", stage: "إعدادي",
      place: "شبرا الخيمة", phone: "",
      bio: "مجموعات صغيرة، متابعة أسبوعية، وتقرير للأهل كل شهر.",
      tagline: "افهم صح، وخد الدرجة النهائية",
      badges: ["+١٠ سنين خبرة", "امتحان كل أسبوع", "متابعة لولي الأمر", "ملازم وملخصات"],
      why: [
        { t: "شرح بسيط", d: "كل درس خطوة بخطوة بأمثلة من الحياة، فبيتفهم مش بيتحفظ." },
        { t: "امتحان كل أسبوع", d: "امتحان قصير على كل جزء، والنتيجة بتوصل لولي الأمر." },
        { t: "ولي الأمر معانا", d: "الحضور والدرجات والمصاريف قدامه في أي وقت بكوده." },
        { t: "ملازم وملخصات", d: "ملخص كل درس في صفحة، وملازم جاهزة للطباعة." }
      ],
      links: []
    },
    expenses: [],
    groups: [
      { id: "g1", name: "أولى إعدادي", days: "السبت والثلاث", time: "٥:٠٠ م", place: "سنتر النور", fee: 150 },
      { id: "g2", name: "تانية إعدادي", days: "الأحد والخميس", time: "٧:٠٠ م", place: "سنتر النور", fee: 150 }
    ],
    students: [
      { id: "s1", name: "يوسف أحمد", phone: "01000000000", groupId: "g1", joined: "2026-12-01" },
      { id: "s2", name: "مريم أحمد", phone: "01000000001", groupId: "g1", joined: "2026-12-01" }
    ],
    attendance: {
      s1: { "2026-12-20": "present", "2026-12-23": "present", "2026-12-24": "absent" },
      s2: { "2026-12-20": "present", "2026-12-23": "absent", "2026-12-24": "present" }
    },
    grades: {
      s1: [{ title: "اختبار الوحدة الأولى", score: 18, max: 20, date: "2026-12-19" }],
      s2: [{ title: "اختبار الوحدة الأولى", score: 15, max: 20, date: "2026-12-19" }]
    },
    fees: {
      s1: [{ amount: 150, paid: true, date: "2026-12-01", note: "شهر ديسمبر" }],
      s2: [{ amount: 150, paid: false, date: "2026-12-01", note: "شهر ديسمبر" }]
    },
    demo: true
  });

  let D;
  try { D = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { D = null; }
  if (!D || !D.teacher) D = seed();
  ["groups", "students", "attendance", "grades", "fees"].forEach(k => { if (!D[k]) D[k] = k === "groups" || k === "students" ? [] : {}; });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
  const findStudent = id => D.students.find(s => s.id === id);
  const findGroup = id => D.groups.find(g => g.id === id);
  const groupName = id => (findGroup(id) || {}).name || "بدون مجموعة";

  /* ---------------- الكودات ---------------- */
  function teacherCode() {
    return enc({
      t: "t", n: D.teacher.name, sj: D.teacher.subject, st: D.teacher.stage,
      pl: D.teacher.place, bio: D.teacher.bio, ph: D.teacher.phone,
      gs: D.groups.map(g => ({ n: g.name, d: g.days, ti: g.time, pl: g.place, f: g.fee }))
    });
  }
  function parentCode(sid) {
    const s = findStudent(sid); if (!s) return "";
    const att = D.attendance[sid] || {};
    const days = Object.keys(att).sort();
    const p = days.filter(d => att[d] === "present").length;
    const a = days.filter(d => att[d] === "absent").length;
    const gr = (D.grades[sid] || []).map(g => ({ ti: g.title, sc: g.score, mx: g.max, d: g.date }));
    const fr = (D.fees[sid] || []).map(f => ({ am: f.amount, pd: f.paid ? 1 : 0, d: f.date, no: f.note || "" }));
    const paid = (D.fees[sid] || []).filter(f => f.paid).reduce((n, f) => n + Number(f.amount || 0), 0);
    const due = (D.fees[sid] || []).filter(f => !f.paid).reduce((n, f) => n + Number(f.amount || 0), 0);
    return enc({
      t: "p", n: s.name, g: groupName(s.groupId), tn: D.teacher.name,
      a: { p: p, a: a, last: days.slice(-6).map(d => [d, att[d] === "present" ? 1 : 0]) },
      gr: gr, f: { paid: paid, due: due, r: fr }
    });
  }
  const slug = s => {
    const src = String(s || "").trim().replace(/\s+/g, "-");
    let out = "";
    for (let i = 0; i < src.length; i++) {
      const ch = src.charAt(i);
      if (/[0-9A-Za-z\u0600-\u06FF-]/.test(ch)) out += ch;
    }
    return out.slice(0, 40) || "teacher";
  };

  /* رابط المعلّم: ?t=<اسمه>-<كود قصير> — البيانات نفسها جوه الكود */
  function encTeacher() {
    const t = D.teacher;
    const clean = x => String(x == null ? "" : x).replace(/[|]/g, "/").replace(/\n/g, " ").trim();
    const head = [t.name, t.subject, t.stage, t.place, t.bio, t.phone].map(clean).join("|");
    const groups = D.groups.map(g => [g.name, g.days, g.time, g.place, g.fee].map(x => clean(x).replace(/[~;]/g, "/")).join("~")).join(";");
    return b64e(head + "|" + groups);
  }
  function decTeacher(code) {
    const raw = b64d(code); if (!raw) return null;
    const f = raw.split("|");
    const groups = (f[6] || "").split(";").filter(Boolean).map(x => {
      const [n, d, ti, pl, fee] = x.split("~");
      return { name: n || "", days: d || "", time: ti || "", place: pl || "", fee: Number(fee) || 0 };
    });
    return { name: f[0] || "معلّم", subject: f[1] || "", stage: f[2] || "", place: f[3] || "", bio: f[4] || "", phone: f[5] || "", groups: groups };
  }
  function teacherPayload() {
    const t = D.teacher;
    const clean = x => String(x == null ? "" : x).replace(/[|]/g, "/").replace(/\n/g, " ").trim();
    const head = [t.name, t.subject, t.stage, t.place, t.bio, t.phone].map(clean).join("|");
    const groups = D.groups.map(g => [g.name, g.days, g.time, g.place, g.fee].map(x => clean(x).replace(/[~;]/g, "/")).join("~")).join(";");
    return head + "|" + groups;
  }
  const HAS_CS = typeof CompressionStream !== "undefined" && typeof DecompressionStream !== "undefined";
  async function deflateCode(str) {
    const bytes = new TextEncoder().encode(str);
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = "";
    buf.forEach(b => { bin += String.fromCharCode(b); });
    return "z" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  async function inflateCode(code) {
    const bin = atob(code.slice(1).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new TextDecoder().decode(await new Response(stream).arrayBuffer());
  }
  async function teacherLink() {
    const raw = teacherPayload();
    let k;
    try { k = HAS_CS ? await deflateCode(raw) : "j" + b64e(raw); }
    catch (e) { k = "j" + b64e(raw); }
    return location.origin + location.pathname + "?t=" + encodeURIComponent(slug(D.teacher.name)) + "&k=" + k;
  }
  async function decodeK(k) {
    try { return k.charAt(0) === "z" ? await inflateCode(k) : b64d(k.slice(1)); }
    catch (e) { return ""; }
  }
  function parseTeacher(raw) {
    if (!raw) return null;
    const f = String(raw).split("|");
    const groups = (f[6] || "").split(";").filter(Boolean).map(x => {
      const [n, d, ti, pl, fee] = x.split("~");
      return { name: n || "", days: d || "", time: ti || "", place: pl || "", fee: Number(fee) || 0 };
    });
    return { name: f[0] || "معلّم", subject: f[1] || "", stage: f[2] || "", place: f[3] || "", bio: f[4] || "", phone: f[5] || "", groups: groups };
  }
  /* صفحة معلّم مخصوصة: البيانات مكتوبة جوه الصفحة نفسها */
  const INLINE = typeof window.__T === "string" ? window.__T : "";
  const QP = new URLSearchParams(location.search);
  let LINKED = INLINE ? parseTeacher(INLINE) : null;
  let BOOTED = false;

  function requestCode(name, phone, gname, pphone, note) {
    return enc({ t: "r", n: name, p: phone, g: String(gname || ""), tn: D.teacher.name, pp: pphone || "", nt: note || "" });
  }

  /* ---------------- أدوات واجهة ---------------- */
  function header(right, back) {
    return '<header class="topbar">' +
      (back ? '<a class="iconbtn" href="' + back + '">›</a>' : '<span class="iconbtn" style="background:#0D5A46;color:#fff;border-color:#0D5A46">م</span>') +
      '<a class="brand" href="#/">معلّم</a><span class="sp"></span>' + (right || "") + "</header>";
  }
  function copyBtn(text, label) {
    const id = "c" + uid();
    COPY[id] = text;
    return '<button class="btn ghost mini" data-act="copy" data-id="' + id + '">' + (label || "انسخ") + "</button>";
  }
  const COPY = {};

  /* ---------------- صفحة المعلّم ---------------- */
  function viewTeacher(t, code) {
    const demo = !code && D.demo;
    const gs = t.groups || [];
    const WHY_DEF = [
      { t: "شرح بسيط", d: "كل درس خطوة بخطوة بأمثلة من الحياة، فبيتفهم مش بيتحفظ." },
      { t: "امتحان كل أسبوع", d: "امتحان قصير على كل جزء، والنتيجة بتوصل لولي الأمر." },
      { t: "ولي الأمر معانا", d: "الحضور والدرجات والمصاريف قدامه في أي وقت بكوده." },
      { t: "ملازم وملخصات", d: "ملخص كل درس في صفحة، وملازم جاهزة للطباعة." }
    ];
    const why = (t.why && t.why.length) ? t.why : WHY_DEF;
    const badges = (t.badges && t.badges.length) ? t.badges : ["شرح بسيط", "امتحان كل أسبوع", "متابعة لولي الأمر", "ملازم وملخصات"];
    let html = header('<a class="pill" href="#/portal">دخول الطالب</a>');
    /* الهيرو */
    html += '<section class="hero">' +
      '<p class="kicker">' + esc(t.name) + (t.stage ? " · " + esc(t.stage) : "") + '</p>' +
      '<div class="tag">' + esc(t.tagline || "افهم صح، وخد الدرجة النهائية") + '</div>' +
      (t.bio ? '<div class="sub">' + esc(t.bio) + '</div>' : "") +
      '<div class="meta"><span>' + esc(t.subject || "معلّم") + '</span>' + (t.place ? '<span>' + esc(t.place) + '</span>' : "") +
      '<span>' + ar(gs.length) + ' مجموعة</span>' + (code ? "" : '<span>' + ar(D.students.length) + ' طالب</span>') + '</div>' +
      '<button class="btn light" data-act="gojoin">ابدأ رحلتك دلوقتي ←</button>' +
      '<div class="badges">' + badges.map(b => '<span>' + esc(b) + '</span>').join("") + '</div>' +
      "</section>";
    if (demo) html += '<div class="note" style="margin-bottom:12px"><span class="tag-demo">بيانات تجريبية</span> غيّر الاسم والمجموعات من <a href="#/dash">لوحة المعلّم</a>.</div>';

    /* ١ اختار طريقك */
    html += '<h2 class="sect">١ · اختار طريقك</h2><div class="grid2">' +
      '<button class="card pathcard" data-act="gojoin"><span class="pico">🏫</span><b>وش لوش</b>' +
      '<small>انضم لمجموعة — سيب بياناتك والمعلّم يكلّمك ويأكد الميعاد.</small><span class="go">احجز مكانك ←</span></button>' +
      '<a class="card pathcard" href="#/portal"><span class="pico">👨‍👩‍👦</span><b>لولي الأمر</b>' +
      '<small>حضور ودرجات ومصاريف — كله بكود ولي الأمر.</small><span class="go">دخول ولي الأمر ←</span></a>' +
      "</div>";

    /* ٢ ليه تذاكر معايا */
    if (why.length) {
      html += '<h2 class="sect">٢ · ليه تذاكر معايا؟</h2><div class="card whybox">' +
        why.map((w, i) => '<div class="why"><span class="wnum">' + ar(i + 1) + '</span><span class="grow"><b>' + esc(w.t) + "</b><small>" + esc(w.d) + "</small></span></div>").join("") +
        "</div>";
    }

    /* ٣ الصفوف والمجموعات */
    html += '<h2 class="sect">٣ · الصفوف والمجموعات</h2>';
    if (!gs.length) html += '<div class="card empty"><div class="big">📚</div>لسه مفيش مجموعات.</div>';
    else html += gs.map(g =>
      '<div class="card group"><span class="dot"></span><span class="grow"><b>' + esc(g.name) + "</b>" +
      "<small>" + esc(g.days || "") + (g.time ? " · <bdi>" + esc(g.time) + "</bdi>" : "") + (g.place ? " · " + esc(g.place) : "") + "</small></span>" +
      (g.fee ? '<span class="chip">' + money(g.fee) + (g.feeType === "package" ? " / باقة" : " / شهر") + "</span>" : "") +
      "</div>").join("");

    /* ٤ الطريق */
    html += '<h2 class="sect">٤ · الطريق في ٣ خطوات</h2><div class="card steps3">' +
      '<div class="stp"><span class="wnum">١</span><span class="grow"><b>قولّنا صفّك والميعاد</b><small>اختار المجموعة اللي تناسبك.</small></span></div>' +
      '<div class="stp"><span class="wnum">٢</span><span class="grow"><b>ابعت طلبك</b><small>اسمك ورقمك، والمعلّم يوافق ويأكد.</small></span></div>' +
      '<div class="stp"><span class="wnum">٣</span><span class="grow"><b>ادخل بكودك</b><small>يوصلك كود تدخل بيه من «دخول الطالب».</small></span></div>' +
      "</div>";

    /* ٥ ملازم وروابط */
    if ((t.links || []).length) {
      html += '<h2 class="sect">٥ · ملازم وفيديوهات</h2>' + t.links.map(l =>
        '<a class="card linkrow" href="' + esc(l.u) + '" target="_blank" rel="noopener"><span class="lico">📎</span>' +
        '<span class="grow"><b>' + esc(l.t) + "</b><small>" + esc(l.u) + '</small></span><span class="chev">‹</span></a>').join("");
    }

    /* ٦ ولي الأمر */
    html += '<a class="card parentband" href="#/portal"><span class="pico">👨‍👩‍👦</span>' +
      '<span class="grow"><b>ولي أمر؟ تابع ابنك لحظة بلحظة</b><small>الحضور والدرجات والمصاريف — كله بكود ولي الأمر.</small></span>' +
      '<span class="chev">‹</span></a>';

    /* ٧ طلب الانضمام */
    html += '<div id="joinbox"></div><h2 class="sect">احجز مكانك في المجموعة</h2>';
    html += '<form class="card" data-form="join"><h3>سيب بياناتك</h3>' +
      '<small>المعلّم يكلّمك ويأكد المجموعة والميعاد. مفيش حساب ولا تسجيل.</small>' +
      '<label>الصف / المجموعة</label><select name="group">' +
      (gs.length ? gs.map(g => '<option value="' + esc(g.name) + '">' + esc(g.name) + "</option>").join("") : '<option value="">—</option>') +
      "</select>" +
      '<label>اسم الطالب</label><input name="name" required placeholder="اسم الطالب">' +
      '<label>موبايل الطالب</label><input name="phone" inputmode="tel" required placeholder="01xxxxxxxxx">' +
      '<label>موبايل ولي الأمر (اختياري)</label><input name="pphone" inputmode="tel" placeholder="01xxxxxxxxx">' +
      '<label>ملاحظة (اختياري)</label><input name="note" placeholder="الميعاد اللي يناسبك">' +
      '<div style="margin-top:12px"><button class="btn" type="submit">ابعت طلب الانضمام</button></div></form>';
    html += '<div id="joinout"></div>';

    html += '<div class="foot"><a href="#/portal">دخول الطالب</a> · <a href="#/dash">لوحة المعلّم</a><br>' +
      (code ? "صفحة معلّم — الرابط ده فيه بيانات المجموعات والمواعيد." : "كل حاجة بتتخزن على جهازك انت، ومفيش سيرفر بياخد بياناتك.") +
      "</div>";
    return html;
  }

  /* ---------------- بوابة الطالب وولي الأمر ---------------- */
  let PARENT = null;
  function viewPortal(step) {
    if (step === "view" && PARENT) return viewParentData(PARENT);
    let html = header('<a class="pill" href="#/">الرئيسية</a>', "#/");
    if (!step) {
      html += '<section class="hero small"><div class="tag">أهلاً بيك في منصة ' + esc(D.teacher.name) + '</div>' +
        '<div class="sub">ادخل بالكود اللي أخدته من المعلّم</div></section>' +
        '<a class="card pathcard" href="#/portal/code"><span class="pico">🎒</span><b>أنا طالب</b>' +
        '<small>حضورك ودرجاتك ونتايجك ومصاريفك.</small><span class="go">ادخل ←</span></a>' +
        '<a class="card pathcard" href="#/portal/code"><span class="pico">👨‍👩‍👦</span><b>أنا ولي أمر</b>' +
        '<small>حضور ابنك ودرجاته ومدفوعاته.</small><span class="go">ادخل ←</span></a>';
      return html;
    }
    html += '<div class="card codecard"><div class="keyico">🔑</div>' +
      '<h2 class="sect" style="margin:0 0 4px">اكتب كود الدخول</h2>' +
      '<small>الكود اللي أخدته من المعلّم</small>' +
      '<form data-form="code"><label>الكود</label>' +
      '<textarea name="code" style="min-height:70px" placeholder="الصق الكود هنا"></textarea>' +
      '<div style="margin-top:10px"><button class="btn" type="submit">دخول ←</button></div></form>' +
      '<div id="codeout"></div>' +
      '<div class="note" style="margin-top:12px">الكود أطول من اللي في المنصات التانية لأنه شايل بيانات الطالب معاه — عشان يفتح من غير تسجيل ومن غير سيرفر. ومسح الكود بالكاميرا (QR) مش موجود في النسخة دي.</div>' +
      "</div>";
    return html;
  }

  /* ---------------- بطاقة الطالب للطباعة ---------------- */
  function viewCard(sid) {
    const s = findStudent(sid);
    if (!s) return viewMissing();
    const code = parentCode(sid);
    let html = header('<a class="pill" href="#/dash/students">رجوع</a>', "#/dash/students");
    html += '<div class="card printcard"><div class="pc-brand">' + esc(D.teacher.name) + " · " + esc(D.teacher.subject || "") + "</div>" +
      '<div class="pc-name">' + esc(s.name) + "</div>" +
      '<div class="pc-group">' + esc(groupName(s.groupId)) + (s.phone ? " · " + esc(s.phone) : "") + "</div>" +
      '<div class="pc-code">كود ولي الأمر</div><div class="codebox" style="margin-top:6px">' + esc(code) + "</div></div>" +
      '<button class="btn" data-act="print">اطبع البطاقة</button>' +
      '<div class="foot">اقصّها وقدّمها للطالب — فيها كوده اللي ولي الأمر بيدخل بيه.</div>';
    return html;
  }

  /* ---------------- مالية المعلّم ---------------- */
  function dashMoney() {
    const rows = Object.keys(D.fees).reduce((a, sid) => a.concat(D.fees[sid].map(f => ({ sid: sid, f: f }))), []);
    const paid = rows.filter(x => x.f.paid).reduce((n, x) => n + Number(x.f.amount || 0), 0);
    const due = rows.filter(x => !x.f.paid).reduce((n, x) => n + Number(x.f.amount || 0), 0);
    const spent = (D.expenses || []).reduce((n, e) => n + Number(e.amount || 0), 0);
    let h = '<div class="stat"><div><b>' + money(paid) + "</b><small>محصّل</small></div>" +
      '<div><b>' + money(due) + "</b><small>متأخر</small></div>" +
      '<div><b>' + money(paid - spent) + "</b><small>الصافي</small></div></div>";
    h += '<form class="card" data-form="expense" style="margin-top:12px"><h3>مصروف</h3>' +
      '<div class="row"><div><label>المبلغ</label><input name="amount" inputmode="numeric" required></div>' +
      '<div><label>البيان</label><input name="note" placeholder="إيجار القاعة"></div></div>' +
      '<div style="margin-top:10px"><button class="btn" type="submit">سجّل المصروف</button></div></form>';
    h += '<h2 class="sect">المصروفات (' + ar((D.expenses || []).length) + ")</h2>";
    if (!(D.expenses || []).length) h += '<div class="card empty">مفيش مصروفات مسجّلة.</div>';
    else h += '<div class="card"><div class="list">' + D.expenses.map((e, i) =>
      '<div class="item"><span class="grow"><b>' + money(e.amount) + "</b><small>" + esc(e.note || "") + " · " + esc(fmtDate(e.date)) + "</small></span>" +
      '<button class="btn ghost mini" data-act="delexp" data-i="' + i + '">×</button></div>').join("") + "</div></div>";
    h += '<h2 class="sect">تقارير المجموعات</h2>';
    D.groups.forEach(g => {
      const list = D.students.filter(s => s.groupId === g.id);
      const payers = list.filter(s => (D.fees[s.id] || []).some(f => f.paid)).length;
      h += '<div class="card group"><span class="dot"></span><span class="grow"><b>' + esc(g.name) + "</b>" +
        "<small>" + ar(list.length) + " طالب · " + ar(payers) + " دفعوا · " + ar(D.students.filter(s => s.groupId === g.id && (D.grades[s.id] || []).length).length) + " عندهم درجات</small></span></div>";
    });
    return h;
  }

  /* ---------------- ولي الأمر ---------------- */
  function viewParent(code) { return viewParentData(dec(code)); }
  function viewParentData(p) {
    if (!p || p.t !== "p") {
      return header('<a class="pill" href="#/portal">دخول بكود</a>') +
        '<div class="card err">الكود مش مقروء. اتأكد إنك نسخته كامل من المعلّم.</div>';
    }
    let html = header('<a class="pill" href="#/">الرئيسية</a>');
    html += '<section class="hero"><div class="who">' + esc(p.n) + "</div>" +
      '<div class="sub">' + esc(p.g || "") + (p.tn ? " · " + esc(p.tn) : "") + "</div></section>";
    const a = p.a || { p: 0, a: 0, last: [] };
    const tot = (a.p || 0) + (a.a || 0);
    const pct = tot ? Math.round((a.p / tot) * 100) : 0;
    html += '<div class="stat"><div><b>' + ar(a.p) + "</b><small>حضور</small></div>" +
      '<div><b>' + ar(a.a) + "</b><small>غياب</small></div>" +
      '<div><b>' + ar(pct) + "٪</b><small>نسبة الحضور</small></div></div>";

    if ((a.last || []).length) {
      html += '<h2 class="sect">آخر الحضور</h2><div class="chips">' +
        a.last.map(x => '<span class="chip ' + (x[1] ? "ok" : "bad") + '">' + esc(fmtDate(x[0])) + " · " + (x[1] ? "حاضر" : "غايب") + "</span>").join("") +
        "</div>";
    }

    html += '<h2 class="sect">الدرجات</h2>';
    if (!(p.gr || []).length) html += '<div class="card empty">لسه مفيش درجات مسجّلة.</div>';
    else {
      html += '<div class="card"><div class="list">' + p.gr.map(g =>
        '<div class="item"><span class="grow"><b>' + esc(g.ti) + "</b><small>" + esc(fmtDate(g.d || "")) + "</small></span>" +
        '<span class="chip ' + (g.sc * 2 >= g.mx ? "ok" : "bad") + '">' + ar(g.sc) + " / " + ar(g.mx) + "</span></div>").join("") + "</div></div>";
    }

    const f = p.f || { paid: 0, due: 0, r: [] };
    html += '<h2 class="sect">المصاريف</h2><div class="stat">' +
      '<div><b>' + money(f.paid) + "</b><small>مدفوع</small></div>" +
      '<div><b>' + money(f.due) + "</b><small>متبقي</small></div>" +
      '<div><b>' + ar((f.r || []).length) + "</b><small>حركات</small></div></div>";
    if ((f.r || []).length) {
      html += '<div class="card" style="margin-top:10px"><div class="list">' + f.r.map(x =>
        '<div class="item"><span class="grow"><b>' + money(x.am) + "</b><small>" + esc(x.no || "") + (x.d ? " · " + esc(fmtDate(x.d)) : "") + "</small></span>" +
        '<span class="chip ' + (x.pd ? "ok" : "bad") + '">' + (x.pd ? "مدفوع" : "متبقي") + "</span></div>").join("") + "</div></div>";
    }
    html += '<div class="note" style="margin-top:14px">الكود ده فيه بيانات طالب واحد بس، وبيتفتح من غير تسجيل. لو حد تاني شافه ميشوفش غيره.</div>';
    html += '<div class="foot">كود ولي الأمر — من ' + esc(p.tn || "المعلّم") + "</div>";
    return html;
  }

  /* ---------------- لوحة المعلّم ---------------- */
  let TAB = "info";
  function viewDash(tab) {
    TAB = tab || "info";
    const tabs = [["info", "بياناتي"], ["groups", "المجموعات"], ["students", "الطلاب"], ["att", "الحضور"], ["grades", "الدرجات"], ["fees", "المصاريف"], ["money", "ماليتي"]];
    let html = header('<a class="pill" href="#/">صفحتي</a>', "#/");
    html += '<div class="tabs">' + tabs.map(x => '<a class="tab' + (TAB === x[0] ? " on" : "") + '" href="#/dash/' + x[0] + '">' + x[1] + "</a>").join("") + "</div>";
    html += { info: dashInfo, groups: dashGroups, students: dashStudents, att: dashAtt, grades: dashGrades, fees: dashFees, money: dashMoney }[TAB]();
    return html;
  }

  function dashInfo() {
    const t = D.teacher;
    let h = D.demo ? '<div class="note" style="margin-bottom:12px"><b>دي بيانات تجريبية.</b> اكتب اسمك ومجموعاتك تحت، وبعد كده خد «رابط صفحتك» وابعته للطلاب.</div>' : "";
    h += '<form class="card" data-form="teacher"><h3>بياناتك</h3><small>اللي هيظهر في صفحتك العامة.</small>' +
      '<label>الاسم</label><input name="name" value="' + esc(t.name) + '" required>' +
      '<label>المادة</label><input name="subject" value="' + esc(t.subject || "") + '">' +
      '<div class="row"><div><label>المرحلة</label><input name="stage" value="' + esc(t.stage || "") + '"></div>' +
      '<div><label>المكان</label><input name="place" value="' + esc(t.place || "") + '"></div></div>' +
      '<label>الشعار (سطر تحت اسمك)</label><input name="tagline" value="' + esc(t.tagline || "") + '">' +
      '<label>نبذة</label><textarea name="bio" style="direction:rtl;text-align:right;font-size:14px;min-height:70px">' + esc(t.bio || "") + "</textarea>" +
      '<label>رقم واتساب (اختياري — بيتحط في رابط الطلب)</label><input name="phone" inputmode="tel" value="' + esc(t.phone || "") + '" placeholder="2010xxxxxxxx">' +
      '<div style="margin-top:12px"><button class="btn" type="submit">احفظ</button></div></form>';

    h += '<div class="card"><h3>رابط صفحتك</h3>' +
      '<small>الرابط ده هو صفحتك — فيه اسمك ومجموعاتك ومواعيدك، وبيتفتح من غير حساب. ابعته للطلاب.</small>' +
      '<div class="codebox" style="margin-top:8px" id="tlinkbox">بيتحسب…</div>' +
      '<div class="row" style="margin-top:10px" id="tlinkbtns"></div>' +
      '<small id="tlinklen" style="display:block;margin-top:8px"></small></div>' +
      '<div class="card"><h3>رابط قصير باسمك</h3>' +
      '<small>زي <span class="mono">/moallem/ahmed/</span> — بنعمله لك مرة واحدة. اضغط الزرار وابعت الرسالة الجاهزة على واتساب، وهنرد عليك بالرابط القصير.</small>' +
      '<div class="row" style="margin-top:10px"><button class="btn" data-act="shortreq">اطلب رابط قصير</button></div>' +
      '<small style="display:block;margin-top:8px">الرابط اللي فوق شغال على طول من غير ما تستنى.</small></div>';
    h += '<div class="card"><h3>نسخة احتياطية</h3><small>بياناتك على الجهاز ده بس. نزّل نسخة تحتفظ بيها.</small>' +
      '<div class="row" style="margin-top:10px"><button class="btn ghost mini" data-act="backup">نزّل نسخة</button>' +
      '<button class="btn ghost mini" data-act="restore">رجّع نسخة</button></div>' +
      '<div id="restorebox"></div></div>';
    return h;
  }

  function dashGroups() {
    let h = '<form class="card" data-form="group"><h3>مجموعة جديدة</h3>' +
      '<label>اسم المجموعة</label><input name="name" required placeholder="أولى إعدادي">' +
      '<label>الأيام</label><input name="days" placeholder="السبت والثلاث">' +
      '<div class="row"><div><label>الميعاد</label><input name="time" placeholder="٥:٠٠ م"></div>' +
      '<div><label>المكان</label><input name="place" placeholder="سنتر النور"></div></div>' +
      '<label>الشهرية (جنيه)</label><input name="fee" inputmode="numeric" placeholder="150">' +
      '<div style="margin-top:12px"><button class="btn" type="submit">أضف المجموعة</button></div></form>';
    h += '<h2 class="sect">مجموعاتك (' + ar(D.groups.length) + ")</h2>";
    if (!D.groups.length) h += '<div class="card empty"><div class="big">📚</div>مفيش مجموعات لسه.</div>';
    D.groups.forEach(g => {
      const n = D.students.filter(s => s.groupId === g.id).length;
      h += '<div class="card group"><span class="dot"></span><span class="grow"><b>' + esc(g.name) + "</b>" +
        "<small>" + esc(g.days || "") + (g.time ? " · <bdi>" + esc(g.time) + "</bdi>" : "") + (g.place ? " · " + esc(g.place) : "") + " · " + ar(n) + " طالب</small></span>" +
        '<button class="btn ghost mini" data-act="delgroup" data-id="' + g.id + '">احذف</button></div>';
    });
    return h;
  }

  function dashStudents() {
    let h = '<form class="card" data-form="reqcode"><h3>أضف طالب من كود طلب</h3>' +
      '<small>الطالب بيبعتلك الكود بعد ما يملأ طلب الانضمام في صفحتك.</small>' +
      '<label>كود الطلب</label><textarea name="code" placeholder="الصق الكود هنا"></textarea>' +
      '<div style="margin-top:10px"><button class="btn" type="submit">أضف الطالب</button></div></form>';
    h += '<div id="reqout"></div>';
    h += '<h2 class="sect">الطلاب (' + ar(D.students.length) + ")</h2>";
    if (!D.students.length) h += '<div class="card empty"><div class="big">🧑‍🎓</div>مفيش طلاب لسه.</div>';
    D.students.forEach(s => {
      h += '<div class="card"><div class="group"><span class="grow"><b>' + esc(s.name) + "</b><small>" +
        esc(groupName(s.groupId)) + (s.phone ? " · " + esc(s.phone) : "") + "</small></span>" +
        '<button class="btn ghost mini" data-act="delstudent" data-id="' + s.id + '">احذف</button></div>' +
        '<div class="row" style="margin-top:10px">' + copyBtn(parentCode(s.id), "كود ولي الأمر") +
        '<a class="btn ghost mini" href="#/p/' + parentCode(s.id) + '">اعرض كولي أمر</a></div></div>';
    });
    return h;
  }

  let ATTG = "";
  function dashAtt() {
    const gid = ATTG || (D.groups[0] || {}).id || "";
    let h = '<div class="card"><h3>حضور النهاردة</h3><small>' + esc(fmtDate(today())) + "</small>" +
      '<label>المجموعة</label><select data-act="pickgroup">' +
      D.groups.map(g => '<option value="' + g.id + '"' + (g.id === gid ? " selected" : "") + ">" + esc(g.name) + "</option>").join("") +
      "</select>";
    const list = D.students.filter(s => s.groupId === gid);
    if (!list.length) h += '<div class="empty">مفيش طلاب في المجموعة دي.</div>';
    else {
      h += '<div class="list" style="margin-top:10px">';
      list.forEach(s => {
        const st = (D.attendance[s.id] || {})[today()];
        h += '<div class="item"><span class="grow"><b>' + esc(s.name) + "</b></span>" +
          '<button class="btn mini ' + (st === "present" ? "" : "ghost") + '" data-act="att" data-id="' + s.id + '" data-v="present">حاضر</button>' +
          '<button class="btn mini ' + (st === "absent" ? "gold" : "ghost") + '" data-act="att" data-id="' + s.id + '" data-v="absent">غايب</button></div>';
      });
      h += "</div>";
    }
    h += "</div>";
    /* ملخص */
    const cnt = {};
    Object.keys(D.attendance).forEach(sid => {
      const days = Object.keys(D.attendance[sid] || {});
      cnt[sid] = days.filter(d => D.attendance[sid][d] === "present").length + "/" + days.length;
    });
    h += '<h2 class="sect">ملخص الحضور</h2><div class="card"><div class="list">' +
      (D.students.length ? D.students.map(s => '<div class="item"><span class="grow"><b>' + esc(s.name) + "</b><small>" + esc(groupName(s.groupId)) + "</small></span><span class=\"chip\">" + ar(cnt[s.id] || "0/0") + "</span></div>").join("") : '<div class="empty">مفيش طلاب.</div>') +
      "</div></div>";
    return h;
  }

  let GRD = "";
  function dashGrades() {
    const sid = GRD || (D.students[0] || {}).id || "";
    const s = findStudent(sid);
    let h = '<div class="card"><h3>درجات</h3>' +
      '<label>الطالب</label><select data-act="pickstudent">' +
      D.students.map(x => '<option value="' + x.id + '"' + (x.id === sid ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") +
      "</select>";
    if (s) {
      h += '<form data-form="grade" style="margin-top:6px"><input type="hidden" name="sid" value="' + sid + '">' +
        '<label>اسم الاختبار</label><input name="title" required placeholder="اختبار الوحدة التانية">' +
        '<div class="row"><div><label>الدرجة</label><input name="score" inputmode="numeric" required></div>' +
        '<div><label>من</label><input name="max" inputmode="numeric" value="20" required></div></div>' +
        '<div style="margin-top:10px"><button class="btn" type="submit">سجّل الدرجة</button></div></form>';
    }
    h += "</div>";
    if (s) {
      const rows = D.grades[sid] || [];
      h += '<h2 class="sect">درجات ' + esc(s.name) + " (" + ar(rows.length) + ")</h2>";
      if (!rows.length) h += '<div class="card empty">مفيش درجات مسجّلة.</div>';
      else h += '<div class="card"><div class="list">' + rows.map((g, i) =>
        '<div class="item"><span class="grow"><b>' + esc(g.title) + "</b><small>" + esc(fmtDate(g.date || "")) + "</small></span>" +
        '<span class="chip ' + (g.score * 2 >= g.max ? "ok" : "bad") + '">' + ar(g.score) + " / " + ar(g.max) + "</span>" +
        '<button class="btn ghost mini" data-act="delgrade" data-id="' + sid + '" data-i="' + i + '">×</button></div>').join("") + "</div></div>";
    }
    return h;
  }

  let FEE = "";
  function dashFees() {
    const sid = FEE || (D.students[0] || {}).id || "";
    const s = findStudent(sid);
    let h = '<div class="card"><h3>مصاريف</h3>' +
      '<label>الطالب</label><select data-act="pickfee">' +
      D.students.map(x => '<option value="' + x.id + '"' + (x.id === sid ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") +
      "</select>";
    if (s) {
      h += '<form data-form="fee" style="margin-top:6px"><input type="hidden" name="sid" value="' + sid + '">' +
        '<label>المبلغ</label><input name="amount" inputmode="numeric" required placeholder="150">' +
        '<label>ملاحظة</label><input name="note" placeholder="شهر ديسمبر">' +
        '<label style="display:flex;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" name="paid" style="width:auto"> مدفوع خلاص</label>' +
        '<div style="margin-top:10px"><button class="btn" type="submit">سجّل</button></div></form>';
    }
    h += "</div>";
    if (s) {
      const rows = D.fees[sid] || [];
      const due = rows.filter(f => !f.paid).reduce((n, f) => n + Number(f.amount || 0), 0);
      h += '<h2 class="sect">مصاريف ' + esc(s.name) + "</h2>" +
        '<div class="stat"><div><b>' + money(rows.filter(f => f.paid).reduce((n, f) => n + Number(f.amount || 0), 0)) + "</b><small>مدفوع</small></div>" +
        '<div><b>' + money(due) + "</b><small>متبقي</small></div>" +
        '<div><b>' + ar(rows.length) + "</b><small>حركات</small></div></div>";
      if (!rows.length) h += '<div class="card empty" style="margin-top:10px">مفيش حركات.</div>';
      else h += '<div class="card" style="margin-top:10px"><div class="list">' + rows.map((f, i) =>
        '<div class="item"><span class="grow"><b>' + money(f.amount) + "</b><small>" + esc(f.note || "") + (f.date ? " · " + esc(fmtDate(f.date)) : "") + "</small></span>" +
        '<button class="btn mini ' + (f.paid ? "" : "gold") + '" data-act="togglefee" data-id="' + sid + '" data-i="' + i + '">' + (f.paid ? "مدفوع" : "علّم مدفوع") + "</button></div>").join("") + "</div></div>";
    }
    return h;
  }

  /* ---------------- الراوتر ---------------- */
  function safe(fn, fallbackHtml) {
    try { fn(); } catch (e) {
      if (fallbackHtml) app.innerHTML = fallbackHtml;
    }
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    window.scrollTo(0, 0);
    const r = parts[0] || "";
    if (r === "") {
      app.innerHTML = LINKED ? viewTeacher(LINKED, "link") : viewTeacher(Object.assign({}, D.teacher, { groups: D.groups }), "");
      return;
    }
    if (r === "t") { const c = dec(parts[1]); if (!c || c.t !== "t") { app.innerHTML = header() + '<div class="card err">الرابط مش مقروء.</div>'; return; }
      app.innerHTML = viewTeacher({ name: c.n, subject: c.sj, stage: c.st, place: c.pl, bio: c.bio, phone: c.ph, groups: c.gs || [] }, parts[1]); return; }
    if (r === "p") { app.innerHTML = viewParent(parts[1]); return; }
    if (r === "portal") { app.innerHTML = viewPortal(parts[1]); return; }
    if (r === "card") { app.innerHTML = viewCard(parts[1]); return; }
    if (r === "dash") { app.innerHTML = viewDash(parts[1]); after(); return; }
    app.innerHTML = header() + '<div class="card err">الصفحة مش موجودة. <a href="#/">الرئيسية</a></div>';
  }

  /* ---------------- الأحداث ---------------- */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    if (a === "copy") {
      const txt = COPY[id] || "";
      const done = () => { const old = el.textContent; el.textContent = "اتنسخ ✓"; setTimeout(() => { el.textContent = old; }, 1400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallbackCopy(txt, done));
      else fallbackCopy(txt, done);
      return;
    }
    if (a === "att") {
      D.attendance[id] = D.attendance[id] || {};
      D.attendance[id][today()] = el.dataset.v;
      save(); route(); return;
    }
    if (a === "delgroup") { D.groups = D.groups.filter(g => g.id !== id); D.students.forEach(s => { if (s.groupId === id) s.groupId = ""; }); save(); route(); return; }
    if (a === "delstudent") { D.students = D.students.filter(s => s.id !== id); delete D.attendance[id]; delete D.grades[id]; delete D.fees[id]; save(); route(); return; }
    if (a === "delgrade") { (D.grades[id] || []).splice(+el.dataset.i, 1); save(); route(); return; }
    if (a === "togglefee") { const f = (D.fees[id] || [])[+el.dataset.i]; if (f) { f.paid = !f.paid; save(); route(); } return; }
    if (a === "gojoin") { const j = document.getElementById("joinbox"); if (j) j.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (a === "print") { window.print(); return; }
    if (a === "delexp") { (D.expenses || []).splice(+el.dataset.i, 1); save(); route(); return; }
    if (a === "shortreq") {
      const msg = "عايز رابط قصير لصفحة المعلّم: " + D.teacher.name + "\n" + "?k=" + encTeacher();
      const wa = D.teacher.phone
        ? "https://wa.me/?text=" + encodeURIComponent(msg)
        : "https://wa.me/?text=" + encodeURIComponent(msg);
      window.open(wa, "_blank");
      return;
    }
    if (a === "backup") {
      const blob = new Blob([JSON.stringify(D, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const a2 = document.createElement("a");
      a2.href = url; a2.download = "moallem-backup.json"; a2.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000); return;
    }
    if (a === "restore") {
      document.getElementById("restorebox").innerHTML =
        '<label>الصق محتوى النسخة</label><textarea id="rjson" style="direction:ltr;text-align:left"></textarea>' +
        '<button class="btn ghost mini" data-act="dorestore" style="margin-top:8px">رجّع</button>';
      return;
    }
    if (a === "dorestore") {
      try { const o = JSON.parse(document.getElementById("rjson").value); if (!o.teacher) throw 0; D = o; D.demo = false; save(); location.hash = "#/dash"; route(); }
      catch (err) { document.getElementById("restorebox").innerHTML = '<div class="err">النسخة مش مقروءة.</div>'; }
      return;
    }
  });

  document.addEventListener("change", e => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    if (el.dataset.act === "pickgroup") { ATTG = el.value; route(); }
    if (el.dataset.act === "pickstudent") { GRD = el.value; route(); }
    if (el.dataset.act === "pickfee") { FEE = el.value; route(); }
  });

  document.addEventListener("submit", e => {
    const f = e.target.closest("[data-form]");
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    const v = name => (f.querySelector('[name="' + name + '"]') || {}).value || "";
    const box = id => document.getElementById(id);

    if (kind === "teacher") {
      D.teacher = { name: v("name").trim(), subject: v("subject").trim(), stage: v("stage").trim(), place: v("place").trim(), bio: v("bio").trim(), phone: v("phone").trim(), tagline: v("tagline").trim(), badges: D.teacher.badges, why: D.teacher.why, links: D.teacher.links || [] };
      D.demo = false; save(); route(); return;
    }
    if (kind === "group") {
      D.groups.push({ id: "g" + uid(), name: v("name").trim(), days: v("days").trim(), time: v("time").trim(), place: v("place").trim(), fee: Number(v("fee")) || 0 });
      save(); route(); return;
    }
    if (kind === "code") {
      const p = dec(v("code").trim());
      if (!p || p.t !== "p") { box("codeout").innerHTML = '<div class="err">الكود مش مقروء. اتأكد إنك نسخته كامل.</div>'; return; }
      PARENT = p; location.hash = "#/portal/view"; return;
    }
    if (kind === "expense") {
      (D.expenses = D.expenses || []).push({ amount: Number(v("amount")) || 0, note: v("note").trim(), date: today() });
      save(); route(); return;
    }
    if (kind === "join") {
      const code = requestCode(v("name").trim(), v("phone").trim(), v("group"), v("pphone"), v("note"));
      const wa = D.teacher.phone ? "https://wa.me/" + D.teacher.phone.replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent("طلب انضمام: " + v("name") + "\n" + code) : "";
      COPY["j" + code.slice(0, 6)] = code;
      box("joinout").innerHTML = '<div class="card"><div class="okbox"><b>طلبك اتجهّز ✓</b><br>ابعت الكود ده للمعلّم على واتساب، وهو هيضيفك.</div>' +
        '<div class="codebox" style="margin-top:10px">' + esc(code) + "</div>" +
        '<div class="row" style="margin-top:10px">' +
        '<button class="btn ghost mini" data-act="copy" data-id="j' + esc(code.slice(0, 6)) + '">انسخ الكود</button>' +
        (wa ? '<a class="btn mini" href="' + wa + '" target="_blank" rel="noopener">ابعته واتساب</a>' : "") +
        "</div></div>";
      return;
    }
    if (kind === "reqcode") {
      const c = dec(v("code").trim());
      if (!c || c.t !== "r") { box("reqout").innerHTML = '<div class="err">الكود مش مقروء. اتأكد إنه اتنسخ كامل.</div>'; return; }
      const g = D.groups.find(x => x.name === c.g);
      D.students.push({ id: "s" + uid(), name: c.n || "طالب", phone: c.p || "", pphone: c.pp || "", note: c.nt || "", groupId: g ? g.id : (D.groups[0] || {}).id || "", joined: today() });
      D.demo = false; save();
      box("reqout").innerHTML = '<div class="okbox">اتضاف: <b>' + esc(c.n) + "</b> · " + esc(c.g || "بدون مجموعة") + "</div>";
      setTimeout(route, 900); return;
    }
    if (kind === "grade") {
      const sid = v("sid");
      (D.grades[sid] = D.grades[sid] || []).push({ title: v("title").trim(), score: Number(v("score")) || 0, max: Number(v("max")) || 20, date: today() });
      save(); route(); return;
    }
    if (kind === "fee") {
      const sid = v("sid");
      (D.fees[sid] = D.fees[sid] || []).push({ amount: Number(v("amount")) || 0, note: v("note").trim(), paid: !!f.querySelector('[name="paid"]').checked, date: today() });
      save(); route(); return;
    }
  });

  function fallbackCopy(txt, done) {
    const ta = document.createElement("textarea");
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  async function fillLink() {
    const box = document.getElementById("tlinkbox");
    if (!box) return;
    const link = await teacherLink();
    box.textContent = link;
    COPY["tl"] = link;
    const btns = document.getElementById("tlinkbtns");
    if (btns) btns.innerHTML = '<button class="btn ghost mini" data-act="copy" data-id="tl">انسخ الرابط</button>' +
      '<a class="btn ghost mini" href="' + link.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener">افتح صفحتي</a>';
    const len = document.getElementById("tlinklen");
    if (len) len.textContent = link.length > 480
      ? "الرابط " + ar(link.length) + " حرف لأن بياناتك كلها جواه — كل ما تقصّر النبذة أو تقلّل المجموعات، يقصر."
      : "طول الرابط " + ar(link.length) + " حرف.";
  }

  function after() { fillLink(); }

  window.addEventListener("hashchange", function () { try { route(); } catch (e) {} });
  (async () => {
    const k = QP.get("k");
    if (k && !LINKED) LINKED = parseTeacher(await decodeK(k));
    BOOTED = true;
    try { route(); } catch (e) {
      app.innerHTML = '<div class="card err"><b>حصلت مشكلة في التشغيل.</b><br>الصفحة شغالة بس المتصفح ده مش قادر يشغّل جزء منها. جرّب تفتحها من كروم.</div>';
    }
  })();
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
