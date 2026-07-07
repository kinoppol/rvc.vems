'use strict';
const { createElement: h, Component, useState, useEffect, useRef } = React;
const { createRoot } = ReactDOM;

// ── API helper ────────────────────────────────────────────────
async function api(path, opts = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'เกิดข้อผิดพลาด');
  return data;
}

// ── Theme (แดงเลือดหมู) ───────────────────────────────────────
function getTheme(dark) {
  return dark ? {
    // พื้นหลัง neutral gray — ไม่แดงเข้ม เพื่อสบายตา
    bg:'#18181b', sidebarBg:'#4c1010', sidebarBorder:'#6b2020',
    sidebarText:'#fca5a5', sidebarMuted:'#9b7575', sidebarActive:'#ffffff', sidebarActiveBg:'rgba(255,255,255,.12)',
    card:'#27272a', cardBorder:'#3f3f46', headerBg:'#1f1f23', headerBorder:'#3f3f46',
    text:'#f4f4f5', textSub:'#fecaca', textMuted:'#a1a1aa', divider:'#3f3f46',
    input:'#18181b', inputBorder:'#52525b', tableTh:'#1f1f23',
    tableEven:'#27272a', tableOdd:'#242428', tableHover:'#3f3f46',
    btnP:'#dc2626', btnPT:'#fff', btnS:'#3f3f46', btnST:'#a1a1aa',
    accent:'#f87171', accentBg:'rgba(248,113,113,.12)',
  } : {
    bg:'#fff5f5', sidebarBg:'#5a1212', sidebarBorder:'#7b1d1d',
    sidebarText:'#fca5a5', sidebarMuted:'#a86060', sidebarActive:'#ffffff', sidebarActiveBg:'rgba(255,255,255,.13)',
    card:'#ffffff', cardBorder:'#fecaca', headerBg:'#ffffff', headerBorder:'#fee2e2',
    text:'#5a1212', textSub:'#7b1d1d', textMuted:'#6b7280', divider:'#fee2e2',
    input:'#ffffff', inputBorder:'#fca5a5', tableTh:'#fff5f5',
    tableEven:'#ffffff', tableOdd:'#fff8f8', tableHover:'#fee2e2',
    btnP:'#991b1b', btnPT:'#fff', btnS:'#e2e8f0', btnST:'#4b5563',
    accent:'#991b1b', accentBg:'#fee2e2',
  };
}

function statusBadge(status, dark) {
  const m = {
    done:    dark?{bg:'#052e16',c:'#4ade80',b:'#166534',l:'✓ กรอกแล้ว'}:{bg:'#f0fdf4',c:'#15803d',b:'#86efac',l:'✓ กรอกแล้ว'},
    pending: dark?{bg:'#1c1917',c:'#fbbf24',b:'#78350f',l:'⏳ รอดำเนินการ'}:{bg:'#fffbeb',c:'#b45309',b:'#fde68a',l:'⏳ รอดำเนินการ'},
    overdue: dark?{bg:'#1c0a0a',c:'#f87171',b:'#7f1d1d',l:'⚠ เกินกำหนด'}:{bg:'#fef2f2',c:'#b91c1c',b:'#fca5a5',l:'⚠ เกินกำหนด'},
    none:    dark?{bg:'#1e293b',c:'#64748b',b:'#334155',l:'— ยังไม่ดำเนินการ'}:{bg:'#f8fafc',c:'#94a3b8',b:'#e2e8f0',l:'— ยังไม่ดำเนินการ'},
  };
  const s = m[status] || m.none;
  return { style:{background:s.bg,color:s.c,border:`1px solid ${s.b}`,borderRadius:20,padding:'3px 10px',fontSize:12,fontWeight:500,display:'inline-block',whiteSpace:'nowrap'}, label:s.l };
}

function actBadge(type) {
  const m = {
    save:   {background:'#dcfce7',color:'#15803d',borderRadius:4,padding:'2px 8px',fontSize:12},
    edit:   {background:'#dbeafe',color:'#1d4ed8',borderRadius:4,padding:'2px 8px',fontSize:12},
    assign: {background:'#fef3c7',color:'#92400e',borderRadius:4,padding:'2px 8px',fontSize:12},
    user:   {background:'#fae8ff',color:'#7e22ce',borderRadius:4,padding:'2px 8px',fontSize:12},
    login:  {background:'#f0fdf4',color:'#166534',borderRadius:4,padding:'2px 8px',fontSize:12},
    logout: {background:'#f8fafc',color:'#475569',borderRadius:4,padding:'2px 8px',fontSize:12},
  };
  return m[type] || m.save;
}

function actLabel(type) {
  const m = { save:'บันทึกข้อมูล', edit:'แก้ไขข้อมูล', assign:'มอบหมายงาน', user:'จัดการผู้ใช้', login:'เข้าสู่ระบบ', logout:'ออกจากระบบ' };
  return m[type] || type;
}

// ── Main App ──────────────────────────────────────────────────
class App extends Component {
  state = {
    themeMode: 'system',
    page: 'dashboard',
    round: 1,
    year: '2569',
    formItem: null,
    g2filter: 'all',
    toast: null,
    // data
    dashData: null,
    g1Items: [],
    g2Items: [],
    users: [],
    auditLog: [],
    // form
    formData: {},
    formFiles: [],
    formLoading: false,
    formSaving: false,
    // ui state
    loading: false,
    userModal: null,  // null | 'add' | {user obj}
    assignModal: null,
  };

  constructor(props) {
    super(props);
    try {
      const m = localStorage.getItem('evms_theme');
      if (m) this.state.themeMode = m;
    } catch(e) {}
  }

  componentDidMount() {
    this.loadDashboard();
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)')
            .addEventListener('change', () => this.forceUpdate());
    }
  }

  // ── helpers ─────────────────────────────────────────────────
  isDark() {
    const { themeMode } = this.state;
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch(e) { return false; }
  }

  go = (p) => {
    this.setState({ page: p, formItem: null });
    if (p === 'dashboard') this.loadDashboard();
    if (p === 'group1') this.loadItems(1);
    if (p === 'group2') this.loadItems(2);
    if (p === 'users') this.loadUsers();
    if (p === 'audit') this.loadAudit();
    if (p === 'assignments') this.loadItems(1).then(() => this.loadItems(2));
  };

  setRound = (r) => {
    this.setState({ round: r }, () => {
      const { page } = this.state;
      if (page === 'dashboard') this.loadDashboard();
      if (page === 'group1') this.loadItems(1);
      if (page === 'group2') this.loadItems(2);
    });
  };

  setTheme = (mode) => {
    this.setState({ themeMode: mode });
    try { localStorage.setItem('evms_theme', mode); } catch(e) {}
  };

  showToast = (msg, type = 'ok') => {
    this.setState({ toast: { msg, type } });
    setTimeout(() => this.setState({ toast: null }), 3200);
  };

  // ── data loaders ─────────────────────────────────────────────
  async loadDashboard() {
    const { round, year } = this.state;
    try {
      const d = await api(`/dashboard.php?round=${round}&year=${year}`);
      this.setState({ dashData: d });
    } catch(e) { this.showToast(e.message, 'warn'); }
  }

  async loadItems(group) {
    const { year } = this.state;
    try {
      const d = await api(`/items.php?group=${group}&year=${year}`);
      if (group === 1) this.setState({ g1Items: d.items });
      else             this.setState({ g2Items: d.items });
    } catch(e) { this.showToast(e.message, 'warn'); }
  }

  async loadUsers() {
    const { year } = this.state;
    try {
      const d = await api(`/users.php?year=${year}`);
      this.setState({ users: d.users });
    } catch(e) { this.showToast(e.message, 'warn'); }
  }

  async loadAudit() {
    try {
      const d = await api('/audit.php?limit=50');
      this.setState({ auditLog: d.log });
    } catch(e) { this.showToast(e.message, 'warn'); }
  }

  openForm = (item) => {
    this.setState({ page: 'form', formItem: item, formData: {}, formFiles: [], formLoading: true });
    const { round, year } = this.state;
    api(`/submissions.php?item_id=${item.id}&round=${round}&year=${year}`)
      .then(d => {
        this.setState({
          formData:    d.submission?.form_data || {},
          formFiles:   d.submission?.files || [],
          formLoading: false,
        });
      })
      .catch(() => this.setState({ formLoading: false }));
  };

  saveForm = async (item) => {
    const { round, year, formData } = this.state;
    this.setState({ formSaving: true });
    try {
      await api('/submissions.php', {
        method: 'POST',
        body: { item_id: item.id, round, year, status: 'done', form_data: formData },
      });
      // Refresh item list
      const group = item.id.startsWith('g2') ? 2 : 1;
      await this.loadItems(group);
      this.setState({ page: group === 1 ? 'group1' : 'group2', formItem: null, formSaving: false });
      this.showToast(`บันทึกข้อมูล "${item.title}" รอบ ${round} เรียบร้อยแล้ว`);
    } catch(e) {
      this.setState({ formSaving: false });
      this.showToast(e.message, 'warn');
    }
  };

  logout = async () => {
    try {
      await api('/auth.php?action=logout', { method: 'POST' });
    } catch(e) {}
    window.location.href = 'index.php';
  };

  // ── SIDEBAR ──────────────────────────────────────────────────
  rSidebar(t) {
    const { page, themeMode } = this.state;
    const dark = this.isDark();
    const nav = [
      {id:'dashboard',   ico:'⊞',  lbl:'หน้าหลัก'},
      {id:'group1',      ico:'📋', lbl:'ข้อมูลทั่วไป (กลุ่ม 1)'},
      {id:'group2',      ico:'📌', lbl:'ประเด็นติดตาม (กลุ่ม 2)'},
      {id:'assignments', ico:'👥', lbl:'มอบหมายผู้รับผิดชอบ'},
      {id:'report',      ico:'📄', lbl:'สร้างรายงาน'},
      {id:'users',       ico:'🔧', lbl:'จัดการผู้ใช้งาน'},
      {id:'audit',       ico:'📜', lbl:'ประวัติการแก้ไข'},
    ];
    return h('div',{style:{display:'flex',flexDirection:'column',height:'100%'}},
      h('div',{style:{padding:'16px 14px',borderBottom:`1px solid ${t.sidebarBorder}`}},
        h('div',{style:{display:'flex',alignItems:'center',gap:10,marginBottom:10}},
          h('div',{style:{width:36,height:36,background:'rgba(255,255,255,.12)',borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}},'🎓'),
          h('div',{},
            h('div',{style:{color:t.sidebarActive,fontWeight:700,fontSize:15,lineHeight:'1.2'}},'VEMS'),
            h('div',{style:{color:t.sidebarText,fontSize:11,marginTop:1}},'ระบบติดตามอาชีวศึกษา')
          )
        ),
        h('div',{style:{background:'rgba(255,255,255,.06)',borderRadius:7,padding:'7px 10px'}},
          h('div',{style:{color:t.sidebarMuted,fontSize:10,marginBottom:2}},'สถานศึกษา'),
          h('div',{style:{color:t.sidebarActive,fontSize:12,fontWeight:700,lineHeight:'1.35'}},'วิทยาลัยอาชีวศึกษาร้อยเอ็ด')
        )
      ),
      h('div',{style:{flex:1,overflowY:'auto',padding:'6px 8px'}},
        h('div',{style:{color:t.sidebarMuted,fontSize:10,fontWeight:700,letterSpacing:1,padding:'8px 8px 4px',textTransform:'uppercase'}},'เมนูหลัก'),
        ...nav.map(n=>h('div',{key:n.id,className:'nav-item',onClick:()=>this.go(n.id),style:{
          display:'flex',alignItems:'center',gap:10,padding:'8px 10px',borderRadius:7,marginBottom:2,
          background:page===n.id?t.sidebarActiveBg:'transparent',cursor:'pointer'
        }},
          h('span',{style:{fontSize:15,width:22,textAlign:'center',flexShrink:0}},n.ico),
          h('span',{style:{color:page===n.id?t.sidebarActive:t.sidebarText,fontSize:13,fontWeight:page===n.id?600:400}},n.lbl)
        ))
      ),
      h('div',{style:{padding:'10px 12px',borderTop:`1px solid ${t.sidebarBorder}`}},
        h('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:10}},
          h('div',{style:{width:30,height:30,borderRadius:'50%',background:'rgba(255,255,255,.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}},'👤'),
          h('div',{style:{flex:1,minWidth:0}},
            h('div',{style:{color:t.sidebarActive,fontSize:12,fontWeight:700,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},CURRENT_USER.name),
            h('div',{style:{color:t.sidebarMuted,fontSize:10}},CURRENT_USER.email)
          )
        ),
        h('div',{style:{marginBottom:8}},
          h('div',{style:{color:t.sidebarMuted,fontSize:9,fontWeight:700,letterSpacing:.5,textTransform:'uppercase',marginBottom:5}},'โหมดการแสดงผล'),
          h('div',{style:{display:'flex',gap:3}},
            ...['light','dark','system'].map(mode=>{
              const icons  = {light:'☀️',dark:'🌙',system:'🖥️'};
              const labels = {light:'สว่าง',dark:'มืด',system:'ระบบ'};
              const active = themeMode === mode;
              return h('button',{key:mode,onClick:()=>this.setTheme(mode),style:{
                flex:1,background:active?'rgba(255,255,255,.15)':'rgba(255,255,255,.03)',
                border:`1px solid ${active?'rgba(255,255,255,.3)':'transparent'}`,
                borderRadius:6,padding:'5px 2px',cursor:'pointer',
                display:'flex',flexDirection:'column',alignItems:'center',gap:1,transition:'all .15s'
              }},
                h('span',{style:{fontSize:13}},icons[mode]),
                h('span',{style:{color:active?t.sidebarActive:t.sidebarMuted,fontSize:9}},labels[mode])
              );
            })
          )
        ),
        h('button',{onClick:this.logout,className:'evms-btn',style:{
          width:'100%',background:'rgba(255,255,255,.05)',border:`1px solid ${t.sidebarBorder}`,
          borderRadius:6,padding:'6px',fontSize:12,color:t.sidebarMuted,cursor:'pointer',fontFamily:'inherit'
        }},'🚪 ออกจากระบบ')
      )
    );
  }

  // ── HEADER ───────────────────────────────────────────────────
  rHeader(t) {
    const { page, round, year } = this.state;
    const dark = this.isDark();
    const titles = {
      dashboard:'หน้าหลัก — ภาพรวมระบบ', group1:'กลุ่มที่ 1 — ข้อมูลทั่วไปของสถานศึกษา',
      group2:'กลุ่มที่ 2 — กรอบประเด็นการติดตาม', form:'กรอกข้อมูล',
      assignments:'มอบหมายผู้รับผิดชอบข้อมูล', report:'สร้างรายงานสรุป',
      users:'จัดการผู้ใช้งาน', audit:'ประวัติการแก้ไข (Audit Log)',
    };
    return h('div',{style:{display:'flex',alignItems:'center',flex:1,gap:10}},
      h('h1',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text,flex:1}},titles[page]||'VEMS'),
      h('div',{style:{display:'flex',background:t.tableTh,borderRadius:8,padding:3,gap:2,border:`1px solid ${t.cardBorder}`}},
        ...[1,2].map(r=>h('button',{key:r,className:'evms-btn',onClick:()=>this.setRound(r),style:{
          background:round===r?(dark?'#dc2626':'#991b1b'):'transparent',
          color:round===r?'#fff':t.textMuted,border:'none',borderRadius:6,
          padding:'4px 14px',fontSize:12,fontWeight:600,cursor:'pointer'
        }},`รอบ ${r}`))
      ),
      h('div',{style:{background:t.tableTh,border:`1px solid ${t.cardBorder}`,borderRadius:6,padding:'4px 12px',fontSize:12,color:t.text,fontWeight:600}},`ปีงบ ${year}`),
      round===1
        ? h('div',{style:{display:'flex',alignItems:'center',gap:5,background:'#fffbeb',border:'1px solid #fde68a',borderRadius:6,padding:'4px 10px'}},
            h('span',{style:{fontSize:12,color:'#92400e'}},'⏰'),
            h('span',{style:{fontSize:12,color:'#92400e',fontWeight:600}},'ครบกำหนด 30 มิ.ย. 2569'))
        : h('div',{style:{display:'flex',alignItems:'center',gap:5,background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:6,padding:'4px 10px'}},
            h('span',{style:{fontSize:12,color:'#1d4ed8'}},'📅'),
            h('span',{style:{fontSize:12,color:'#1d4ed8',fontWeight:600}},'ครบกำหนด 30 ก.ย. 2569'))
    );
  }

  // ── DASHBOARD ─────────────────────────────────────────────────
  rDashboard(t) {
    const { round, dashData } = this.state;
    const dark = this.isDark();
    if (!dashData) return h('div',{style:{padding:22,color:t.textMuted}},'กำลังโหลด…');
    const { counts, total, pct, groups, activity } = dashData;
    const done=counts.done||0, pending=counts.pending||0, overdue=counts.overdue||0, none=counts.none||0;
    const g1 = groups[1]||{done:0}, g2 = groups[2]||{done:0};

    const KPI=[
      {lbl:'ทั้งหมด',val:total,sub:'ประเด็น',ico:'📊',bg:'#eff6ff',c:'#2563eb'},
      {lbl:'กรอกแล้ว',val:done,sub:`${pct}%`,ico:'✅',bg:dark?'#052e16':'#f0fdf4',c:dark?'#4ade80':'#15803d'},
      {lbl:'รอดำเนินการ',val:pending,sub:'ต้องดำเนินการ',ico:'⏳',bg:'#fffbeb',c:'#d97706'},
      {lbl:'เกินกำหนด',val:overdue,sub:'ต้องแก้ไขด่วน',ico:'⚠️',bg:'#fef2f2',c:'#dc2626'},
    ];

    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:18}},
        ...KPI.map((k,i)=>h('div',{key:i,style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'16px 18px',position:'relative',overflow:'hidden',boxShadow:'0 1px 3px rgba(0,0,0,.04)'}},
          h('div',{style:{position:'absolute',top:0,left:0,right:0,height:3,background:k.c}}),
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginTop:4}},
            h('div',{},
              h('div',{style:{fontSize:12,color:t.textMuted,marginBottom:5}},k.lbl),
              h('div',{style:{fontSize:32,fontWeight:800,color:k.c,lineHeight:'1'}},k.val),
              h('div',{style:{fontSize:11,color:t.textMuted,marginTop:3}},k.sub)
            ),
            h('div',{style:{width:40,height:40,background:k.bg,borderRadius:9,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}},k.ico)
          )
        ))
      ),
      h('div',{style:{display:'grid',gridTemplateColumns:'1fr 300px',gap:14,marginBottom:18}},
        h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:18}},
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}},
            h('h3',{style:{margin:0,fontSize:14,fontWeight:700,color:t.text}},`ความก้าวหน้า รอบที่ ${round}`),
            h('span',{style:{fontSize:12,color:t.textMuted}},round===1?'ครบกำหนด 30 มิ.ย. 2569':'ครบกำหนด 30 ก.ย. 2569')
          ),
          h('div',{style:{marginBottom:14}},
            h('div',{style:{display:'flex',justifyContent:'space-between',marginBottom:5}},
              h('span',{style:{fontSize:13,color:t.text}},'ภาพรวมการกรอกข้อมูล'),
              h('span',{style:{fontSize:13,fontWeight:700,color:t.accent}},`${pct}%`)
            ),
            h('div',{style:{background:t.tableTh,borderRadius:99,height:10,overflow:'hidden'}},
              h('div',{style:{height:'100%',width:`${pct}%`,background:'linear-gradient(90deg,#991b1b,#f87171)',borderRadius:99,transition:'width .5s'}})
            ),
            h('div',{style:{display:'flex',flexWrap:'wrap',gap:12,marginTop:8}},
              ...['กรอกแล้ว','รอดำเนินการ','เกินกำหนด','ยังไม่ดำเนินการ'].map((l,i)=>{
                const cs=['#16a34a','#d97706','#dc2626','#94a3b8'],vs=[done,pending,overdue,none];
                return h('div',{key:i,style:{display:'flex',alignItems:'center',gap:5}},
                  h('span',{style:{width:8,height:8,borderRadius:'50%',background:cs[i],display:'inline-block'}}),
                  h('span',{style:{fontSize:11,color:t.textMuted}},`${l} (${vs[i]})`)
                );
              })
            )
          ),
          h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}},
            ...[
              {lbl:'กลุ่มที่ 1: ข้อมูลทั่วไป',   gc:g1, page:'group1', total:9},
              {lbl:'กลุ่มที่ 2: ประเด็นติดตาม', gc:g2, page:'group2', total:7},
            ].map((g,i)=>{
              const gdone  = g.gc.done||0;
              const gTotal = g.total;
              return h('div',{key:i,onClick:()=>this.go(g.page),style:{background:t.tableTh,borderRadius:8,padding:'12px 14px',cursor:'pointer'}},
                h('div',{style:{fontSize:12,fontWeight:600,color:t.text,marginBottom:7}},g.lbl),
                h('div',{style:{display:'flex',alignItems:'center',gap:8}},
                  h('div',{style:{flex:1,background:t.divider,borderRadius:99,height:6,overflow:'hidden'}},
                    h('div',{style:{height:'100%',width:`${gTotal>0?Math.round(gdone/gTotal*100):0}%`,background:t.accent,borderRadius:99}})
                  ),
                  h('span',{style:{fontSize:12,fontWeight:700,color:t.text,flexShrink:0}},`${gdone}/${gTotal}`)
                )
              );
            })
          )
        ),
        h('div',{style:{display:'flex',flexDirection:'column',gap:12}},
          h('div',{style:{background:round===1?'#fffbeb':'#eff6ff',border:`1px solid ${round===1?'#fde68a':'#bfdbfe'}`,borderRadius:12,padding:16}},
            h('div',{style:{fontSize:10,fontWeight:700,color:round===1?'#92400e':'#1d4ed8',marginBottom:3,textTransform:'uppercase',letterSpacing:.5}},`รอบที่ ${round} — กำหนดส่ง`),
            h('div',{style:{fontSize:24,fontWeight:800,color:round===1?'#b45309':'#1d4ed8'}},round===1?'30 มิ.ย. 2569':'30 ก.ย. 2569'),
            h('div',{style:{fontSize:12,color:round===1?'#92400e':'#3b82f6',marginTop:3}},round===1?'⏰ เหลือ 4 วัน':'📅 เหลือ 96 วัน')
          ),
          h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:16,flex:1}},
            h('div',{style:{fontSize:13,fontWeight:700,color:t.text,marginBottom:10}},'สถิติรอบนี้'),
            ...[{l:'กรอกครบ',n:done,c:'#16a34a'},{l:'รอดำเนินการ',n:pending,c:'#d97706'},{l:'เกินกำหนด',n:overdue,c:'#dc2626'},{l:'ยังไม่มอบหมาย',n:none,c:'#94a3b8'}].map((s,i)=>
              h('div',{key:i,style:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'5px 0',borderBottom:i<3?`1px solid ${t.divider}`:'none'}},
                h('div',{style:{display:'flex',alignItems:'center',gap:7}},
                  h('span',{style:{width:9,height:9,borderRadius:'50%',background:s.c,display:'inline-block'}}),
                  h('span',{style:{fontSize:12,color:t.text}},s.l)
                ),
                h('span',{style:{fontSize:15,fontWeight:700,color:s.c}},s.n)
              )
            )
          )
        )
      ),
      // Recent activity table
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:18}},
        h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}},
          h('h3',{style:{margin:0,fontSize:14,fontWeight:700,color:t.text}},'กิจกรรมล่าสุด'),
          h('button',{onClick:()=>this.go('audit'),className:'evms-btn',style:{background:'transparent',border:`1px solid ${t.cardBorder}`,borderRadius:6,padding:'4px 12px',fontSize:11,color:t.textMuted,cursor:'pointer'}},'ดูทั้งหมด →')
        ),
        h('table',{style:{width:'100%',borderCollapse:'collapse'}},
          h('thead',{},h('tr',{},
            ...['เวลา/วันที่','ผู้ดำเนินการ','การกระทำ','รายการ','รอบ'].map((c,i)=>
              h('th',{key:i,style:{padding:'7px 12px',textAlign:'left',fontSize:11,fontWeight:600,color:t.textMuted,background:t.tableTh,borderBottom:`1px solid ${t.divider}`}},c)
            )
          )),
          h('tbody',{},
            ...(activity||[]).slice(0,5).map((row,i)=>{
              const dt = new Date(row.created_at);
              const ts = dt.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
              const dt2= dt.toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'});
              return h('tr',{key:i,
                onMouseEnter:e=>e.currentTarget.style.background=t.tableHover,
                onMouseLeave:e=>e.currentTarget.style.background=i%2===0?t.tableEven:t.tableOdd,
                style:{background:i%2===0?t.tableEven:t.tableOdd}},
                h('td',{style:{padding:'8px 12px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`,lineHeight:'1.4'}},
                  h('div',{},ts+' น.'), h('div',{},dt2)),
                h('td',{style:{padding:'8px 12px',fontSize:12,fontWeight:500,color:t.text,borderBottom:`1px solid ${t.divider}`}},row.user_name),
                h('td',{style:{padding:'8px 12px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:actBadge(row.action)},actLabel(row.action))),
                h('td',{style:{padding:'8px 12px',fontSize:12,color:t.text,borderBottom:`1px solid ${t.divider}`}},row.item_title||'—'),
                h('td',{style:{padding:'8px 12px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.round?`รอบ ${row.round}`:'—')
              );
            })
          )
        )
      )
    );
  }

  // ── GROUP TABLE (reused for group1 & group2) ──────────────────
  rItemTable(t, items, group) {
    const { round } = this.state;
    const dark = this.isDark();
    const done = items.filter(i=>i[`r${round}`]==='done').length;
    const isG2 = group === 2;

    const cols = isG2
      ? ['ที่','ประเด็น / โครงการ','ประเภท','ผู้รับผิดชอบ','แผนก','สถานะ รอบ 1','สถานะ รอบ 2','จัดการ']
      : ['ที่','หัวข้อ / รายละเอียด','ผู้รับผิดชอบ','แผนก/งาน','สถานะ รอบ 1','สถานะ รอบ 2','จัดการ'];

    return h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,overflow:'hidden'}},
      h('table',{style:{width:'100%',borderCollapse:'collapse'}},
        h('thead',{},h('tr',{},
          ...cols.map((c,i)=>h('th',{key:i,style:{padding:'10px 14px',textAlign:'left',fontSize:11,fontWeight:700,color:t.textMuted,background:t.tableTh,borderBottom:`2px solid ${t.divider}`,whiteSpace:'nowrap'}},c))
        )),
        h('tbody',{},
          ...items.map((row,i)=>{
            const s1=statusBadge(row.r1,dark), s2=statusBadge(row.r2,dark);
            const typeBadge = isG2
              ? (row.type==='project'
                  ? h('span',{style:{background:'#eff6ff',color:'#1d4ed8',border:'1px solid #bfdbfe',borderRadius:20,padding:'2px 9px',fontSize:11}},'🔵 โครงการ')
                  : h('span',{style:{background:'#faf5ff',color:'#7e22ce',border:'1px solid #e9d5ff',borderRadius:20,padding:'2px 9px',fontSize:11}},'🟣 เป้าหมาย'))
              : null;

            const cells = [
              h('td',{key:'no',style:{padding:'9px 14px',fontSize:12,fontWeight:700,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.no),
              h('td',{key:'title',style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`,minWidth:180}},
                h('div',{style:{fontSize:13,fontWeight:600,color:t.text}},row.title),
                h('div',{style:{fontSize:11,color:t.textMuted,marginTop:2}},row.sub)
              ),
              ...(isG2 ? [h('td',{key:'type',style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},typeBadge)] : []),
              h('td',{key:'assignee',style:{padding:'9px 14px',fontSize:12,color:row.assignee==='—'?t.textMuted:t.text,borderBottom:`1px solid ${t.divider}`,whiteSpace:'nowrap'}},row.assignee),
              h('td',{key:'dept',style:{padding:'9px 14px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`,whiteSpace:'nowrap'}},row.dept),
              h('td',{key:'s1',style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:s1.style},s1.label)),
              h('td',{key:'s2',style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:s2.style},s2.label)),
              h('td',{key:'act',style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},
                h('button',{className:'evms-btn',onClick:()=>this.openForm(row),style:{background:t.accentBg,color:t.accent,border:`1px solid ${dark?'#3d1515':'#fca5a5'}`,borderRadius:6,padding:'5px 12px',fontSize:12,fontWeight:600,cursor:'pointer'}},'กรอกข้อมูล')
              ),
            ];
            return h('tr',{key:row.id,
              onMouseEnter:e=>e.currentTarget.style.background=t.tableHover,
              onMouseLeave:e=>e.currentTarget.style.background=i%2===0?t.tableEven:t.tableOdd,
              style:{background:i%2===0?t.tableEven:t.tableOdd,cursor:'pointer'}},
              ...cells
            );
          })
        )
      )
    );
  }

  rGroup1(t) {
    const { round, g1Items } = this.state;
    if (!g1Items.length) this.loadItems(1);
    const done = g1Items.filter(i=>i[`r${round}`]==='done').length;
    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'13px 18px',marginBottom:14,display:'flex',alignItems:'center',justifyContent:'space-between'}},
        h('div',{},
          h('h2',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text}},'กลุ่มที่ 1 — ข้อมูลทั่วไปของสถานศึกษา'),
          h('p',{style:{margin:'3px 0 0',fontSize:12,color:t.textMuted}},'ข้อมูลพื้นฐาน สถิติตัวเลข ผลการประเมิน และบริบทโดยรอบ ปีงบประมาณ 2569')
        ),
        h('div',{style:{textAlign:'right'}},
          h('div',{style:{fontSize:28,fontWeight:800,color:t.accent}},`${done}/${g1Items.length}`),
          h('div',{style:{fontSize:11,color:t.textMuted}},`รอบที่ ${round} — กรอกแล้ว`)
        )
      ),
      this.rItemTable(t, g1Items, 1)
    );
  }

  rGroup2(t) {
    const { round, g2Items, g2filter } = this.state;
    if (!g2Items.length) this.loadItems(2);
    const items = g2filter==='all' ? g2Items : g2Items.filter(i=>i.type===g2filter);
    const done  = g2Items.filter(i=>i[`r${round}`]==='done').length;
    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'13px 18px',marginBottom:14,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:8}},
        h('div',{},
          h('h2',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text}},'กลุ่มที่ 2 — กรอบประเด็นการติดตาม'),
          h('p',{style:{margin:'3px 0 0',fontSize:12,color:t.textMuted}},'โครงการเชิงนโยบาย และเป้าหมายตัวชี้วัด ปีงบประมาณ 2569')
        ),
        h('div',{style:{display:'flex',gap:7,alignItems:'center'}},
          ...['all','project','target'].map(f=>{
            const lb = {all:'ทั้งหมด',project:'โครงการ',target:'เป้าหมาย'};
            const active = g2filter===f;
            return h('button',{key:f,className:'evms-btn',onClick:()=>this.setState({g2filter:f}),style:{
              background:active?t.accentBg:t.tableTh,
              color:active?t.accent:t.textMuted,
              border:`1px solid ${active?t.inputBorder:t.divider}`,
              borderRadius:6,padding:'4px 12px',fontSize:12,fontWeight:600,cursor:'pointer'
            }},lb[f]);
          }),
          h('span',{style:{fontSize:24,fontWeight:800,color:t.accent,marginLeft:6}},`${done}/${g2Items.length}`),
          h('span',{style:{fontSize:11,color:t.textMuted}},`รอบ ${round}`)
        )
      ),
      this.rItemTable(t, items, 2)
    );
  }

  // ── FORM ──────────────────────────────────────────────────────
  rForm(t, item) {
    if (!item) return this.rGroup1(t);
    const { round, formData, formFiles, formLoading, formSaving } = this.state;
    const dark = this.isDark();
    const isG2 = item.id.startsWith('g2');
    const sb   = statusBadge(item[`r${round}`] || 'none', dark);

    const set = (id, v) => this.setState(s => ({ formData: { ...s.formData, [id]: v } }));
    const val = (id) => formData[id] || '';

    const inp = {background:t.input,border:`1px solid ${t.inputBorder}`,borderRadius:7,padding:'8px 12px',fontSize:13,color:t.text,width:'100%',fontFamily:"'Sarabun',sans-serif",outline:'none'};
    const lbl = (text, req) => h('label',{style:{display:'block',fontSize:12,fontWeight:600,color:t.text,marginBottom:5}},
      text, req && h('span',{style:{color:'#dc2626',marginLeft:2}},'*'));

    let fields;
    if (!isG2) {
      if (item.no === '1.1') {
        fields = h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}},
          ...[
            {id:'plan_pvch1',lbl:'แผนการรับ ปวช.1 (คน)',ph:'เช่น 200'},
            {id:'actual_pvch1',lbl:'รับจริง ปวช.1 (คน)',ph:'เช่น 185'},
            {id:'plan_pvs1',lbl:'แผนการรับ ปวส.1 (คน)',ph:'เช่น 120'},
            {id:'actual_pvs1',lbl:'รับจริง ปวส.1 (คน)',ph:'เช่น 108'},
            {id:'twi_pvch1',lbl:'ทวิภาคี ปวช.1 (คน)',ph:'เช่น 45'},
            {id:'twi_pvs1',lbl:'ทวิภาคี ปวส.1 (คน)',ph:'เช่น 30'},
          ].map((f,i)=>h('div',{key:i},lbl(f.lbl,true),h('input',{type:'number',placeholder:f.ph,value:val(f.id),onChange:e=>set(f.id,e.target.value),style:inp})))
        );
      } else if (item.no === '1.5') {
        fields = h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:16}},
          ...[
            {id:'total',lbl:'จำนวนผู้เข้าสอบ (คน)',ph:''},
            {id:'pass',lbl:'ผ่านเกณฑ์ระดับประเทศ (คน)',ph:''},
            {id:'pct',lbl:'ร้อยละผู้สอบผ่าน',ph:'เช่น 63.5'},
          ].map((f,i)=>h('div',{key:i},lbl(f.lbl,true),h('input',{type:'number',placeholder:f.ph,value:val(f.id),onChange:e=>set(f.id,e.target.value),style:inp})))
        );
      } else {
        fields = h('div',{style:{display:'grid',gap:14}},
          h('div',{},lbl('ผลการดำเนินงาน / ข้อมูลเชิงปริมาณ',true),
            h('input',{type:'text',value:val('result'),onChange:e=>set('result',e.target.value),placeholder:'ระบุตัวเลขหรือข้อมูลหลัก',style:inp})),
          h('div',{},lbl('ร้อยละ / ค่าเป้าหมาย'),
            h('input',{type:'number',value:val('pct'),onChange:e=>set('pct',e.target.value),placeholder:'0.00',style:inp})),
          h('div',{},lbl('รายละเอียดและหมายเหตุ'),
            h('textarea',{value:val('detail'),onChange:e=>set('detail',e.target.value),placeholder:'อธิบายผลการดำเนินงาน',rows:3,style:{...inp,resize:'vertical'}})),
          h('div',{},lbl('ปัญหาและอุปสรรค'),
            h('textarea',{value:val('problem'),onChange:e=>set('problem',e.target.value),placeholder:'ระบุปัญหา (ถ้ามี)',rows:2,style:{...inp,resize:'vertical'}}))
        );
      }
    } else {
      if (round === 1) {
        fields = h('div',{style:{display:'grid',gap:14}},
          h('div',{},
            lbl('สถานะการดำเนินงาน',true),
            h('select',{value:val('status'),onChange:e=>set('status',e.target.value),style:{...inp,padding:'8px 10px'}},
              h('option',{value:''},'— เลือกสถานะ —'),
              h('option',{value:'plan'},'จัดเตรียมแผน/เตรียมการ'),
              h('option',{value:'prog50'},'อยู่ระหว่างดำเนินการ (< 50%)'),
              h('option',{value:'prog75'},'อยู่ระหว่างดำเนินการ (50–75%)'),
              h('option',{value:'done'},'เสร็จสิ้นแล้ว')
            )
          ),
          h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}},
            h('div',{},lbl('งบประมาณจาก สอศ. (บาท)'),
              h('input',{type:'number',value:val('budget'),onChange:e=>set('budget',e.target.value),placeholder:'0',style:inp})),
            h('div',{},lbl('ร้อยละการเบิกจ่าย'),
              h('input',{type:'number',value:val('disbursement'),onChange:e=>set('disbursement',e.target.value),placeholder:'0.00',style:inp}))
          ),
          h('div',{},lbl('ข้อจำกัดและอุปสรรค'),
            h('textarea',{value:val('obstacles'),onChange:e=>set('obstacles',e.target.value),placeholder:'ด้านนโยบาย งบประมาณ บุคลากร วัสดุอุปกรณ์ ฯลฯ',rows:3,style:{...inp,resize:'vertical'}}))
        );
      } else {
        fields = h('div',{style:{display:'grid',gap:14}},
          h('div',{},lbl('ผลผลิต (Outputs)',true),
            h('textarea',{value:val('outputs'),onChange:e=>set('outputs',e.target.value),placeholder:'จำนวนครู/ผู้เรียน/บุคลากรที่ได้รับการพัฒนา',rows:2,style:{...inp,resize:'vertical'}})),
          h('div',{},
            lbl('ระดับผลสำเร็จ (Outcomes)'),
            h('select',{value:val('outcome'),onChange:e=>set('outcome',e.target.value),style:{...inp,padding:'8px 10px'}},
              h('option',{value:''},'— เลือกระดับ —'),
              h('option',{value:'5'},'มากที่สุด (5)'),h('option',{value:'4'},'มาก (4)'),
              h('option',{value:'3'},'ปานกลาง (3)'),h('option',{value:'2'},'น้อย (2)'),
              h('option',{value:'1'},'ต้องปรับปรุง (1)')
            )
          ),
          h('div',{},lbl('ร้อยละการเบิกจ่าย ณ 15 ก.ย.'),
            h('input',{type:'number',value:val('budget_pct'),onChange:e=>set('budget_pct',e.target.value),placeholder:'0.00',style:inp})),
          h('div',{},lbl('ปัญหาและอุปสรรคสะสม'),
            h('textarea',{value:val('problems'),onChange:e=>set('problems',e.target.value),placeholder:'สรุปปัญหาตลอดการดำเนินงาน',rows:3,style:{...inp,resize:'vertical'}}))
        );
      }
    }

    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:14,fontSize:12,color:t.textMuted}},
        h('span',{onClick:()=>this.go(isG2?'group2':'group1'),style:{cursor:'pointer',color:t.accent,fontWeight:600}},isG2?'กลุ่มที่ 2':'กลุ่มที่ 1'),
        h('span',{},'›'), h('span',{style:{color:t.text}},item.title)
      ),
      formLoading
        ? h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:40,textAlign:'center',color:t.textMuted}},'กำลังโหลดข้อมูล…')
        : h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,overflow:'hidden'}},
          h('div',{style:{padding:'16px 20px',borderBottom:`1px solid ${t.divider}`,display:'flex',justifyContent:'space-between',alignItems:'flex-start'}},
            h('div',{},
              h('div',{style:{fontSize:10,fontWeight:700,letterSpacing:1,color:t.accent,marginBottom:3,textTransform:'uppercase'}},`ประเด็น ${item.no}`),
              h('h2',{style:{margin:0,fontSize:17,fontWeight:700,color:t.text}},item.title),
              h('p',{style:{margin:'4px 0 0',fontSize:12,color:t.textMuted}},item.sub)
            ),
            h('div',{style:{display:'flex',gap:8,alignItems:'center',flexShrink:0}},
              h('span',{style:{fontSize:12,color:t.textMuted}},'ผู้รับผิดชอบ:'),
              h('span',{style:{fontSize:12,fontWeight:600,color:t.text}},item.assignee),
              h('span',{style:sb.style},sb.label)
            )
          ),
          h('div',{style:{padding:'0 20px',borderBottom:`1px solid ${t.divider}`,display:'flex'}},
            ...[1,2].map(r=>h('button',{key:r,onClick:()=>this.setRound(r),style:{
              background:'transparent',border:'none',
              borderBottom:round===r?`3px solid ${t.accent}`:'3px solid transparent',
              padding:'9px 16px',fontSize:13,fontWeight:round===r?700:400,
              color:round===r?t.accent:t.textMuted,cursor:'pointer',marginBottom:-1,fontFamily:'inherit'
            }},`รอบที่ ${r} (${r===1?'30 มิ.ย.':'30 ก.ย.'})`)
            )
          ),
          h('div',{style:{padding:20}},
            fields,
            h(FileDropZone, {
              t, round, year: this.state.year, itemId: item.id,
              existingFiles: formFiles,
              onUploaded: (f) => this.setState(s=>({ formFiles: [...s.formFiles, f] })),
              onToast: this.showToast,
            }),
            h('div',{style:{display:'flex',gap:10,marginTop:18,justifyContent:'flex-end'}},
              h('button',{onClick:()=>this.go(isG2?'group2':'group1'),className:'evms-btn',style:{background:t.btnS,color:t.btnST,border:'none',borderRadius:8,padding:'8px 22px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'ยกเลิก'),
              h('button',{onClick:()=>this.saveForm(item),disabled:formSaving,className:'evms-btn',style:{background:t.btnP,color:t.btnPT,border:'none',borderRadius:8,padding:'8px 26px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit',display:'flex',alignItems:'center',gap:7}},
                formSaving ? h('span',{className:'spinner'}) : '💾',
                formSaving ? 'กำลังบันทึก…' : 'บันทึกข้อมูล'
              )
            )
          )
        )
    );
  }

  // ── ASSIGNMENTS ───────────────────────────────────────────────
  rAssignments(t) {
    const { g1Items, g2Items, users } = this.state;
    const allItems = [...g1Items, ...g2Items];

    if (!users.length) this.loadUsers();

    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'13px 18px',marginBottom:16,display:'flex',alignItems:'center',justifyContent:'space-between'}},
        h('div',{},
          h('h2',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text}},'มอบหมายผู้รับผิดชอบข้อมูล'),
          h('p',{style:{margin:'3px 0 0',fontSize:12,color:t.textMuted}},`รายการทั้งหมด ${allItems.length} ประเด็น`)
        )
      ),
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,overflow:'hidden'}},
        h('table',{style:{width:'100%',borderCollapse:'collapse'}},
          h('thead',{},h('tr',{},
            ...['ที่','ประเด็น','ผู้รับผิดชอบ','แผนก','สถานะ รอบ 1','จัดการ'].map((c,i)=>
              h('th',{key:i,style:{padding:'10px 14px',textAlign:'left',fontSize:11,fontWeight:700,color:t.textMuted,background:t.tableTh,borderBottom:`2px solid ${t.divider}`,whiteSpace:'nowrap'}},c)
            )
          )),
          h('tbody',{},
            ...allItems.map((row,i)=>{
              const dark = this.isDark();
              const s1 = statusBadge(row.r1, dark);
              return h('tr',{key:row.id,
                onMouseEnter:e=>e.currentTarget.style.background=t.tableHover,
                onMouseLeave:e=>e.currentTarget.style.background=i%2===0?t.tableEven:t.tableOdd,
                style:{background:i%2===0?t.tableEven:t.tableOdd}},
                h('td',{style:{padding:'9px 14px',fontSize:12,fontWeight:700,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.no),
                h('td',{style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`,minWidth:160}},
                  h('div',{style:{fontSize:13,fontWeight:600,color:t.text}},row.title)
                ),
                h('td',{style:{padding:'9px 14px',fontSize:12,color:row.assignee==='—'?t.textMuted:t.text,borderBottom:`1px solid ${t.divider}`}},row.assignee),
                h('td',{style:{padding:'9px 14px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.dept),
                h('td',{style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:s1.style},s1.label)),
                h('td',{style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},
                  CURRENT_USER.is_admin ? h('button',{className:'evms-btn',onClick:()=>this.setState({assignModal:{item:row}}),style:{background:t.accentBg,color:t.accent,border:`1px solid ${t.inputBorder}`,borderRadius:6,padding:'5px 10px',fontSize:11,fontWeight:600,cursor:'pointer'}},'✏️ มอบหมาย') : null
                )
              );
            })
          )
        )
      ),
      this.state.assignModal ? this.rAssignModal(t) : null
    );
  }

  rAssignModal(t) {
    const { assignModal, users } = this.state;
    const item = assignModal.item;
    return h('div',{style:{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'},onClick:()=>this.setState({assignModal:null})},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:14,padding:24,width:400,boxShadow:'0 20px 60px rgba(0,0,0,.3)'},onClick:e=>e.stopPropagation()},
        h('h3',{style:{margin:'0 0 16px',fontSize:15,fontWeight:700,color:t.text}},`มอบหมาย: ${item.title}`),
        h('select',{id:'assignSelect',defaultValue:item.user_id||'',style:{width:'100%',background:t.input,border:`1px solid ${t.inputBorder}`,borderRadius:7,padding:'9px 12px',fontSize:13,color:t.text,fontFamily:'inherit',outline:'none',marginBottom:16}},
          h('option',{value:''},'— ไม่ได้มอบหมาย —'),
          ...users.map(u=>h('option',{key:u.id,value:u.id},`${u.name} (${u.dept})`))
        ),
        h('div',{style:{display:'flex',gap:10,justifyContent:'flex-end'}},
          h('button',{onClick:()=>this.setState({assignModal:null}),className:'evms-btn',style:{background:t.btnS,color:t.btnST,border:'none',borderRadius:7,padding:'8px 18px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'ยกเลิก'),
          h('button',{onClick:async()=>{
            const uid = document.getElementById('assignSelect').value;
            try {
              await api('/assignments.php', {method:'PUT',body:{item_id:item.id,user_id:uid||null}});
              this.setState({assignModal:null});
              await this.loadItems(item.id.startsWith('g2')?2:1);
              this.showToast('มอบหมายงานเรียบร้อยแล้ว');
            } catch(e) { this.showToast(e.message,'warn'); }
          },className:'evms-btn',style:{background:t.btnP,color:t.btnPT,border:'none',borderRadius:7,padding:'8px 22px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'บันทึก')
        )
      )
    );
  }

  // ── REPORT ────────────────────────────────────────────────────
  rReport(t) {
    const { round, year, g1Items, g2Items, dashData } = this.state;
    const dark = this.isDark();
    if (!g1Items.length) this.loadItems(1);
    if (!g2Items.length) this.loadItems(2);
    const allItems = [...g1Items,...g2Items];
    const done    = allItems.filter(i=>i[`r${round}`]==='done').length;
    const pending = allItems.filter(i=>i[`r${round}`]==='pending').length;
    const overdue = allItems.filter(i=>i[`r${round}`]==='overdue').length;

    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{display:'grid',gridTemplateColumns:'240px 1fr',gap:14}},
        h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:18}},
          h('h3',{style:{margin:'0 0 14px',fontSize:13,fontWeight:700,color:t.text}},'⚙️ ตั้งค่ารายงาน'),
          h('div',{style:{marginBottom:13}},
            h('label',{style:{display:'block',fontSize:11,fontWeight:600,color:t.text,marginBottom:5}},'ปีงบประมาณ'),
            h('select',{value:year,onChange:e=>this.setState({year:e.target.value}),style:{width:'100%',background:t.input,border:`1px solid ${t.inputBorder}`,borderRadius:6,padding:'7px 9px',fontSize:12,color:t.text,outline:'none',fontFamily:'inherit'}},
              h('option',{value:'2568'},'ปีงบประมาณ 2568'),
              h('option',{value:'2569'},'ปีงบประมาณ 2569')
            )
          ),
          h('div',{style:{marginBottom:14}},
            h('label',{style:{display:'block',fontSize:11,fontWeight:600,color:t.text,marginBottom:6}},'รอบการรายงาน'),
            ...[1,2].map(r=>h('label',{key:r,style:{display:'flex',alignItems:'center',gap:8,padding:'6px 7px',borderRadius:6,background:round===r?t.accentBg:'transparent',marginBottom:3,cursor:'pointer'}},
              h('input',{type:'radio',name:'rr',checked:round===r,onChange:()=>this.setRound(r),style:{accentColor:t.accent}}),
              h('div',{},
                h('div',{style:{fontSize:12,fontWeight:600,color:t.text}},`รอบที่ ${r}`),
                h('div',{style:{fontSize:10,color:t.textMuted}},r===1?'ครบกำหนด 30 มิ.ย.':'ครบกำหนด 30 ก.ย.')
              )
            ))
          ),
          h('button',{className:'evms-btn',onClick:()=>window.print(),style:{width:'100%',background:t.btnP,color:t.btnPT,border:'none',borderRadius:7,padding:'9px',fontSize:13,fontWeight:700,cursor:'pointer',marginBottom:7,fontFamily:'inherit'}},'🖨️ พิมพ์รายงาน'),
          h('button',{className:'evms-btn',onClick:()=>this.showToast('ฟีเจอร์ Export Excel จะพร้อมในเวอร์ชันถัดไป','warn'),style:{width:'100%',background:t.btnS,color:t.btnST,border:`1px solid ${t.cardBorder}`,borderRadius:7,padding:'8px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'📊 ส่งออก Excel')
        ),
        h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:18}},
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}},
            h('h3',{style:{margin:0,fontSize:14,fontWeight:700,color:t.text}},`รายงานสรุป รอบที่ ${round} ปีงบประมาณ ${year}`),
            h('div',{style:{fontSize:11,color:t.textMuted}},`พิมพ์วันที่ ${new Date().toLocaleDateString('th-TH')}`)
          ),
          h('div',{style:{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10,marginBottom:16}},
            ...[{lbl:'ทั้งหมด',n:allItems.length,c:'#2563eb'},{lbl:'กรอกครบ',n:done,c:'#16a34a'},{lbl:'รอดำเนินการ',n:pending,c:'#d97706'},{lbl:'เกินกำหนด',n:overdue,c:'#dc2626'}].map((s,i)=>
              h('div',{key:i,style:{background:t.tableTh,borderRadius:8,padding:'10px',textAlign:'center'}},
                h('div',{style:{fontSize:24,fontWeight:800,color:s.c}},s.n),
                h('div',{style:{fontSize:11,color:t.textMuted,marginTop:2}},s.lbl)
              )
            )
          ),
          h('table',{style:{width:'100%',borderCollapse:'collapse'}},
            h('thead',{},h('tr',{},
              ...['ที่','ประเด็น','ผู้รับผิดชอบ','สถานะ'].map((c,i)=>
                h('th',{key:i,style:{padding:'9px 12px',textAlign:'left',fontSize:11,fontWeight:700,color:t.textMuted,background:t.tableTh,borderBottom:`2px solid ${t.divider}`}},c)
              )
            )),
            h('tbody',{},
              ...allItems.map((row,i)=>{
                const s = statusBadge(row[`r${round}`]||'none', dark);
                return h('tr',{key:i,style:{background:i%2===0?t.tableEven:t.tableOdd}},
                  h('td',{style:{padding:'8px 12px',fontSize:12,fontWeight:600,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.no),
                  h('td',{style:{padding:'8px 12px',fontSize:12,color:t.text,borderBottom:`1px solid ${t.divider}`}},row.title),
                  h('td',{style:{padding:'8px 12px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.assignee==='—'?'—':row.assignee),
                  h('td',{style:{padding:'8px 12px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:s.style},s.label))
                );
              })
            )
          )
        )
      )
    );
  }

  // ── USERS ─────────────────────────────────────────────────────
  rUsers(t) {
    const { users, userModal } = this.state;
    if (!users.length) this.loadUsers();
    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'13px 18px',marginBottom:14,display:'flex',alignItems:'center',justifyContent:'space-between'}},
        h('div',{},
          h('h2',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text}},'จัดการผู้ใช้งาน'),
          h('p',{style:{margin:'3px 0 0',fontSize:12,color:t.textMuted}},`ผู้ใช้งานทั้งหมด ${users.length} คน`)
        ),
        CURRENT_USER.is_admin
          ? h('button',{className:'evms-btn',onClick:()=>this.setState({userModal:'add'}),style:{background:t.btnP,color:t.btnPT,border:'none',borderRadius:8,padding:'7px 16px',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'+ เพิ่มผู้ใช้งาน')
          : null
      ),
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,overflow:'hidden'}},
        h('table',{style:{width:'100%',borderCollapse:'collapse'}},
          h('thead',{},h('tr',{},
            ...['ชื่อ-สกุล','บทบาท','แผนก','อีเมล','งานที่รับผิดชอบ','ความก้าวหน้า','สถานะ','จัดการ'].map((c,i)=>
              h('th',{key:i,style:{padding:'10px 14px',textAlign:'left',fontSize:11,fontWeight:700,color:t.textMuted,background:t.tableTh,borderBottom:`2px solid ${t.divider}`,whiteSpace:'nowrap'}},c)
            )
          )),
          h('tbody',{},
            ...users.map((u,i)=>h('tr',{key:u.id,
              onMouseEnter:e=>e.currentTarget.style.background=t.tableHover,
              onMouseLeave:e=>e.currentTarget.style.background=i%2===0?t.tableEven:t.tableOdd,
              style:{background:i%2===0?t.tableEven:t.tableOdd}},
              h('td',{style:{padding:'10px 14px',borderBottom:`1px solid ${t.divider}`}},
                h('div',{style:{display:'flex',alignItems:'center',gap:8}},
                  h('div',{style:{width:30,height:30,borderRadius:'50%',background:t.accentBg,display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}},'👤'),
                  h('span',{style:{fontSize:13,fontWeight:600,color:t.text}},u.name)
                )
              ),
              h('td',{style:{padding:'10px 14px',fontSize:12,color:t.text,borderBottom:`1px solid ${t.divider}`}},u.role),
              h('td',{style:{padding:'10px 14px',fontSize:11,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},u.dept),
              h('td',{style:{padding:'10px 14px',fontSize:11,color:'#2563eb',borderBottom:`1px solid ${t.divider}`}},u.email),
              h('td',{style:{padding:'10px 14px',fontSize:12,textAlign:'center',color:t.text,borderBottom:`1px solid ${t.divider}`}},u.items),
              h('td',{style:{padding:'10px 14px',borderBottom:`1px solid ${t.divider}`,minWidth:90}},
                h('div',{style:{display:'flex',alignItems:'center',gap:5}},
                  h('div',{style:{flex:1,background:t.tableTh,borderRadius:99,height:5,overflow:'hidden'}},
                    h('div',{style:{height:'100%',width:u.items>0?`${Math.round(u.done/u.items*100)}%`:'0%',background:'#16a34a',borderRadius:99}})
                  ),
                  h('span',{style:{fontSize:10,color:t.textMuted}},`${u.items>0?Math.round(u.done/u.items*100):0}%`)
                )
              ),
              h('td',{style:{padding:'10px 14px',borderBottom:`1px solid ${t.divider}`}},
                h('span',{style:{background:'#f0fdf4',color:'#15803d',border:'1px solid #86efac',borderRadius:20,padding:'2px 9px',fontSize:11}},'● ใช้งาน')
              ),
              h('td',{style:{padding:'10px 14px',borderBottom:`1px solid ${t.divider}`}},
                CURRENT_USER.is_admin
                  ? h('div',{style:{display:'flex',gap:5}},
                      h('button',{className:'evms-btn',onClick:()=>this.setState({userModal:u}),style:{background:'#eff6ff',color:'#2563eb',border:'none',borderRadius:5,padding:'4px 9px',fontSize:11,cursor:'pointer'}},'✏️'),
                      h('button',{className:'evms-btn',onClick:()=>{if(confirm(`รีเซ็ตรหัสผ่านของ ${u.name}?`))this.showToast('ฟีเจอร์นี้จะพร้อมในเวอร์ชันถัดไป','warn');},style:{background:t.tableTh,color:t.textMuted,border:'none',borderRadius:5,padding:'4px 9px',fontSize:11,cursor:'pointer'}},'🔑')
                    )
                  : null
              )
            ))
          )
        )
      ),
      userModal ? this.rUserModal(t) : null
    );
  }

  rUserModal(t) {
    const { userModal } = this.state;
    const isAdd = userModal === 'add';
    const u = isAdd ? {} : userModal;
    let nameRef, roleRef, deptRef, emailRef, passRef;

    const save = async () => {
      const body = {
        id:       u.id,
        name:     document.getElementById('um_name').value.trim(),
        role:     document.getElementById('um_role').value.trim(),
        dept:     document.getElementById('um_dept').value.trim(),
        email:    document.getElementById('um_email').value.trim(),
        password: document.getElementById('um_pass').value,
      };
      try {
        if (isAdd) await api('/users.php', {method:'POST',body});
        else        await api('/users.php', {method:'PUT',body});
        this.setState({userModal:null});
        await this.loadUsers();
        this.showToast(isAdd ? `เพิ่มผู้ใช้ ${body.name} เรียบร้อยแล้ว` : 'แก้ไขข้อมูลเรียบร้อยแล้ว');
      } catch(e) { this.showToast(e.message,'warn'); }
    };

    const inpS = {width:'100%',background:t.input,border:`1px solid ${t.inputBorder}`,borderRadius:7,padding:'8px 12px',fontSize:13,color:t.text,fontFamily:'inherit',outline:'none',marginTop:4};

    return h('div',{style:{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center'},onClick:()=>this.setState({userModal:null})},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:14,padding:26,width:420,boxShadow:'0 20px 60px rgba(0,0,0,.3)'},onClick:e=>e.stopPropagation()},
        h('h3',{style:{margin:'0 0 20px',fontSize:15,fontWeight:700,color:t.text}},isAdd ? '+ เพิ่มผู้ใช้งานใหม่' : `แก้ไข: ${u.name}`),
        h('div',{style:{display:'grid',gap:12}},
          h('div',{},h('label',{style:{fontSize:11,fontWeight:600,color:t.text}},'ชื่อ-สกุล *'),h('input',{id:'um_name',defaultValue:u.name||'',style:inpS})),
          h('div',{style:{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}},
            h('div',{},h('label',{style:{fontSize:11,fontWeight:600,color:t.text}},'บทบาท'),h('input',{id:'um_role',defaultValue:u.role||'เจ้าหน้าที่',style:inpS})),
            h('div',{},h('label',{style:{fontSize:11,fontWeight:600,color:t.text}},'แผนก'),h('input',{id:'um_dept',defaultValue:u.dept||'',style:inpS}))
          ),
          h('div',{},h('label',{style:{fontSize:11,fontWeight:600,color:t.text}},'อีเมล *'),h('input',{id:'um_email',type:'email',defaultValue:u.email||'',style:inpS})),
          h('div',{},h('label',{style:{fontSize:11,fontWeight:600,color:t.text}},isAdd?'รหัสผ่าน *':'รหัสผ่านใหม่ (เว้นว่างถ้าไม่เปลี่ยน)'),h('input',{id:'um_pass',type:'password',placeholder:isAdd?'อย่างน้อย 6 ตัวอักษร':'••••••',style:inpS}))
        ),
        h('div',{style:{display:'flex',gap:10,marginTop:20,justifyContent:'flex-end'}},
          h('button',{onClick:()=>this.setState({userModal:null}),className:'evms-btn',style:{background:t.btnS,color:t.btnST,border:'none',borderRadius:7,padding:'8px 18px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},'ยกเลิก'),
          h('button',{onClick:save,className:'evms-btn',style:{background:t.btnP,color:t.btnPT,border:'none',borderRadius:7,padding:'8px 22px',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit'}},isAdd?'เพิ่มผู้ใช้งาน':'บันทึก')
        )
      )
    );
  }

  // ── AUDIT ─────────────────────────────────────────────────────
  rAudit(t) {
    const { auditLog } = this.state;
    if (!auditLog.length) this.loadAudit();
    return h('div',{style:{padding:22,animation:'fadeUp .3s ease'}},
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,padding:'13px 18px',marginBottom:14}},
        h('h2',{style:{margin:0,fontSize:15,fontWeight:700,color:t.text}},'ประวัติการแก้ไข (Audit Log)'),
        h('p',{style:{margin:'3px 0 0',fontSize:12,color:t.textMuted}},'บันทึกกิจกรรมทั้งหมดในระบบ VEMS')
      ),
      h('div',{style:{background:t.card,border:`1px solid ${t.cardBorder}`,borderRadius:12,overflow:'hidden'}},
        h('table',{style:{width:'100%',borderCollapse:'collapse'}},
          h('thead',{},h('tr',{},
            ...['วันที่','เวลา','ผู้ดำเนินการ','การกระทำ','รายการ','รอบ'].map((c,i)=>
              h('th',{key:i,style:{padding:'10px 14px',textAlign:'left',fontSize:11,fontWeight:700,color:t.textMuted,background:t.tableTh,borderBottom:`2px solid ${t.divider}`}},c)
            )
          )),
          h('tbody',{},
            ...auditLog.map((row,i)=>{
              const dt = new Date(row.created_at);
              return h('tr',{key:i,
                onMouseEnter:e=>e.currentTarget.style.background=t.tableHover,
                onMouseLeave:e=>e.currentTarget.style.background=i%2===0?t.tableEven:t.tableOdd,
                style:{background:i%2===0?t.tableEven:t.tableOdd}},
                h('td',{style:{padding:'9px 14px',fontSize:12,color:t.text,borderBottom:`1px solid ${t.divider}`}},dt.toLocaleDateString('th-TH')),
                h('td',{style:{padding:'9px 14px',fontSize:12,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},dt.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})+' น.'),
                h('td',{style:{padding:'9px 14px',fontSize:12,fontWeight:600,color:t.text,borderBottom:`1px solid ${t.divider}`}},row.user_name),
                h('td',{style:{padding:'9px 14px',borderBottom:`1px solid ${t.divider}`}},h('span',{style:actBadge(row.action)},actLabel(row.action))),
                h('td',{style:{padding:'9px 14px',fontSize:12,color:t.text,borderBottom:`1px solid ${t.divider}`}},row.item_title||row.details||'—'),
                h('td',{style:{padding:'9px 14px',fontSize:12,color:t.textMuted,borderBottom:`1px solid ${t.divider}`}},row.round?`รอบ ${row.round}`:'—')
              );
            })
          )
        )
      )
    );
  }

  // ── render ────────────────────────────────────────────────────
  render() {
    const dark = this.isDark();
    const t    = getTheme(dark);
    const { page, formItem, toast } = this.state;

    let content;
    switch(page) {
      case 'dashboard':   content = this.rDashboard(t);       break;
      case 'group1':      content = this.rGroup1(t);           break;
      case 'group2':      content = this.rGroup2(t);           break;
      case 'form':        content = this.rForm(t, formItem);   break;
      case 'assignments': content = this.rAssignments(t);      break;
      case 'report':      content = this.rReport(t);           break;
      case 'users':       content = this.rUsers(t);            break;
      case 'audit':       content = this.rAudit(t);            break;
      default:            content = this.rDashboard(t);
    }

    return h('div',{style:{display:'flex',height:'100vh',overflow:'hidden',background:t.bg,fontFamily:"'Sarabun',sans-serif",animation:'fadeIn .2s ease'}},
      // Sidebar
      h('div',{style:{width:248,flexShrink:0,display:'flex',flexDirection:'column',background:t.sidebarBg,borderRight:`1px solid ${t.sidebarBorder}`,overflow:'hidden'}},
        this.rSidebar(t)
      ),
      // Main
      h('div',{style:{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',minWidth:0}},
        h('div',{style:{height:58,flexShrink:0,display:'flex',alignItems:'center',padding:'0 22px',background:t.headerBg,borderBottom:`1px solid ${t.headerBorder}`}},
          this.rHeader(t)
        ),
        h('div',{style:{flex:1,overflowY:'auto',overflowX:'hidden'}}, content)
      ),
      // Toast
      toast && h('div',{style:{
        position:'fixed',bottom:24,right:24,zIndex:9999,
        background:toast.type==='ok'?'#991b1b':'#d97706',
        color:'#fff',padding:'13px 18px',borderRadius:10,
        boxShadow:'0 8px 24px rgba(0,0,0,.2)',fontSize:14,
        fontFamily:"'Sarabun',sans-serif",
        display:'flex',alignItems:'center',gap:8,
        animation:'fadeUp .3s ease',maxWidth:360,
      }},
        h('span',{style:{fontSize:16}},toast.type==='ok'?'✅':'⚠️'),
        toast.msg
      )
    );
  }
}

// ── File Drop Zone Component ───────────────────────────────────
function FileDropZone({ t, round, year, itemId, existingFiles, onUploaded, onToast }) {
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [files, setFiles] = React.useState(existingFiles || []);
  const inputRef = React.useRef();

  const upload = async (file) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('item_id', itemId);
    fd.append('round', round);
    fd.append('year', year);
    try {
      const res  = await fetch(API_BASE + '/upload.php', { method:'POST', body:fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      const f = { id: data.id, name: data.name, stored: data.stored };
      setFiles(prev => [...prev, f]);
      onUploaded && onUploaded(f);
      onToast(`อัปโหลด "${file.name}" เรียบร้อยแล้ว`);
    } catch(e) {
      onToast(e.message, 'warn');
    }
    setUploading(false);
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) upload(f);
  };

  return h('div',{style:{marginTop:16}},
    files.length > 0 && h('div',{style:{marginBottom:10}},
      h('div',{style:{fontSize:12,fontWeight:600,color:t.text,marginBottom:6}},'ไฟล์แนบ'),
      ...files.map((f,i)=>h('div',{key:i,style:{display:'flex',alignItems:'center',gap:8,padding:'5px 10px',background:t.tableTh,borderRadius:6,marginBottom:4,fontSize:12,color:t.text}},
        h('span',{},'📎'), h('span',{style:{flex:1}},f.name)
      ))
    ),
    h('div',{
      className: 'drop-zone' + (dragging?' drag-over':''),
      style:{padding:14,background:t.tableTh,borderRadius:8,border:`2px dashed ${dragging?t.accent:t.divider}`,textAlign:'center',cursor:'pointer'},
      onClick:()=>inputRef.current?.click(),
      onDragOver:e=>{e.preventDefault();setDragging(true);},
      onDragLeave:()=>setDragging(false),
      onDrop:handleDrop,
    },
      h('input',{ref:inputRef,type:'file',style:{display:'none'},onChange:e=>{ if(e.target.files[0]) upload(e.target.files[0]); e.target.value=''; }}),
      h('div',{style:{fontSize:20,marginBottom:3}},uploading?h('span',{className:'spinner',style:{borderColor:'rgba(0,0,0,.2)',borderTopColor:t.accent}}):' 📎'),
      h('div',{style:{fontSize:13,fontWeight:600,color:t.text,marginBottom:2}},uploading?'กำลังอัปโหลด…':'แนบไฟล์หลักฐาน'),
      h('div',{style:{fontSize:11,color:t.textMuted}},'ลากวาง หรือคลิกเลือกไฟล์ PDF, Excel, Word, รูปภาพ (สูงสุด 10 MB)')
    )
  );
}

// ── Bootstrap ─────────────────────────────────────────────────
const root = createRoot(document.getElementById('root'));
root.render(h(App));
