(() => {
  const byId = id => document.getElementById(id);
  const node = (name, text, cls) => {
    const el = document.createElement(name);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, click, primary = false) => {
    const el = node("button", label, `btn btn-sm ${primary ? "btn-primary" : "btn-outline"}`);
    el.type = "button";
    el.onclick = click;
    return el;
  };
  async function api(action, args = {}) {
    const response = await fetch("/admin/publishing", {
      method: "POST", redirect: "error",
      headers: {"Content-Type":"application/json", "X-Publishing":"1"},
      body: JSON.stringify({action, args})
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw Error(result?.error || "Could not save. Check your session and try again.");
    return result;
  }
  async function submit(form, job) {
    if (form.inert) return;
    const error = form.querySelector('[role="alert"]');
    error.textContent = "";
    form.inert = true;
    try { await job(); }
    catch (e) { error.textContent = e.message; }
    finally { form.inert = false; }
  }
  function field(parent, label, value = "", type = "text") {
    const wrap = node("label", label);
    const input = node("input");
    input.type = type;
    input.value = value;
    input.required = true;
    wrap.append(input);
    parent.append(wrap);
    return input;
  }
  function editor(title) {
    const dialog = byId("pubEditor");
    const heading = node("h2", title, "heading-sm");
    heading.id = "editorTitle";
    const form = node("form");
    const alert = node("p");
    alert.role = "alert";
    const body = node("div", null, "pub-body");
    const actions = node("div", null, "pub-tools");
    actions.append(button("Cancel", () => dialog.close()));
    const save = node("button", "Save draft", "btn btn-primary");
    actions.append(save);
    form.append(heading, body, alert, actions);
    dialog.replaceChildren(form);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    return {body, form, actions, save};
  }
  const date = value => new Date(value).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+" IST";
  function describe(c) {
    const box = node("div", null, "pub-body");
    box.append(node("p",c.description),node("p",`Registration closes ${date(c.registration_deadline)}`),
      node("p",`${date(c.start_at)} – ${date(c.end_at)}`),
      node("p",`${c.points_available} points · Entry ₹${c.entry_fee_inr} · Prize ₹${c.prize_inr}`));
    return box;
  }
  function questions(draft) {
    const {body,form,actions,save} = editor("Questions · "+draft.details.title);
    const list = node("div", null, "pub-body");
    function add(q = {}) {
      const group = node("fieldset");
      const text = field(group,"Question",q.text);
      const options = (q.options || ["","","",""]).map((value,i) => {
        const input = field(group,`Option ${i+1}`,value);
        input.required = i<2;
        return input;
      });
      const answer = field(group,"Correct option number",1,"number");
      answer.value = Math.max(1,(q.options || []).indexOf(q.answer)+1);
      answer.min = 1;
      answer.max = options.length;
      const points = field(group,"Points",q.points ?? 1,"number");
      points.min = 0;
      group.append(button("Remove question",()=>group.remove()));
      group.read = () => {
        const values = options.map(o=>o.value.trim());
        const choices = values.filter(Boolean);
        const correct = values[answer.valueAsNumber-1];
        if (!text.value.trim() || !correct || choices.length<2 || new Set(choices).size!==choices.length)
          throw Error("Enter a question, distinct choices and a correct option that has text.");
        return {text:text.value.trim(),options:choices,answer:correct,points:points.valueAsNumber};
      };
      list.append(group);
    }
    draft.questions.forEach(add);
    if (!list.children.length) add();
    body.append(list,button("Add question",()=>add()));
    save.textContent = "Save & preview";
    const keep = node("button","Save draft","btn btn-outline");
    actions.insertBefore(keep,save);
    form.onsubmit = event => {
      event.preventDefault();
      submit(form,async()=>{
        const items = Array.from(list.children,g=>g.read());
        if (!items.length) throw Error("Add at least one question.");
        draft.revision = await api("questions",{p_id:draft.id,p_revision:draft.revision,p_questions:items});
        draft.questions = items;
        if (event.submitter===keep) location.assign("/admin?tab=exams");
        else preview(draft);
      });
    };
  }
  function preview(draft) {
    const {body,form,actions,save} = editor("Preview · "+draft.details.title);
    body.append(describe(draft.details));
    draft.questions.forEach((q,i)=>{
      const options = node("ol");
      q.options.forEach(value=>options.append(node("li",value)));
      body.append(node("strong",`${i+1}. ${q.text} (${q.points} points)`), options, node("p","Answer: "+q.answer));
    });
    actions.insertBefore(button("Edit questions",()=>questions(draft)),save);
    save.textContent = "Publish exam";
    form.onsubmit = event => {
      event.preventDefault();
      if (!confirm(`Publish “${draft.details.title}” to students?`)) return;
      submit(form,async()=>{
        const id = await api("publish",{p_id:draft.id,p_revision:draft.revision});
        location.assign("/admin?tab=exams&record="+encodeURIComponent(id));
      });
    };
  }
  async function dashboard() {
    const params = new URLSearchParams(location.search);
    const search = byId("pubSearch"), tag = byId("pubTag"), status = byId("pubStatus");
    const courses = byId("adminApp"), exams = byId("pubExams"), message = byId("pubMessage");
    const courseTab = byId("showCourses"), examTab = byId("showExams");
    let showingExams = params.get("tab")==="exams" || (location.pathname==="/admin" && !params.has("course") && !params.has("q") && params.get("tab")!=="courses");
    let records = [], loading = true, failed = false, readOnly = false;
    const rows = () => Array.from((showingExams ? exams : courses).querySelectorAll(".pub-row"));
    function filter() {
      const all = rows();
      let count = 0;
      for (const row of all) {
        row.hidden = !row.dataset.search.toLowerCase().includes(search.value.trim().toLowerCase())
          || (status.value && row.dataset.status!==status.value)
          || (tag.value && !row.tags?.some(t=>t.includes(tag.value.trim().toLowerCase())));
        if (!row.hidden) count++;
      }
      message.replaceChildren();
      if (failed) message.append("Could not load exams or tags. ",button("Retry",()=>location.reload()));
      else if (loading) message.textContent="Loading exams and tags…";
      else if (readOnly && showingExams) message.textContent = "Read-only preview. Exam drafts, publishing and tags are unavailable.";
      else if (all.length && !count) message.textContent="No matches. Try changing the filters.";
      else if (!all.length && showingExams) message.textContent="No exams yet.";
    }
    function tab(useExams) {
      showingExams = useExams;
      courses.hidden = useExams;
      exams.hidden = !useExams;
      courseTab.setAttribute("aria-pressed",String(!useExams));
      examTab.setAttribute("aria-pressed",String(useExams));
      status.replaceChildren(new Option("All statuses",""));
      for (const s of new Set(rows().map(r=>r.dataset.status))) status.add(new Option(s,s));
      filter();
    }
    function tags(row,kind) {
      const id = row.dataset.id;
      const choices = byId("tagChoices");
      const render = () => {
        choices.replaceChildren(...Array.from(new Set(records.map(r=>r.tag))).sort().map(t=>new Option(t,t)));
        row.tags = records.filter(t=>t.kind===kind && t.record_id===id).map(t=>t.tag);
        row.querySelector(".pub-tags").textContent = (row.tags[0]||"")+(row.tags.length>1?` +${row.tags.length-1}`:"");
        const form = node("form",null,"pub-tools");
        const input = field(form,"Tag");
        input.setAttribute("list","tagChoices");
        input.maxLength = 48;
        const alert = node("span");
        alert.role="alert";
        function change(value,remove) {
          submit(form, async()=>{
            const name = value.trim().replace(/\s+/g," ").toLowerCase();
            await api("tag",{p_kind:kind,p_id:id,p_tag:name,p_remove:remove});
            records = records.filter(t=>t.kind!==kind || t.record_id!==id || t.tag!==name);
            if (!remove) records.push({kind,record_id:id,tag:name});
            render();
            filter();
          });
        }
        form.append(node("button","Add tag","btn btn-sm btn-outline"),alert);
        form.onsubmit = e=>{e.preventDefault();change(input.value,false);};
        for (const name of row.tags) {
          const remove = button(name+" ×",()=>change(name,true));
          remove.setAttribute("aria-label","Remove tag "+name);
          form.append(remove);
        }
        row.querySelector(".tag-edit").replaceChildren(form);
      };
      render();
    }
    courseTab.onclick=()=>tab(false);
    examTab.onclick=()=>tab(true);
    tag.oninput=search.oninput=status.onchange=filter;
    tab(showingExams);
    try {
      const data = await api("inventory");
      readOnly = !!data.readOnly;
      tag.hidden = readOnly;
      records = data.tags;
      if (!readOnly) courses.querySelectorAll(".pub-row").forEach(row=>tags(row,"course"));
      for (const item of [...data.drafts,...data.exams]) {
        const draft = !!item.details;
        const c = item.details || item;
        const row = node("details",null,"pub-row");
        Object.assign(row.dataset,{id:item.id,search:c.title,status:draft?"Draft":c.status});
        const summary = node("summary");
        summary.append(node("strong",c.title),node("span",`${draft?item.questions.length:c.question_count} questions`),
          node("span",row.dataset.status,"admin-status"),node("span","","pub-tags"),node("span","View","pub-view"));
        row.append(summary,node("div",null,"tag-edit"),describe(c));
        if (draft) row.append(button("Edit questions",()=>questions(item),true));
        exams.append(row);
        if (!readOnly) tags(row,"exam");
        if (draft && item.id===params.get("draft")) questions(item);
      }
    } catch { failed = true; }
    loading = false;
    tab(showingExams);
    const current = rows().find(r=>r.dataset.id===params.get("record"));
    if (current) {current.open=true;current.scrollIntoView({block:"center"});}
  }
  function init() {
    const root = byId("publishing");
    if (root && !root.dataset.ready && byId("adminApp") && !byId("adminApp").hidden) {
      root.dataset.ready="true";
      dashboard();
    }
    const form = document.querySelector('form[action="/admin/competitions/create"]');
    if (form && !form.dataset.ready) {
      form.dataset.ready="true";
      const alert = node("p");
      alert.role="alert";
      form.append(alert);
      form.onsubmit = event=>{
        event.preventDefault();
        submit(form,async()=>{
          const response = await fetch(form.action,{method:"POST",body:new FormData(form)});
          const url = new URL(response.url);
          if (!response.ok || !url.searchParams.has("draft"))
            throw Error(url.searchParams.get("notice") || "Could not save. Check the dates and your session.");
          location.assign(url.href);
        });
      };
    }
  }
  function start() {
    if (window.__publishingActive) return;
    window.__publishingActive = true;
    init();
    new MutationObserver(init).observe(document.body,{childList:true,subtree:true});
  }
  if (window.__edunexaHydrated) start();
  else window.addEventListener("edunexa:hydrated",start,{once:true});
})();