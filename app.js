// Job Central: UI.
// Routes: #/ (contacts), #/contact/<id>, #/contact/<id>/edit, #/new, #/import, #/tags, #/export, #/settings

(function () {
  const METHODS = ["Email", "LinkedIn", "Phone call", "Text", "In person", "Other"];
  const MANUAL_METHODS = ["Email", "In person", "LinkedIn", "Phone call", "Text", "Other"];
  const EMAIL_HINT = `<span class="muted small">Emails in your Networking and Jobs folders are also added automatically.</span>`;
  const EMAIL_STATUSES = [["unchecked", "Not checked"], ["verified", "Verified"], ["bounced", "Bounced"]];
  const LI_STATUSES = [["none", "Not connected"], ["following", "Following"], ["requested", "Request sent"], ["connected", "Connected"]];
  // History entry (kind "linkedin") logged when the status changes; stored in the method column.
  const LI_EVENT = { following: "Followed", requested: "Request sent", connected: "Connected" };
  const LI_EVENT_TEXT = { Followed: "Followed on LinkedIn", "Request sent": "Sent a LinkedIn connection request", Connected: "Connected on LinkedIn" };
  const STATUS_FILTERS = [["all", "All"], ["notcontacted", "Not contacted"], ["contacted", "Contacted"], ["waiting", "Waiting"], ["replied", "Replied"]];

  const root = document.getElementById("root");
  const backend = window.createBackend();
  const state = {
    contacts: [],
    interactions: [],
    user: null,
    displayName: "",
    filters: { q: "", status: "all", tag: "" },
    sort: { key: "name", dir: 1 },
    flash: "",
    logOpen: false,
    outreach: [],
    outreachEdit: null,
    outreachGroups: [],
    outreachPeople: null,
    contactDraft: null,
    loaded: false,
    route: { page: "contacts" },
    importPlan: null,
    applications: [],
    appFilters: { q: "", stage: "all", track: "" },
    appSort: { key: "date_applied", dir: -1 },
  };

  const TRACKS = [["product", "Product"], ["ea_creative_ops", "EA–Creative Ops"], ["content_media_ops", "Content–Media Ops"]];
  const GHOST_DAYS = 60;
  const APP_FILTERS = [["all", "All"], ["inplay", "In play"], ["to_start", "To Start"], ["in_progress", "In progress"], ["applied", "Applied"],
    ["interviewing", "Interviewing"], ["offer_received", "Offer received"], ["offer_rejected", "Offer rejected"], ["ghosted", "Ghosted"], ["rejected", "Rejected"]];

  // ---------- icons (inline stroke SVG) ----------

  const svg = (size, body, sw = 1.75) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const I = {
    logo: (s = 16) => svg(s, '<circle cx="7" cy="12" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="M9.7 10.7 14.3 8.3M9.7 13.3l4.6 2.4"/>', 2),
    home: (s = 17) => svg(s, '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    briefcase: (s = 17) => svg(s, '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
    external: (s = 15) => svg(s, '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    users: (s = 17) => svg(s, '<path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="8" r="4"/><path d="M22 20v-1a4 4 0 0 0-3-3.87M16 4.13a4 4 0 0 1 0 7.75"/>'),
    user: (s = 17) => svg(s, '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>'),
    building: (s = 17) => svg(s, '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>'),
    paperclip: (s = 17) => svg(s, '<path d="m21 12-8.5 8.5a5 5 0 0 1-7-7L14 5a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15 8.5"/>'),
    target: (s = 17) => svg(s, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
    copy: (s = 16) => svg(s, '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
    doc: (s = 20) => svg(s, '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5M9 13h6M9 17h4"/>'),
    book: (s = 17) => svg(s, '<path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 0 2 2h14"/>'),
    tag: (s = 17) => svg(s, '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    download: (s = 17) => svg(s, '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
    upload: (s = 17) => svg(s, '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>'),
    settings: (s = 17) => svg(s, '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
    chevron: (s = 14) => svg(s, '<path d="m6 9 6 6 6-6"/>', 2),
    arrowLeft: (s = 14) => svg(s, '<path d="M19 12H5M12 19l-7-7 7-7"/>', 2),
    search: (s = 16) => svg(s, '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    plus: (s = 16) => svg(s, '<path d="M12 5v14M5 12h14"/>', 2.25),
    menu: (s = 18) => svg(s, '<path d="M4 7h16M4 12h16M4 17h16"/>', 2),
    dots: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>`,
    close: (s = 15) => svg(s, '<path d="M18 6 6 18M6 6l12 12"/>', 2),
    expand: (s = 15) => svg(s, '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>'),
    collapse: (s = 15) => svg(s, '<path d="M14 10h6V4M10 14H4v6M20 4l-6 6M4 20l6-6"/>'),
    pencil: (s = 15) => svg(s, '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>'),
    eye: (s = 15) => svg(s, '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    check: (s = 13) => svg(s, '<path d="m5 12 5 5 9-10"/>', 2.5),
    alert: (s = 11) => svg(s, '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h0"/>', 2.5),
    trash: (s = 14) => svg(s, '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    signout: (s = 15) => svg(s, '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'),
  };

  // ---------- helpers ----------

  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  const options = (list, selected) =>
    list.map((o) => {
      const [value, label] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(label)}</option>`;
    }).join("");

  const pad = (n) => String(n).padStart(2, "0");
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayISO = () => isoOf(new Date());
  function weekStart() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function prevWeekISO() {
    const d = weekStart();
    d.setDate(d.getDate() - 7);
    return isoOf(d);
  }
  // Small "▲ 12% vs last week" pill. Shows a % when last week had a number, otherwise the plain count.
  function delta(now, before) {
    if (now === before) return `<span class="delta-row"><span class="delta flat">— 0</span><span class="delta-note">same as last week</span></span>`;
    const up = now > before;
    const amount = before ? Math.round((Math.abs(now - before) / before) * 100) + "%" : Math.abs(now - before);
    return `<span class="delta-row"><span class="delta ${up ? "up" : "down"}"><i></i>${amount}</span><span class="delta-note">vs last week</span></span>`;
  }
  function parseISO(iso) {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const fmtDate = (iso) => (iso ? parseISO(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "");
  const daysSince = (iso) => Math.max(0, Math.round((parseISO(todayISO()) - parseISO(iso)) / 86400000));

  const fullName = (c) => [c.first_name, c.middle_name, c.last_name].filter(Boolean).join(" ");
  const contactByName = (name) => {
    const n = (name || "").trim().toLowerCase();
    return n ? state.contacts.find((c) => fullName(c).toLowerCase() === n) || null : null;
  };
  // "Dana Lee (Hiring Manager)" -> "Dana Lee"
  const personName = (text) => (text || "").split(/[(,]/)[0].trim();

  // Turns a text box into a name box: suggests people from Contacts as you type and remembers which one you picked
  // (input.dataset.contactId). With addOption, a name that isn't in Contacts offers "+ Add to my Contacts"
  // (input.dataset.addContact, handled by whoever saves the form).
  function attachNamePicker(input, { onChange, addOption = true } = {}) {
    const wrap = document.createElement("div");
    wrap.className = "np";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const note = document.createElement("span");
    note.className = "np-note muted small";
    note.hidden = true;
    note.textContent = "Will be added to Contacts when you save.";
    const list = document.createElement("div");
    list.className = "np-list";
    list.hidden = true;
    wrap.append(list, note);
    input.autocomplete = "off";
    const render = () => {
      const q = input.value.trim().toLowerCase();
      if (!q || input.dataset.contactId) { list.hidden = true; return; }
      const words = q.split(/\s+/);
      const hits = state.contacts.filter((c) => { const n = fullName(c).toLowerCase(); return words.every((w) => n.includes(w)); }).slice(0, 6);
      const exact = state.contacts.some((c) => fullName(c).toLowerCase() === q);
      list.innerHTML = hits.map((c) => `<button type="button" class="np-item" data-np="${esc(c.id)}"><b>${esc(fullName(c))}</b><span>${esc([c.job_title, c.company].filter(Boolean).join(" · "))}</span></button>`).join("")
        + (addOption && !exact ? `<button type="button" class="np-item np-add" data-np-add>+ Add “${esc(input.value.trim())}” to my Contacts</button>` : "");
      list.hidden = !list.innerHTML;
    };
    input.addEventListener("input", () => {
      delete input.dataset.contactId;
      delete input.dataset.addContact;
      note.hidden = true;
      if (onChange) onChange(null);
      render();
    });
    input.addEventListener("focus", render);
    input.addEventListener("blur", () => setTimeout(() => { list.hidden = true; }, 150));
    input.addEventListener("keydown", (e) => { if (e.key === "Escape") list.hidden = true; });
    list.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus so the click lands
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if ("npAdd" in b.dataset) {
        input.dataset.addContact = "1";
        note.hidden = false;
      } else {
        const c = state.contacts.find((x) => x.id === b.dataset.np);
        input.value = fullName(c);
        input.dataset.contactId = c.id;
        if (onChange) onChange(c);
      }
      list.hidden = true;
    });
  }

  // One interview row (date, the people it was with, remove) used by the application page and the edit form.
  // An interview can have several people; each is a name box with its own Contacts suggestions.
  function makeIvPerson(p = {}) {
    const line = document.createElement("div");
    line.className = "iv-person";
    line.innerHTML = `<input type="text" class="iv-with" aria-label="Person the interview was with" placeholder="With (type a name)" value="${esc(p.name || "")}">
      <button type="button" class="icon-btn" data-iv-person-del aria-label="Remove person" title="Remove person">${I.close(14)}</button>`;
    const who = $(".iv-with", line);
    if (p.contact_id && state.contacts.some((x) => x.id === p.contact_id)) who.dataset.contactId = p.contact_id;
    attachNamePicker(who);
    return line;
  }
  function makeIvRow(iv = {}) {
    const row = document.createElement("div");
    row.className = "iv-row";
    row.innerHTML = `<input type="date" class="iv-date" aria-label="Interview date" value="${esc(iv.date || "")}">
      <div class="iv-people"></div>
      <button type="button" class="icon-btn" data-iv-del aria-label="Remove interview" title="Remove interview">${I.trash(14)}</button>
      <button type="button" class="linkbtn iv-add-person" data-iv-person-add>+ Add person</button>`;
    const box = $(".iv-people", row);
    const people = iv.people && iv.people.length ? iv.people : [{}];
    people.forEach((p) => box.appendChild(makeIvPerson(p)));
    $("[data-iv-del]", row).addEventListener("click", () => row.remove());
    $("[data-iv-person-add]", row).addEventListener("click", () => {
      const line = makeIvPerson();
      box.appendChild(line);
      $(".iv-with", line).focus();
    });
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-iv-person-del]");
      if (!b) return;
      if (box.children.length > 1) b.closest(".iv-person").remove();
      else { const inp = $(".iv-with", box); inp.value = ""; delete inp.dataset.contactId; delete inp.dataset.addContact; }
    });
    return row;
  }
  function readIvRow(row) {
    const people = $$(".iv-with", row).map((inp) => {
      const name = inp.value.trim();
      const c = (inp.dataset.contactId && state.contacts.find((x) => x.id === inp.dataset.contactId)) || contactByName(personName(name));
      return { name, contact_id: c ? c.id : null, add: !!inp.dataset.addContact && !c };
    }).filter((p) => p.name);
    return { date: $(".iv-date", row).value, people, with: people.map((p) => p.name).join(", "), contact_id: (people[0] || {}).contact_id || null };
  }
  // What gets saved for an interview, and the new names to offer for Contacts (idx = interview, pidx = person).
  const ivStore = ({ date, with: who, contact_id, people }) => ({ date, with: who, contact_id, people: people.map(({ name, contact_id: cid }) => ({ name, contact_id: cid })) });
  const ivNewPeople = (list) => list.flatMap((x, idx) => x.people.map((p, pidx) => ({ idx, pidx, who: p.name, add: p.add })).filter((p) => p.add && p.who));
  const cleanIvs = (rows) => rows.filter((x) => x.date).sort((x, y) => x.date.localeCompare(y.date));
  // Start adding people from interviews to Contacts, one contact form after another. items: [{ idx, who }]
  const ivQueueItem = ({ idx, pidx = 0, who }) => {
    const [first, ...rest] = personName(who).split(/\s+/);
    return { ivIndex: idx, ivPerson: pidx, name: personName(who), prefill: { first_name: first, last_name: rest.join(" ") } };
  };
  const ivDraft = (a, items) => {
    const seen = new Set();
    const queue = items.filter((x) => { const k = personName(x.who).toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; }).map(ivQueueItem);
    if (!queue.length) return;
    queue.forEach((q) => { q.prefill.company = a.company || ""; });
    state.contactDraft = { appId: a.id, ...queue[0], rest: queue.slice(1) };
    location.hash = "#/new";
  };

  const initials = (c) => ((c.first_name || "")[0] || "").toUpperCase() + ((c.last_name || "")[0] || "").toUpperCase();

  function safeUrl(url) {
    if (!url) return "";
    const u = /^https?:\/\//i.test(url) ? url : "https://" + url;
    try { return new URL(u).href; } catch (e) { return ""; }
  }

  const byNewest = (a, b) =>
    b.happened_on.localeCompare(a.happened_on) || String(b.created_at).localeCompare(String(a.created_at));

  // Contacted / Replied / Waiting are all derived from the history log.
  function summary(c) {
    const history = state.interactions.filter((i) => i.contact_id === c.id).sort(byNewest);
    const outreach = history.filter((i) => i.kind === "outreach");
    const replies = history.filter((i) => i.kind === "reply");
    const lastOut = outreach[0] || null;
    const lastReply = replies[0] || null;
    const waiting = !!lastOut && (!lastReply || lastReply.happened_on < lastOut.happened_on);
    return { history, outreach, replies, lastOut, lastReply, waiting };
  }

  function allTags() {
    const counts = new Map();
    state.contacts.forEach((c) => (c.tags || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: "base" }));
  }
  const tagNames = () => allTags().map(([t]) => t);

  function nameFromEmail(email) {
    const first = String(email || "").split("@")[0].split(/[._\-\d]+/)[0] || "there";
    return first.charAt(0).toUpperCase() + first.slice(1);
  }

  function store(key, value) {
    try {
      if (value === undefined) return JSON.parse(localStorage.getItem("jobtoolapp:" + key));
      localStorage.setItem("jobtoolapp:" + key, JSON.stringify(value));
    } catch (e) { return null; }
  }

  function setBusy(el, busy) {
    el.querySelectorAll("button, input, select, textarea").forEach((x) => (x.disabled = busy));
  }

  async function run(action, el) {
    if (el) setBusy(el, true);
    try {
      return await action();
    } catch (err) {
      alert("Something went wrong: " + err.message);
      throw err;
    } finally {
      if (el) setBusy(el, false);
    }
  }

  // In-page replacement for confirm(): native dialogs can be suppressed by the browser, which made Delete buttons look dead.
  function confirmBox(message, confirmLabel = "Delete") {
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const el = document.createElement("div");
      el.className = "confirm-scrim";
      el.innerHTML = `
        <div class="confirm-box" role="alertdialog" aria-modal="true" aria-label="Confirm">
          <p>${esc(message)}</p>
          <div class="confirm-actions">
            <button class="btn" type="button" data-no>Cancel</button>
            <button class="btn danger" type="button" data-yes>${esc(confirmLabel)}</button>
          </div>
        </div>`;
      const done = (ok) => {
        document.removeEventListener("keydown", onKey, true);
        el.remove();
        if (prevFocus && prevFocus.focus) prevFocus.focus();
        resolve(ok);
      };
      const onKey = (e) => {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(false); }
      };
      document.addEventListener("keydown", onKey, true);
      el.querySelector("[data-no]").addEventListener("click", () => done(false));
      el.querySelector("[data-yes]").addEventListener("click", () => done(true));
      el.addEventListener("click", (e) => { if (e.target === el) done(false); });
      document.body.appendChild(el);
      el.querySelector("[data-no]").focus();
    });
  }

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  // ---------- filtering / sorting ----------

  // Search: every word typed must appear somewhere (any order, punctuation ignored).
  // Longer words also match a near-spelling in the key fields (names, companies, titles).
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        best = Math.min(best, cur[j]);
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function searchMatcher(q) {
    const words = q.toLowerCase().split(/[\s\-–—,;:/|()]+/).filter(Boolean);
    if (!words.length) return null;
    return (hay, key) => {
      const keyWords = key.split(/[^\p{L}\p{N}]+/u);
      return words.every((w) => {
        if (hay.includes(w)) return true;
        if (w.length < 5) return false;
        const max = w.length >= 8 ? 2 : 1;
        return keyWords.some((k) => editDistance(w, k, max) <= max);
      });
    };
  }

  function filteredContacts() {
    const { q, status, tag } = state.filters;
    const match = searchMatcher(q);
    const rows = state.contacts.map((c) => ({ c, s: summary(c) })).filter(({ c, s }) => {
      if (status === "notcontacted" && s.lastOut) return false;
      if (status === "contacted" && !s.lastOut) return false;
      if (status === "waiting" && !s.waiting) return false;
      if (status === "replied" && !s.lastReply) return false;
      if (tag && !(c.tags || []).includes(tag)) return false;
      if (match) {
        const key = [fullName(c), c.company, c.job_title].join(" ").toLowerCase();
        const hay = [
          key, c.location, c.personal_email, c.work_email, c.phone,
          c.referred_by, c.event_met_at, c.notes, (c.tags || []).join(" "),
          ...s.history.map((i) => i.note),
        ].join(" ").toLowerCase();
        if (!match(hay, key)) return false;
      }
      return true;
    });

    const { key, dir } = state.sort;
    const val = ({ c, s }) => {
      switch (key) {
        case "name": return (c.last_name || c.first_name || "") + " " + c.first_name;
        case "contacted": return s.lastOut ? s.lastOut.happened_on : "";
        case "replied": return s.waiting ? "0" + s.lastOut.happened_on : s.lastReply ? "1" + s.lastReply.happened_on : "";
        case "tags": return (c.tags || []).join(",");
        default: return c[key] || "";
      }
    };
    rows.sort((a, b) => {
      const va = val(a), vb = val(b);
      if (!va && vb) return 1; // blanks always last
      if (va && !vb) return -1;
      return dir * va.localeCompare(vb, undefined, { sensitivity: "base", numeric: true });
    });
    return rows;
  }

  // ---------- CSV export ----------

  function csvCell(v) {
    let s = String(v == null ? "" : v);
    // Stop spreadsheet apps from treating text as a formula (phone numbers like +1 555 are fine).
    if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s().-]*$/.test(s))) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function downloadCsv(filename, header, rows) {
    const text = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const statusLabel = (s) => (EMAIL_STATUSES.find(([v]) => v === s) || [, ""])[1];
  const liLabel = (s) => (LI_STATUSES.find(([v]) => v === s) || LI_STATUSES[0])[1];
  const kindLabel = { outreach: "Outreach", reply: "Reply", linkedin: "LinkedIn", meeting: "Interview" };
  // " · Business Analyst at Acme" (linked) when a history entry is about a job
  const jobLink = (i) => {
    const ap = i.application_id && state.applications.find((x) => x.id === i.application_id);
    return ap ? ` · <a href="#/application/${esc(ap.id)}">${esc(ap.position_title)}${ap.company ? " at " + esc(ap.company) : ""}</a>` : "";
  };
  const everyone = () => state.contacts.map((c) => ({ c, s: summary(c) }));

  function exportContacts(list) {
    const header = [
      "First Name", "Middle Name", "Last Name", "Job Title", "Company", "Location", "LinkedIn", "LinkedIn Status",
      "Personal Email", "Personal Email Status", "Work Email", "Work Email Status",
      "Phone", "Contacted", "Times Contacted", "Last Contacted On", "Last Contacted Via",
      "Replied", "Times Replied", "Last Replied On", "Last Replied Via",
      "Referred By", "Event Met At", "Notes", "Tags", "Added On",
    ];
    const rows = list.map(({ c, s }) => [
      c.first_name, c.middle_name, c.last_name, c.job_title, c.company, c.location, c.linkedin_url,
      liLabel(c.linkedin_status), c.personal_email, c.personal_email ? statusLabel(c.personal_email_status) : "",
      c.work_email, c.work_email ? statusLabel(c.work_email_status) : "",
      c.phone, s.lastOut ? "Yes" : "No", s.outreach.length, s.lastOut ? s.lastOut.happened_on : "",
      s.lastOut ? s.lastOut.method : "", s.lastReply ? "Yes" : "No", s.replies.length,
      s.lastReply ? s.lastReply.happened_on : "", s.lastReply ? s.lastReply.method : "",
      c.referred_by, c.event_met_at, c.notes, (c.tags || []).join("; "),
      c.created_at ? c.created_at.slice(0, 10) : "",
    ]);
    downloadCsv(`contacts-${todayISO()}.csv`, header, rows);
  }

  function exportHistory(list) {
    const header = ["Contact", "Company", "Type", "Date", "Method", "Note"];
    const rows = [];
    list.forEach(({ c, s }) => {
      [...s.history].reverse().forEach((i) => rows.push([
        fullName(c), c.company, kindLabel[i.kind] || i.kind, i.happened_on, i.method, i.note,
      ]));
    });
    downloadCsv(`contact-history-${todayISO()}.csv`, header, rows);
  }

  // ---------- CSV import ----------

  function parseCsv(text) {
    text = text.replace(/^﻿/, "");
    const rows = [];
    let row = [], field = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
        } else field += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim() !== ""));
  }

  // Column names we recognize (lowercase, letters and digits only).
  const IMPORT_COLUMNS = {
    first_name: ["firstname", "first", "givenname"],
    middle_name: ["middlename", "middle"],
    last_name: ["lastname", "last", "surname", "familyname"],
    full_name: ["name", "fullname", "contactname", "contact"],
    job_title: ["jobtitle", "title", "position", "role"],
    company: ["company", "companyname", "organization", "organisation", "employer"],
    location: ["location", "city"],
    linkedin_url: ["linkedin", "linkedinurl", "linkedinprofile", "url", "profileurl"],
    linkedin_status: ["linkedinstatus", "connectionstatus"],
    connected_on: ["connectedon"],
    personal_email: ["personalemail", "email", "emailaddress", "email1"],
    personal_email_status: ["personalemailstatus"],
    work_email: ["workemail", "businessemail", "email2"],
    work_email_status: ["workemailstatus"],
    phone: ["phone", "phonenumber", "mobile", "cell"],
    referred_by: ["referredby", "referral", "referrer"],
    event_met_at: ["eventmetat", "event", "metat"],
    notes: ["notes", "note", "additionalnotes"],
    tags: ["tags", "tag", "labels"],
    last_contacted_on: ["lastcontactedon", "contactedon"],
    last_contacted_via: ["lastcontactedvia", "contactedvia", "contactmethod"],
    last_replied_on: ["lastrepliedon", "repliedon"],
    last_replied_via: ["lastrepliedvia", "repliedvia", "replymethod"],
  };
  const COLUMN_LABELS = {
    first_name: "First name", middle_name: "Middle name", last_name: "Last name", full_name: "Full name",
    job_title: "Job title", company: "Company", location: "Location", linkedin_url: "LinkedIn",
    linkedin_status: "LinkedIn status", connected_on: "Connected on (LinkedIn)",
    personal_email: "Personal email", personal_email_status: "Personal email status", work_email: "Work email",
    work_email_status: "Work email status", phone: "Phone",
    referred_by: "Referred by", event_met_at: "Event met at", notes: "Notes", tags: "Tags",
    last_contacted_on: "Last contacted date", last_contacted_via: "Last contacted method",
    last_replied_on: "Last replied date", last_replied_via: "Last replied method",
  };
  const normHeader = (h) => String(h).toLowerCase().replace(/[^a-z0-9]/g, "");
  function columnFor(h) {
    const n = normHeader(h);
    return Object.keys(IMPORT_COLUMNS).find((k) => IMPORT_COLUMNS[k].includes(n)) || null;
  }

  function toISODate(v) {
    if (!v) return null;
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
    const t = Date.parse(v);
    return isNaN(t) ? null : isoOf(new Date(t));
  }
  const toMethod = (v) => METHODS.find((m) => m.toLowerCase() === String(v || "").trim().toLowerCase()) ||
    (/phone|call/i.test(v) ? "Phone call" : /sms|text/i.test(v) ? "Text" : /person|coffee|meet/i.test(v) ? "In person" : "Other");
  const toStatus = (v) => (/verif/i.test(v) ? "verified" : /bounc/i.test(v) ? "bounced" : "unchecked");
  const toLiStatus = (v) => (!v || /not|none/i.test(v) ? "none" : /request|pending|sent/i.test(v) ? "requested"
    : /connect/i.test(v) ? "connected" : /follow/i.test(v) ? "following" : "none");

  function planImport(text) {
    const rows = parseCsv(text);
    // Some exports (e.g. LinkedIn) put a few lines of notes above the header row.
    const headerAt = rows.slice(0, 10).findIndex((r) => r.some((h) => ["first_name", "full_name"].includes(columnFor(h))));
    if (headerAt < 0) return { error: "Couldn't find a name column. The first row should have headings like \"First Name\" and \"Last Name\", or \"Name\"." };
    const cols = rows[headerAt].map(columnFor);
    const known = new Map(tagNames().map((t) => [t.toLowerCase(), t]));
    const seenEmails = new Set();
    const seenNames = new Set();
    state.contacts.forEach((c) => {
      [c.personal_email, c.work_email].filter(Boolean).forEach((e) => seenEmails.add(e.toLowerCase()));
      seenNames.add((fullName(c) + "|" + (c.company || "")).toLowerCase());
    });

    const items = [];
    let noName = 0, dupes = 0;
    for (const r of rows.slice(headerAt + 1)) {
      const rec = {};
      cols.forEach((k, i) => {
        const v = (r[i] || "").trim().replace(/^'(?=[=+\-@])/, "");
        if (k && v && !(k in rec)) rec[k] = v;
      });
      if (!rec.first_name && rec.full_name) {
        const parts = rec.full_name.split(/\s+/);
        rec.first_name = parts.shift();
        if (parts.length && !rec.last_name) rec.last_name = parts.pop();
        if (parts.length && !rec.middle_name) rec.middle_name = parts.join(" ");
      }
      if (!rec.first_name) { noName++; continue; }

      const contact = {
        first_name: rec.first_name, middle_name: rec.middle_name || "", last_name: rec.last_name || "",
        job_title: rec.job_title || "", company: rec.company || "", location: rec.location || "",
        linkedin_url: rec.linkedin_url ? safeUrl(rec.linkedin_url) || rec.linkedin_url : "",
        linkedin_status: rec.connected_on ? "connected" : toLiStatus(rec.linkedin_status),
        personal_email: rec.personal_email || "", personal_email_status: toStatus(rec.personal_email_status),
        work_email: rec.work_email || "", work_email_status: toStatus(rec.work_email_status),
        phone: rec.phone || "", referred_by: rec.referred_by || "",
        event_met_at: rec.event_met_at || "", notes: rec.notes || "",
        tags: [...new Set(String(rec.tags || "").split(/[;,]/).map((t) => t.trim()).filter(Boolean)
          .map((t) => known.get(t.toLowerCase()) || t))],
      };
      const emails = [contact.personal_email, contact.work_email].filter(Boolean).map((e) => e.toLowerCase());
      const nameKey = (fullName(contact) + "|" + contact.company).toLowerCase();
      if (emails.some((e) => seenEmails.has(e)) || seenNames.has(nameKey)) { dupes++; continue; }
      emails.forEach((e) => seenEmails.add(e));
      seenNames.add(nameKey);

      const interactions = [];
      const connectedOn = toISODate(rec.connected_on);
      if (connectedOn) interactions.push({ kind: "linkedin", happened_on: connectedOn, method: "Connected", note: "Imported" });
      const outOn = toISODate(rec.last_contacted_on);
      if (outOn) interactions.push({ kind: "outreach", happened_on: outOn, method: toMethod(rec.last_contacted_via), note: "Imported" });
      const repOn = toISODate(rec.last_replied_on);
      if (repOn) interactions.push({ kind: "reply", happened_on: repOn, method: toMethod(rec.last_replied_via), note: "Imported" });
      items.push({ contact, interactions });
    }
    const recognized = [...new Set(cols.filter(Boolean))].map((k) => COLUMN_LABELS[k]);
    const ignored = rows[headerAt].filter((h, i) => !cols[i] && h.trim());
    return { items, noName, dupes, recognized, ignored };
  }

  // ---------- small render pieces ----------

  // Every platform you've reached out on, most recent first.
  const outMethods = (s) => [...new Set(s.outreach.map((i) => i.method))].join(", ");
  function outBadge(s) {
    return s.lastOut
      ? `<span class="badge yes" title="Last reached out ${esc(fmtDate(s.lastOut.happened_on))}">Yes · ${esc(outMethods(s))}</span>`
      : `<span class="badge">No</span>`;
  }
  function replyBadge(s) {
    if (s.waiting) {
      const d = daysSince(s.lastOut.happened_on);
      return `<span class="badge warn" title="Last reached out ${esc(fmtDate(s.lastOut.happened_on))}">Waiting · ${d === 0 ? "today" : d + "d"}</span>`;
    }
    if (s.lastReply) {
      return `<span class="badge solid" title="${esc(fmtDate(s.lastReply.happened_on))}">${I.check()} Yes · ${esc(s.lastReply.method)}</span>`;
    }
    return `<span class="badge">No</span>`;
  }
  function liMark(c) {
    const s = c.linkedin_status;
    if (!s || s === "none") return "";
    return `<span class="li-mark ${s}" title="LinkedIn: ${esc(liLabel(s))}"><span class="sr-only">LinkedIn: ${esc(liLabel(s))}</span>in</span>`;
  }
  const pills = (tags) => (tags || []).map((t) => `<span class="pill">${esc(t)}</span>`).join("");

  // ---------- shell ----------

  function renderShell() {
    const collapsed = store("collapsed") || {};
    const section = (id, label, items) => `
      <div class="nav-section${collapsed[id] ? " collapsed" : ""}" data-section="${id}">
        <button class="nav-head" aria-expanded="${!collapsed[id]}"><span>${label}</span>${I.chevron()}</button>
        ${items}
      </div>`;
    root.innerHTML = `
      <div class="shell">
        <div class="nav-scrim"></div>
        <nav class="sidebar" aria-label="Main">
          <a class="brand" href="#/"><span class="brand-mark">${I.logo()}</span>Job Central</a>
          ${section("workspace", "Workspace", `
            <a class="nav-item" data-nav="dashboard" href="#/">${I.home()}<span>Dashboard</span></a>
            <a class="nav-item" data-nav="contacts" href="#/contacts">${I.users()}<span>Contacts</span><span class="count mono" id="nav-count"></span></a>
            <a class="nav-item" data-nav="applications" href="#/applications">${I.briefcase()}<span>Applications</span><span class="count mono" id="nav-app-count"></span></a>
            <a class="nav-item" data-nav="companies" href="#/companies">${I.building()}<span>Companies</span></a>
            <a class="nav-item" data-nav="profile" href="#/profile">${I.user()}<span>Profile</span></a>
            <a class="nav-item" data-nav="resources" href="#/resources">${I.book()}<span>Resources</span></a>
            <a class="nav-item" data-nav="vision" href="#/vision">${I.target()}<span>Career Vision</span></a>`)}
          <div class="user-menu" id="user-menu">
            <div class="user-popup" id="user-popup" role="menu" hidden>
              <a class="nav-item" role="menuitem" data-nav="settings" href="#/settings">${I.settings()}<span>Settings</span></a>
              <a class="nav-item" role="menuitem" data-nav="export" href="#/export">${I.download()}<span>Export</span></a>
              <button class="nav-item" role="menuitem" id="sign-out" type="button">${I.signout(17)}<span>Sign out</span></button>
            </div>
            <button class="user-chip" id="user-chip" type="button" aria-haspopup="menu" aria-expanded="false">
              <span class="avatar me" id="me-initials"></span>
              <div class="who"><span id="me-name"></span><span>${esc(state.user.email)}</span></div>
              ${I.chevron()}
            </button>
          </div>
        </nav>
        <div class="main-col">
          <header class="topbar">
            <button class="icon-btn menu-btn" id="menu-btn" aria-label="Open menu">${I.menu()}</button>
            <label class="search">${I.search()}
              <span class="sr-only">Search contacts</span>
              <input id="search" type="search" placeholder="Search contacts" autocomplete="off">
            </label>
          </header>
          ${backend.demo ? `<div class="demo-banner">Demo mode: sample data, saved only in this browser. <a href="${location.pathname}">Leave demo</a></div>` : ""}
          <main class="page" id="page"></main>
        </div>
      </div>
      <div id="overlay"></div>`;

    $$(".nav-head").forEach((btn) => btn.addEventListener("click", () => {
      const sec = btn.parentElement;
      sec.classList.toggle("collapsed");
      const now = store("collapsed") || {};
      now[sec.dataset.section] = sec.classList.contains("collapsed");
      btn.setAttribute("aria-expanded", String(!now[sec.dataset.section]));
      store("collapsed", now);
    }));
    // Account menu: opens upward from the name at the bottom of the sidebar.
    const chip = $("#user-chip");
    const popup = $("#user-popup");
    const setMenu = (open) => {
      popup.hidden = !open;
      chip.setAttribute("aria-expanded", String(open));
    };
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenu(popup.hidden);
    });
    document.addEventListener("click", (e) => { if (!popup.hidden && !popup.contains(e.target)) setMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !popup.hidden) { setMenu(false); chip.focus(); } });
    $$(".nav-item", popup).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    $("#sign-out").addEventListener("click", async () => {
      await backend.signOut();
      location.hash = "#/";
      location.reload();
    });
    const shell = $(".shell");
    $("#menu-btn").addEventListener("click", () => shell.classList.add("nav-open"));
    $(".nav-scrim").addEventListener("click", () => shell.classList.remove("nav-open"));
    $$(".nav-item").forEach((a) => a.addEventListener("click", () => shell.classList.remove("nav-open")));
    // Clicking any tab returns it to its main view: lists show everything with no filter or search,
    // and pages close any open form. If you're already on that page, it redraws.
    $$(".nav-item").forEach((a) => a.addEventListener("click", () => {
      const nav = a.dataset.nav;
      if (nav === "applications") state.appFilters = { q: "", stage: "all", track: "" };
      if (nav === "contacts") state.filters = { q: "", status: "all", tag: "" };
      $("#search").value = "";
      if ((location.hash || "#/") === a.getAttribute("href")) renderPage();
    }));

    const search = $("#search");
    search.value = state.filters.q;
    search.addEventListener("input", () => {
      if (state.route.page === "applications") {
        state.appFilters.q = search.value;
        renderAppRows();
        return;
      }
      state.filters.q = search.value;
      if (state.route.page !== "contacts") {
        state.filters.status = "all";
        state.filters.tag = "";
        location.hash = "#/contacts";
      }
      else renderRows();
    });
    updateShell();
  }

  function updateShell() {
    $("#nav-count").textContent = state.contacts.length || "";
    $("#nav-app-count").textContent = state.applications.length || "";
    const search = $("#search");
    const onApps = state.route.page === "applications";
    search.placeholder = onApps ? "Search applications" : "Search contacts";
    const q = onApps ? state.appFilters.q : state.filters.q;
    if (document.activeElement !== search && search.value !== q) search.value = q;
    $("#me-name").textContent = state.displayName;
    $("#me-initials").textContent = state.displayName.slice(0, 2).toUpperCase();
    $$(".nav-item[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === state.route.page));
    $("#user-chip").classList.toggle("active", ["settings", "export"].includes(state.route.page));
  }

  // ---------- pages ----------

  function renderPage() {
    const page = $("#page");
    const p = state.route.page;
    document.body.classList.toggle("on-dashboard", p === "dashboard");
    if (p === "resources") renderResourcesPage(page);
    else if (p === "profile") renderProfilePage(page);
    else if (p === "vision") renderVisionPage(page);
    else if (p === "companies") renderCompaniesPage(page);
    else if (p === "export") renderExportPage(page);
    else if (p === "settings") renderSettingsPage(page);
    else if (p === "dashboard") renderDashboardPage(page);
    else if (p === "applications") renderApplicationsPage(page);
    else renderContactsPage(page);
    updateShell();
  }

  function takeFlash() {
    const f = state.flash;
    state.flash = "";
    return f ? `<div class="flash" role="status">${esc(f)}</div>` : "";
  }

  function stats() {
    const all = everyone();
    const monday = weekStart();
    const mondayISO = isoOf(monday);
    const contacted = all.filter(({ s }) => s.lastOut).length;
    const replied = all.filter(({ s }) => s.lastOut && s.lastReply).length;
    return {
      total: all.length,
      addedThisWeek: state.contacts.filter((c) => c.created_at && new Date(c.created_at) >= monday).length,
      contacted,
      replied,
      rate: contacted ? Math.round((replied / contacted) * 100) : null,
      contactedThisWeek: all.filter(({ s }) => s.outreach.some((i) => i.happened_on >= mondayISO)).length,
      contactedLastWeek: all.filter(({ s }) => s.outreach.some((i) => i.happened_on >= prevWeekISO() && i.happened_on < mondayISO)).length,
      addedLastWeek: state.contacts.filter((c) => c.created_at && isoOf(new Date(c.created_at)) >= prevWeekISO() && isoOf(new Date(c.created_at)) < mondayISO).length,
      pending: all.filter(({ s }) => s.waiting).length,
      mondayLabel: monday.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }),
    };
  }

  // What you did today, counted from history entries dated today and contacts added today.
  function todayActivity() {
    const t = todayISO();
    const today = state.interactions.filter((i) => i.happened_on === t);
    const out = today.filter((i) => i.kind === "outreach");
    const li = today.filter((i) => i.kind === "linkedin");
    return {
      emails: out.filter((i) => i.method === "Email").length,
      liMessages: out.filter((i) => i.method === "LinkedIn").length,
      otherOut: out.filter((i) => i.method !== "Email" && i.method !== "LinkedIn").length,
      replies: today.filter((i) => i.kind === "reply").length,
      liRequests: li.filter((i) => i.method === "Request sent" || i.method === "Followed").length,
      liConnected: li.filter((i) => i.method === "Connected").length,
      added: state.contacts.filter((c) => c.created_at && isoOf(new Date(c.created_at)) === t).length,
      applied: state.applications.filter((a) => a.status === "completed" && a.date_applied === t).length,
    };
  }

  const CHEERS = [
    // [minimum actions, messages]
    [10, ["Outstanding hustle today. Take a second to be proud of that.", "Double digits! That's the kind of day that lands interviews.", "You showed up in a big way today. Well done."]],
    [6, ["Great work today — that's real momentum.", "You're on a roll. Keep this energy going.", "Strong day. Every one of these is a door you opened."]],
    [3, ["Solid day — you're putting yourself out there.", "Nice work. Consistency like this adds up fast.", "Good progress today. Your network is growing."]],
    [1, ["Good start! Every message is a door opening.", "You got moving today — that's the hardest part.", "One step at a time. Nice work getting started."]],
    [0, ["A fresh day. One message is all it takes to get going.", "Nothing logged yet today. Who's one person you could reach out to?", "Today's a blank page. A quick note to one contact counts."]],
  ];

  function cheer(a) {
    const actions = a.emails + a.liMessages + a.otherOut + a.liRequests + a.added + a.applied;
    const [, lines] = CHEERS.find(([min]) => actions >= min);
    const dayNum = Math.floor(parseISO(todayISO()).getTime() / 86400000);
    let msg = lines[dayNum % lines.length];
    const heard = a.replies + a.liConnected;
    if (heard && !actions) msg = heard === 1 ? "Someone got back to you today — go keep that conversation going." : `${heard} people got back to you today. That's what all the outreach is for.`;
    else if (heard) msg += heard === 1 ? " Plus, someone got back to you!" : ` Plus, ${heard} people got back to you!`;
    return msg;
  }

  function todayCard() {
    const a = todayActivity();
    const tile = (n, label) => `<div class="today-tile${n ? "" : " zero"}"><span class="n">${n}</span><span class="l">${label}</span></div>`;
    return `
      <section class="card today" aria-label="Today's activity">
        <div class="today-msg">
          <span class="label">Today</span>
          <p>${esc(cheer(a))}</p>
        </div>
        <div class="today-tiles">
          ${tile(a.applied, a.applied === 1 ? "Job applied" : "Jobs applied")}
          ${tile(a.emails, a.emails === 1 ? "Email sent" : "Emails sent")}
          ${tile(a.liMessages, a.liMessages === 1 ? "LinkedIn message" : "LinkedIn messages")}
          ${tile(a.otherOut, "Calls, texts &amp; in person")}
          ${tile(a.liRequests, "LinkedIn requests &amp; follows")}
          ${tile(a.replies + a.liConnected, a.replies + a.liConnected === 1 ? "Reply or new connection" : "Replies &amp; new connections")}
          ${tile(a.added, a.added === 1 ? "New contact" : "New contacts")}
        </div>
      </section>`;
  }

  function renderDashboardPage(page) {
    const st = stats();
    const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    // Each summary card opens the Contacts page with the matching filter.
    const stat = (status, body) => `<a class="card stat stat-link" href="#/contacts" data-go-status="${status}">${body}</a>`;
    const appStat = (stage, body) => `<a class="card stat stat-link" href="#/applications" data-go-stage="${stage}">${body}</a>`;
    const ap = appStats();
    page.innerHTML = `
      ${takeFlash()}
      <div class="page-head">
        <div><div class="date">${esc(today)}</div><h1>Welcome back, ${esc(state.displayName)}</h1></div>
        <div class="actions">
          <a class="btn" href="#/new">${I.plus(15)} Add Contact</a>
          <a class="btn" href="#/new-application">${I.plus(15)} Add Application</a>
        </div>
      </div>
      ${todayCard()}
      <h2 class="section-title">Applications</h2>
      <div class="stats">
        ${appStat("all", `<span class="label">Applied This Week</span><span class="value">${ap.thisWeek}</span>
          ${delta(ap.thisWeek, ap.lastWeek)}`)}
        ${appStat("inplay", `<span class="label">In Play</span><span class="value">${ap.inPlay}</span>
          <span class="sub">Applied and not rejected</span>`)}
        ${appStat("interviewing", `<span class="label">Interviewing</span><span class="value">${ap.interviewing}</span>
          <span class="sub">${ap.interviewing === 1 ? "Application" : "Applications"} with an interview</span>`)}
        ${appStat("ghosted", `<span class="label">Ghosted</span><span class="value${ap.ghosted ? " warn" : ""}">${ap.ghosted}</span>
          <span class="sub">No response in ${GHOST_DAYS}+ days</span>`)}
      </div>
      <h2 class="section-title">Networking</h2>
      <div class="stats">
        ${stat("all", `<span class="label">Total Contacts</span><span class="value">${st.total}</span>
          ${delta(st.addedThisWeek, st.addedLastWeek)}`)}
        ${stat("replied", `<span class="label">Reply Rate</span><span class="value">${st.rate == null ? "—" : st.rate + "%"}</span>
          <div class="meter"><div style="width:${st.rate || 0}%"></div></div>
          <span class="sub">${st.contacted ? `${st.replied} of ${st.contacted} contacted replied` : "Log outreach to see this"}</span>`)}
        ${stat("contacted", `<span class="label">Contacted This Week</span><span class="value">${st.contactedThisWeek}</span>
          ${delta(st.contactedThisWeek, st.contactedLastWeek)}`)}
        ${stat("waiting", `<span class="label">Pending Follow-ups</span><span class="value${st.pending ? " warn" : ""}">${st.pending}</span>
          <span class="sub">Contacted, no reply yet</span>`)}
      </div>`;
    $$("[data-go-status]", page).forEach((a) => a.addEventListener("click", () => {
      state.filters = { q: "", status: a.dataset.goStatus, tag: "" };
      $("#search").value = "";
    }));
    $$("[data-go-stage]", page).forEach((a) => a.addEventListener("click", () => {
      state.appFilters = { q: "", stage: a.dataset.goStage, track: "" };
      $("#search").value = "";
    }));
  }

  function renderContactsPage(page) {
    page.innerHTML = `
      ${takeFlash()}
      <div class="page-head">
        <div><h1>Contacts</h1></div>
        <div class="actions">
          <a class="btn" href="#/new">${I.plus(15)} Add Contact</a>
          <button class="btn" id="qa-export" title="Download the contacts shown below">${I.download(15)} Export CSV</button>
          <a class="btn" href="#/import">${I.upload(15)} Import</a>
        </div>
      </div>
      <section class="card table-card" aria-label="Contacts">
        <div class="table-head">
          <h2>Contacts <span id="shown-count"></span></h2>
          <div class="filters">
            ${STATUS_FILTERS.map(([v, l]) => `<button class="chip${state.filters.status === v ? " on" : ""}" data-status="${v}" aria-pressed="${state.filters.status === v}">${l}</button>`).join("")}
            <select class="select" id="tag-filter" aria-label="Filter by tag">${options([["", "All tags"], ...allTags().map(([t, n]) => [t, `${t} (${n})`])], state.filters.tag)}</select>
          </div>
        </div>
        <div id="rows"></div>
      </section>`;

    $$(".chip", page).forEach((b) => b.addEventListener("click", () => {
      state.filters.status = b.dataset.status;
      $$(".chip", page).forEach((x) => {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderRows();
    }));
    $("#tag-filter").addEventListener("change", (e) => { state.filters.tag = e.target.value; renderRows(); });
    $("#qa-export").addEventListener("click", () => exportContacts(filteredContacts()));
    renderRows();
  }

  function renderRows() {
    const box = $("#rows");
    if (!box) return;
    const rows = filteredContacts();
    const total = state.contacts.length;
    $("#shown-count").textContent = rows.length === total ? String(total) : `${rows.length} of ${total}`;
    const activeId = state.route.id;
    const arrow = (k) => (state.sort.key === k ? (state.sort.dir > 0 ? " ↑" : " ↓") : "");
    const head = (k, l, cls = "") => `<button class="${cls}" data-sort="${k}">${l}${arrow(k)}</button>`;

    if (!total) {
      box.innerHTML = `<div class="empty"><p>No contacts yet.</p><a class="btn primary" href="#/new">${I.plus()} Add your first contact</a>
        <p style="margin-top:14px">or <a href="#/import">import a spreadsheet</a></p></div>`;
      return;
    }
    box.innerHTML = `
      <div class="grid-row head">
        ${head("name", "Name")}${head("company", "Company")}${head("contacted", "Contacted")}${head("replied", "Replied")}
        <span class="col-ref">${head("referred_by", "Referred By")}</span>${head("tags", "Tags")}<span></span>
      </div>
      ${rows.length ? rows.map(({ c, s }) => `
        <div class="grid-row item${c.id === activeId ? " active" : ""}" data-id="${esc(c.id)}">
          <div class="who-cell">
            <span class="avatar">${esc(initials(c))}</span>
            <div class="names"><b>${esc(fullName(c))}${liMark(c)}</b><span>${esc(c.job_title)}${c.company ? `<span class="m-co">${c.job_title ? " · " : ""}${esc(c.company)}</span>` : ""}</span></div>
          </div>
          <div class="cell col-company">${esc(c.company)}</div>
          <div class="col-out">${outBadge(s)}</div>
          <div class="col-rep">${replyBadge(s)}</div>
          <div class="cell dim col-ref">${esc(c.referred_by)}</div>
          <div class="tags-cell col-tags">${pills(c.tags)}</div>
          <div class="col-menu"><button class="icon-btn" data-menu="${esc(c.id)}" aria-label="Actions for ${esc(fullName(c))}" aria-haspopup="menu">${I.dots()}</button></div>
        </div>`).join("") : `<div class="empty"><p>No contacts match these filters.</p></div>`}`;

    $$("[data-sort]", box).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.sort;
      state.sort = { key: k, dir: state.sort.key === k ? -state.sort.dir : 1 };
      renderRows();
    }));
    $$(".grid-row.item", box).forEach((row) => row.addEventListener("click", (e) => {
      if (e.target.closest("[data-menu]")) return;
      location.hash = "#/contact/" + row.dataset.id;
    }));
    $$("[data-menu]", box).forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(b, b.dataset.menu);
    }));
  }

  function closeRowMenu() {
    const m = $(".row-menu");
    if (m) m.remove();
  }
  function openRowMenu(anchor, id) {
    closeRowMenu();
    const menu = document.createElement("div");
    menu.className = "row-menu";
    menu.setAttribute("role", "menu");
    menu.innerHTML = `
      <button role="menuitem" data-go="#/contact/${esc(id)}/edit">${I.pencil()} Edit</button>
      <button role="menuitem" data-go="#/contact/${esc(id)}" data-log="1">${I.plus(15)} Log outreach</button>`;
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect();
    const top = r.bottom + 6 + menu.offsetHeight > window.innerHeight ? r.top - menu.offsetHeight - 6 : r.bottom + 6;
    menu.style.top = top + "px";
    menu.style.left = Math.max(8, r.right - menu.offsetWidth) + "px";
    $$("button", menu).forEach((b) => b.addEventListener("click", () => {
      state.logOpen = !!b.dataset.log;
      closeRowMenu();
      location.hash = b.dataset.go;
    }));
    menu.querySelector("button").focus();
  }

  // ---------- applications ----------

  const trackLabel = (t) => (TRACKS.find(([v]) => v === t) || [, ""])[1];
  // Which resume was sent: one of the general tracks, or one tailored for this job.
  const resumeChoice = (a) => (a.resume_tailored ? "tailored" : a.resume_track || "");
  const RESUME_CHOICES = [...TRACKS, ["tailored", "Tailored for this job"]];
  const resumeLabel = (a) => (a.resume_tailored ? "Tailored" : trackLabel(a.resume_track));
  const wordCount = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;
  // Question/answer pairs. Older records kept all answers in one text field; show that as a single answer.
  function questionsOf(a) {
    if (Array.isArray(a.questions) && a.questions.length) return a.questions;
    return a.application_answers ? [{ q: "", a: a.application_answers }] : [];
  }
  const questionsText = (a) => questionsOf(a).map((x) => (x.q ? `Q: ${x.q}\nA: ${x.a}` : x.a)).join("\n\n");

  // ---------- outreach log (per application) ----------

  const bySort = (x, y) => (x.sort_order - y.sort_order) || String(x.created_at).localeCompare(String(y.created_at));
  const groupsOf = (appId) => state.outreachGroups.filter((g) => g.application_id === appId).sort(bySort);
  const outreachOf = (appId, groupId) => state.outreach.filter((o) => o.application_id === appId && (!groupId || o.group_id === groupId)).sort(bySort);
  const outreachLine = (o) => `${o.name}${o.title_company ? ` (${o.title_company})` : ""}${o.update_text ? ` — ${o.update_text}` : ""}`;
  // The groups as plain text (used by the CSV). Empty when nothing is logged.
  function outreachText(a) {
    if (!outreachOf(a.id).length) return "";
    return groupsOf(a.id).map((g) => {
      const list = outreachOf(a.id, g.id);
      return g.name + "\n" + (list.length ? list.map((o) => "- " + outreachLine(o)).join("\n") : "Nothing logged yet");
    }).join("\n\n");
  }

  const COMPANY_NOISE = new Set(["inc", "llc", "ltd", "corp", "corporation", "co", "company", "the", "group", "plc"]);
  const companyWords = (s) => (s || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").split(" ")
    .filter((w) => w && !COMPANY_NOISE.has(w));
  // Same company if the names match once punctuation and suffixes like "Inc" are ignored,
  // or one name is the other plus extra words ("Google" / "Google Cloud").
  function sameCompany(x, y) {
    const a = companyWords(x), b = companyWords(y);
    if (!a.length || !b.length) return false;
    const [short, long] = a.length <= b.length ? [a, b] : [b, a];
    return short.every((w, i) => w === long[i]);
  }
  // People in the Contacts tracker who work at this application's company.
  const peopleAt = (a) => state.contacts.filter((c) => sameCompany(c.company, a.company)).sort((x, y) => fullName(x).localeCompare(fullName(y)));

  // Saved status is to_start / in_progress / completed (= applied); the stage shown after applying is derived from the dates.
  function stageOf(a) {
    if (a.status === "in_progress") return { key: "in_progress", label: "In progress", cls: "" };
    if (a.status !== "completed") return { key: "to_start", label: "To Start", cls: "" };
    if (a.offer_rejected_date) return { key: "offer_rejected", label: "Offer Rejected", cls: "muted-badge" };
    if (a.offer_date) return { key: "offer_received", label: "Offer Received", cls: "solid" };
    if (a.rejection_date) return { key: "rejected", label: "Rejected", cls: "muted-badge" };
    const rounds = (a.interview_dates || []).length;
    if (rounds) return { key: "interviewing", label: rounds > 1 ? `Interviewing · ${rounds} rounds` : "Interviewing", cls: "solid" };
    if (!a.date_applied) return { key: "applied", label: "Applied", cls: "yes" };
    const d = daysSince(a.date_applied);
    if (d >= GHOST_DAYS) return { key: "ghosted", label: `Ghosted · ${d}d`, cls: "warn" };
    return { key: "applied", label: d ? `Applied · ${d}d` : "Applied today", cls: "yes" };
  }

  const mdHtml = (text) => (window.marked && window.DOMPurify ? DOMPurify.sanitize(marked.parse(text)) : `<pre class="md-plain">${esc(text)}</pre>`);
  const agoText = (iso) => { const d = daysSince(iso); return d === 0 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`; };
  // The line under the stage name in the Overview.
  function stageSub(a, st) {
    const last = interviewsOf(a).slice(-1)[0];
    if (st.key === "applied") return a.date_applied ? agoText(a.date_applied) : "";
    if (st.key === "ghosted") return "Applied " + agoText(a.date_applied);
    if (st.key === "interviewing") return last ? "Latest: " + fmtDate(last.date) + (last.with ? " with " + last.with : "") : "";
    if (st.key === "offer_received") return a.offer_signed_date ? "Signed " + fmtDate(a.offer_signed_date) : fmtDate(a.offer_date);
    if (st.key === "offer_rejected") return fmtDate(a.offer_rejected_date);
    if (st.key === "rejected") return fmtDate(a.rejection_date);
    if (st.key === "in_progress") return "Started, not submitted";
    return "Not applied yet";
  }

  // Job descriptions are stored as simple formatted text (paragraphs, bullets, numbering, bold, links).
  const RICH_TAGS = ["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "u", "h1", "h2", "h3", "h4", "h5", "h6", "a", "blockquote", "div", "span", "pre", "code", "hr"];
  const textToHtml = (t) => esc(t || "").replace(/\r?\n/g, "<br>");
  function cleanHtml(html) {
    const doc = new DOMParser().parseFromString(html || "", "text/html");
    // Google Docs wraps everything in <b style="font-weight:normal">: unwrap it so the whole page isn't bold.
    doc.querySelectorAll("b, strong").forEach((n) => { if (/font-weight:\s*(normal|400)/i.test(n.getAttribute("style") || "")) n.replaceWith(...n.childNodes); });
    // Rebuild only what is allowed: known tags with no attributes (links keep a safe href). Scripts, styles and
    // everything else are dropped, so pasted pages can't bring anything harmful or messy styling with them.
    const DROP = new Set(["script", "style", "head", "meta", "link", "title", "iframe", "object", "embed", "noscript", "template", "svg", "math"]);
    const walk = (from, to) => from.childNodes.forEach((n) => {
      if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase();
      if (DROP.has(tag)) return;
      if (!RICH_TAGS.includes(tag)) { walk(n, to); return; } // unknown tag: keep its text
      const c = document.createElement(tag);
      const href = tag === "a" ? (n.getAttribute("href") || "").trim() : "";
      if (/^(https?:|mailto:)/i.test(href)) { c.setAttribute("href", href); c.target = "_blank"; c.rel = "noopener noreferrer"; }
      walk(n, c);
      to.appendChild(c);
    });
    const box = document.createElement("div");
    walk(doc.body, box);
    return box.innerHTML;
  }
  const looksHtml = (s) => /<\/?(p|br|ul|ol|li|div|strong|b|em|i|u|h[1-6]|a|span|blockquote)\b/i.test(s || "");
  const descHtml = (s) => (!s ? "" : looksHtml(s) ? cleanHtml(s) : textToHtml(s));

  function appStats() {
    const mondayISO = isoOf(weekStart());
    const stages = state.applications.map(stageOf);
    return {
      total: state.applications.filter((a) => a.status === "completed").length,
      thisWeek: state.applications.filter((a) => a.status === "completed" && a.date_applied >= mondayISO).length,
      lastWeek: state.applications.filter((a) => a.status === "completed" && a.date_applied >= prevWeekISO() && a.date_applied < mondayISO).length,
      inPlay: stages.filter((s) => !["rejected", "offer_rejected", "to_start", "in_progress", "ghosted"].includes(s.key)).length,
      interviewing: stages.filter((s) => s.key === "interviewing").length,
      ghosted: stages.filter((s) => s.key === "ghosted").length,
    };
  }

  function filteredApps() {
    const { q, stage, track } = state.appFilters;
    const match = searchMatcher(q);
    const rows = state.applications.map((a) => ({ a, st: stageOf(a) })).filter(({ a, st }) => {
      if (stage === "inplay" && ["rejected", "offer_rejected", "to_start", "in_progress", "ghosted"].includes(st.key)) return false;
      if (stage !== "all" && stage !== "inplay" && st.key !== stage) return false;
      if (track && resumeChoice(a) !== track) return false;
      if (match) {
        const key = [a.position_title, a.company].join(" ").toLowerCase();
        if (!match([key, a.location, a.notes, a.cover_letter, questionsText(a), outreachOf(a.id).map(outreachLine).join(" ")].join(" ").toLowerCase(), key)) return false;
      }
      return true;
    });
    const { key, dir } = state.appSort;
    const order = { to_start: 0, in_progress: 1, applied: 2, interviewing: 3, ghosted: 4, offer_received: 5, offer_rejected: 6, rejected: 7 };
    const val = ({ a, st }) => (key === "stage" ? String(order[st.key]) : key === "resume" ? resumeLabel(a) : a[key] || "");
    rows.sort((x, y) => {
      const vx = val(x), vy = val(y);
      if (!vx && vy) return 1;
      if (vx && !vy) return -1;
      return dir * vx.localeCompare(vy, undefined, { sensitivity: "base", numeric: true });
    });
    return rows;
  }

  function exportApplications(list) {
    const header = ["Position Title", "Company", "Location", "Job Link", "Status", "Stage", "Date Applied",
      "Interview Dates", "Rejection Date", "Resume", "Resume File", "Notes", "Cover Letter", "Questions", "Outreach", "Offer Received", "Offer Signed", "Offer Rejected"];
    downloadCsv(`applications-${todayISO()}.csv`, header, list.map(({ a, st }) => [
      a.position_title, a.company, a.location, a.job_url, a.status === "completed" ? "Applied" : a.status === "in_progress" ? "In progress" : "To Start", st.label,
      a.date_applied, (a.interview_dates || []).join("; "), a.rejection_date, resumeLabel(a), a.resume_file_name, a.notes, a.cover_letter, questionsText(a), outreachText(a), a.offer_date, a.offer_signed_date, a.offer_rejected_date,
    ]));
  }

  function renderApplicationsPage(page) {
    const f = state.appFilters;
    page.innerHTML = `
      ${takeFlash()}
      <div class="page-head">
        <div><h1>Applications</h1></div>
        <div class="actions">
          <a class="btn primary" href="#/new-application">${I.plus(15)} Add Application</a>
          <button class="btn" id="app-export" title="Download the applications shown below">${I.download(15)} Export CSV</button>
        </div>
      </div>
      <section class="card table-card" aria-label="Applications">
        <div class="table-head">
          <h2>Applications <span id="app-shown-count"></span></h2>
          <div class="filters">
            ${APP_FILTERS.map(([v, l]) => `<button class="chip${f.stage === v ? " on" : ""}" data-stage="${v}" aria-pressed="${f.stage === v}">${l}</button>`).join("")}
            <select class="select" id="track-filter" aria-label="Filter by resume">${options([["", "All resumes"], ...TRACKS, ["tailored", "Tailored"]], f.track)}</select>
          </div>
        </div>
        <div id="app-rows"></div>
      </section>`;
    $$("[data-stage]", page).forEach((b) => b.addEventListener("click", () => {
      f.stage = b.dataset.stage;
      $$("[data-stage]", page).forEach((x) => {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      renderAppRows();
    }));
    $("#track-filter").addEventListener("change", (e) => { f.track = e.target.value; renderAppRows(); });
    $("#app-export").addEventListener("click", () => exportApplications(filteredApps()));
    renderAppRows();
  }

  function renderAppRows() {
    const box = $("#app-rows");
    if (!box) return;
    const rows = filteredApps();
    const total = state.applications.length;
    $("#app-shown-count").textContent = rows.length === total ? String(total) : `${rows.length} of ${total}`;
    if (!total) {
      box.innerHTML = `<div class="empty"><p>No applications yet.</p><a class="btn primary" href="#/new-application">${I.plus()} Add your first application</a></div>`;
      return;
    }
    const arrow = (k) => (state.appSort.key === k ? (state.appSort.dir > 0 ? " ↑" : " ↓") : "");
    const head = (k, l) => `<button data-app-sort="${k}">${l}${arrow(k)}</button>`;
    const activeId = state.route.id;
    box.innerHTML = `
      <div class="grid-row apps head">
        ${head("position_title", "Position")}${head("company", "Company")}<span class="col-loc">${head("location", "Location")}</span>
        ${head("date_applied", "Applied")}${head("stage", "Stage")}<span class="col-track">${head("resume", "Resume")}</span>
      </div>
      ${rows.length ? rows.map(({ a, st }) => `
        <div class="grid-row apps item${a.id === activeId ? " active" : ""}" data-app-id="${esc(a.id)}">
          <div class="who-cell"><div class="names"><b>${esc(a.position_title)}</b><span><span class="m-co">${esc([a.company, a.location].filter(Boolean).join(" · "))}</span></span></div></div>
          <div class="cell col-company">${esc(a.company)}</div>
          <div class="cell dim col-loc">${esc(a.location)}</div>
          <div class="cell dim col-date">${a.date_applied ? esc(fmtDate(a.date_applied)) : "—"}</div>
          <div class="col-stage"><span class="badge ${st.cls}" ${st.key === "rejected" ? `title="Rejected ${esc(fmtDate(a.rejection_date))}"` : ""}>${esc(st.label)}</span></div>
          <div class="cell dim col-track">${esc(resumeLabel(a))}</div>
        </div>`).join("") : `<div class="empty"><p>No applications match these filters.</p></div>`}`;
    $$("[data-app-sort]", box).forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.appSort;
      state.appSort = { key: k, dir: state.appSort.key === k ? -state.appSort.dir : k === "date_applied" ? -1 : 1 };
      renderAppRows();
    }));
    $$(".grid-row.apps.item", box).forEach((row) => row.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      location.hash = "#/application/" + row.dataset.appId;
    }));
  }

  // Interview rounds as {date, with, people, contact_id}, oldest first. "with" is the people's names joined with commas.
  // Older records only have dates, or one "with" text that may list several names.
  const splitPeople = (text) => (text || "").split(/,\s*(?![^(]*\))/).map((x) => x.trim().replace(/^and\s+/i, "")).filter(Boolean);
  function interviewsOf(a) {
    const list = Array.isArray(a.interviews) && a.interviews.length ? a.interviews : (a.interview_dates || []).map((d) => ({ date: d, with: "" }));
    const linked = (id) => (id && state.contacts.some((c) => c.id === id) ? id : null);
    return list.map((x) => {
      const raw = Array.isArray(x.people) && x.people.length ? x.people
        : splitPeople(x.with).map((name, i, all) => ({ name, contact_id: all.length === 1 ? x.contact_id : null }));
      const people = raw.map((p) => ({ name: p.name || "", contact_id: linked(p.contact_id) || (contactByName(personName(p.name)) || {}).id || null })).filter((p) => p.name);
      return { date: x.date, people, with: people.map((p) => p.name).join(", "), contact_id: (people[0] || {}).contact_id || null };
    }).filter((x) => x.date).sort((x, y) => x.date.localeCompare(y.date));
  }

  // Interviews with someone in Contacts are also noted in that person's history (kind "meeting").
  async function syncInterviewHistory(app) {
    const rows = interviewsOf(app).flatMap((iv, n) => iv.people.filter((p) => p.contact_id).map((p) => ({ date: iv.date, contact_id: p.contact_id, n: n + 1 })));
    const have = state.interactions.filter((i) => i.application_id === app.id && i.kind === "meeting");
    const keep = new Set();
    for (const iv of rows) {
      const note = `Interview #${iv.n}`;
      const hit = have.find((i) => !keep.has(i.id) && i.contact_id === iv.contact_id && i.happened_on === iv.date);
      if (hit) {
        keep.add(hit.id);
        if (hit.note !== note) Object.assign(hit, await backend.updateInteraction({ ...hit, note }));
        continue;
      }
      const saved = await backend.addInteraction({ contact_id: iv.contact_id, application_id: app.id, kind: "meeting", method: "Interview", happened_on: iv.date, note });
      state.interactions.push(saved);
      keep.add(saved.id);
    }
    for (const i of have) {
      if (keep.has(i.id)) continue;
      await backend.deleteInteraction(i.id);
      state.interactions = state.interactions.filter((x) => x.id !== i.id);
    }
  }

  function renderAppView(el, a) {
    const st = stageOf(a);
    const flash = takeFlash();
    const sub = [a.company, a.location].filter(Boolean).join(" · ");
    const job = safeUrl(a.job_url);
    let interviews = interviewsOf(a);
    const baseEvents = () => {
      const ev = [];
      if (a.status === "completed" && a.date_applied) ev.push({ date: a.date_applied, text: "Applied", kind: "outreach", type: "status" });
      interviews.forEach((iv, i) => ev.push({ date: iv.date, text: `Interview #${i + 1}`, sub: iv.with ? "with " + iv.with : "", kind: "reply", type: "iv" }));
      if (a.offer_date) ev.push({ date: a.offer_date, text: "Offer received", kind: "reply", type: "status" });
      if (a.offer_signed_date) ev.push({ date: a.offer_signed_date, text: "Offer signed", kind: "reply", type: "status" });
      if (a.offer_rejected_date) ev.push({ date: a.offer_rejected_date, text: "Offer rejected", kind: "linkedin", type: "status" });
      if (a.rejection_date) ev.push({ date: a.rejection_date, text: "Rejected", kind: "linkedin", type: "status" });
      return ev;
    };
    let mailEvents = [];
    let ivEdit = false; // editing the Interviews box in place
    const ivWho = (iv, n) => {
      if (!iv.people.length) return `<span class="muted">Who it was with: not recorded</span>`;
      return iv.people.map((p, pn) => p.contact_id
        ? `<span class="muted">with <a href="#/contact/${esc(p.contact_id)}">${esc(p.name)}</a></span>`
        : `<span class="muted">with ${esc(p.name)} · <button type="button" class="linkbtn" data-iv-contact="${n}:${pn}">Save to Contacts</button></span>`).join("");
    };
    const interviewsHtml = () => ivEdit
      ? `<div id="iv-rows"></div>
         <div class="doc-actions"><button type="button" class="btn" data-iv-add>${I.plus(15)} Add interview</button></div>
         <div class="doc-actions"><button type="button" class="btn ghost" data-iv-cancel>Cancel</button><button type="button" class="btn primary" data-iv-save>Save</button></div>`
      : (interviews.length ? `<div class="iv-list">${interviews.map((iv, n) => `
          <div class="iv-item"><b>Interview #${n + 1}</b><span>${esc(fmtDate(iv.date))}</span>${ivWho(iv, n)}</div>`).join("")}</div>`
        : `<span class="muted">No interviews yet.</span>`)
        + `<div class="doc-actions"><button type="button" class="btn" data-iv-edit>${interviews.length ? I.pencil(14) + " Edit interviews" : I.plus(15) + " Add interview"}</button></div>`;
    let tlOpen = false; // the timeline gets long, so it stays collapsed until asked for
    let tlFilter = "all";
    const timelineHtml = () => {
      const all = [...baseEvents(), ...mailEvents].sort((x, y) => y.date.localeCompare(x.date));
      const events = tlOpen && tlFilter !== "all" ? all.filter((e) => e.type === tlFilter) : all;
      if (!all.length) return `<span class="muted">Nothing yet.</span>`;
      const toggle = `<button type="button" class="btn${tlOpen ? " ghost" : ""}" data-tl-toggle aria-expanded="${tlOpen}">${tlOpen ? "Hide timeline" : `View timeline (${all.length})`}</button>`;
      if (!tlOpen) return `<span class="muted small">Latest: ${esc(events[0].text)}, ${esc(fmtDate(events[0].date))}</span><div class="doc-actions">${toggle}</div>`;
      const chips = `<div class="filters" role="group" aria-label="Filter the timeline">${[["all", "All"], ["corr", "Correspondence"], ["iv", "Interviews"], ["status", "Applied / rejected"]]
        .map(([v, l]) => `<button type="button" class="chip${tlFilter === v ? " on" : ""}" data-tl-filter="${v}" aria-pressed="${tlFilter === v}">${l}</button>`).join("")}</div>`;
      let month = "";
      const items = events.map((e) => {
        const d = parseISO(e.date), m = d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const head = m !== month ? `<h4 class="tl-month">${esc(m)}</h4>` : "";
        month = m;
        const diff = Math.round((d - parseISO(todayISO())) / 86400000);
        const rel = diff === 0 ? "Today" : diff < 0 ? (diff === -1 ? "1 day ago" : `${-diff} days ago`) : diff === 1 ? "Tomorrow" : `In ${diff} days`;
        return `${head}<div class="tl-item tl-dated${diff === 0 ? " today" : diff > 0 ? " upcoming" : ""}">
          <div class="tl-when"><b>${esc(d.toLocaleDateString(undefined, { month: "short", day: "numeric" }))}</b><span>${d.getFullYear()}</span></div>
          <span class="tl-dot ${e.kind}"></span>
          <div class="what"><b>${esc(e.text)}</b>${e.sub ? `<span>${esc(e.sub)}</span>` : ""}<span class="tl-rel">${rel}</span></div></div>`;
      }).join("");
      return chips + (events.length ? "" : `<span class="muted">Nothing of that kind.</span>`) + `<div class="timeline">${items}</div><div class="doc-actions">${toggle}</div>`;
    };
    const qs = questionsOf(a);
    const growTa = (ta) => {
      const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
      ta.addEventListener("input", fit);
      requestAnimationFrame(fit);
    };
    // One save at a time, so quick edits in different boxes can't overwrite each other.
    let saveChain = Promise.resolve();
    const saveApp = (patch, busyEl) => (saveChain = saveChain.then(async () => {
      const saved = await run(() => backend.saveApplication({ ...a, ...patch }), busyEl);
      Object.assign(a, saved);
      return saved;
    }).catch(() => {}));
    const savedFlag = (sel) => {
      const s = $(sel, el);
      if (!s) return;
      s.textContent = "Saved ✓";
      setTimeout(() => { if (s.textContent === "Saved ✓") s.textContent = ""; }, 1500);
    };

    el.classList.add("app-panel");
    const fact = (label, value, extra = "") => `<div class="fact"><span class="fact-l">${label}</span><span class="fact-v ${extra}">${value || `<span class="none">—</span>`}</span></div>`;
    const sec = (title, order, body, opts = {}) => `
        <section class="sec${opts.cls ? " " + opts.cls : ""}" style="order:${order}">
          <header class="sec-head"><h3>${title}</h3>${opts.right || ""}</header>
          <div class="sec-body">${body}</div>
        </section>`;

    // Overview: the stage (with its date), when you applied, location and the posting link. Click to change.
    let stageOpen = false, urlEdit = false;
    const stageForm = () => {
      const cur = a.status || "to_start";
      return `<form class="stage-edit" id="stage-form">
        <div class="status-btns" role="group" aria-label="Stage">${[["to_start", "To Start"], ["in_progress", "In progress"], ["completed", "Applied"]]
          .map(([v, l]) => `<button type="button" class="btn${cur === v ? " primary" : ""}" data-stage="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div>
        ${[["date_applied", "Date applied"], ["offer_date", "Offer received"], ["offer_signed_date", "Offer signed"], ["offer_rejected_date", "Offer rejected"], ["rejection_date", "Rejected"]]
          .map(([k, l]) => `<div class="field"><label>${l}</label><input type="date" name="${k}" value="${esc(a[k] || "")}"></div>`).join("")}
        <span class="muted small">Interviews go in the Interviews box below. The stage follows the dates.</span>
      </form>`;
    };
    const overviewHtml = () => {
      const st = stageOf(a), sub = stageSub(a, st), job = safeUrl(a.job_url);
      return `<div class="facts">
        <div class="fact"><span class="fact-l">Stage <button type="button" class="linkbtn" data-stage-toggle>${stageOpen ? "Close" : "Update"}</button></span>
          <span class="fact-v ${st.key === "ghosted" ? "warn" : ""}">${esc(st.label)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></div>
        ${fact("Applied", a.status === "completed" && a.date_applied ? esc(fmtDate(a.date_applied)) + `<small>${agoText(a.date_applied)}</small>` : `<span class="muted">Not applied yet</span>`)}
        ${fact("Location", esc(a.location))}
        <div class="fact"><span class="fact-l">Job posting <button type="button" class="linkbtn" data-url-toggle>${urlEdit ? "Cancel" : job ? "Edit" : "Add"}</button></span>
          <span class="fact-v">${urlEdit ? `<input class="inline-input" id="url-input" type="url" value="${esc(a.job_url)}" placeholder="https://…">`
            : job ? `<a href="${esc(job)}" target="_blank" rel="noopener">Open posting ↗</a>` : `<span class="none">—</span>`}</span></div>
      </div>${stageOpen ? stageForm() : ""}`;
    };

    const qaRow = (x = { q: "", a: "" }) => `<div class="qa-inline">
      <div class="qa-top"><input class="qa-q inline-input" type="text" aria-label="Question" placeholder="Question" value="${esc(x.q)}">
        <button type="button" class="icon-btn" data-qa-copy aria-label="Copy answer" title="Copy answer">${I.copy()}</button>
        <button type="button" class="icon-btn" data-qa-del aria-label="Remove question" title="Remove question">${I.close(14)}</button></div>
      <textarea class="qa-a inline-doc autogrow" rows="3" aria-label="Answer" placeholder="Answer">${esc(x.a)}</textarea></div>`;

    el.innerHTML = `
      <div class="panel-head">
        <span class="avatar lg">${I.briefcase(20)}</span>
        <div class="title">
          <h2 id="panel-title">${esc(a.position_title)}</h2>
          <span class="head-sub">${sub ? esc(sub) : "No company added"}</span>
        </div>
        <a class="icon-btn" href="#/application/${esc(a.id)}/edit" aria-label="Edit application">${I.pencil()}</a>
        ${closeBtn}
      </div>
      <div class="panel-body">
        ${flash}
        <div class="app-layout">
          <div class="app-main">
            ${sec("Job description", 2, `<div class="rich jd" id="jd-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Job description"
              data-placeholder="Click here and paste the job description. Bullets and formatting are kept."></div><span class="muted small" id="jd-status"></span>`)}
            ${sec("Career fit", 3, `<textarea id="fit-text" class="inline-doc autogrow" rows="4" placeholder="Click here and paste your career fit analysis">${esc(a.career_fit)}</textarea><span class="muted small" id="fit-status"></span>`)}
            ${sec("Notes", 3, `<textarea id="notes-text" class="inline-doc autogrow" rows="3" placeholder="Click here to add notes">${esc(a.notes)}</textarea><span class="muted small" id="notes-status"></span>`)}
            ${sec("Cover letter", 5, `<div class="doc-wrap"><textarea id="cover-text" class="inline-doc autogrow" rows="4" placeholder="Click here to write or paste your cover letter">${esc(a.cover_letter)}</textarea>
              <button class="icon-btn doc-copy" type="button" data-copy-el="#cover-text" title="Copy cover letter" aria-label="Copy cover letter">${I.copy()}</button></div>
              <div class="doc-actions"><button class="btn" type="button" id="cover-attach">${I.paperclip(15)} Attach a file</button><span class="muted small" id="cover-status"></span></div>
              <div id="cover-files"></div><input type="file" id="cover-file" hidden>`)}
            ${sec("Questions", 6, `<div id="qa-box">${qs.map(qaRow).join("")}</div>
              <div class="doc-actions"><button type="button" class="btn" id="add-qa-inline">${I.plus(15)} Add question</button></div>`,
              { right: `<span class="sec-count" id="qa-count">${qs.length || ""}</span>` })}
            ${sec("Outreach", 8, `<div id="out-box"></div>`)}
            ${sec("Correspondence", 9, `<div id="mail-box"><span class="muted">Loading…</span></div>`, { right: `<span class="sec-count" id="mail-count"></span>` })}
          </div>
          <div class="app-aside">
            ${sec("Overview", 1, `<div id="ov-box">${overviewHtml()}</div>`, { cls: "overview" })}
            ${sec("Resume", 4, `<div id="resume-box"></div>`)}
            ${sec("Interview prep", 7, `<div id="prep-box"><span class="muted">Loading…</span></div><input type="file" id="prep-file" hidden accept=".pdf,.doc,.docx,.md,.markdown,.txt,application/pdf,text/markdown,text/plain">`)}
            ${sec("Interviews", 9, `<div id="iv-box">${interviewsHtml()}</div>`)}
            ${sec("Timeline", 10, `<div id="tl-box">${timelineHtml()}</div>`)}
          </div>
        </div>
      </div>`;

    // ---- Overview: stage and dates, job posting ----
    const ovBox = $("#ov-box", el);
    const paintOverview = () => { ovBox.innerHTML = overviewHtml(); };
    const afterStage = () => {
      interviews = interviewsOf(a);
      paintOverview();
      $("#tl-box", el).innerHTML = timelineHtml();
      renderPage();
    };
    const setStage = async (patch) => {
      const later = ["rejection_date", "offer_date", "offer_signed_date", "offer_rejected_date"];
      const goingBack = (patch.status && patch.status !== "completed") || ("date_applied" in patch && !patch.date_applied);
      if (goingBack) {
        if ((a.date_applied || later.some((k) => a[k])) && !(await confirmBox("Moving this back clears the date applied, offer and rejection dates.", "Clear dates"))) { paintOverview(); return; }
        patch = { status: patch.status || "to_start", date_applied: null, ...Object.fromEntries(later.filter((k) => k in a).map((k) => [k, null])) };
      } else {
        patch = { ...patch, status: "completed" };
        if (!a.date_applied && !patch.date_applied) patch.date_applied = todayISO();
      }
      await saveApp(patch, el);
      afterStage();
    };
    ovBox.addEventListener("click", (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      if ("stageToggle" in t.dataset) { stageOpen = !stageOpen; paintOverview(); }
      else if (t.dataset.stage) setStage({ status: t.dataset.stage });
      else if ("urlToggle" in t.dataset) { urlEdit = !urlEdit; paintOverview(); if (urlEdit) $("#url-input", ovBox).focus(); }
    });
    ovBox.addEventListener("change", async (e) => {
      const inp = e.target;
      if (inp.closest("#stage-form") && inp.type === "date") setStage({ [inp.name]: inp.value || null });
      else if (inp.id === "url-input") {
        const v = inp.value.trim();
        await saveApp({ job_url: v ? safeUrl(v) || v : null }, null);
        urlEdit = false;
        paintOverview();
      }
    });
    ovBox.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "url-input") e.target.blur(); });

    // ---- Job description: formatted text; pasting keeps bullets, numbering, bold and links ----
    const jd = $("#jd-editor", el);
    jd.innerHTML = descHtml(a.job_description);
    jd.addEventListener("paste", (e) => {
      const cd = e.clipboardData;
      if (!cd) return;
      e.preventDefault();
      const html = cd.getData("text/html");
      document.execCommand("insertHTML", false, html ? cleanHtml(html) : textToHtml(cd.getData("text/plain")));
    });
    jd.addEventListener("blur", async () => {
      const html = cleanHtml(jd.innerHTML);
      const value = html.replace(/<[^>]*>/g, "").trim() ? html : null;
      if ((value || "") === (a.job_description ? descHtml(a.job_description) : "")) return;
      await saveApp({ job_description: value }, null);
      jd.innerHTML = value || "";
      savedFlag("#jd-status");
    });

    // ---- Notes and cover letter: click in and type; saves when you click away ----
    const autoSave = (ta, key, statusSel) => {
      growTa(ta);
      ta.addEventListener("blur", async () => {
        const v = ta.value.trim();
        if (v === (a[key] || "").trim()) return;
        await saveApp({ [key]: v || null }, null);
        savedFlag(statusSel);
      });
    };
    autoSave($("#fit-text", el), "career_fit", "#fit-status");
    autoSave($("#notes-text", el), "notes", "#notes-status");
    autoSave($("#cover-text", el), "cover_letter", "#cover-status");
    $$("[data-copy-el]", el).forEach((b) => wireCopy(b, () => $(b.dataset.copyEl, el).value));

    // ---- Resume: pick one in place, attach a file, remove it ----
    const resumeBox = $("#resume-box", el);
    let resumeMenu = false;
    const resumeFull = () => (a.resume_tailored ? "Tailored for this job" : a.resume_track ? trackLabel(a.resume_track) + " resume" : "");
    const paintResume = () => {
      const cur = resumeChoice(a);
      resumeBox.innerHTML = `<div class="pick-wrap">
          <button type="button" class="pick-btn" data-resume-toggle aria-haspopup="listbox" aria-expanded="${resumeMenu}">${cur ? esc(resumeFull()) : `<span class="muted">Choose a resume</span>`}${I.chevron(14)}</button>
          <button type="button" class="icon-btn attach-btn" data-resume-attach aria-label="Attach a resume file" title="Attach a resume file">${I.paperclip(16)}</button>
          ${resumeMenu ? `<div class="pick-menu" role="listbox">${RESUME_CHOICES.map(([v, l]) =>
            `<button type="button" role="option" class="pick-opt${cur === v ? " on" : ""}" data-resume-pick="${v}" aria-selected="${cur === v}">${esc(v === "tailored" ? l : l + " resume")}</button>`).join("")}
            ${cur ? `<button type="button" class="pick-opt" data-resume-pick="">Clear choice</button>` : ""}</div>` : ""}
        </div>
        ${a.resume_file_path ? `<div class="file-row">${I.download(15)}<span class="file-name">${esc(a.resume_file_name || "Resume file")}</span>
          <button class="btn" type="button" data-resume-open>Open</button>
          <button class="icon-btn" type="button" data-resume-del aria-label="Remove file" title="Remove file">${I.close(14)}</button></div>` : ""}
        <input type="file" data-resume-file hidden accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">`;
    };
    paintResume();
    resumeBox.addEventListener("click", async (e) => {
      const t = e.target.closest("button");
      if (!t) return;
      const d = t.dataset;
      if ("resumeToggle" in d) { resumeMenu = !resumeMenu; paintResume(); }
      else if ("resumePick" in d) {
        const v = d.resumePick;
        resumeMenu = false;
        await saveApp({ resume_tailored: v === "tailored", resume_track: v && v !== "tailored" ? v : null }, null);
        paintResume();
        renderPage();
      } else if ("resumeAttach" in d) $("[data-resume-file]", resumeBox).click();
      else if ("resumeOpen" in d) openFile(a.resume_file_path);
      else if ("resumeDel" in d) {
        if (!(await confirmBox(`Remove ${a.resume_file_name || "the resume file"}?`, "Remove"))) return;
        const path = a.resume_file_path;
        try { await run(() => backend.removeFile(path), el); } catch (err) { return; }
        await saveApp({ resume_file_path: null, resume_file_name: null }, null);
        paintResume();
      }
    });
    resumeBox.addEventListener("change", async (e) => {
      const input = e.target.closest("[data-resume-file]");
      const file = input && input.files[0];
      if (!file) return;
      const old = a.resume_file_path;
      let path;
      try { path = await run(() => backend.uploadFile(a.id, file), el); } catch (err) { return; }
      await saveApp({ resume_file_path: path, resume_file_name: file.name, resume_tailored: true, resume_track: null }, null);
      if (old) backend.removeFile(old).catch(() => {});
      paintResume();
      renderPage();
    });
    const closeResumeMenu = (e) => {
      if (!resumeBox.isConnected) { document.removeEventListener("click", closeResumeMenu); return; }
      if (resumeMenu && !e.target.closest(".pick-wrap")) { resumeMenu = false; paintResume(); }
    };
    document.addEventListener("click", closeResumeMenu);

    // ---- Cover letter files ----
    const coverBox = $("#cover-files", el), coverInput = $("#cover-file", el);
    let coverFiles = [];
    const paintCover = () => {
      coverBox.innerHTML = coverFiles.map((f, i) => `<div class="file-row">${I.download(15)}<span class="file-name">${esc(f.name)}</span>
        <button class="btn" type="button" data-cf-open="${i}">Open</button>
        <button class="icon-btn" type="button" data-cf-del="${i}" aria-label="Remove file" title="Remove file">${I.close(14)}</button></div>`).join("");
    };
    const loadCover = async () => {
      try { coverFiles = await backend.listFiles(a.id, "cover"); } catch (err) { coverFiles = []; }
      if (coverBox.isConnected) paintCover();
    };
    $("#cover-attach", el).addEventListener("click", () => coverInput.click());
    coverInput.addEventListener("change", async () => {
      const file = coverInput.files[0];
      if (!file) return;
      try { await run(() => backend.uploadFile(a.id, file, "cover"), el); } catch (err) { /* shown */ }
      coverInput.value = "";
      loadCover();
    });
    coverBox.addEventListener("click", async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.cfOpen) openFile(coverFiles[Number(b.dataset.cfOpen)].path);
      else if (b.dataset.cfDel) {
        const f = coverFiles[Number(b.dataset.cfDel)];
        if (!(await confirmBox(`Remove ${f.name}?`, "Remove"))) return;
        try { await run(() => backend.removeFile(f.path), el); } catch (err) { return; }
        loadCover();
      }
    });
    loadCover();

    // ---- Questions: click in and edit; saves when you click away ----
    const qaBox = $("#qa-box", el);
    const readQs = () => $$(".qa-inline", qaBox).map((r) => ({ q: $(".qa-q", r).value.trim(), a: $(".qa-a", r).value.trim() })).filter((x) => x.q || x.a);
    const saveQs = async () => {
      const pairs = readQs();
      const before = questionsOf(a).map((x) => ({ q: (x.q || "").trim(), a: (x.a || "").trim() })).filter((x) => x.q || x.a);
      if (JSON.stringify(pairs) === JSON.stringify(before)) return;
      await saveApp({ questions: pairs, application_answers: null }, null);
      $("#qa-count", el).textContent = pairs.length || "";
    };
    const bindQa = (row) => { growTa($(".qa-a", row)); wireCopy($("[data-qa-copy]", row), () => $(".qa-a", row).value); };
    $$(".qa-inline", qaBox).forEach(bindQa);
    qaBox.addEventListener("change", saveQs);
    qaBox.addEventListener("click", async (e) => {
      const del = e.target.closest("[data-qa-del]");
      if (!del) return;
      const row = del.closest(".qa-inline");
      if (($(".qa-q", row).value || $(".qa-a", row).value) && !(await confirmBox("Remove this question and answer?", "Remove"))) return;
      row.remove();
      saveQs();
    });
    $("#add-qa-inline", el).addEventListener("click", () => {
      qaBox.insertAdjacentHTML("beforeend", qaRow());
      const row = qaBox.lastElementChild;
      bindQa(row);
      $(".qa-q", row).focus();
    });

    const ivBox = $("#iv-box", el);
    const paintIv = () => {
      ivBox.innerHTML = interviewsHtml();
      if (ivEdit) {
        const rows = $("#iv-rows", ivBox);
        (interviews.length ? interviews : [{}]).forEach((iv) => rows.appendChild(makeIvRow(iv)));
      }
    };
    ivBox.addEventListener("click", async (e) => {
      const t = e.target.closest("button");
      if (!t || t.closest(".np") || t.closest(".iv-row")) return; // name suggestions and row removal handle themselves
      const d = t.dataset;
      if ("ivContact" in d) {
        const [n, pn] = d.ivContact.split(":").map(Number);
        return ivDraft(a, [{ idx: n, pidx: pn, who: interviews[n].people[pn].name }]);
      }
      if ("ivEdit" in d) ivEdit = true;
      else if ("ivCancel" in d) ivEdit = false;
      else if ("ivAdd" in d) {
        const row = makeIvRow();
        $("#iv-rows", ivBox).appendChild(row);
        $(".iv-date", row).focus();
        return;
      } else if ("ivSave" in d) {
        const list = cleanIvs($$(".iv-row", ivBox).map(readIvRow));
        const toAdd = ivNewPeople(list); // new names to add to Contacts after saving
        const rows = list.map(ivStore);
        const saved = await run(() => backend.saveApplication({ ...a, interviews: rows, interview_dates: rows.map((x) => x.date) }), el);
        Object.assign(a, saved);
        interviews = interviewsOf(a);
        try { await syncInterviewHistory(a); } catch (err) { /* needs migration 018 */ }
        ivEdit = false;
        $("#tl-box", el).innerHTML = timelineHtml();
        if (toAdd.length) return ivDraft(a, toAdd);
      } else return;
      paintIv();
    });
    $("#tl-box", el).addEventListener("click", (e) => {
      const chip = e.target.closest("[data-tl-filter]");
      if (chip) { tlFilter = chip.dataset.tlFilter; $("#tl-box", el).innerHTML = timelineHtml(); return; }
      if (!e.target.closest("[data-tl-toggle]")) return;
      tlOpen = !tlOpen;
      $("#tl-box", el).innerHTML = timelineHtml();
    });
    const openFile = async (path) => {
      // Open the tab right away so the browser doesn't block it, then point it at the file.
      const win = window.open("", "_blank");
      try {
        const url = await backend.fileUrl(path);
        if (win) win.location = url; else location.href = url;
      } catch (err) {
        if (win) win.close();
        alert("Couldn't open the file: " + err.message);
      }
    };
    $$("[data-set-status]", el).forEach((b) => b.addEventListener("click", async () => {
      if (b.dataset.setStatus === (a.status || "to_start")) return;
      const saved = await run(() => backend.saveApplication({ ...a, status: b.dataset.setStatus }), el);
      Object.assign(a, saved);
      renderOverlay();
      renderPage();
    }));
    const openBtn = $("#open-resume", el);
    if (openBtn) openBtn.addEventListener("click", () => openFile(a.resume_file_path));

    // Interview prep: one document per application, replaced whenever it's updated.
    const prepBox = $("#prep-box", el);
    const prepInput = $("#prep-file", el);
    let prepFiles = [];
    const renderPrep = () => {
      const f = prepFiles[0];
      prepBox.innerHTML = f
        ? `<div class="file-row">${I.download(15)}<span class="file-name">${esc(f.name)}${f.updated ? `<span class="muted small"> · updated ${esc(fmtDate(f.updated.slice(0, 10)))}</span>` : ""}</span>
             <button class="btn" type="button" data-prep="open">Open</button>
             <button class="btn" type="button" data-prep="replace">Replace</button>
             <button class="btn ghost" type="button" data-prep="remove" aria-label="Remove interview prep">${I.trash(14)}</button></div>
           <span class="muted small">Edit the doc, then Replace it with the new version.</span>`
        : `<span class="muted">No interview prep doc yet. Attach a PDF, Word or markdown (.md) file.</span>
           <div class="doc-actions"><button class="btn" type="button" data-prep="replace">${I.paperclip(15)} Attach a file</button></div>`;
      $$("[data-prep]", prepBox).forEach((b) => b.addEventListener("click", async () => {
        const act = b.dataset.prep;
        if (act === "open") (isMarkdown(f.name) ? openMarkdown(f.path, f.name) : openFile(f.path)); // markdown opens in the formatted reader
        else if (act === "replace") prepInput.click();
        else if (await confirmBox("Remove the interview prep doc?", "Remove")) {
          try { await run(() => Promise.all(prepFiles.map((x) => backend.removeFile(x.path))), el); } catch (e) { /* shown */ }
          loadPrep();
        }
      }));
    };
    const loadPrep = async () => {
      try { prepFiles = await backend.listFiles(a.id, "prep"); } catch (e) { prepFiles = []; }
      if (prepBox.isConnected) renderPrep();
    };
    prepInput.addEventListener("change", async () => {
      const file = prepInput.files[0];
      if (!file) return;
      prepBox.innerHTML = `<span class="muted">Uploading…</span>`;
      const old = prepFiles;
      try {
        await run(async () => {
          await backend.uploadFile(a.id, file, "prep");
          await Promise.all(old.map((x) => backend.removeFile(x.path).catch(() => {})));
        }, el);
      } catch (e) { /* run() already showed the error */ }
      prepInput.value = "";
      loadPrep();
    });
    loadPrep();
    // Outreach log: your own groups of plain-text entries, edited inline.
    state.outreachPeople = null; // the list starts hidden each time the application is opened
    state.outreachLogged = null;
    const outBox = $("#out-box", el);
    const autogrowTa = (ta) => {
      const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
      ta.addEventListener("input", fit);
      fit();
    };
    // Newest thing logged with this person about this job (their history entry and this job's correspondence are one record).
    const outLast = (o) => {
      const last = o.contact_id && state.interactions.filter((i) => i.contact_id === o.contact_id && i.application_id === a.id && (i.kind === "outreach" || i.kind === "reply"))
        .sort((x, y) => y.happened_on.localeCompare(x.happened_on))[0];
      return last ? `${last.kind === "outreach" ? "You reached out" : "They replied"} · ${esc(last.method)} · ${esc(fmtDate(last.happened_on))}`
        : `Updated ${esc(fmtDate((o.updated_at || o.created_at || "").slice(0, 10)))}`;
    };
    const renderOutreach = () => {
      const ed = state.outreachEdit && state.outreachEdit.appId === a.id ? state.outreachEdit : null;
      const groups = groupsOf(a.id);
      const entryForm = (o, groupId, prefill, contactId) => `
        <form class="log-form out-form" data-out-form="entry">
          <input type="hidden" name="contact_id" value="${esc(o ? o.contact_id || "" : contactId || "")}">
          <div class="field wide"><label>Name <span class="muted small">(start typing to find someone in your Contacts)</span></label><input name="name" required value="${esc(o ? o.name : prefill ? prefill.name : "")}"></div>
          <div class="field wide"><label>Title / Company (optional)</label><input name="title_company" value="${esc(o ? o.title_company : prefill ? prefill.title_company : "")}"></div>
          <div class="field wide"><label>Update</label><textarea name="update_text" class="autogrow" rows="2" placeholder="e.g. email sent 5/5; LinkedIn connected; replied">${esc(o ? o.update_text : "")}</textarea></div>
          <div class="field wide"><label>Group</label><select name="group_id">${options(groups.map((g) => [g.id, g.name]), groupId)}</select></div>
          <div class="btns">${o ? `<button type="button" class="btn ghost danger-text" data-out-delete="${esc(o.id)}">Delete</button><span class="grow"></span>` : ""}
            <button type="button" class="btn ghost" data-out-cancel>Cancel</button><button class="btn primary" type="submit">Save</button></div>
        </form>`;
      const groupForm = (g, empty) => `
        <form class="out-gform" data-out-form="group">
          <input name="name" required placeholder="${empty ? "Enter group name here" : "Group name"}" aria-label="Group name" value="${esc(g ? g.name : "")}">
          ${empty ? "" : `<button type="button" class="btn ghost" data-out-cancel>Cancel</button>`}<button class="btn primary" type="submit">${empty ? "+ Add" : "Save"}</button>
        </form>`;
      const iconBtn = (attr, label, icon, extra = "") => `<button type="button" class="icon-btn ${extra}" ${attr} aria-label="${label}" title="${label}">${icon}</button>`;
      // Under each entry: link to its contact and log to their history, or save it to Contacts.
      const outActions = (o) => {
        const c = o.contact_id && state.contacts.find((x) => x.id === o.contact_id);
        if (c && ed && ed.type === "history" && ed.id === o.id) return `
          <form class="log-form out-hform" data-out-form="history">
            <div class="field wide"><label>Log with ${esc(fullName(c))}: shows in this job's Correspondence and in their history</label>
              <select name="kind">${options([["outreach", "I reached out"], ["reply", "They replied"]])}</select></div>
            <div class="field"><label>Date</label><input name="happened_on" type="date" required value="${todayISO()}" max="${todayISO()}"></div>
            <div class="field"><label>How</label><select name="method">${options(MANUAL_METHODS)}</select>${EMAIL_HINT}</div>
            <div class="field wide"><label>Note (optional)</label><input name="note" placeholder="e.g. Sent my resume"></div>
            <div class="btns"><button type="button" class="btn ghost" data-out-cancel>Cancel</button><button class="btn primary" type="submit">Save</button></div>
          </form>`;
        return `<div class="out-actions">${c
          ? `<a href="#/contact/${esc(c.id)}">View contact</a><button type="button" class="linkbtn" data-out-hist="${esc(o.id)}">Log activity</button>${state.outreachLogged === o.id ? `<span class="muted small">Logged ✓</span>` : ""}`
          : `<span class="muted small">Not in Contacts</span><button type="button" class="linkbtn" data-out-link="${esc(o.id)}">Link to a contact</button><button type="button" class="linkbtn" data-out-save="${esc(o.id)}">Save to Contacts</button>`}</div>`;
      };
      const groupHtml = (g, gi) => {
        const list = outreachOf(a.id, g.id);
        const adding = ed && ed.type === "entry" && !ed.id && ed.group === g.id;
        const renaming = ed && ed.type === "group" && ed.id === g.id;
        return `<div class="out-group">
          ${renaming ? groupForm(g) : `<div class="out-ghead"><h4>${esc(g.name)}</h4><span class="out-gtools">
            ${iconBtn(`data-out-grename="${esc(g.id)}"`, "Rename group", I.pencil(14))}
            ${iconBtn(`data-out-gmove="${esc(g.id)}:-1"${gi === 0 ? " disabled" : ""}`, "Move group up", I.chevron(14), "out-up")}
            ${iconBtn(`data-out-gmove="${esc(g.id)}:1"${gi === groups.length - 1 ? " disabled" : ""}`, "Move group down", I.chevron(14))}
            ${iconBtn(`data-out-gdelete="${esc(g.id)}"`, "Delete group", I.trash(14))}</span></div>`}
          ${list.length || adding ? `<ul class="out-list">${list.map((o, i) => ed && ed.type === "entry" && ed.id === o.id ? `<li class="editing">${entryForm(o, g.id)}</li>` : `
            <li class="out-row" data-out-row="${esc(o.id)}" data-cid="${esc(o.contact_id || "")}"><div class="out-main">
                <div class="out-top"><input class="inline-input out-name" type="text" aria-label="Name" placeholder="Name" value="${esc(o.name)}">
                  <span class="out-link">${o.contact_id && state.contacts.some((c) => c.id === o.contact_id) ? `<a class="out-open" href="#/contact/${esc(o.contact_id)}" title="Open ${esc(o.name)} in Contacts" aria-label="Open ${esc(o.name)} in Contacts">↗</a>` : ""}</span>
                  <input class="inline-input out-title" type="text" aria-label="Title / company" placeholder="Title / company" value="${esc(o.title_company)}"></div>
                <textarea class="inline-doc out-update autogrow" rows="1" aria-label="Update" placeholder="Add an update, e.g. emailed 5/5">${esc(o.update_text)}</textarea>
                <span class="out-date">${outLast(o)}</span></div>
              <div class="out-move">
                ${iconBtn(`data-out-move="${esc(o.id)}:-1"${i === 0 ? " disabled" : ""}`, "Move up", I.chevron(14), "out-up")}
                ${iconBtn(`data-out-move="${esc(o.id)}:1"${i === list.length - 1 ? " disabled" : ""}`, "Move down", I.chevron(14))}
                ${iconBtn(`data-out-delete="${esc(o.id)}"`, "Delete this person", I.trash(14))}</div>
              ${outActions(o)}</li>`).join("")}
            ${adding ? `<li class="editing">${entryForm(null, g.id, ed.prefill, ed.contactId)}</li>` : ""}</ul>` : `<span class="muted">Nothing logged yet</span>`}
          ${adding ? "" : `<div><button type="button" class="btn ghost" data-out-add="${esc(g.id)}">+ Add</button></div>`}</div>`;
      };
      const newGroup = ed && ed.type === "newgroup";
      outBox.innerHTML = (groups.length ? groups.map(groupHtml).join("") : groupForm(null, true))
        + (!groups.length ? "" : newGroup ? groupForm(null)
          : `<div class="doc-actions"><button type="button" class="btn ghost" data-out-gadd>+ Add group</button></div>`)
        + (a.company && peopleAt(a).length ? `<div class="doc-actions out-people-row"><button class="btn" type="button" id="out-people">People you know at ${esc(a.company)}</button></div>` : "");
      $$("textarea.autogrow", outBox).forEach(autogrowTa);
      // Each person is edited right in the row: change a box, click away, and it saves.
      $$(".out-row", outBox).forEach((li) => {
        const o = state.outreach.find((x) => x.id === li.dataset.outRow);
        if (!o) return;
        const name = $(".out-name", li), title = $(".out-title", li), upd = $(".out-update", li);
        const save = async () => {
          const n = name.value.trim();
          if (!n) { name.value = o.name; return; }
          const cid = li.dataset.cid || (contactByName(n) || {}).id || null; // picked from the suggestions, or typed exactly
          const patch = { name: n, title_company: title.value.trim(), update_text: upd.value.trim(), contact_id: cid };
          if (patch.name === o.name && patch.title_company === (o.title_company || "") && patch.update_text === (o.update_text || "") && cid === (o.contact_id || null)) return;
          const saved = await run(() => backend.saveOutreach({ id: o.id, ...patch }));
          Object.assign(o, saved);
          li.dataset.cid = o.contact_id || "";
          // Refresh the link and actions in place, so a box you tabbed into keeps focus.
          const c = o.contact_id && state.contacts.find((x) => x.id === o.contact_id);
          $(".out-link", li).innerHTML = c ? `<a class="out-open" href="#/contact/${esc(c.id)}" title="Open ${esc(o.name)} in Contacts" aria-label="Open ${esc(o.name)} in Contacts">↗</a>` : "";
          const act = $(".out-actions", li);
          if (act) act.outerHTML = outActions(o);
          $(".out-date", li).innerHTML = outLast(o);
        };
        [name, title, upd].forEach((x) => x.addEventListener("change", save));
        if (li.dataset.cid) name.dataset.contactId = li.dataset.cid;
        attachNamePicker(name, { addOption: false, onChange: (c) => {
          if (!c) { li.dataset.cid = ""; return; }
          li.dataset.cid = c.id;
          if (!title.value.trim()) title.value = [c.job_title, c.company].filter(Boolean).join(", ");
          save();
        } });
      });
      // Name suggestions from Contacts: picking one links the entry and fills in their title / company.
      $$('[data-out-form="entry"] input[name="name"]', outBox).forEach((inp) => {
        const f = inp.form;
        if (f.contact_id.value) inp.dataset.contactId = f.contact_id.value;
        attachNamePicker(inp, { onChange: (c) => {
          f.contact_id.value = c ? c.id : "";
          if (c && !f.title_company.value.trim()) f.title_company.value = [c.job_title, c.company].filter(Boolean).join(", ");
        } });
      });
      const first = $("[data-out-form] input", outBox);
      if (first && ed) first.focus();
    };
    const editOutreach = (v) => { state.outreachEdit = v && { appId: a.id, ...v }; renderOutreach(); };
    // Pop-up list of Contacts who work at this application's company; "+ Add" opens a prefilled entry in the first group.
    const openPeople = () => {
      const groups = groupsOf(a.id);
      const people = peopleAt(a);
      const heading = `People you know at ${a.company}`;
      const added = new Set(outreachOf(a.id).map((o) => o.name.trim().toLowerCase()));
      const linked = new Set(outreachOf(a.id).map((o) => o.contact_id).filter(Boolean));
      const scrim = document.createElement("div");
      scrim.className = "confirm-scrim";
      scrim.innerHTML = `
        <div class="confirm-box people-box" role="dialog" aria-modal="true" aria-label="${esc(heading)}">
          <div class="people-head"><h3>${esc(heading)}</h3>
            <button class="icon-btn" type="button" data-close-people aria-label="Close">${I.close()}</button></div>
          ${groups.length ? "" : `<p class="muted small">Create a group in the outreach log first to add people to it.</p>`}
          <div class="out-people">${people.length ? people.map((c) => `
            <div class="out-person"><div class="out-who"><b>${esc(fullName(c))}</b><span class="muted small">${esc([c.job_title, c.location].filter(Boolean).join(" · "))}</span></div>
              ${linked.has(c.id) || added.has(fullName(c).toLowerCase()) ? `<span class="badge">In log</span>`
                : groups.length ? `<button type="button" class="btn" data-out-person="${esc(c.id)}">+ Add</button>` : ""}</div>`).join("")
            : `<span class="muted">No one at ${esc(a.company)} in your Contacts yet.</span>`}</div>
        </div>`;
      const close = () => { document.removeEventListener("keydown", onKey, true); scrim.remove(); };
      const onKey = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } };
      document.addEventListener("keydown", onKey, true);
      scrim.addEventListener("click", (e) => {
        if (e.target === scrim || e.target.closest("[data-close-people]")) return close();
        const b = e.target.closest("[data-out-person]");
        if (!b) return;
        const c = state.contacts.find((x) => x.id === b.dataset.outPerson);
        close();
        editOutreach({ type: "entry", id: null, group: groupsOf(a.id)[0].id, contactId: c.id,
          prefill: { name: fullName(c), title_company: [c.job_title, c.company].filter(Boolean).join(", ") } });
      });
      document.body.appendChild(scrim);
      $("[data-close-people]", scrim).focus();
    };
    // Move one item up/down in its list: renumber, save what changed, undo on failure.
    const moveInList = async (list, id, dir, save) => {
      const i = list.findIndex((x) => x.id === id), j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      const before = new Map(list.map((x) => [x.id, x.sort_order]));
      const changed = [];
      list.forEach((x, n) => { if (x.sort_order !== n) { x.sort_order = n; changed.push({ id: x.id, sort_order: n }); } });
      renderOutreach();
      try { await run(() => save(changed)); } catch (err) {
        list.forEach((x) => { x.sort_order = before.get(x.id); });
        renderOutreach();
      }
    };
    // Prefill for a new contact from an entry: first word is the first name, the rest the last name;
    // text before the first comma is the title, the rest the company (the application's company if there is none).
    const contactPrefill = (o) => {
      const [first, ...rest] = o.name.trim().split(/\s+/);
      const tc = (o.title_company || "").trim(), i = tc.indexOf(",");
      return { first_name: first, last_name: rest.join(" "), job_title: i < 0 ? tc : tc.slice(0, i).trim(), company: i < 0 ? a.company || "" : tc.slice(i + 1).trim() };
    };
    async function saveToContacts(o) {
      const dupe = state.contacts.find((c) => fullName(c).toLowerCase() === o.name.trim().toLowerCase());
      if (dupe && await confirmBox(`${fullName(dupe)} is already in Contacts. Link this entry to them instead of creating a new contact?`, "Link")) {
        Object.assign(o, await run(() => backend.saveOutreach({ id: o.id, contact_id: dupe.id })));
        renderOutreach();
        return;
      }
      state.contactDraft = { entryId: o.id, appId: a.id, prefill: contactPrefill(o) };
      location.hash = "#/new";
    }
    const nextOrder = (list) => list.reduce((m, x) => Math.max(m, x.sort_order + 1), 0);
    outBox.addEventListener("click", async (e) => {
      if (e.target.closest("a")) return; // a contact link, not "click to edit"
      const t = e.target.closest("button, [data-out-edit]");
      if (!t || !outBox.contains(t) || t.closest(".np")) return;
      const d = t.dataset;
      if (t.id === "out-people") openPeople();
      else if (d.outAdd) editOutreach({ type: "entry", id: null, group: d.outAdd });
      else if (d.outHist) editOutreach({ type: "history", id: d.outHist });
      else if (d.outSave) saveToContacts(state.outreach.find((x) => x.id === d.outSave));
      else if (d.outLink) {
        const inp = $(`[data-out-row="${d.outLink}"] .out-name`, outBox);
        if (inp) { inp.focus(); inp.select(); }
      }
      else if (d.outEdit) editOutreach({ type: "entry", id: d.outEdit, group: state.outreach.find((x) => x.id === d.outEdit).group_id });
      else if ("outCancel" in d) editOutreach(null);
      else if (d.outDelete) {
        const o = state.outreach.find((x) => x.id === d.outDelete);
        if (!(await confirmBox(`Delete ${o.name} from this outreach log?`))) return;
        await run(() => backend.deleteOutreach(o.id), t.closest("form") || outBox);
        state.outreach = state.outreach.filter((x) => x.id !== o.id);
        editOutreach(null);
      } else if (d.outMove) {
        const [id, dir] = d.outMove.split(":");
        const groupId = state.outreach.find((x) => x.id === id).group_id;
        moveInList(outreachOf(a.id, groupId), id, Number(dir), (c) => backend.reorderOutreach(c));
      } else if ("outGadd" in d) editOutreach({ type: "newgroup" });
      else if (d.outGrename) editOutreach({ type: "group", id: d.outGrename });
      else if (d.outGmove) {
        const [id, dir] = d.outGmove.split(":");
        moveInList(groupsOf(a.id), id, Number(dir), (c) => backend.reorderOutreachGroups(c));
      } else if (d.outGdelete) {
        const g = state.outreachGroups.find((x) => x.id === d.outGdelete);
        const n = outreachOf(a.id, g.id).length;
        if (!(await confirmBox(n ? `Delete "${g.name}" and its ${n} ${n === 1 ? "entry" : "entries"}?` : `Delete the group "${g.name}"?`))) return;
        await run(() => backend.deleteOutreachGroup(g.id));
        state.outreachGroups = state.outreachGroups.filter((x) => x.id !== g.id);
        state.outreach = state.outreach.filter((x) => x.group_id !== g.id);
        editOutreach(null);
      }
    });
    outBox.addEventListener("keydown", (e) => {
      const t = e.target.closest("[data-out-edit]");
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); }
    });
    outBox.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const ed = state.outreachEdit || {};
      if (f.dataset.outForm === "group") {
        const name = f.name.value.trim();
        if (!name) return;
        const existing = ed.id ? state.outreachGroups.find((x) => x.id === ed.id) : null;
        const saved = await run(() => backend.saveOutreachGroup({ id: existing && existing.id, application_id: a.id, name,
          sort_order: existing ? existing.sort_order : nextOrder(groupsOf(a.id)) }), f);
        if (existing) Object.assign(existing, saved); else state.outreachGroups.push(saved);
        editOutreach(null);
        return;
      }
      if (f.dataset.outForm === "history") {
        const o = state.outreach.find((x) => x.id === ed.id);
        const entry = { contact_id: o.contact_id, application_id: a.id, kind: f.kind.value, happened_on: f.happened_on.value, method: f.method.value, note: f.note.value.trim() };
        state.interactions.push(await run(() => backend.addInteraction(entry), f));
        state.outreachLogged = o.id;
        editOutreach(null);
        paintCorr(); // the same entry now shows under Correspondence and in the Timeline
        return;
      }
      const existing = ed.id ? state.outreach.find((x) => x.id === ed.id) : null;
      const groupId = f.group_id.value;
      const row = { application_id: a.id, group_id: groupId, name: f.name.value.trim(), title_company: f.title_company.value.trim(),
        update_text: f.update_text.value.trim() };
      if (!row.name) return;
      if (existing) row.id = existing.id;
      const linked = f.contact_id.value || (contactByName(row.name) || {}).id || null; // picked from the suggestions, or typed exactly
      if (existing) row.contact_id = linked; else if (linked) row.contact_id = linked;
      if (!existing || existing.group_id !== groupId) row.sort_order = nextOrder(outreachOf(a.id, groupId));
      const addToContacts = !linked && !!f.name.dataset.addContact; // chosen from the name dropdown
      const saved = await run(() => backend.saveOutreach(row), f);
      if (existing) Object.assign(existing, saved); else state.outreach.push(saved);
      editOutreach(null);
      if (addToContacts) saveToContacts(saved);
    });
    // Entries typed before names could link to Contacts: link any whose name matches a contact exactly.
    outreachOf(a.id).filter((o) => !(o.contact_id && state.contacts.some((c) => c.id === o.contact_id))).forEach((o) => {
      const c = contactByName(o.name);
      if (!c) return;
      o.contact_id = c.id;
      backend.saveOutreach({ id: o.id, contact_id: c.id }).catch(() => {});
    });
    renderOutreach();
    // Correspondence about this job: emails matched by the Gmail sync, plus everything logged against this application
    // (from Outreach, from a contact's page, or here). Entries with a contact are the same records as the contact's history.
    let synced = [], manual = [], corrEdit = null; // corrEdit: null, or { id } while the form is open (id null = new)
    const mailBox = $("#mail-box", el);
    const corrAll = () => {
      const mine = state.interactions.filter((i) => i.application_id === a.id && (i.kind === "outreach" || i.kind === "reply")).map((i) => {
        const c = state.contacts.find((x) => x.id === i.contact_id);
        return { id: i.id, src: "contact", direction: i.kind === "outreach" ? "out" : "in", method: i.method, happened_on: i.happened_on,
          note: i.note === "Logged from Gmail" ? "" : i.note, contact_id: i.contact_id, counterpart: c ? fullName(c) : "" };
      });
      const emailsOf = (id) => { const c = state.contacts.find((x) => x.id === id); return c ? [c.personal_email, c.work_email].filter(Boolean).map((e) => e.toLowerCase()) : []; };
      // A synced email that is already one of the contact entries above isn't listed twice.
      const dup = (m) => mine.some((r) => r.method === "Email" && r.happened_on === m.happened_on && r.direction === m.direction
        && emailsOf(r.contact_id).includes(String(m.counterpart || "").toLowerCase()));
      return [
        ...synced.filter((m) => !dup(m)).map((m) => ({ ...m, method: "Email", src: "synced" })),
        ...manual.map((m) => ({ ...m, src: "manual" })),
        ...mine,
      ].filter((m) => m.happened_on).sort((x, y) => y.happened_on.localeCompare(x.happened_on));
    };
    const corrForm = (c) => `
      <form class="log-form" data-corr-form>
        <input type="hidden" name="contact_id" value="${esc(c ? c.contact_id || "" : "")}">
        <div class="field"><label>What happened</label><select name="direction">${options([["out", "I reached out"], ["in", "They reached out / replied"]], c ? c.direction : "out")}</select></div>
        <div class="field"><label>Date</label><input name="happened_on" type="date" required value="${esc(c ? c.happened_on : todayISO())}" max="${todayISO()}"></div>
        <div class="field wide"><label>How</label><select name="method">${options(METHODS, c ? c.method : "Email")}</select></div>
        <div class="field wide"><label>Name <span class="muted small">(start typing to find someone in your Contacts)</span></label><input name="counterpart" value="${esc(c ? c.counterpart : "")}"></div>
        <div class="field wide"><label>Note (optional)</label><input name="note" value="${esc(c ? c.note : "")}" placeholder="e.g. Asked if I'm still interested"></div>
        <div class="btns">${c ? `<button type="button" class="btn ghost danger-text" data-corr-del="${esc(c.id)}">Delete</button><span class="grow"></span>` : ""}
          <button type="button" class="btn ghost" data-corr-cancel>Cancel</button><button class="btn primary" type="submit">Save</button></div>
      </form>`;
    const paintCorr = () => {
      const all = corrAll();
      mailEvents = all.map((m) => {
        const out = m.direction === "out";
        return { date: m.happened_on, kind: out ? "outreach" : "reply", type: "corr",
          text: m.src === "synced" ? (out ? "Email sent" : "Reply received") : `${out ? "You reached out" : m.src === "contact" ? "They replied" : "They reached out"} · ${m.method}`,
          sub: m.counterpart ? (out ? "to " : "from ") + m.counterpart : "" };
      });
      const tl = $("#tl-box", el);
      if (tl) tl.innerHTML = timelineHtml();
      $("#mail-count", el).textContent = all.length || "";
      const editing = corrEdit && corrEdit.id ? all.find((x) => x.id === corrEdit.id && x.src !== "synced") : null;
      const rows = all.map((m) => {
        if (editing && m.id === editing.id) return `<div class="mail-row corr-row">${corrForm(editing)}</div>`;
        const out = m.direction === "out";
        const linked = m.contact_id && state.contacts.find((c) => c.id === m.contact_id);
        const who = !m.counterpart ? "" : linked ? `<a href="#/contact/${esc(linked.id)}">${esc(m.counterpart)}</a>` : esc(m.counterpart);
        return `<div class="mail-row corr-row"><span class="badge ${out ? "" : "yes"}">${out ? "Sent" : "Received"} · ${esc(m.method)}</span>
          <span class="mail-who">${who}${m.src === "manual" && m.counterpart && !linked ? ` <button type="button" class="linkbtn" data-corr-contact="${esc(m.id)}">Save to Contacts</button>` : ""}</span>
          <span class="muted small">${esc(fmtDate(m.happened_on))}</span>
          ${m.src === "synced" ? "" : `<button type="button" class="icon-btn" data-corr-edit="${esc(m.id)}" aria-label="Edit" title="Edit">${I.pencil(14)}</button>`}
          ${m.note ? `<span class="muted small corr-note">${esc(m.note)}</span>` : ""}</div>`;
      }).join("");
      const adding = corrEdit && !corrEdit.id;
      mailBox.innerHTML = (all.length ? `<div class="mail-list">${rows}</div>`
          : `<span class="muted">Nothing yet. Emails in your Jobs folder from ${a.company ? esc(a.company) : "this company"} show up here automatically.</span>`)
        + (adding ? `<div class="mail-list">${corrForm(null)}</div>`
          : `<div class="doc-actions"><button type="button" class="btn" data-corr-add>${I.plus(15)} Add correspondence</button></div>`);
      $$('[data-corr-form] input[name="counterpart"]', mailBox).forEach((inp) => {
        const f = inp.form;
        if (f.contact_id.value) inp.dataset.contactId = f.contact_id.value;
        attachNamePicker(inp, { onChange: (c) => { f.contact_id.value = c ? c.id : ""; } });
      });
    };
    const corrDraft = (c) => {
      const [first, ...rest] = personName(c.counterpart).split(/\s+/);
      state.contactDraft = { appId: a.id, corrId: c.id, name: personName(c.counterpart), prefill: { first_name: first, last_name: rest.join(" ") }, rest: [],
        entry: { kind: c.direction === "out" ? "outreach" : "reply", method: c.method, happened_on: c.happened_on, note: c.note || "" } };
      location.hash = "#/new";
    };
    mailBox.addEventListener("click", async (e) => {
      const t = e.target.closest("button");
      if (!t || t.closest(".np")) return;
      const d = t.dataset;
      if ("corrAdd" in d) corrEdit = { id: null };
      else if (d.corrEdit) corrEdit = { id: d.corrEdit };
      else if ("corrCancel" in d) corrEdit = null;
      else if (d.corrContact) return corrDraft(manual.find((x) => x.id === d.corrContact));
      else if (d.corrDel) {
        const row = corrAll().find((x) => x.id === d.corrDel);
        if (!(await confirmBox(row && row.src === "contact" ? "Delete this entry? It is removed from the contact's history too." : "Delete this correspondence entry?"))) return;
        if (row && row.src === "contact") {
          await run(() => backend.deleteInteraction(row.id), mailBox);
          state.interactions = state.interactions.filter((x) => x.id !== row.id);
        } else {
          await run(() => backend.deleteCorrespondence(d.corrDel), mailBox);
          manual = manual.filter((x) => x.id !== d.corrDel);
        }
        corrEdit = null;
      } else return;
      paintCorr();
      const first = $("[data-corr-form] input, [data-corr-form] select", mailBox);
      if (corrEdit && first) first.focus();
    });
    mailBox.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const name = f.counterpart.value.trim();
      const happened_on = f.happened_on.value;
      if (!happened_on) return;
      const existing = corrEdit && corrEdit.id ? corrAll().find((x) => x.id === corrEdit.id && x.src !== "synced") : null;
      const linked = f.contact_id.value || (contactByName(name) || {}).id || null;
      const base = { method: f.method.value, happened_on, note: f.note.value.trim() };
      const kind = f.direction.value === "out" ? "outreach" : "reply";
      const addToContacts = !linked && name && f.counterpart.dataset.addContact;
      let manualSaved = null;
      if (linked || (existing && existing.src === "contact")) {
        // With a contact: one entry that is both this job's correspondence and the contact's history.
        const entry = { contact_id: linked || existing.contact_id, application_id: a.id, kind, ...base };
        if (existing && existing.src === "contact") {
          const saved = await run(() => backend.updateInteraction({ id: existing.id, ...entry }), f);
          Object.assign(state.interactions.find((x) => x.id === existing.id), saved);
        } else {
          if (existing) { // was a name-only entry; now it belongs to a contact
            await run(() => backend.deleteCorrespondence(existing.id), f);
            manual = manual.filter((x) => x.id !== existing.id);
          }
          state.interactions.push(await run(() => backend.addInteraction(entry), f));
        }
      } else {
        const row = { application_id: a.id, direction: f.direction.value, counterpart: name, contact_id: null, ...base };
        if (existing) row.id = existing.id;
        manualSaved = await run(() => backend.saveCorrespondence(row), f);
        if (existing) Object.assign(manual.find((x) => x.id === existing.id), manualSaved); else manual.push(manualSaved);
      }
      corrEdit = null;
      paintCorr();
      if (addToContacts && manualSaved) corrDraft({ ...manualSaved, direction: f.direction.value });
    });
    (async () => {
      try { synced = await backend.listApplicationEmails(a.id); } catch (err) { /* table not created yet */ }
      try { manual = await backend.listCorrespondence(a.id); } catch (err) { /* table not created yet */ }
      if (mailBox.isConnected) paintCorr();
    })();
    $$("[data-copy-doc]", el).forEach((b) => b.addEventListener("click", async () => {
      const key = b.dataset.copyDoc;
      const text = key.startsWith("qa:") ? qs[Number(key.slice(3))].a : a[key] || "";
      try { await navigator.clipboard.writeText(text); } catch (e) { /* clipboard blocked */ }
      const label = b.innerHTML;
      b.innerHTML = I.check(16);
      b.title = "Copied";
      setTimeout(() => { b.innerHTML = label; b.title = b.getAttribute("aria-label"); }, 1500);
    }));
  }

  function renderAppForm(el, existing) {
    const a = existing || { status: "to_start", date_applied: null, interview_dates: [], interviews: [] };
    const text = (name, label, type = "text", extra = "") =>
      `<div class="field"><label for="a-${name}">${label}</label><input id="a-${name}" name="${name}" type="${type}" value="${esc(a[name])}"${extra}></div>`;
    el.innerHTML = `
      <div class="panel-head">
        <div class="title"><h2 id="panel-title">${existing ? "Edit application" : "New application"}</h2>${existing ? `<span>${esc(a.position_title)}</span>` : ""}</div>
        ${existing ? `<a class="icon-btn" href="#/application/${esc(a.id)}" aria-label="Cancel editing">${I.close()}</a>` : closeBtn}
      </div>
      <form class="panel-body" id="app-form" autocomplete="off" novalidate>
        <section class="section"><h3>Job</h3>
          ${text("position_title", "Position title *", "text", " required autofocus")}
          <div class="cols-2">${text("company", "Company")}${text("location", "Location")}</div>
          ${text("job_url", "Job posting link", "url", ' placeholder="https://…"')}
          <p class="error" id="title-err" hidden>Position title is required.</p>
        </section>
        <section class="section"><h3>Status</h3>
          <div class="cols-2">
            <div class="field"><span class="label" id="a-status-label">Status</span>
              <input type="hidden" id="a-status" name="status" value="${esc(a.status || "to_start")}">
              <div class="status-btns" role="group" aria-labelledby="a-status-label">
                ${[["to_start", "To Start"], ["in_progress", "In progress"], ["completed", "Applied"]].map(([v, l]) =>
                  `<button type="button" class="btn${(a.status || "to_start") === v ? " primary" : ""}" data-form-status="${v}" aria-pressed="${(a.status || "to_start") === v}">${l}</button>`).join("")}
              </div></div>
            ${text("date_applied", "Date applied", "date")}
          </div>
          <div class="cols-2" id="applied-fields"${a.status === "completed" ? "" : " hidden"}>
            ${text("rejection_date", "Rejection date", "date")}
          </div>
          <div class="field"><label>Interviews</label>
            <div id="iv-list"></div>
            <div><button type="button" class="btn" id="add-iv">${I.plus(15)} Add interview</button></div>
            <div id="iv-mails"></div></div>
        </section>
        <section class="section"><h3>Notes</h3>
          <div class="field"><label for="a-notes" class="sr-only">Notes</label><textarea id="a-notes" name="notes">${esc(a.notes)}</textarea></div>
        </section>
        <section class="section"><h3>Resume</h3>
          <fieldset class="field choice-field"><legend>Which resume did you send?</legend>
            <div class="choice grid-2">
              ${RESUME_CHOICES.map(([v, l]) => `<label><input type="radio" name="resume_kind" value="${v}"${resumeChoice(a) === v ? " checked" : ""}> ${l}</label>`).join("")}
            </div></fieldset>
          <div id="tailored-box"${a.resume_tailored ? "" : " hidden"}>
            <div class="field"><label for="a-resume_file">Tailored resume file (PDF or Word)</label>
              <div class="file-row" id="current-file"${a.resume_file_path ? "" : " hidden"}>${I.download(15)}<span class="file-name">${esc(a.resume_file_name || "")}</span>
                <button type="button" class="btn ghost" id="remove-file">Remove</button></div>
              <input id="a-resume_file" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">
              <span class="muted small" id="file-hint">${a.resume_file_path ? "Choose a new file to replace it." : ""}</span></div>
          </div>
        </section>
        <section class="section"><h3>Cover letter</h3>
          <div class="field"><label for="a-cover_letter" class="sr-only">Cover letter</label>
            <textarea id="a-cover_letter" name="cover_letter" class="autogrow" rows="6" placeholder="Paste the cover letter you used">${esc(a.cover_letter)}</textarea></div>
        </section>
        <section class="section"><h3>Questions</h3>
          <div id="qa-list"></div>
          <button type="button" class="btn" id="add-qa">${I.plus(15)} Add question</button>
        </section>
      </form>
      <div class="panel-foot">
        <button class="btn primary lg grow" type="submit" form="app-form">${existing ? "Save changes" : "Save application"}</button>
        ${existing ? `<button class="btn lg danger" type="button" id="delete-app">${I.trash()} Delete</button>` : `<button class="btn lg" type="button" data-close>Cancel</button>`}
      </div>`;

    const form = $("#app-form", el);
    // Long text boxes grow to fit everything pasted into them.
    const autogrow = (ta) => {
      const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
      ta.addEventListener("input", fit);
      requestAnimationFrame(fit);
    };
    $$("textarea.autogrow", el).forEach(autogrow);

    // Date applied and rejection date only apply once the job is completed (applied).
    // Entering a date applied marks the application Applied; clearing it takes it back to To Start.
    const statusInput = $("#a-status", el);
    const setStatus = (v) => {
      statusInput.value = v;
      $$("[data-form-status]", el).forEach((b) => {
        const on = b.dataset.formStatus === v;
        b.classList.toggle("primary", on);
        b.setAttribute("aria-pressed", String(on));
      });
      const done = v === "completed";
      $("#applied-fields", el).hidden = !done;
      return done;
    };
    $$("[data-form-status]", el).forEach((b) => b.addEventListener("click", () => {
      const done = setStatus(b.dataset.formStatus);
      if (done && !form.date_applied.value) form.date_applied.value = todayISO();
      if (!done) form.date_applied.value = "";
    }));
    form.date_applied.addEventListener("input", () => {
      if (form.date_applied.value) setStatus("completed");
      else if (statusInput.value === "completed") setStatus("to_start");
    });

    // Resume: general vs tailored, with an optional uploaded file.
    let removeFile = false;
    $$('input[name="resume_kind"]', el).forEach((r) => r.addEventListener("change", () => {
      $("#tailored-box", el).hidden = form.resume_kind.value !== "tailored";
    }));
    $("#remove-file", el).addEventListener("click", () => {
      removeFile = true;
      $("#current-file", el).hidden = true;
      $("#file-hint", el).textContent = "The file will be removed when you save.";
    });

    // Interviews: a date per round, added or removed here.
    const addIv = (d = "", people = []) => {
      const row = makeIvRow({ date: d, people });
      $("#iv-list", el).appendChild(row);
      if (!d) $(".iv-date", row).focus();
    };
    interviewsOf(a).forEach((iv) => addIv(iv.date, iv.people));
    $("#add-iv", el).addEventListener("click", () => addIv());
    // Emails the Gmail sync matched to this application: pick one to add its date as an interview
    // (the interview itself is usually later, so the date can be changed afterwards).
    if (existing) (async () => {
      let mails = [];
      try { mails = await backend.listApplicationEmails(a.id); } catch (e) { /* table not created yet */ }
      const box = $("#iv-mails", el);
      if (!box || !mails.length) return;
      const have = () => new Set($$(".iv-date", el).map((i) => i.value));
      box.innerHTML = `<p class="muted small iv-mails-head">From your emails. Add the date of an interview, then adjust it if the interview is on a different day.</p>
        <div class="mail-list">${mails.slice(0, 10).map((m) => `
          <div class="mail-row"><span class="badge ${m.direction === "out" ? "" : "yes"}">${m.direction === "out" ? "Sent" : "Received"}</span>
            <span class="mail-who">${esc(m.counterpart || "")}</span><span class="muted small">${esc(fmtDate(m.happened_on))}</span>
            <button type="button" class="btn sm" data-mail-iv="${esc(m.happened_on)}">${I.plus(13)} Add as interview</button></div>`).join("")}</div>`;
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-mail-iv]");
        if (!b) return;
        if (!have().has(b.dataset.mailIv)) addIv(b.dataset.mailIv);
        b.disabled = true;
        b.textContent = "Added";
      });
    })();

    // Questions: any number of question/answer pairs.
    let qaSeq = 0;
    const addQa = (x = { q: "", a: "" }, focus = false) => {
      const n = ++qaSeq;
      const row = document.createElement("div");
      row.className = "qa-edit";
      row.innerHTML = `
        <div class="field"><label for="qa-q-${n}">Question</label>
          <input id="qa-q-${n}" class="qa-q" type="text" value="${esc(x.q)}" placeholder="e.g. Why do you want to work here?"></div>
        <div class="field"><label for="qa-a-${n}">Answer</label>
          <textarea id="qa-a-${n}" class="qa-a autogrow" rows="4">${esc(x.a)}</textarea></div>
        <button type="button" class="btn ghost" data-remove-qa>${I.trash(14)} Remove question</button>`;
      $("#qa-list", el).appendChild(row);
      autogrow($(".qa-a", row));
      $("[data-remove-qa]", row).addEventListener("click", () => row.remove());
      if (focus) $(".qa-q", row).focus();
    };
    questionsOf(a).forEach((x) => addQa(x));
    $("#add-qa", el).addEventListener("click", () => addQa(undefined, true));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.position_title.value.trim()) {
        $("#title-err", el).hidden = false;
        form.position_title.focus();
        return;
      }
      const fd = new FormData(form);
      const data = { id: existing ? existing.id : undefined };
      const ivRows = cleanIvs($$(".iv-row", el).map(readIvRow));
      const ivAdd = ivNewPeople(ivRows); // new names to add to Contacts after saving
      data.interviews = ivRows.map(ivStore);
      data.interview_dates = data.interviews.map((x) => x.date);
      for (const [k, v] of fd.entries()) data[k] = typeof v === "string" ? v.trim() : v;
      data.resume_tailored = data.resume_kind === "tailored";
      data.resume_track = !data.resume_kind || data.resume_tailored ? null : data.resume_kind;
      delete data.resume_kind;
      if (data.date_applied) data.status = "completed";
      const done = data.status === "completed";
      data.date_applied = done ? data.date_applied || todayISO() : null;
      data.rejection_date = done ? data.rejection_date || null : null;
      if (data.job_url) data.job_url = safeUrl(data.job_url) || data.job_url;
      data.questions = $$(".qa-edit", el)
        .map((row) => ({ q: $(".qa-q", row).value.trim(), a: $(".qa-a", row).value.trim() }))
        .filter((x) => x.q || x.a);
      data.application_answers = null; // now kept as question/answer pairs
      const file = data.resume_tailored ? $("#a-resume_file", el).files[0] : null;
      const oldPath = existing && existing.resume_file_path;
      if (!data.resume_tailored) removeFile = true; // an uploaded file only belongs with a tailored resume
      const saved = await run(async () => {
        let row = await backend.saveApplication(data);
        if (file || (removeFile && oldPath)) {
          const path = file ? await backend.uploadFile(row.id, file) : null;
          row = await backend.saveApplication({ ...row, resume_file_path: path, resume_file_name: file ? file.name : null });
          if (oldPath) await backend.removeFile(oldPath).catch(() => {});
        }
        return row;
      }, el);
      if (existing) Object.assign(existing, saved);
      else state.applications.push(saved);
      try { await syncInterviewHistory(saved); } catch (err) { /* needs migration 018 */ }
      state.flash = existing ? "Saved." : "Application saved.";
      if (ivAdd.length) return ivDraft(saved, ivAdd);
      location.hash = "#/application/" + saved.id;
    });
    if (existing) {
      $("#delete-app", el).addEventListener("click", async () => {
        if (!(await confirmBox(`Delete the ${existing.position_title} application? This can't be undone.`))) return;
        await run(() => backend.deleteApplication(existing.id), el);
        state.applications = state.applications.filter((x) => x.id !== existing.id);
        state.outreach = state.outreach.filter((o) => o.application_id !== existing.id);
        state.outreachGroups = state.outreachGroups.filter((g) => g.application_id !== existing.id);
        state.flash = "Application deleted.";
        location.hash = baseHash();
      });
    }
  }

  // ---------- Documents, Profile, Resources, Career Vision ----------

  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
  const pageHead = (title, intro) =>
    `<div class="page-head"><div><h1>${title}</h1>${intro ? `<p class="muted" style="margin:6px 0 0">${intro}</p>` : ""}</div></div>`;
  const uploadBtn = `<button class="btn primary" type="button" data-upload>${I.upload(15)} Upload</button>`;
  const addBtn = (label = "Add") => `<button class="btn primary" type="button" data-add>${I.plus(15)} ${label}</button>`;
  const block = (id, title, desc, action) => `
    <section class="block" id="${id}">
      <div class="card option-card"><div><h2>${title}</h2><p>${desc}</p></div>${action}</div>
      <div class="block-body"></div>
    </section>`;

  // Icon button that copies text, then flashes a check mark.
  function wireCopy(btn, getText) {
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(getText()); } catch (e) { /* clipboard blocked */ }
      const was = btn.innerHTML;
      btn.innerHTML = I.check(16);
      setTimeout(() => (btn.innerHTML = was), 1500);
    });
  }

  const isMarkdown = (name) => /\.(md|markdown)$/i.test(name);

  // Full-screen reader for a stored markdown file. The file itself stays as .md; this only renders it.
  async function openMarkdown(path, name) {
    let text;
    try {
      const res = await fetch(await backend.fileUrl(path));
      if (!res.ok) throw new Error("HTTP " + res.status);
      text = await res.text();
    } catch (err) {
      alert("Couldn't open the file: " + err.message);
      return;
    }
    showMarkdown(text, name);
  }

  // The full-screen reader for markdown text.
  function showMarkdown(text, name) {
    const html = mdHtml(text);
    const el = document.createElement("div");
    el.className = "reader";
    el.innerHTML = `
      <div class="reader-bar">
        <span class="reader-name">${esc(name.replace(/\.(md|markdown)$/i, "").replace(/_/g, " "))}</span>
        <button class="btn" type="button" data-md-copy>${I.copy(15)} Copy markdown</button>
        <button class="btn" type="button" data-md-dl>${I.download(15)} Download .md</button>
        <button class="icon-btn" type="button" data-md-close aria-label="Close">${I.close()}</button>
      </div>
      <article class="reader-body markdown">${html}</article>`;
    const close = () => { el.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    $("[data-md-close]", el).addEventListener("click", close);
    $("[data-md-copy]", el).addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(text); } catch (err) { /* clipboard blocked */ }
      e.currentTarget.textContent = "Copied ✓";
    });
    $("[data-md-dl]", el).addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    document.body.append(el);
  }

  // A grid of uploaded files kept in private storage (appId/folder). The block's [data-upload] button adds files.
  function mountFiles(sectionEl, appId, folder, emptyText, accept) {
    const body = $(".block-body", sectionEl);
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.hidden = true;
    input.accept = accept || ".pdf,.doc,.docx,application/pdf";
    sectionEl.append(input);
    const kind = (n) => (isMarkdown(n) ? "MD" : (n.match(/\.([a-z0-9]+)$/i) || [, "file"])[1].toUpperCase());
    const title = (n) => n.replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " ").replace(/\s+[0-9a-f]{32}$/i, "");
    const load = async () => {
      let files = [];
      try { files = await backend.listFiles(appId, folder); } catch (e) { /* none yet */ }
      if (!body.isConnected) return;
      body.innerHTML = files.length ? `<div class="file-grid">${files.map((f, i) => `
        <div class="card file-card">
          <a class="file-main" href="#" data-open="${i}">
            <span class="file-icon ${kind(f.name) === "PDF" ? "pdf" : ""}">${I.doc()}<em>${esc(kind(f.name))}</em></span>
            <span class="file-title">${esc(title(f.name))}</span>
            <span class="file-meta">${f.updated ? `Added ${esc(fmtDate(f.updated.slice(0, 10)))}` : "Click to open"}</span>
          </a>
          <button class="icon-btn file-rm" data-rm="${i}" aria-label="Remove ${esc(f.name)}">${I.trash()}</button>
        </div>`).join("")}</div>` : `<div class="card empty"><p>${emptyText}</p></div>`;
      $$("[data-open]", body).forEach((a) => a.addEventListener("click", async (e) => {
        e.preventDefault();
        const file = files[Number(a.dataset.open)];
        if (isMarkdown(file.name)) return openMarkdown(file.path, file.name);
        const win = window.open("", "_blank");
        try {
          const url = await backend.fileUrl(file.path);
          if (win) win.location = url; else location.href = url;
        } catch (err) {
          if (win) win.close();
          alert("Couldn't open the file: " + err.message);
        }
      }));
      $$("[data-rm]", body).forEach((b) => b.addEventListener("click", async () => {
        const f = files[Number(b.dataset.rm)];
        if (!(await confirmBox(`Remove "${f.name}"?`, "Remove"))) return;
        try { await run(() => backend.removeFile(f.path)); } catch (e) { /* shown */ }
        load();
      }));
    };
    $("[data-upload]", sectionEl).addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const chosen = [...input.files];
      if (!chosen.length) return;
      body.innerHTML = `<span class="muted">Uploading…</span>`;
      try { await run(async () => { for (const f of chosen) await backend.uploadFile(appId, f, folder); }); } catch (e) { /* shown */ }
      input.value = "";
      load();
    });
    load();
  }

  // A list of small records (skills, references, ...) with add / edit / delete, stored via backend.items.
  // cfg: { fields: [{ name, label, type, required, options, placeholder, wide }], render(data), empty, sort?, copy?(data) }
  function mountItems(sectionEl, section, cfg) {
    const body = $(".block-body", sectionEl);
    let items = [];
    let editing = null; // null, "new", or an item id
    let loaded = false;
    const fieldHtml = (f, v) => {
      const id = `f-${section}-${f.name}`;
      const val = v == null ? "" : v;
      const attrs = `id="${id}" name="${f.name}"${f.required ? " required" : ""}`;
      const control = f.type === "textarea" ? `<textarea ${attrs} rows="4" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>`
        : f.type === "select" ? `<select ${attrs}>${options(f.options, val || f.options[0])}</select>`
        : `<input ${attrs} type="${f.type || "text"}" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}">`;
      return `<div class="field"><label for="${id}">${f.label}</label>${control}</div>`;
    };
    const draw = () => {
      const list = cfg.sort ? [...items].sort((a, b) => cfg.sort(a.data, b.data)) : items;
      const cur = editing && editing !== "new" ? items.find((x) => x.id === editing) : null;
      const form = editing ? `
        <form class="card item-form">
          ${cfg.fields.map((f) => fieldHtml(f, cur ? cur.data[f.name] : "")).join("")}
          <div class="form-btns"><button type="button" class="btn ghost" data-cancel>Cancel</button><button class="btn primary" type="submit">Save</button></div>
        </form>` : "";
      const card = (it) => `
        <div class="card item-card">
          <div class="item-main">${cfg.render(it.data)}</div>
          <div class="item-actions">
            ${cfg.copy ? `<button class="icon-btn" data-copy="${it.id}" aria-label="Copy" title="Copy">${I.copy()}</button>` : ""}
            ${cfg.noEdit ? "" : `<button class="icon-btn" data-edit="${it.id}" aria-label="Edit" title="Edit">${I.pencil()}</button>`}
            <button class="icon-btn" data-del="${it.id}" aria-label="Delete" title="Delete">${I.trash()}</button>
          </div>
        </div>`;
      const grid = (rows) => `<div class="item-grid${cfg.compact ? " compact" : ""}${cfg.wide ? " wide" : ""}${cfg.gridClass ? " " + cfg.gridClass : ""}">${rows.map(card).join("")}</div>`;
      let listHtml;
      if (cfg.groupBy) {
        const groups = new Map();
        list.forEach((it) => { const g = cfg.groupBy(it.data); groups.set(g, [...(groups.get(g) || []), it]); });
        listHtml = [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([g, rows]) => `<h3 class="group-title">${esc(g)} <span class="muted small">${rows.length}</span></h3>${grid(rows)}`).join("");
      } else listHtml = cfg.layout ? cfg.layout(list, card) : grid(list);
      body.innerHTML = form + (cfg.summary && items.length ? cfg.summary(items.map((x) => x.data)) : "") + (list.length ? listHtml : editing ? "" : `<div class="card empty"><p>${cfg.empty}</p></div>`);
      const formEl = $("form", body);
      if (formEl) {
        $("[data-cancel]", formEl).addEventListener("click", () => { editing = null; draw(); });
        formEl.addEventListener("submit", async (e) => {
          e.preventDefault();
          const data = {};
          cfg.fields.forEach((f) => { data[f.name] = String(formEl.elements[f.name].value).trim(); });
          try {
            const saved = await run(() => backend.saveItem(section, data, cur ? cur.id : undefined), formEl);
            if (cur) Object.assign(cur, saved); else items.push(saved);
            editing = null;
            draw();
          } catch (err) { /* shown */ }
        });
        const first = formEl.elements[0];
        if (first && editing) first.focus();
      }
      if (cfg.onDraw) cfg.onDraw(items.map((x) => x.data), items);
      $$("[data-edit]", body).forEach((b) => b.addEventListener("click", () => { editing = b.dataset.edit; draw(); }));
      $$("[data-del]", body).forEach((b) => b.addEventListener("click", async () => {
        if (!(await confirmBox("Delete this?"))) return;
        try { await run(() => backend.deleteItem(b.dataset.del)); } catch (err) { return; }
        items = items.filter((x) => x.id !== b.dataset.del);
        draw();
      }));
      $$("[data-copy]", body).forEach((b) => wireCopy(b, () => cfg.copy(items.find((x) => x.id === b.dataset.copy).data)));
    };
    $("[data-add]", sectionEl).addEventListener("click", () => { editing = "new"; draw(); });
    (async () => {
      try { items = await backend.listItems(section); } catch (err) {
        body.innerHTML = `<div class="card empty"><p>Couldn't load this section: ${esc(err.message)}. If it says the table is missing, run supabase/migrations/009_items.sql in Supabase.</p></div>`;
        return;
      }
      loaded = true;
      if (body.isConnected) draw();
    })();
    return () => { if (loaded && body.isConnected) draw(); };
  }

  // One long piece of text that saves itself when you click away.
  function mountNote(sectionEl, section, placeholder) {
    const body = $(".block-body", sectionEl);
    body.innerHTML = `<span class="muted">Loading…</span>`;
    (async () => {
      let item = null;
      try { item = (await backend.listItems(section))[0] || null; } catch (err) {
        body.innerHTML = `<div class="card empty"><p>Couldn't load this section: ${esc(err.message)}. If it says the table is missing, run supabase/migrations/009_items.sql in Supabase.</p></div>`;
        return;
      }
      if (!body.isConnected) return;
      body.innerHTML = `<div class="field"><label for="note-${section}" class="sr-only">Text</label>
        <textarea id="note-${section}" class="autogrow note-box" rows="10" placeholder="${esc(placeholder)}">${esc(item ? item.data.text : "")}</textarea></div>
        <span class="muted small" id="note-status-${section}">Saves when you click away.</span>`;
      const ta = $("textarea", body);
      const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
      ta.addEventListener("input", fit);
      fit();
      let last = ta.value;
      ta.addEventListener("blur", async () => {
        if (ta.value === last) return;
        const status = $(`#note-status-${section}`, body);
        status.textContent = "Saving…";
        try {
          item = await backend.saveItem(section, { text: ta.value }, item ? item.id : undefined);
          last = ta.value;
          status.textContent = "Saved ✓";
        } catch (err) { status.textContent = "Couldn't save: " + err.message; }
      });
    })();
  }

  // Profile is a hub of cards; each card opens its own page (#/profile/resume, /skills, /references, /certificates).
  function renderProfilePage(page) {
    const sub = state.route.sub;
    if (sub === "resume") return renderResumePage(page);
    if (sub === "skills") return renderSkillsPage(page);
    if (sub === "references") return renderReferencesPage(page);
    if (sub === "certificates") return renderCertificatesPage(page);
    const cards = [
      ["resume", I.doc(22), "Resume", "Every version of your resume, plus the content behind it: summary, work history and projects."],
      ["skills", I.target(22), "Skills", "What you can do, grouped by area."],
      ["references", I.user(22), "References", "People who've agreed to vouch for you, and their recommendation letters."],
      ["certificates", I.check(22), "Certificates", "Courses and credentials you've earned, with the files."],
    ];
    page.innerHTML = pageHead("Profile", "Details about you that you reuse in applications and outreach.")
      + `<div class="hub-grid">${cards.map(([key, icon, title, desc]) => `
        <a class="card hub-card" href="#/profile/${key}">
          <span class="hub-icon">${icon}</span>
          <span class="hub-title">${title}</span>
          <span class="hub-desc">${desc}</span>
          <span class="hub-count" id="hub-${key}"></span>
        </a>`).join("")}</div>`;
    const count = (id, text) => { const el = $("#hub-" + id, page); if (el) el.textContent = text; };
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    backend.listFiles("documents", "resumes").then((r) => count("resume", plural(r.length, "version", "versions"))).catch(() => {});
    backend.listItems("skill").then((r) => count("skills", plural(r.length, "skill", "skills"))).catch(() => {});
    backend.listItems("reference").then((r) => count("references", plural(r.length, "reference", "references"))).catch(() => {});
    backend.listItems("certificate").then((r) => count("certificates", plural(r.length, "certificate", "certificates"))).catch(() => {});
  }

  const subHead = (title, intro) =>
    `<a class="back-link" href="#/profile">← Profile</a>${pageHead(title, intro)}`;

  function renderResumePage(page) {
    page.innerHTML = subHead("Resume", "Your resume versions and the content you draw from when tailoring them.")
      + block("rs-versions", "Resume versions", "Keep every version. Name the file so you can tell them apart, like Product_Resume_v3.pdf.", uploadBtn)
      + block("rs-summary", "Professional summary", "Your LinkedIn-style summary.", "")
      + block("rs-jobs", "Work history", "Every role with all your bullet points. Pull from these when tailoring a resume.", addBtn("Add role"))
      + block("rs-projects", "Projects", "Side projects and concepts worth listing.", addBtn("Add project"));
    mountFiles($("#rs-versions", page), "documents", "resumes", "No resume files yet. Upload a PDF or Word file.");
    mountNote($("#rs-summary", page), "resume_summary", "Who you are, what you do, what you're looking for...");
    mountItems($("#rs-jobs", page), "job", {
      empty: "No roles yet.",
      wide: true,
      fields: [
        { name: "title", label: "Job title", required: true },
        { name: "company", label: "Company", required: true },
        { name: "location", label: "Location" },
        { name: "dates", label: "Dates", placeholder: "e.g. June 2025 – Present" },
        { name: "bullets", label: "Bullet points (one per line)", type: "textarea" },
      ],
      render: (d) => `<b>${esc(d.title)}</b>
        <span class="item-sub">${esc([d.company, d.location, d.dates].filter(Boolean).join(" · "))}</span>
        ${d.bullets ? `<ul class="bullets">${d.bullets.split("\n").filter((l) => l.trim()).map((l) => `<li>${esc(l.replace(/^[-•]\s*/, ""))}</li>`).join("")}</ul>` : ""}`,
      copy: (d) => d.bullets || "",
    });
    mountItems($("#rs-projects", page), "project", {
      empty: "No projects yet.",
      fields: [
        { name: "name", label: "Project", required: true },
        { name: "description", label: "Description", type: "textarea" },
        { name: "summary", label: "One-line version", placeholder: "For tight resume space" },
      ],
      render: (d) => `<b>${esc(d.name)}</b>
        ${d.description ? `<span class="item-text">${esc(d.description)}</span>` : ""}
        ${d.summary ? `<span class="item-sub">${esc(d.summary)}</span>` : ""}`,
    });
  }

  function renderSkillsPage(page) {
    page.innerHTML = subHead("Skills", "What you can do, and how strong you are at it.")
      + block("pf-skills", "All skills", "Grouped by category.", addBtn("Add skill"));
    mountItems($("#pf-skills", page), "skill", {
      empty: "No skills yet.",
      compact: true,
      groupBy: (d) => d.category || "Other",
      sort: (a, b) => a.name.localeCompare(b.name),
      fields: [
        { name: "name", label: "Skill", required: true, placeholder: "e.g. SQL" },
        { name: "category", label: "Category", placeholder: "e.g. Data & Analytics" },
        { name: "level", label: "Level (optional)", type: "select", options: [["", "Not set"], "Beginner", "Intermediate", "Advanced", "Expert"] },
      ],
      render: (d) => `<b>${esc(d.name)}</b>${d.level ? `<span class="item-sub">${esc(d.level)}</span>` : ""}`,
    });
  }

  function renderReferencesPage(page) {
    page.innerHTML = subHead("References", "People who've agreed to vouch for you.")
      + block("pf-refs", "References", "Check with someone before listing them for a new application.", addBtn("Add reference"))
      + block("pf-letters", "Recommendation letters", "Letters from managers, professors and mentors.", uploadBtn);
    mountFiles($("#pf-letters", page), "documents", "letters", "No letters yet. Upload a PDF or Word file.");
    mountItems($("#pf-refs", page), "reference", {
      empty: "No references yet.",
      sort: (a, b) => a.name.localeCompare(b.name),
      fields: [
        { name: "name", label: "Name", required: true },
        { name: "relationship", label: "Relationship", placeholder: "e.g. Former manager" },
        { name: "title", label: "Job title" },
        { name: "company", label: "Company" },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Phone", type: "tel" },
        { name: "notes", label: "Notes", type: "textarea", placeholder: "What they can speak to, best way to reach them" },
      ],
      render: (d) => `<b>${esc(d.name)}</b>
        ${d.title ? `<span class="item-sub">${esc(d.title)}</span>` : ""}
        ${d.relationship || d.company ? `<span class="item-sub">${esc([d.relationship, d.company].filter(Boolean).join(" · "))}</span>` : ""}
        ${d.email ? `<a href="mailto:${esc(d.email)}" class="item-sub">${esc(d.email)}</a>` : ""}
        ${d.phone ? `<span class="item-sub">${esc(d.phone)}</span>` : ""}
        ${d.notes ? `<span class="item-text">${esc(d.notes)}</span>` : ""}`,
    });
  }

  function renderCertificatesPage(page) {
    page.innerHTML = subHead("Certificates", "Courses and credentials you've earned.")
      + block("pf-certs", "Certificates", "Name, who issued it and when, so you can list them on applications.", addBtn("Add certificate"))
      + block("pf-cert-files", "Certificate files", "PDFs or images of the certificates themselves.", uploadBtn);
    mountFiles($("#pf-cert-files", page), "documents", "certificates", "No certificate files yet. Upload a PDF or image.", ".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg");
    mountItems($("#pf-certs", page), "certificate", {
      empty: "No certificates yet.",
      sort: (a, b) => (b.date || "").localeCompare(a.date || ""),
      fields: [
        { name: "name", label: "Certificate", required: true, placeholder: "e.g. Google Project Management" },
        { name: "issuer", label: "Issued by", placeholder: "e.g. Coursera" },
        { name: "date", label: "Date earned", type: "date" },
        { name: "expires", label: "Expires (optional)", type: "date" },
        { name: "url", label: "Credential link (optional)", type: "url", placeholder: "https://…" },
      ],
      render: (d) => `<b>${esc(d.name)}</b>
        ${d.issuer ? `<span class="item-sub">${esc(d.issuer)}</span>` : ""}
        ${d.date || d.expires ? `<span class="item-sub">${esc([d.date && "Earned " + fmtDate(d.date), d.expires && "Expires " + fmtDate(d.expires)].filter(Boolean).join(" · "))}</span>` : ""}
        ${safeUrl(d.url) ? `<a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener" class="item-sub">View credential ↗</a>` : ""}`,
    });
  }

  function renderResourcesPage(page) {
    page.innerHTML = pageHead("Resources", "Tools you use during your search.")
      + block("rs-boards", "Job boards", "Sites you check for openings.", addBtn("Add job board"))
      + block("rs-linkedin", "LinkedIn Jobs: search strings", "Paste one into the LinkedIn Jobs search bar. Then set Location (New York, New Jersey, Los Angeles, Remote), Experience Level (Entry, Associate) and Date Posted (past week or month).", addBtn("Add search"))
      + block("rs-templates", "Networking templates", "Messages you reuse. Copy one, then tweak it.", addBtn("Add template"))
      + block("rs-prep", "Interview prep", "Question banks, casebooks and guides. Markdown (.md) files open in a reader.", uploadBtn);
    mountItems($("#rs-boards", page), "jobboard", {
      empty: "No job boards yet.",
      sort: (a, b) => a.title.localeCompare(b.title),
      fields: [
        { name: "title", label: "Name", required: true, placeholder: "e.g. LinkedIn Jobs" },
        { name: "url", label: "Link", type: "url", required: true, placeholder: "https://" },
        { name: "note", label: "Note", placeholder: "Optional" },
      ],
      render: (d) => `<a href="${esc(/^https?:\/\//i.test(d.url) ? d.url : "#")}" target="_blank" rel="noopener noreferrer"><b>${esc(d.title)}</b></a>
        <span class="item-sub">${esc(d.note || hostOf(d.url))}</span>`,
    });
    mountItems($("#rs-linkedin", page), "linkedin_search", {
      empty: "No search strings yet.",
      wide: true,
      sort: (a, b) => Number(a.priority || 99) - Number(b.priority || 99),
      fields: [
        { name: "priority", label: "Priority", type: "number", placeholder: "1 = run first" },
        { name: "name", label: "Search name", required: true, placeholder: "e.g. General APM" },
        { name: "query", label: "Boolean string", type: "textarea", required: true },
        { name: "why", label: "Why it's worth running", type: "textarea" },
      ],
      render: (d) => `<b>${d.priority ? `<span class="muted">${esc(d.priority)}.</span> ` : ""}${esc(d.name)}</b>
        <code class="search-string">${esc(d.query)}</code>
        ${d.why ? `<span class="item-sub">${esc(d.why)}</span>` : ""}`,
      copy: (d) => d.query,
    });
    mountItems($("#rs-templates", page), "template", {
      empty: "No templates yet. Save the outreach messages you send most.",
      sort: (a, b) => a.title.localeCompare(b.title),
      fields: [
        { name: "title", label: "Title", required: true, placeholder: "e.g. Cold intro to alum" },
        { name: "link", label: "Link (optional)", type: "url", placeholder: "https://… an article or example worth keeping" },
        { name: "body", label: "Message (optional)", type: "textarea", placeholder: "Hi [Name], ..." },
      ],
      render: (d) => {
        const url = safeUrl(d.link);
        return `<b>${esc(d.title)}</b>${url ? `<span class="item-sub"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(hostOf(url))} ↗</a></span>` : ""}
          ${d.body ? `<span class="item-text">${esc(d.body)}</span>` : ""}`;
      },
      copy: (d) => d.body || d.link || "",
    });
    mountFiles($("#rs-prep", page), "resources", "files", "No interview prep files yet. Upload a PDF or a markdown file.", ".pdf,.doc,.docx,.md,.markdown,application/pdf,text/markdown");
  }

  // Companies you'd like to work for, with the people you know there and any applications you have with them.
  function renderCompaniesPage(page) {
    page.innerHTML = pageHead("Companies of interest", "Places you'd like to work, even if no role is open yet.")
      + block("co-list", "Companies", "Add a company, why it interests you, and where it stands.", addBtn("Add company"));
    const rank = { Researching: 0, Watching: 1, Applied: 2 };
    mountItems($("#co-list", page), "company_interest", {
      empty: "No companies yet. Add the first one you'd love to work for.",
      sort: (a, b) => (rank[a.status] ?? 0) - (rank[b.status] ?? 0) || (a.company || "").localeCompare(b.company || ""),
      fields: [
        { name: "company", label: "Company", required: true, placeholder: "e.g. Acme Corp" },
        { name: "status", label: "Status", type: "select", options: ["Researching", "Watching", "Applied"] },
        { name: "link", label: "Careers page or website", type: "url", placeholder: "https://…" },
        { name: "why", label: "Why it interests you", type: "textarea" },
      ],
      render: (d) => {
        const people = state.contacts.filter((c) => sameCompany(c.company, d.company));
        const apps = state.applications.filter((a) => sameCompany(a.company, d.company));
        const url = safeUrl(d.link);
        return `<b>${esc(d.company)}</b>
          <span class="item-sub"><span class="badge ${d.status === "Applied" ? "yes" : d.status === "Watching" ? "solid" : ""}">${esc(d.status || "Researching")}</span>
            ${url ? ` <a href="${esc(url)}" target="_blank" rel="noopener">${esc(hostOf(url))} ↗</a>` : ""}</span>
          ${d.why ? `<span class="item-text">${esc(d.why)}</span>` : ""}
          <span class="item-sub">${people.length ? `You know ${people.map((c) => `<a href="#/contact/${esc(c.id)}">${esc(fullName(c))}</a>`).join(", ")}` : "No one in your Contacts yet"}</span>
          ${apps.length ? `<span class="item-sub">${apps.map((a) => `<a href="#/application/${esc(a.id)}">${esc(a.position_title)}</a>`).join(", ")}</span>` : ""}`;
      },
    });
  }

  // Career Vision: the jobs you're aiming for, and a path from where you are to the top one.
  // The app has no AI, so each title is placed on a seniority ladder by the words in it ("Associate", "Senior", "Director"...).
  // A level saved on a job wins over the guess.
  const LEVELS = ["Entry level", "Early career", "Mid level", "Senior", "Leadership", "Executive"];
  const LEVEL_WORDS = [ // checked from the top down; the first match wins
    [5, ["chief", "ceo", "cto", "cpo", "coo", "cmo", "cfo", "vp", "svp", "evp", "vice", "president", "founder"]],
    [4, ["director", "head", "gm", "partner"]],
    [3, ["senior", "sr", "staff", "principal", "lead"]],
    [0, ["intern", "internship", "assistant", "associate", "junior", "jr", "coordinator", "trainee", "apprentice", "entry", "fellow"]],
    [1, ["analyst", "specialist", "representative", "rep", "executive"]],
  ];
  function levelOf(d) {
    const picked = LEVELS.indexOf(d.level);
    if (picked >= 0) return picked;
    const words = (d.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ");
    for (const [lvl, keys] of LEVEL_WORDS) if (keys.some((k) => words.includes(k))) return lvl;
    return 2; // Manager, Engineer, Designer... with no other clue
  }

  // The career plan reads top to bottom: where you are now, then the jumps, in a product lane and a marketing/creative lane.
  // Dream positions you paste in are listed inside the matching step, by the words in their title unless you pick a path or stage.
  const STAGES = ["Now", "Next jump", "After that", "Later", "Goal"];
  const LANES = [["Product", "Product"], ["Creative", "Marketing / Creative"], ["Both", "Both"]];
  const laneName = (lane) => (lane === "Both" ? "Product + Marketing / Creative" : lane === "Creative" ? "Marketing / Creative" : lane);
  const laneClass = (lane) => String(lane || "Both").toLowerCase();

  function guessLane(title) {
    const product = /\bproduct\b/i.test(title);
    const creative = /market|creative|campaign|content|social|brand|producer|culture|editorial/i.test(title);
    return product === creative ? "Both" : product ? "Product" : "Creative";
  }
  const dreamLane = (d) => (d.lane && d.lane !== "Auto" ? d.lane : guessLane(d.title || ""));
  const dreamStage = (d) => (STAGES.includes(d.stage) ? d.stage : ["Next jump", "Next jump", "After that", "Later", "Later", "Goal"][levelOf(d)]);

  // A dream position's title, clickable when it has a link.
  const roleTitle = (d) => {
    const url = safeUrl(String(d.links || "").trim().split(/\s+/)[0]);
    return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><b>${esc(d.title)}</b></a>` : `<b>${esc(d.title)}</b>`;
  };

  // One box per path in each stage; every position in it is a bullet to consider in that timeframe.
  // A position that is both a planned step and a dream position is listed once.
  const sameTitle = (a, b) => String(a.title).trim().toLowerCase() === String(b.title).trim().toLowerCase();

  function careerMap(list, dreams) {
    const bullet = (d, attr, id) => `<li><span>${roleTitle(d)}</span><button class="cmap-x" type="button" ${attr}="${esc(id)}" aria-label="Delete ${esc(d.title)}" title="Delete">×</button></li>`;
    return `<div class="cmap-legend"><span class="product">Product</span><span class="creative">Marketing / Creative</span><span class="both">Both</span></div>
    <div class="cmap">${STAGES.map((stage) => {
      const steps = list.filter((it) => it.data.stage === stage);
      const wanted = dreams.filter((d) => dreamStage(d) === stage && !steps.some((it) => sameTitle(it.data, d)));
      if (!steps.length && !wanted.length) return "";
      const when = steps.map((it) => it.data.when).find(Boolean) || "";
      const boxes = ["Product", "Both", "Creative"].map((lane) => {
        const items = steps.filter((it) => (it.data.lane || "Both") === lane).map((it) => {
          const match = dreams.find((d) => sameTitle(d, it.data));
          return bullet({ title: it.data.title, links: match && match.links }, "data-del", it.id);
        }).concat(wanted.filter((d) => dreamLane(d) === lane).map((d) => bullet(d, "data-dream", d.id)));
        return items.length ? `<div class="card cmap-node ${laneClass(lane)}"><span class="cmap-lane">${esc(laneName(lane))}</span><ul>${items.join("")}</ul></div>` : "";
      }).join("");
      return `<div class="cmap-stage">
        <div class="cmap-label"><b>${esc(stage)}</b>${when ? ` <span class="muted small">${esc(when)}</span>` : ""}</div>
        <div class="cmap-row">${boxes}</div>
      </div>`;
    }).join("")}</div>`;
  }

  function renderVisionPage(page) {
    page.innerHTML = pageHead("Career Vision", "Where you are, where you could jump next, and the positions you want.")
      + block("cv-plan", "Career plan", "Read it top to bottom. Green is product, brown is marketing and creative.", addBtn("Add step"))
      + block("cv-dreams", "Dream positions", "Paste any job you like. It shows up on your career plan.", addBtn("Add position"));
    let dreams = [];
    // deleting a dream position from the plan does the same as deleting it from the list below
    $("#cv-plan", page).addEventListener("click", (e) => {
      const x = e.target.closest("[data-dream]");
      if (x) $(`#cv-dreams [data-del="${x.dataset.dream}"]`, page).click();
    });
    const redrawPlan = mountItems($("#cv-plan", page), "career_step", {
      empty: "No steps yet. Start with the job you have now.",
      layout: (list) => careerMap(list, dreams),
      fields: [
        { name: "title", label: "Position", required: true },
        { name: "stage", label: "Stage", type: "select", options: STAGES },
        { name: "lane", label: "Path", type: "select", options: LANES },
        { name: "when", label: "When (optional)", placeholder: "e.g. 1–2 years" },
      ],
    });
    mountItems($("#cv-dreams", page), "dream_position", {
      empty: "No dream positions yet. Paste the next job you like.",
      wide: true,
      gridClass: "plain-list",
      noEdit: true,
      onDraw: (items, rows) => { dreams = rows.map((r) => ({ ...r.data, id: r.id })); redrawPlan(); },
      fields: [
        { name: "title", label: "Job title", required: true },
        { name: "links", label: "Link", placeholder: "https://…" },
        { name: "description", label: "Job posting (paste it here)", type: "textarea" },
        { name: "lane", label: "Path (Auto guesses from the title)", type: "select", options: [["Auto", "Auto"], ...LANES] },
        { name: "stage", label: "Stage (Auto guesses from the title)", type: "select", options: ["Auto", ...STAGES.slice(1)] },
      ],
      render: (d) => `<span>${roleTitle(d)}</span>
        ${d.description ? `<details class="rm-details"><summary>Posting</summary><p>${esc(d.description)}</p></details>` : ""}`,
    });
  }

  function renderExportPage(page) {
    const n = state.contacts.length;
    page.innerHTML = `
      <div class="page-head"><div><h1>Export</h1></div></div>
      <div class="card option-card">
        <div><h2>Contacts spreadsheet</h2><p>One row per contact with every field, plus when you last reached out and when they last replied. Opens in Excel or Google Sheets.</p></div>
        <button class="btn primary" id="ex-contacts"${n ? "" : " disabled"}>${I.download(15)} Download contacts (${n})</button>
      </div>
      <div class="card option-card">
        <div><h2>Full outreach history</h2><p>One row for every outreach and reply you've logged, with the date, method and note.</p></div>
        <button class="btn" id="ex-history"${state.interactions.length ? "" : " disabled"}>${I.download(15)} Download history (${state.interactions.length})</button>
      </div>
      <div class="card option-card">
        <div><h2>Applications spreadsheet</h2><p>One row per application: position, company, location, link, stage, dates applied / interviewed / rejected, resume track, notes.</p></div>
        <button class="btn" id="ex-apps"${state.applications.length ? "" : " disabled"}>${I.download(15)} Download applications (${state.applications.length})</button>
      </div>
      <p class="muted">To export only some, filter the Contacts or Applications list and use its Export CSV button.</p>`;
    $("#ex-contacts").addEventListener("click", () => exportContacts(everyone()));
    $("#ex-history").addEventListener("click", () => exportHistory(everyone()));
    $("#ex-apps").addEventListener("click", () => exportApplications(state.applications.map((a) => ({ a, st: stageOf(a) }))));
  }

  function renderSettingsPage(page) {
    page.innerHTML = `
      ${takeFlash()}
      <div class="page-head"><div><h1>Settings</h1></div></div>
      <form class="card settings-card" id="settings-form">
        <div class="field"><label for="display-name">Your name (shown in "Welcome back")</label>
          <input id="display-name" name="display_name" required maxlength="60" value="${esc(state.displayName)}"></div>
        <div class="field"><span class="label">Signed in as</span><span>${esc(state.user.email)}</span></div>
        <div class="actions"><button class="btn primary" type="submit">Save</button></div>
      </form>
      <div class="card settings-card" id="sync-card" style="max-width:760px"><span class="muted">Loading Gmail sync…</span></div>`;
    const form = $("#settings-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.display_name.value.trim();
      await run(() => backend.setDisplayName(name), form);
      state.displayName = name;
      state.flash = "Saved.";
      renderPage();
    });
    renderSyncCard();
  }

  // ---------- Gmail sync ----------

  function timeAgo(iso) {
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
    return fmtDate(isoOf(new Date(iso)));
  }

  function fmtDateTime(iso) {
    return new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function newToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function renderSyncCard(setup) {
    const box = $("#sync-card");
    if (!box) return;
    const intro = `<h2 style="margin:0;font-size:16px;font-weight:600">Gmail sync</h2>
      <p class="muted" style="margin:0">Every hour, emails you send to people in your contacts are logged as "You reached out · Email", and their emails to you as "They replied · Email". Read-only access; nothing is sent or changed in Gmail.</p>
      <p class="muted" style="margin:0"><b>Only two Gmail folders are read:</b> <b>Networking</b> and <b>Jobs</b>. Nothing else in your mailbox is searched.</p>
      <p class="muted" style="margin:0"><b>Networking:</b> everyone in an email you move there who isn't a contact yet is added (tagged "Added from Gmail") on the next check. Only who and when is read — never the email itself.</p>
      <p class="muted" style="margin:0"><b>Jobs:</b> emails you move there are matched to the application with the same company and listed under it — by the sender's email or name, or, if that doesn't say, by the company named in the email's subject or text. That text is only checked inside your Google account; it is never sent to this app or stored. You still set the application's stage yourself. Works on emails from the last 30 days.</p>`;
    if (backend.demo) {
      box.innerHTML = intro + `<p class="muted" style="margin:0">Not available in demo mode.</p>`;
      return;
    }
    if (setup) {
      renderSyncSetup(box, intro, setup);
      return;
    }
    let status;
    try {
      status = await backend.getSyncStatus();
    } catch (err) {
      box.innerHTML = intro + `<p class="error" style="margin:0">Couldn't check Gmail sync: ${esc(err.message)}</p>`;
      return;
    }
    const line = !status ? `<span class="badge">Not connected</span>`
      : status.last_sync_at ? `<span class="badge yes">${I.check()} Connected</span> <span class="muted">Last synced ${esc(fmtDateTime(status.last_sync_at))} (${esc(timeAgo(status.last_sync_at))}). Checks run hourly.</span>`
      : `<span class="badge warn">Waiting for first check</span> <span class="muted">Finish the steps in Google, then refresh this page.</span>`;
    box.innerHTML = `${intro}<div>${line}</div>
      <div class="actions">
        <button class="btn${status ? "" : " primary"}" id="sync-setup">${status ? "Set up again" : "Set up Gmail sync"}</button>
        ${status ? `<button class="btn danger" id="sync-disconnect">Disconnect</button>` : ""}
      </div>`;
    // Native confirm() dialogs can be blocked (e.g. in embedded browsers), which made these buttons look dead.
    const confirmClick = (btn, prompt) => {
      if (btn.dataset.armed) return true;
      btn.dataset.armed = "1";
      const label = btn.textContent;
      btn.textContent = "Click again to confirm";
      box.insertAdjacentHTML("beforeend", `<p class="muted" style="margin:0" data-confirm-note>${esc(prompt)}</p>`);
      setTimeout(() => {
        delete btn.dataset.armed;
        btn.textContent = label;
        $$("[data-confirm-note]", box).forEach((n) => n.remove());
      }, 6000);
      return false;
    };
    $("#sync-setup").addEventListener("click", async (e) => {
      if (status && !confirmClick(e.currentTarget, "This replaces your current connection code. You'll need to paste the new script into Google again.")) return;
      const token = newToken();
      await run(async () => backend.registerSyncToken(await sha256Hex(token)), box);
      renderSyncCard({ token, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    });
    const dis = $("#sync-disconnect");
    if (dis) dis.addEventListener("click", async (e) => {
      if (!confirmClick(e.currentTarget, "Stop logging Gmail activity? Entries already logged stay in your contacts' history.")) return;
      await run(() => backend.disconnectSync(), box);
      renderSyncCard();
    });
  }

  function renderSyncSetup(box, intro, setup) {
    const cfg = window.APP_CONFIG;
    const zones = [...new Set([setup.timeZone, "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"])];
    const buildScript = (timeZone) => window.gmailSync.code({ supabaseUrl: cfg.supabaseUrl, supabaseKey: cfg.supabaseKey, token: setup.token, timeZone });
    const script = buildScript(setup.timeZone);
    const manifest = window.gmailSync.manifest(setup.timeZone);
    const step = (n, body) => `<li style="margin-bottom:14px"><b>Step ${n}.</b> ${body}</li>`;
    box.innerHTML = `${intro}
      <ol style="margin:0;padding-left:18px;line-height:1.5">
        ${step(1, `<a href="https://script.google.com/create" target="_blank" rel="noopener">Open a new Google Apps Script project ↗</a> (signed in as the Gmail account you network from).`)}
        ${step(2, `Select everything in the editor, delete it, and paste this:
          <textarea class="input mono" readonly rows="5" id="sync-code" style="height:auto;margin-top:6px;font-size:12px">${esc(script)}</textarea>
          <button class="btn" data-copy="sync-code" style="margin-top:6px">Copy script</button>`)}
        ${step(3, `Click the gear icon (<b>Project Settings</b>) on the left and tick <b>Show "appsscript.json" manifest file in editor</b>. Go back to the editor (the <b>&lt; &gt;</b> icon), open <b>appsscript.json</b>, replace everything in it with this:
          <textarea class="input mono" readonly rows="5" id="sync-manifest" style="height:auto;margin-top:6px;font-size:12px">${esc(manifest)}</textarea>
          <span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">
            <button class="btn" data-copy="sync-manifest">Copy settings</button>
            <label class="muted" style="font-size:12px">Dates use timezone
              <select class="select" id="sync-tz">${options(zones, setup.timeZone)}</select></label>
          </span>`)}
        ${step(4, `Click the <b>Save</b> icon. In the dropdown next to <b>Debug</b> at the top, choose <b>setup</b>, then click <b>Run</b>.`)}
        ${step(5, `Google asks for permission: <b>Review permissions</b> → pick your account → on "Google hasn't verified this app" click <b>Advanced</b> → <b>Go to Untitled project (unsafe)</b> → <b>Allow</b>. That warning shows for every personal script; this one is only yours.`)}
        ${step(6, `The log at the bottom should say <b>All set!</b> Come back here and refresh — it will show <b>Connected</b>.`)}
        ${step(7, `Make sure your Gmail folders are named exactly <b>Networking</b> and <b>Jobs</b>. Move an email into one of them and it's picked up on the next check.`)}
      </ol>
      <p class="muted" style="margin:0;font-size:12px">The script contains a private connection code for your contacts. Don't share it. If it's ever exposed, use "Set up again" to replace it.</p>
      <div class="actions"><button class="btn" id="sync-done">Done</button></div>`;
    $$("[data-copy]", box).forEach((b) => b.addEventListener("click", async () => {
      const ta = $("#" + b.dataset.copy, box);
      try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.select(); document.execCommand("copy"); }
      const label = b.textContent;
      b.textContent = "Copied ✓";
      setTimeout(() => (b.textContent = label), 1500);
    }));
    $("#sync-tz", box).addEventListener("change", (e) => {
      $("#sync-manifest", box).value = window.gmailSync.manifest(e.target.value);
      $("#sync-code", box).value = buildScript(e.target.value);
    });
    $("#sync-done", box).addEventListener("click", () => renderSyncCard());
  }

  // ---------- side panel ----------

  function renderOverlay() {
    const box = $("#overlay");
    const { panel, id } = state.route;
    box.classList.toggle("full", !!(panel && panel !== "import" && state.panelFull));
    if (!panel) {
      state.panelFull = false;
      box.innerHTML = "";
      document.body.style.overflow = "";
      return;
    }
    const isApp = panel === "app-view" || panel === "app-edit";
    const record = id ? (isApp ? state.applications : state.contacts).find((c) => c.id === id) : null;
    if (id && !record) {
      box.innerHTML = "";
      state.flash = isApp ? "That application wasn't found." : "That contact wasn't found.";
      location.hash = baseHash();
      return;
    }
    document.body.style.overflow = "hidden";
    box.innerHTML = `<div class="backdrop" data-close></div><aside class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title"></aside>`;
    const el = $(".panel", box);
    if (panel === "view") renderContactView(el, record);
    else if (panel === "edit") renderContactForm(el, record);
    else if (panel === "import") renderImport(el);
    else if (panel === "app-view") renderAppView(el, record);
    else if (panel === "app-edit") renderAppForm(el, record);
    const closeEl = $(".panel-head [data-close]", el);
    if (closeEl && panel !== "import") {
      const full = state.panelFull;
      const t = document.createElement("button");
      t.type = "button";
      t.className = "icon-btn";
      t.setAttribute("aria-label", full ? "Back to side view" : "Open as full page");
      t.title = full ? "Back to side view" : "Open as full page";
      t.innerHTML = full ? I.collapse() : I.expand();
      t.addEventListener("click", () => { state.panelFull = !state.panelFull; renderOverlay(); });
      closeEl.before(t);
      if (full) {
        const back = document.createElement("button");
        back.type = "button";
        back.className = "btn ghost back-btn";
        back.innerHTML = `${I.arrowLeft()} Back`;
        back.addEventListener("click", closePanel);
        $(".panel-head", el).prepend(back);
      }
    }
    $$("[data-close]", box).forEach((b) => b.addEventListener("click", closePanel));
    const focusable = $("[autofocus]", el) || $(".panel-head .icon-btn:last-child", el);
    if (focusable) focusable.focus();
  }

  function closePanel() {
    state.logOpen = false;
    location.hash = baseHash();
  }

  const closeBtn = `<button class="icon-btn" data-close aria-label="Close">${I.close()}</button>`;
  const kv = (label, value, cls = "") =>
    `<div class="kv"><span>${label}</span>${value ? `<span class="${cls}">${value}</span>` : `<span class="none">—</span>`}</div>`;

  function emailRow(c, which, label) {
    const email = c[which + "_email"];
    if (!email) return "";
    const status = c[which + "_email_status"];
    return `<div class="email-item">
      <div class="kv"><span>${label}</span><a href="mailto:${esc(email)}" class="${status === "bounced" ? "bounced" : ""}">${esc(email)}</a></div>
      ${status === "verified" ? `<span class="badge sm yes">${I.check(11)} Verified</span>` : ""}
      ${status === "bounced" ? `<span class="badge sm warn">${I.alert()} Bounced</span>` : ""}
    </div>`;
  }

  function renderContactView(el, c) {
    const s = summary(c);
    const flash = takeFlash();
    const sub = [c.job_title, c.company, c.location].filter(Boolean).join(" · ");
    const li = safeUrl(c.linkedin_url);
    const emails = emailRow(c, "work", "Work") + emailRow(c, "personal", "Personal");
    const onApps = state.outreach.filter((o) => o.contact_id === c.id)
      .map((o) => ({ o, ap: state.applications.find((x) => x.id === o.application_id) })).filter((x) => x.ap);
    let repliedBox;
    if (s.waiting) {
      const d = daysSince(s.lastOut.happened_on);
      repliedBox = `<span class="v warn">Waiting · ${d === 0 ? "today" : d + (d === 1 ? " day" : " days")}</span><span class="s">${s.lastReply ? "Last replied " + esc(fmtDate(s.lastReply.happened_on)) : "No reply yet"}</span>`;
    } else if (s.lastReply) {
      repliedBox = `<span class="v">Yes · ${esc(s.lastReply.method)}</span><span class="s">${esc(fmtDate(s.lastReply.happened_on))}</span>`;
    } else {
      repliedBox = `<span class="v">No</span><span class="s">${s.lastOut ? "" : "Not contacted yet"}</span>`;
    }

    el.innerHTML = `
      <div class="panel-head">
        <span class="avatar lg">${esc(initials(c))}</span>
        <div class="title"><h2 id="panel-title">${esc(fullName(c))}</h2>${sub ? `<span>${esc(sub)}</span>` : ""}</div>
        <a class="icon-btn" href="#/contact/${esc(c.id)}/edit" aria-label="Edit contact">${I.pencil()}</a>
        ${closeBtn}
      </div>
      <div class="panel-body">
        ${flash}
        <div class="cols-2">
          <div class="status-box"><span class="l">Contacted${s.outreach.length ? ` · ${s.outreach.length} time${s.outreach.length === 1 ? "" : "s"}` : ""}</span>
            ${s.lastOut ? `<span class="v">Yes · ${esc(outMethods(s))}</span><span class="s">Last: ${esc(fmtDate(s.lastOut.happened_on))} via ${esc(s.lastOut.method)}</span>` : `<span class="v">No</span><span class="s">Nothing logged yet</span>`}</div>
          <div class="status-box"><span class="l">Replied${s.replies.length ? ` · ${s.replies.length} time${s.replies.length === 1 ? "" : "s"}` : ""}</span>${repliedBox}</div>
        </div>

        <section class="section"><h3>Name</h3>
          <div class="cols-3">${kv("First", esc(c.first_name))}${kv("Middle", esc(c.middle_name))}${kv("Last", esc(c.last_name))}</div>
        </section>

        <section class="section"><h3>Email</h3>
          ${emails ? `<div class="email-list">${emails}</div>` : `<span class="muted">No email added</span>`}
        </section>

        <section class="cols-2">
          ${kv("Phone", c.phone ? `<a href="tel:${esc(c.phone)}" class="mono">${esc(c.phone)}</a>` : "")}
          ${kv("Referred by", esc(c.referred_by))}
          ${kv("Event met at", esc(c.event_met_at))}
          ${kv("Location", esc(c.location))}
        </section>

        <section class="section"><h3>LinkedIn</h3>
          <div class="seg" role="group" aria-label="LinkedIn status">
            ${LI_STATUSES.map(([v, l]) => `<button type="button" data-li="${v}" aria-pressed="${(c.linkedin_status || "none") === v}">${l}</button>`).join("")}
          </div>
          <span class="muted" style="font-size:12px">${li ? `<a href="${esc(li)}" target="_blank" rel="noopener">View LinkedIn profile ↗</a> · ` : ""}Changing this adds a dated entry to their history.</span>
        </section>

        <section class="section"><h3>Notes</h3>
          ${c.notes ? `<p class="notes-box">${esc(c.notes)}</p>` : `<span class="muted">No notes</span>`}
        </section>

        <section class="section"><h3>Tags</h3>
          ${(c.tags || []).length ? `<div class="tags-cell" style="flex-wrap:wrap">${pills(c.tags)}</div>` : `<span class="muted">No tags</span>`}
        </section>

        ${onApps.length ? `<section class="section"><h3>On applications</h3>${onApps.map(({ o, ap }) => `
          <div class="out-line"><a href="#/application/${esc(ap.id)}">${esc(ap.position_title)}${ap.company ? " · " + esc(ap.company) : ""}</a>
            <span class="muted small"> — ${esc((state.outreachGroups.find((g) => g.id === o.group_id) || {}).name || "")}</span></div>`).join("")}</section>` : ""}

        <section class="section" id="history"><h3>History</h3>
          ${state.logOpen ? `
          <form class="log-form" id="log-form">
            <div class="field"><label for="h-kind">What happened</label><select id="h-kind" name="kind" autofocus>${options([["outreach", "I reached out"], ["reply", "They replied"]])}</select></div>
            <div class="field"><label for="h-date">Date</label><input id="h-date" name="happened_on" type="date" required value="${todayISO()}" max="${todayISO()}"></div>
            <div class="field wide"><label for="h-method">How</label><select id="h-method" name="method">${options(MANUAL_METHODS)}</select>${EMAIL_HINT}</div>
            <div class="field wide"><label for="h-job">About a job? (optional)</label><select id="h-job" name="application_id">${options([["", "Not about a job"],
              ...[...state.applications].sort((x, y) => (x.position_title || "").localeCompare(y.position_title || "")).map((x) => [x.id, x.position_title + (x.company ? " · " + x.company : "")])])}</select>
              <span class="muted small">If you pick one, this also shows in that job's Correspondence.</span></div>
            <div class="field wide"><label for="h-note">Note (optional)</label><input id="h-note" name="note" placeholder="e.g. Asked about the PM role"></div>
            <div class="btns"><button type="button" class="btn ghost" id="log-cancel">Cancel</button><button class="btn primary" type="submit">Add to history</button></div>
          </form>` : ""}
          ${s.history.length ? `<div class="timeline">${s.history.map((i) => `
            <div class="tl-item">
              <span class="tl-dot ${i.kind}"></span>
              <div class="what"><b>${i.kind === "linkedin" ? esc(LI_EVENT_TEXT[i.method] || "LinkedIn · " + i.method)
                : i.kind === "meeting" ? "Interview"
                : `${i.kind === "outreach" ? "You reached out" : "They replied"} · ${esc(i.method)}`}</b>
                <span>${esc(fmtDate(i.happened_on))}${i.note ? " · " + esc(i.note) : ""}${jobLink(i)}</span></div>
              <button class="icon-btn" data-del="${esc(i.id)}" aria-label="Remove this entry" title="Remove this entry">${I.trash()}</button>
            </div>`).join("")}</div>` : state.logOpen ? "" : `<span class="muted">Nothing logged yet.</span>`}
        </section>
      </div>
      <div class="panel-foot">
        <button class="btn primary lg grow" id="log-open"${state.logOpen ? " disabled" : ""}>${I.plus()} Log outreach or reply</button>
        <a class="btn lg" href="#/contact/${esc(c.id)}/edit">Edit</a>
      </div>`;

    $("#log-open", el).addEventListener("click", () => {
      state.logOpen = true;
      renderContactView(el, c);
      $("#h-kind", el).focus();
    });
    const form = $("#log-form", el);
    if (form) {
      $("#log-cancel", el).addEventListener("click", () => { state.logOpen = false; renderContactView(el, c); });
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const entry = {
          contact_id: c.id,
          kind: form.kind.value,
          happened_on: form.happened_on.value,
          method: form.method.value,
          note: form.note.value.trim(),
          application_id: form.application_id.value || null,
        };
        const saved = await run(() => backend.addInteraction(entry), form);
        state.interactions.push(saved);
        state.logOpen = false;
        state.flash = "Added to history.";
        renderContactView(el, c);
        renderPage();
      });
    }
    $$("[data-li]", el).forEach((btn) => btn.addEventListener("click", async () => {
      const next = btn.dataset.li;
      if ((c.linkedin_status || "none") === next) return;
      const group = btn.parentElement;
      const saved = await run(() => backend.saveContact({ ...c, linkedin_status: next }), group);
      Object.assign(c, saved);
      if (LI_EVENT[next]) {
        const entry = await run(() => backend.addInteraction({
          contact_id: c.id, kind: "linkedin", method: LI_EVENT[next], happened_on: todayISO(), note: "",
        }), group);
        state.interactions.push(entry);
      }
      state.flash = `LinkedIn: ${liLabel(next)}.`;
      renderContactView(el, c);
      renderPage();
    }));
    $$("[data-del]", el).forEach((btn) => btn.addEventListener("click", async () => {
      if (!(await confirmBox("Remove this history entry?", "Remove"))) return;
      await run(() => backend.deleteInteraction(btn.dataset.del), el);
      state.interactions = state.interactions.filter((x) => x.id !== btn.dataset.del);
      renderContactView(el, c);
      renderPage();
    }));
  }

  function renderContactForm(el, existing) {
    const draft = existing ? null : state.contactDraft;
    const c = existing || { tags: [], personal_email_status: "unchecked", work_email_status: "unchecked", ...(draft ? draft.prefill : {}) };
    let tags = [...(c.tags || [])];
    const text = (name, label, type = "text", extra = "") =>
      `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(c[name])}"${extra}></div>`;
    const email = (which, label) => `
      <div class="field"><label for="f-${which}_email">${label}</label>
        <div class="email-edit">
          <input id="f-${which}_email" name="${which}_email" type="email" value="${esc(c[which + "_email"])}">
          <select name="${which}_email_status" aria-label="${label} status">${options(EMAIL_STATUSES, c[which + "_email_status"] || "unchecked")}</select>
        </div></div>`;

    el.innerHTML = `
      <div class="panel-head">
        <div class="title"><h2 id="panel-title">${existing ? "Edit contact" : "New contact"}</h2>${existing ? `<span>${esc(fullName(c))}</span>` : ""}</div>
        ${existing ? `<a class="icon-btn" href="#/contact/${esc(c.id)}" aria-label="Cancel editing">${I.close()}</a>` : closeBtn}
      </div>
      <form class="panel-body" id="contact-form" autocomplete="off" novalidate>
        ${draft ? `<div class="flash" role="status">Enter the details for ${esc(draft.name || [draft.prefill.first_name, draft.prefill.last_name].filter(Boolean).join(" "))}, then click Save.${draft.rest && draft.rest.length ? ` (${draft.rest.length} more ${draft.rest.length === 1 ? "person" : "people"} to add after this one.)` : ""}</div>` : ""}
        <section class="section"><h3>Name</h3>
          <div class="cols-3">
            ${text("first_name", "First *", "text", " required autofocus")}
            ${text("middle_name", "Middle")}
            ${text("last_name", "Last")}
          </div>
          <p class="error" id="name-err" hidden>First name is required.</p>
        </section>
        <section class="section"><h3>Work</h3>
          <div class="cols-2">
            ${text("job_title", "Job title")}${text("company", "Company")}
            ${text("location", "Location / city")}${text("linkedin_url", "LinkedIn profile", "url", ' placeholder="linkedin.com/in/…"')}
          </div>
          <div class="field"><label for="f-linkedin_status">LinkedIn status</label>
            <select id="f-linkedin_status" name="linkedin_status">${options(LI_STATUSES, c.linkedin_status || "none")}</select></div>
          <span class="muted" style="font-size:12px">Setting it here just records where things stand. To log a change with today's date, use the LinkedIn buttons on the contact's page.</span>
        </section>
        <section class="section"><h3>Email</h3>
          ${email("work", "Work email")}
          ${email("personal", "Personal email")}
        </section>
        <section class="section"><h3>Details</h3>
          <div class="cols-2">
            ${text("phone", "Phone number", "tel")}${text("referred_by", "Referred by")}
          </div>
          ${text("event_met_at", "Event met at")}
          <div class="field"><label for="f-notes">Additional notes</label><textarea id="f-notes" name="notes">${esc(c.notes)}</textarea></div>
          <div class="field"><label for="tag-input">Tags</label>
            <div class="tag-editor" id="tag-editor">
              <span id="tag-list" style="display:contents"></span>
              <input id="tag-input" list="tag-options" placeholder="Type a tag, press Enter">
            </div>
            <datalist id="tag-options">${tagNames().map((t) => `<option value="${esc(t)}">`).join("")}</datalist>
          </div>
        </section>
      </form>
      <div class="panel-foot">
        <button class="btn primary lg grow" type="submit" form="contact-form">${existing ? "Save changes" : "Save contact"}</button>
        ${existing ? `<button class="btn lg danger" type="button" id="delete-contact">${I.trash()} Delete</button>` : `<button class="btn lg" type="button" data-close>Cancel</button>`}
      </div>`;

    // Tags
    const tagList = $("#tag-list", el);
    const tagInput = $("#tag-input", el);
    const drawTags = () => {
      tagList.innerHTML = tags.map((t, i) =>
        `<span class="pill">${esc(t)}<button type="button" data-i="${i}" aria-label="Remove tag ${esc(t)}">×</button></span>`).join("");
    };
    const addTag = () => {
      const known = tagNames();
      tagInput.value.split(",").map((t) => t.trim()).filter(Boolean).forEach((t) => {
        const tag = known.find((x) => x.toLowerCase() === t.toLowerCase()) || t;
        if (!tags.some((x) => x.toLowerCase() === tag.toLowerCase())) tags.push(tag);
      });
      tagInput.value = "";
      drawTags();
    };
    tagInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); }
      else if (e.key === "Backspace" && !tagInput.value && tags.length) { tags.pop(); drawTags(); }
    });
    tagInput.addEventListener("change", addTag);
    tagList.addEventListener("click", (e) => {
      const i = e.target.dataset && e.target.dataset.i;
      if (i != null) { tags.splice(Number(i), 1); drawTags(); }
    });
    $("#tag-editor", el).addEventListener("click", (e) => { if (e.target.id === "tag-editor") tagInput.focus(); });
    drawTags();

    // Save
    const form = $("#contact-form", el);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      addTag();
      if (!form.first_name.value.trim()) {
        $("#name-err", el).hidden = false;
        form.first_name.focus();
        return;
      }
      const fd = new FormData(form);
      const data = { id: existing ? existing.id : undefined, tags };
      for (const [k, v] of fd.entries()) data[k] = typeof v === "string" ? v.trim() : v;
      if (data.linkedin_url) data.linkedin_url = safeUrl(data.linkedin_url) || data.linkedin_url;
      const saved = await run(() => backend.saveContact(data), el);
      if (existing) {
        Object.assign(existing, saved);
        state.flash = "Saved.";
      } else {
        state.contacts.push(saved);
        if (draft && draft.corrId) {
          // Came from a correspondence entry's name: link it, then go back to the application.
          try {
            // The name-only entry becomes a real one: this job's correspondence and the new contact's history.
            state.interactions.push(await run(() => backend.addInteraction({ contact_id: saved.id, application_id: draft.appId, ...draft.entry }), el));
            await run(() => backend.deleteCorrespondence(draft.corrId), el);
          } catch (err) { /* shown */ }
          state.contactDraft = null;
          state.flash = `${fullName(saved)} saved to Contacts and linked.`;
          location.hash = "#/application/" + draft.appId;
          return;
        }
        if (draft && draft.ivIndex != null) {
          // Came from an interview's "with" name: link that interview, then go back to the application.
          const app = state.applications.find((x) => x.id === draft.appId);
          if (app) {
            const rows = interviewsOf(app);
            const iv = rows[draft.ivIndex];
            if (iv && iv.people[draft.ivPerson || 0]) {
              iv.people[draft.ivPerson || 0].contact_id = saved.id;
              iv.contact_id = iv.people[0].contact_id;
            }
            Object.assign(app, await run(() => backend.saveApplication({ ...app, interviews: rows.map(ivStore), interview_dates: rows.map((x) => x.date) }), el));
            try { await syncInterviewHistory(app); } catch (err) { /* needs migration 018 */ }
          }
          // More new names from the same save: open the next contact form (skipping anyone already in Contacts).
          let next = (draft.rest || []).slice();
          while (next.length && contactByName(next[0].name)) next.shift();
          if (next.length && app) {
            state.contactDraft = { appId: draft.appId, ...next[0], rest: next.slice(1) };
            renderOverlay();
            return;
          }
          state.contactDraft = null;
          state.flash = `${fullName(saved)} saved to Contacts and linked.`;
          location.hash = "#/application/" + draft.appId;
          return;
        }
        if (draft) {
          // Came from an application's outreach log: link the entry, then go back to the application.
          const entry = state.outreach.find((o) => o.id === draft.entryId);
          if (entry) Object.assign(entry, await run(() => backend.saveOutreach({ id: entry.id, contact_id: saved.id }), el));
          state.contactDraft = null;
          state.flash = `${fullName(saved)} saved to Contacts and linked.`;
          location.hash = "#/application/" + draft.appId;
          return;
        }
        state.flash = "Contact saved. Log your first outreach below.";
        state.logOpen = true;
      }
      location.hash = "#/contact/" + saved.id;
    });

    if (existing) {
      $("#delete-contact", el).addEventListener("click", async () => {
        if (!(await confirmBox(`Delete ${fullName(existing)} and their whole history? This can't be undone.`))) return;
        await run(() => backend.deleteContact(existing.id), el);
        state.contacts = state.contacts.filter((x) => x.id !== existing.id);
        state.interactions = state.interactions.filter((x) => x.contact_id !== existing.id);
        state.outreach.forEach((o) => { if (o.contact_id === existing.id) o.contact_id = null; });
        state.flash = `Deleted ${fullName(existing)}.`;
        location.hash = baseHash();
      });
    }
  }

  function renderImport(el) {
    const plan = state.importPlan;
    el.innerHTML = `
      <div class="panel-head">
        <div class="title"><h2 id="panel-title">Import contacts</h2><span>From a spreadsheet saved as CSV</span></div>
        ${closeBtn}
      </div>
      <div class="panel-body">
        <label class="drop" id="drop">
          ${I.upload(22)}
          <span>Choose a <b>.csv</b> file, or drop it here</span>
          <span class="btn">Choose file</span>
          <input type="file" id="file" accept=".csv,text/csv" class="sr-only">
        </label>
        <div class="section"><h3>What works</h3>
          <p class="muted" style="margin:0">A file exported from this app, a LinkedIn connections export, or any spreadsheet whose first row has headings like
          First Name, Last Name, Company, Email, Phone, Tags. Contacts already in your list (same email, or same name and company) are skipped.
          Excel and Google Sheets can save as CSV under File › Save as / Download.</p>
        </div>
        <div id="plan">${plan ? planHtml(plan) : ""}</div>
      </div>
      <div class="panel-foot">
        <button class="btn primary lg grow" id="do-import"${plan && plan.items && plan.items.length ? "" : " disabled"}>
          ${plan && plan.items && plan.items.length ? `Import ${plan.items.length} contact${plan.items.length === 1 ? "" : "s"}` : "Import"}</button>
        <button class="btn lg" type="button" data-close>Cancel</button>
      </div>`;

    const load = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.importPlan = planImport(String(reader.result));
        state.importPlan.fileName = file.name;
        renderImport(el);
        $$("[data-close]", el).forEach((b) => b.addEventListener("click", closePanel));
      };
      reader.readAsText(file);
    };
    $("#file", el).addEventListener("change", (e) => load(e.target.files[0]));
    const drop = $("#drop", el);
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); load(e.dataTransfer.files[0]); });
    $("#do-import", el).addEventListener("click", async () => {
      const result = await run(() => backend.importContacts(plan.items), el);
      state.contacts.push(...result.contacts);
      state.interactions.push(...result.interactions);
      state.flash = `Imported ${result.contacts.length} contact${result.contacts.length === 1 ? "" : "s"}.`;
      state.importPlan = null;
      location.hash = "#/contacts";
    });
  }

  function planHtml(p) {
    if (p.error) return `<p class="error">${esc(p.fileName)}: ${esc(p.error)}</p>`;
    const skipped = [];
    if (p.dupes) skipped.push(`${p.dupes} already in your contacts`);
    if (p.noName) skipped.push(`${p.noName} without a first name`);
    return `<div class="card import-summary" style="padding:14px 16px">
      <b>${esc(p.fileName)}</b>
      <span>${p.items.length} new contact${p.items.length === 1 ? "" : "s"} ready to import${skipped.length ? ` · skipping ${skipped.join(", ")}` : ""}.</span>
      <span class="muted">Columns used:</span><ul>${p.recognized.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
      ${p.ignored.length ? `<span class="muted">Ignored: ${esc(p.ignored.join(", "))}</span>` : ""}
    </div>`;
  }

  // ---------- auth screens ----------

  function renderNotConfigured() {
    root.innerHTML = `
      <div class="auth"><div class="card auth-card">
        <span class="brand"><span class="brand-mark">${I.logo()}</span>Job Central</span>
        <h1>Almost ready</h1>
        <p class="muted">This app isn't connected to its database yet. To try it with sample data, open <a href="?demo#/">demo mode</a>.</p>
      </div></div>`;
  }

  function renderLogin() {
    root.innerHTML = `
      <div class="auth"><form class="card auth-card" id="login">
        <span class="brand"><span class="brand-mark">${I.logo()}</span>Job Central</span>
        <h1>Sign in</h1>
        <div class="field"><label for="email">Email</label><input id="email" type="email" autocomplete="username" required></div>
        <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>
        <p class="error" id="login-err" role="alert"></p>
        <button class="btn primary lg" type="submit">Sign in</button>
        <p class="muted" style="margin:0;font-size:12px">You'll stay signed in on this device.</p>
      </form></div>`;
    const form = $("#login");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setBusy(form, true);
      try {
        await backend.signIn(form.email.value.trim(), form.pw.value);
        await start();
      } catch (err) {
        $("#login-err").textContent = err.message;
        setBusy(form, false);
      }
    });
  }

  // ---------- routing / startup ----------

  function parseRoute() {
    const h = (location.hash || "#/").slice(1);
    let m;
    // Side panels open over the page you were on (Dashboard, or the matching list).
    const cur = state.route && state.route.page;
    const under = cur === "dashboard" ? "dashboard" : "contacts";
    const appUnder = cur === "dashboard" ? "dashboard" : "applications";
    if ((m = h.match(/^\/contact\/([^/]+)\/edit$/))) return { page: under, panel: "edit", id: decodeURIComponent(m[1]) };
    if ((m = h.match(/^\/contact\/([^/]+)$/))) return { page: under, panel: "view", id: decodeURIComponent(m[1]) };
    if (h === "/new") return { page: under, panel: "edit" };
    if (h === "/import") return { page: under, panel: "import" };
    if ((m = h.match(/^\/application\/([^/]+)\/edit$/))) return { page: appUnder, panel: "app-edit", id: decodeURIComponent(m[1]) };
    if ((m = h.match(/^\/application\/([^/]+)$/))) return { page: appUnder, panel: "app-view", id: decodeURIComponent(m[1]) };
    if (h === "/new-application") return { page: appUnder, panel: "app-edit" };
    if (h === "/contacts") return { page: "contacts" };
    if (h === "/applications") return { page: "applications" };
    if (h === "/tags") return { page: "contacts" };
    if (h === "/resources") return { page: "resources" };
    if (h === "/profile") return { page: "profile" };
    if ((m = h.match(/^\/profile\/(resume|skills|references|certificates)$/))) return { page: "profile", sub: m[1] };
    if (h === "/vision") return { page: "vision" };
    if (h === "/companies") return { page: "companies" };
    if (h === "/export") return { page: "export" };
    if (h === "/settings") return { page: "settings" };
    return { page: "dashboard" };
  }

  const baseHash = () => ({ dashboard: "#/", applications: "#/applications" })[state.route.page] || "#/contacts";

  function route() {
    const prev = state.route;
    state.route = parseRoute();
    // Remember where the list was scrolled so closing the panel / going back returns there.
    if (!prev.panel && state.route.panel) state.listScroll = window.scrollY;
    const closing = prev.panel && !state.route.panel;
    closeRowMenu();
    if (prev.panel === "import" && state.route.panel !== "import") state.importPlan = null;
    if (state.route.panel !== "view") state.logOpen = state.route.panel === "view" && state.logOpen;
    if (!(state.route.panel === "edit" && !state.route.id)) state.contactDraft = null;
    // Re-render the page underneath only when it changed or the panel closed (data may have changed).
    if (prev.page !== state.route.page || !state.route.panel || !($("#rows") || $("#app-rows"))) renderPage();
    else { renderRows(); renderAppRows(); }
    renderOverlay();
    if (closing && state.listScroll != null && prev.page === state.route.page) window.scrollTo(0, state.listScroll);
  }

  async function start() {
    const user = await backend.currentUser();
    if (!user) return renderLogin();
    state.user = user;
    state.displayName = (user.user_metadata && user.user_metadata.display_name) || nameFromEmail(user.email);
    root.innerHTML = `<p class="boot">Loading your contacts…</p>`;
    try {
      Object.assign(state, await backend.loadAll());
    } catch (err) {
      root.innerHTML = `<div class="auth"><div class="card auth-card"><p class="error">Couldn't load your contacts: ${esc(err.message)}</p>
        <button class="btn" onclick="location.reload()">Try again</button></div></div>`;
      return;
    }
    state.loaded = true;
    state.loadedAt = Date.now();
    state.route = parseRoute();
    renderShell();
    renderPage();
    renderOverlay();
  }

  window.addEventListener("hashchange", () => { if (state.loaded) route(); });
  // Pick up entries logged elsewhere (Gmail sync, another device) when returning to the tab.
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !state.loaded || state.route.panel || state.route.page === "settings"
      || Date.now() - state.loadedAt < 5 * 60000) return;
    try {
      Object.assign(state, await backend.loadAll());
      state.loadedAt = Date.now();
      if (!state.route.panel && !$(".row-menu")) renderPage();
    } catch (e) { /* keep showing what we have */ }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".row-menu")) closeRowMenu(); });
  window.addEventListener("resize", closeRowMenu);
  document.addEventListener("scroll", closeRowMenu, true);
  document.addEventListener("keydown", (e) => {
    if (!state.loaded) return;
    if (e.key === "Escape") {
      if ($(".row-menu")) closeRowMenu();
      else if (state.route.panel) closePanel();
      else $(".shell") && $(".shell").classList.remove("nav-open");
    } else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !state.route.panel) {
      e.preventDefault();
      $("#search").focus();
    }
  });

  if (!backend) renderNotConfigured();
  else start();
})();
