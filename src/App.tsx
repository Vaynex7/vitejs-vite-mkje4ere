import React, { useEffect, useState } from "react";

/* Small, self-contained Student Points Beta 1.1 App (local storage) */
/* Arabic default, switch to English available, Inter font used via index.html */

const STR = {
  ar: {
    title: "نظام نقاط الطلاب — Beta 1.1",
    loginTitle: "دخول تجريبي",
    create: "إنشاء / دخول",
    placeholder: "أدخل اسم المستخدم",
    pwd: "كلمة المرور",
    dashboard: "الرئيسية",
    tasks: "المهام",
    store: "المتجر",
    groups: "المجموعات",
    accounts: "الحسابات",
    settings: "الإعدادات",
    logout: "تسجيل خروج",
    addTask: "أضف مهمة",
    taskName: "اسم المهمة",
    taskPoints: "النقاط (حد 15)",
    taskPublic: "عام؟",
    copy: "نسخ",
    copyOK: "تم النسخ",
    notSigned: "غير مسجل"
  },
  en: {
    title: "Student Points — Beta 1.1",
    loginTitle: "Quick Beta Login",
    create: "Create / Login",
    placeholder: "Enter username",
    pwd: "Password",
    dashboard: "Dashboard",
    tasks: "Tasks",
    store: "Store",
    groups: "Groups",
    accounts: "Accounts",
    settings: "Settings",
    logout: "Logout",
    addTask: "Add Task",
    taskName: "Task name",
    taskPoints: "Points (max 15)",
    taskPublic: "Public?",
    copy: "Copy",
    copyOK: "Copied",
    notSigned: "Not signed"
  }
};

const STORAGE = "student_points_beta_1_1";

const gen4 = () => Math.floor(1000 + Math.random() * 9000).toString();
const genCode = (name) => (name.replace(/\s+/g, "").slice(0, 6) + "-" + Math.random().toString(36).slice(2, 6)).toUpperCase();

function readDB() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE)) || { users: {}, groups: {} };
  } catch {
    return { users: {}, groups: {} };
  }
}
function writeDB(db) {
  localStorage.setItem(STORAGE, JSON.stringify(db));
}

export default function App() {
  const [db, setDb] = useState(() => readDB());
  const [lang, setLang] = useState(localStorage.getItem("pp_lang") || "ar");
  const [theme, setTheme] = useState(localStorage.getItem("pp_theme") || "light");
  const [userKey, setUserKey] = useState(localStorage.getItem("pp_user") || null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [view, setView] = useState("dashboard");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState("");

  // translations helper
  const t = (k) => (STR[lang] && STR[lang][k]) ? STR[lang][k] : k;

  useEffect(() => {
    // seed demo users if empty
    if (Object.keys(db.users).length === 0) {
      const alice = { name: "alice", pwd: "1234", role: "student", code: gen4(), points: 50, tasks: [{ id: 1, name: "حل واجب", points: 5, public: true }], friends: [] };
      const amine = { name: "amine", pwd: "1234", role: "student", code: gen4(), points: 30, tasks: [], friends: [] };
      const newDb = { ...db, users: { alice, amine }, groups: {} };
      setDb(newDb);
      writeDB(newDb);
    }
    document.documentElement.setAttribute("data-theme", theme);
  }, []);

  useEffect(() => { writeDB(db); }, [db]);
  useEffect(() => { localStorage.setItem("pp_theme", theme); document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  useEffect(() => { localStorage.setItem("pp_lang", lang); }, [lang]);
  useEffect(() => { localStorage.setItem("pp_user", userKey || ""); }, [userKey]);

  function showToast(msg, ms = 1500) { setToast(msg); setTimeout(() => setToast(""), ms); }

  function ensureUser(name, pwd, roleVal) {
    const key = name.trim();
    if (!key) return null;
    const copy = JSON.parse(JSON.stringify(db));
    copy.users = copy.users || {};
    if (!copy.users[key]) {
      copy.users[key] = { name: key, pwd: pwd || "1234", role: roleVal, code: roleVal === "student" ? gen4() : "P-" + Math.random().toString(36).slice(2, 5).toUpperCase(), points: 0, tasks: [], friends: [] };
      setDb(copy); writeDB(copy);
    }
    return copy.users[key];
  }

  function handleLogin() {
    if (!username.trim()) return alert(t("placeholder"));
    const copy = JSON.parse(JSON.stringify(db));
    const existing = copy.users[username.trim()];
    if (existing) {
      // verify password (simple)
      if (existing.pwd !== password) return alert("كلمة المرور خاطئة / Wrong password");
      setUserKey(existing.name);
      showToast((lang === "ar" ? "مرحبًا، " : "Welcome, ") + existing.name);
    } else {
      const u = ensureUser(username, password || "1234", role);
      setUserKey(u.name);
      showToast((lang === "ar" ? "مرحبًا، " : "Welcome, ") + u.name);
    }
    setUsername(""); setPassword("");
  }

  function doLogout() { setUserKey(null); showToast(t("logout")); }

  /* simple UI renderers — tasks, store, groups, accounts */
  function addTask(name, pts, pub) {
    if (!userKey) return alert("سجل الدخول");
    if (!name || !pts) return alert("املأ الحقول");
    if (pts > 15) return alert("الحد الأقصى 15");
    const copy = JSON.parse(JSON.stringify(db));
    copy.users[userKey].tasks = copy.users[userKey].tasks || [];
    copy.users[userKey].tasks.push({ id: Date.now(), name, points: pts, public: !!pub });
    setDb(copy); writeDB(copy); showToast("تمت الإضافة");
  }
  function completeTask(id) {
    const copy = JSON.parse(JSON.stringify(db));
    const u = copy.users[userKey];
    const idx = u.tasks.findIndex(x => x.id === id);
    if (idx === -1) return;
    const tsk = u.tasks.splice(idx, 1)[0];
    u.points = (u.points || 0) + (tsk.points || 0);
    setDb(copy); writeDB(copy); showToast("حصلت على " + tsk.points + " نقطة");
  }

  /* groups, friends simplified */
  function createGroup(name, isPublic) {
    if (!userKey) return alert("سجل الدخول");
    if (!name) return alert("اكتب اسم المجموعة");
    const userPoints = db.users[userKey].points || 0;
    if (userPoints < 40) return alert("تحتاج 40 نقطة لإنشاء مجموعة");
    const copy = JSON.parse(JSON.stringify(db));
    const code = genCode(name);
    copy.groups = copy.groups || {};
    copy.groups[name] = { name, code, owner: userKey, members: [userKey], public: !!isPublic };
    copy.users[userKey].points -= 40;
    copy.users[userKey].groups = copy.users[userKey].groups || [];
    copy.users[userKey].groups.push(name);
    setDb(copy); writeDB(copy); showToast("تم إنشاء المجموعة: " + code);
  }
  function joinGroup(code) {
    const g = Object.values(db.groups || {}).find(x => x.code === code.trim());
    if (!g) return alert("المجموعة غير موجودة");
    const copy = JSON.parse(JSON.stringify(db));
    if (!g.members.includes(userKey)) {
      copy.groups[g.name].members.push(userKey);
      copy.users[userKey].groups = copy.users[userKey].groups || [];
      copy.users[userKey].groups.push(g.name);
      setDb(copy); writeDB(copy); showToast("انضممت للمجموعة");
    } else showToast("أنت بالفعل عضو");
  }

  /* helpers for lists */
  const rankedStudents = Object.values(db.users || {}).filter(u => u.role === "student").sort((a, b) => (b.points || 0) - (a.points || 0));

  /* small UI components inline for single-file */
  return (
    <div className="app-root" dir="rtl" lang={lang}>
      <style>{`
        :root{--bg:#fff;--card:#f6f8fa;--fg:#0f1720;--accent:#1565c0;--muted:#6b7280;--radius:24px}
        [data-theme="dark"]{--bg:#071016;--card:#0f1113;--fg:#e6eef8;--accent:#4aa3ff;--muted:#9aa6b2}
        [data-theme="gray"]{--bg:#f3f4f6;--card:#eef0f2}
        [data-theme="blue"]{--bg:#f7fbff;--card:#eef9ff}
        *{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--fg);font-family:Inter, system-ui, -apple-system}
        .wrap{max-width:1100px;margin:18px auto;padding:14px}
        header{display:flex;justify-content:space-between;align-items:center;gap:12px}
        .logoWrap{display:flex;align-items:center;gap:10px}
        .logo{width:64px;height:64px;border-radius:var(--radius);overflow:hidden;box-shadow:0 8px 24px rgba(2,6,23,0.06);transition:transform .4s}
        .logo img{width:100%;height:100%;object-fit:cover}
        .logoWrap:hover .logo{transform:rotate(14deg) scale(1.05)}
        nav{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
        .navBtn{padding:8px 12px;border-radius:24px;border:none;background:var(--card);cursor:pointer}
        .navBtn.active{background:var(--accent);color:#fff}
        .grid{display:grid;grid-template-columns:1fr 320px;gap:12px;margin-top:12px}
        @media(max-width:920px){.grid{grid-template-columns:1fr}}
        .card{background:var(--card);padding:14px;border-radius:18px;box-shadow:0 8px 24px rgba(2,6,23,0.04)}
        .small{font-size:13px;color:var(--muted)}
        .task{padding:10px;border-radius:12px;background:rgba(0,0,0,0.02);display:flex;justify-content:space-between;align-items:center;margin-top:8px}
        .btn{padding:8px 12px;border-radius:12px;border:none;cursor:pointer}
        .btn.primary{background:var(--accent);color:white}
        .btn.danger{background:#ef4444;color:white}
        .panel{border-radius:16px;padding:12px;background:rgba(0,0,0,0.02);margin-top:10px}
      `}</style>

      <div className="wrap" data-theme={theme}>
        <header>
          <div className="logoWrap">
            <div className="logo"><img alt="logo" src={`data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><rect width='100%' height='100%' rx='28' fill='%231565c0'/><text x='50%' y='55%' font-family='Inter, Arial' font-size='64' fill='white' text-anchor='middle'>SP</text></svg>`} /></div>
            <div style={{fontWeight:700}}>{t("title")}</div>
          </div>

          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <select value={theme} onChange={(e)=>setTheme(e.target.value)} style={{padding:8,borderRadius:12}}>
              <option value="light">فاتح</option>
              <option value="dark">داكن</option>
              <option value="gray">رمادي</option>
              <option value="blue">أزرق فاتح</option>
            </select>

            <select value={lang} onChange={(e)=>setLang(e.target.value)} style={{padding:8,borderRadius:12}}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>

            <button onClick={()=>{ if(!userKey) return alert("سجل الدخول"); setSettingsOpen(true); }} className="btn">⚙️</button>
            {userKey ? <button onClick={doLogout} className="btn btn.danger">{t("logout")}</button> : null}
          </div>
        </header>

        <nav style={{marginTop:12}}>
          <button className={`navBtn ${view==='dashboard'?'active':''}`} onClick={()=>setView('dashboard')}>{t("dashboard")}</button>
          <button className={`navBtn ${view==='tasks'?'active':''}`} onClick={()=>setView('tasks')}>{t("tasks")}</button>
          <button className={`navBtn ${view==='store'?'active':''}`} onClick={()=>setView('store')}>{t("store")}</button>
          <button className={`navBtn ${view==='groups'?'active':''}`} onClick={()=>setView('groups')}>{t("groups")}</button>
        </nav>

        <div className="grid">
          <section>
            <div className="card">
              {!userKey ? (
                <div>
                  <h3>{t("loginTitle")}</h3>
                  <div style={{display:'flex',gap:8,marginTop:8,alignItems:'center'}}>
                    <input value={username} onChange={(e)=>setUsername(e.target.value)} placeholder={t("placeholder")} style={{flex:1,padding:10,borderRadius:12}} />
                    <input value={password} onChange={(e)=>setPassword(e.target.value)} placeholder={t("pwd")} type="password" style={{width:160,padding:10,borderRadius:12}} />
                    <select value={role} onChange={(e)=>setRole(e.target.value)} style={{padding:10,borderRadius:12}}>
                      <option value="student">طالب</option>
                      <option value="parent">ولي أمر</option>
                    </select>
                    <button onClick={handleLogin} className="btn primary">{t("create")}</button>
                  </div>
                  <div className="small" style={{marginTop:8}}>حساب تجريبي: alice / amine (كلمة المرور 1234)</div>
                </div>
              ) : (
                <div>
                  <h3>{lang==='ar'?'مرحبًا، ':'Welcome, '}{db.users[userKey]?.name || userKey}</h3>
                  <div className="panel" style={{marginTop:8}}>
                    <div className="small">النقاط: <strong>{db.users[userKey]?.points || 0}</strong></div>
                    <div style={{marginTop:8}}>
                      <strong>مهام الأصدقاء العامة</strong>
                      { (db.users[userKey]?.friends||[]).length === 0 ? <div className="small">لا أصدقاء بعد</div> : db.users[userKey].friends.map(fn=>{
                        const f = db.users[fn]; return <div key={fn} style={{padding:8,borderRadius:12,background:'rgba(0,0,0,0.03)',marginTop:6}}>{f.name} — {(f.tasks||[]).filter(x=>x.public).length} مهام عامة</div>;
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div style={{height:12}} />

            {/* view container */}
            <div className="card" style={{marginTop:8}}>
              {view === 'dashboard' && (
                <div>
                  <h3>{t("dashboard")}</h3>
                  {/* simple dashboard */}
                  <div className="small">استخدم القوائم أعلاه للتنقل</div>
                </div>
              )}

              {view === 'tasks' && (
                <div>
                  <h3>{t("tasks")}</h3>
                  {userKey ? <TaskManager userKey={userKey} db={db} setDb={setDb} addTask={addTask} completeTask={completeTask} /> : <div className="small">سجل الدخول لإدارة المهام</div>}
                </div>
              )}

              {view === 'store' && (
                <div>
                  <h3>{t("store")}</h3>
                  <div className="task">ساعة مكالمات — 40 نقطة <button onClick={()=>{alert('نموذجي')}} className="btn">شراء</button></div>
                </div>
              )}

              {view === 'groups' && (
                <div>
                  <h3>{t("groups")}</h3>
                  <div className="small">إنشاء مجموعة يكلف 40 نقطة</div>
                </div>
              )}
            </div>
          </section>

          <aside>
            <div className="card">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                  <div className="small">الملف</div>
                  <div style={{fontWeight:700}}>{userKey? (db.users[userKey]?.name || userKey) : t("notSigned")}</div>
                </div>
                <div style={{textAlign:'right'}}>
                  <div className="small">نقاط</div>
                  <div style={{fontWeight:700}}>{userKey? (db.users[userKey]?.points || 0) : 0}</div>
                </div>
              </div>

              <div style={{marginTop:12}}>
                <input id="friendCode" placeholder="كود الحساب" style={{width:'100%',padding:8,borderRadius:12}} />
                <div style={{display:'flex',gap:8,marginTop:8}}>
                  <button onClick={()=>{
                    const val = document.getElementById('friendCode').value.trim();
                    if(!val) return alert('ألصق الكود');
                    const found = Object.values(db.users).find(u=>u.code===val);
                    if(!found) return alert('الكود غير موجود');
                    const copy = JSON.parse(JSON.stringify(db));
                    copy.users[userKey].friends = copy.users[userKey].friends || [];
                    if(copy.users[userKey].friends.includes(found.name)) return alert('موجود');
                    copy.users[userKey].friends.push(found.name);
                    setDb(copy); writeDB(copy); showToast('تم إضافة الصديق');
                  }} className="btn primary">أضف</button>
                  <button onClick={()=>{
                    const blob = new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = 'points_backup.json'; a.click(); URL.revokeObjectURL(url);
                  }} className="btn">نسخ نسخة احتياطية</button>
                </div>
              </div>
            </div>

            <div style={{height:12}} />

            <div className="card">
              <h4 style={{marginTop:0}}>قائمة المتصدرين</h4>
              {rankedStudents.slice(0,6).map((u,i)=>(
                <div key={u.name} className="leader-item">{`#${i+1} ${u.name}`} <span className="small">{u.points||0} pts</span></div>
              ))}
            </div>

            <div style={{height:12}} />

            <div className="card">
              <h4 style={{marginTop:0}}>إعدادات سريعة</h4>
              <div style={{display:'flex',gap:8}}>
                <button onClick={()=>setSettingsOpen(true)} className="btn">الإعدادات</button>
                <button onClick={()=>{ setUserKey(null); localStorage.removeItem('pp_user'); showToast('تم تسجيل الخروج'); }} className="btn btn.danger">خروج</button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* settings modal */}
      {settingsOpen && (
        <div style={{position:'fixed',inset:0,display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div onClick={()=>setSettingsOpen(false)} style={{position:'absolute',inset:0,backdropFilter:'blur(4px)',background:'rgba(2,6,23,0.28)'}} />
          <div style={{position:'relative',background:'var(--card)',padding:18,borderRadius:20,width:360,boxShadow:'0 16px 48px rgba(2,6,23,0.18)'}} onClick={e=>e.stopPropagation()}>
            <h3>{t("settings")}</h3>
            <div style={{marginTop:8}}>
              <label className="small">الاسم</label>
              <input defaultValue={userKey? (db.users[userKey]?.name || '') : ''} onBlur={(e)=>{
                if(!userKey) return;
                const copy = JSON.parse(JSON.stringify(db));
                copy.users[userKey].name = e.target.value || copy.users[userKey].name;
                setDb(copy); writeDB(copy); showToast('تم الحفظ');
              }} style={{width:'100%',padding:8,borderRadius:12}} />
            </div>

            <div style={{marginTop:8}}>
              <label className="small">الثيم</label>
              <div style={{display:'flex',gap:8,marginTop:6}}>
                <button onClick={()=>setTheme('light')} className="swatch" style={{padding:8,borderRadius:12}}>فاتح</button>
                <button onClick={()=>setTheme('dark')} className="swatch" style={{padding:8,borderRadius:12}}>داكن</button>
                <button onClick={()=>setTheme('gray')} className="swatch" style={{padding:8,borderRadius:12}}>رمادي</button>
                <button onClick={()=>setTheme('blue')} className="swatch" style={{padding:8,borderRadius:12}}>أزرق</button>
              </div>
            </div>

            <div style={{marginTop:8}}>
              <label className="small">اللغة</label>
              <select value={lang} onChange={(e)=>setLang(e.target.value)} style={{width:'100%',padding:8,borderRadius:12}}>
                <option value="ar">العربية</option>
                <option value="en">English</option>
              </select>
            </div>

            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button onClick={()=>{ setSettingsOpen(false); showToast('تم الحفظ'); }} className="btn primary">حفظ</button>
              <button onClick={()=>setSettingsOpen(false)} className="btn">إلغاء</button>
            </div>

            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button onClick={()=>{ setUserKey(null); setSettingsOpen(false); showToast('تم تسجيل الخروج'); }} className="btn btn.danger">تسجيل خروج</button>
            </div>
          </div>
        </div>
      )}

      {/* toast */}
      {toast && <div style={{position:'fixed',right:20,bottom:20,background:'#111',color:'#fff',padding:10,borderRadius:10}}>{toast}</div>}
    </div>
  );
}

/* TaskManager component */
function TaskManager({ userKey, db, setDb, addTask, completeTask }) {
  const [name, setName] = useState("");
  const [points, setPoints] = useState(5);
  const [isPublic, setIsPublic] = useState(true);

  function handleAdd() {
    if (!name.trim()) return alert("أدخل اسم المهمة");
    if (!points || points < 1) return alert("عدد النقاط مطلوب");
    if (points > 15) return alert("الحد 15");
    addTask(name.trim(), Number(points), isPublic);
    setName(""); setPoints(5);
  }

  const tasks = (db.users[userKey] && db.users[userKey].tasks) || [];

  return (
    <div>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="اسم المهمة" style={{flex:1,padding:8,borderRadius:12}} />
        <input type="number" value={points} onChange={e=>setPoints(e.target.value)} style={{width:80,padding:8,borderRadius:12}} />
        <label style={{display:'flex',gap:6,alignItems:'center'}}><input type="checkbox" checked={isPublic} onChange={e=>setIsPublic(e.target.checked)} /> عام</label>
        <button onClick={handleAdd} className="btn primary">أضف</button>
      </div>

      <div style={{marginTop:12}}>
        {tasks.slice().reverse().map(t=>(
          <div key={t.id} style={{display:'flex',justifyContent:'space-between',gap:8,padding:10,borderRadius:14,background:'rgba(0,0,0,0.03)',marginBottom:8}}>
            <div>
              <div style={{fontWeight:700}}>{t.name}</div>
              <div className="small">{t.points} pts • {t.public? 'عام':'خاص'}</div>
            </div>
            <div style={{display:'flex',gap:6}}>
              <button onClick={()=>completeTask(t.id)} className="btn primary">إكمال</button>
              <button onClick={()=>{
                if(!confirm('هل تريد الحذف؟')) return;
                const copy = JSON.parse(JSON.stringify(db));
                copy.users[userKey].tasks = copy.users[userKey].tasks.filter(x=>x.id!==t.id);
                setDb(copy); writeDB(copy);
              }} className="btn btn.danger">حذف</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
