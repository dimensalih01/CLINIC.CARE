// JavaScript source code

const $ = s => document.querySelector(s);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const KS = 'clinic_admin_settings';
const KI = 'clinic_admin_info';
const ACCOUNTS_KEY = 'clinic_admin_created_accounts';

const rd = (k, f) => {
    try {
        const v = JSON.parse(localStorage.getItem(k));
        return v ?? f;
    } catch {
        return f;
    }
};

const wr = (k, v) => {
    try {
        localStorage.setItem(k, JSON.stringify(v));
    } catch { }
};

const API = '/api';

let DR = [];
let A = [];

const SV = [
    'General Medicine',
    'Cardiology',
    'Pediatrics',
    'Dentistry',
    'Gynecology',
    'Vaccination'
];

const ST = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];
const dt = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);

let S = Object.assign({
    name: 'Clinic Care',
    per: 10,
    email: true,
    sys: true,
    rem: true,
    tfa: false
}, rd(KS, {}));

let I = Object.assign({
    desc: 'Clinic Care is a modern healthcare center dedicated to providing the best medical services with professional care and advanced technology.',
    phone: '+964 770 123 4567',
    email: 'info@cliniccare.com',
    addr: 'Erbil, Iraq',
    hours: [
        'Mon – Fri: 08:00 AM – 08:00 PM',
        'Saturday: 09:00 AM – 05:00 PM',
        'Sunday: Closed'
    ]
}, rd(KI, {}));

let ACCOUNTS = rd(ACCOUNTS_KEY, []);
let V = (location.hash || '#dashboard').slice(1);
let E = false;
let Q = '';
let F = 'All';

const dr = i => DR.length ? DR[i % DR.length][0] : '';

const IC = {
    dashboard: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    appointments: 'M7 3v4M17 3v4M4 8h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    patients: 'M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8',
    doctors: 'M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    clinic: 'M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 7h3M8 11h3M8 15h3',
    reports: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    settings: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    ok: 'M5 13l4 4L19 7',
    no: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14'
};

const ic = n => `<svg class="ic" viewBox="0 0 24 24"><path d="${IC[n] || ''}"/></svg>`;

const NAV = [
    ['dashboard', 'Dashboard'],
    ['appointments', 'Appointments'],
    ['patients', 'Patients'],
    ['doctors', 'Doctors'],
    ['accounts', 'Manage Accounts'],
    ['clinic', 'Clinic Info'],
    ['reports', 'Reports'],
    ['settings', 'Settings']
];

const tm = t => {
    if (!t) return '';
    let [h, m] = t.split(':');
    h = +h;
    return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
};

const chip = s => `<span class="chip ${s}">${s === 'OnLeave' ? 'On Leave' : s}</span>`;
const m = s => Q ? String(s).toLowerCase().includes(Q) : true;

const card = (n, num, lab, col) =>
    `<div class="glass p-4 flex items-center gap-3">
        <div class="grid place-items-center rounded-xl w-12 h-12 text-white" style="background:${col}">
            ${ic(n)}
        </div>
        <div>
            <div class="text-2xl font-bold">${num}</div>
            <div class="text-sm" style="color:var(--mut)">${lab}</div>
        </div>
    </div>`;

const box = (t, b, x = '') =>
    `<section class="glass p-4 ${x}">
        <h3 class="font-semibold mb-3">${t}</h3>
        ${b}
    </section>`;

const act = a =>
    `<td style="white-space:nowrap">
        <button class="ib" data-a="ok" data-id="${a.id}" title="Confirm">${ic('ok')}</button>
        <button class="ib d" data-a="no" data-id="${a.id}" title="Cancel">${ic('no')}</button>
        <button class="ib d" data-a="del" data-id="${a.id}" title="Delete">${ic('trash')}</button>
    </td>`;

const rows = (l, full) =>
    l.length
        ? l.slice(0, S.per).map(a =>
            `<tr>
                <td>${esc(a.refId)}</td>
                <td>${esc(a.patientName)}
                    <div class="text-xs" style="color:var(--mut)">${esc(a.phoneNumber)}</div>
                </td>
                <td>${esc(a.doctor)}</td>
                <td>${esc(a.date)} ${tm(a.time)}</td>
                <td>${chip(a.status)}</td>
                ${full ? act(a) : ''}
            </tr>`
        ).join('')
        : `<tr><td colspan="6" style="color:var(--mut)">No appointments found.</td></tr>`;

const tbl = (h, b) =>
    `<div class="sc">
        <table>
            <tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>
            ${b}
        </table>
    </div>`;

const AH = ['ID', 'Patient', 'Doctor', 'Date & Time', 'Status', 'Action'];

const fl = () =>
    A.filter(a =>
        m(a.patientName + a.phoneNumber + a.refId + a.doctor) &&
        (F === 'All' || a.status === F)
    );

function line(v, lab) {
    const w = 520, h = 170;
    const mx = Math.max(4, ...v);
    const pts = v.map((y, i) => [
        30 + i * (w - 50) / (v.length - 1),
        h - 20 - (y / mx) * (h - 40)
    ]);
    const d = pts.map(p => p.join(',')).join(' ');

    return `<svg viewBox="0 0 ${w} ${h + 16}" class="w-full">
        <polygon points="30,${h - 20} ${d} ${w - 20},${h - 20}" fill="rgba(14,143,181,.2)"/>
        <polyline points="${d}" fill="none" stroke="#0e8fb5" stroke-width="3"/>
        ${pts.map((p, i) =>
        `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff" stroke="#0e8fb5" stroke-width="2.5">
                <title>${lab[i]}: ${v[i]}</title>
            </circle>
            <text x="${p[0]}" y="${h + 10}" font-size="11" text-anchor="middle" fill="#5b7488">${lab[i]}</text>`
    ).join('')}
    </svg>`;
}

function bars(v, lab) {
    const mx = Math.max(1, ...v);
    return `<div class="flex items-end gap-3 h-40">
        ${v.map((y, i) =>
        `<div class="flex-1 text-center text-xs">
                <div style="height:${y / mx * 120}px;background:linear-gradient(#4fd0ea,#0e8fb5);border-radius:6px 6px 0 0" title="${y}"></div>
                ${lab[i]}
            </div>`
    ).join('')}
    </div>`;
}

function donut(c) {
    const t = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    const col = {
        Confirmed: '#1fa66a',
        Pending: '#f0922b',
        Completed: '#2a7fd4',
        Cancelled: '#d0394b'
    };

    let o = 0;
    const r = 52, L = 2 * Math.PI * r;

    return `<div class="flex items-center gap-5 flex-wrap">
        <svg viewBox="0 0 140 140" width="150">
            <g transform="rotate(-90 70 70)">
                ${Object.entries(c).map(([k, n]) => {
        const s = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${col[k]}" stroke-width="20" stroke-dasharray="${n / t * L} ${L}" stroke-dashoffset="${-o}"/>`;
        o += n / t * L;
        return s;
    }).join('')}
            </g>
            <text x="70" y="75" text-anchor="middle" font-size="22" font-weight="700" fill="#16324a">${t}</text>
        </svg>
        <div class="text-sm flex flex-col gap-1">
            ${Object.entries(c).map(([k, n]) =>
        `<div><span style="color:${col[k]}">●</span> ${k} <b>${Math.round(n / t * 100)}%</b></div>`
    ).join('')}
        </div>
    </div>`;
}

const cnt = () => {
    const c = {};
    ST.forEach(s => c[s] = A.filter(a => a.status === s).length);
    return c;
};

const pats = () => {
    const u = {};
    A.forEach(a => {
        const k = a.phoneNumber || a.patientName;
        (u[k] = u[k] || {
            n: a.patientName,
            p: a.phoneNumber,
            c: 0,
            l: a.date
        }).c++;
        if (a.date > u[k].l) u[k].l = a.date;
    });
    return Object.values(u);
};

const head = (t, s, x = '') =>
    `<div class="flex items-center justify-between flex-wrap gap-3">
        <div>
            <h1 class="text-3xl font-bold">${t}</h1>
            <p style="color:var(--mut)">${s}</p>
        </div>
        <div class="flex gap-2">${x}</div>
    </div>`;

const NB = `<button class="btn pri" data-a="new">${ic('plus')}New Appointment</button>`;
const tog = k => `<button class="tg ${S[k] ? 'on' : ''}" data-t="${k}" aria-label="toggle"></button>`;

const V_ = {
    dashboard() {
        const c = cnt();
        const wd = [0, 0, 0, 0, 0, 0, 0];

        A.forEach(a => {
            const d = (new Date(a.date).getDay() + 6) % 7;
            wd[d]++;
        });

        const up = A.filter(a =>
            a.status !== 'Cancelled' && a.date >= dt(0)
        ).sort((x, y) =>
            (x.date + x.time).localeCompare(y.date + y.time)
        ).slice(0, 4);

        return head('Welcome, Admin!', 'Your clinic is running smoothly today.', NB) +
            `<div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
                ${card('appointments', A.length, 'Total Appointments', '#1fa0c8')}
                ${card('patients', pats().length, 'Registered Patients', '#2a7fd4')}
                ${card('doctors', DR.filter(d => d[3] === 'Active').length, 'Active Doctors', '#1fa66a')}
                ${card('no', c.Pending, 'Pending Approval', '#f0922b')}
            </div>
            <div class="grid lg:grid-cols-3 gap-4">
                ${box('Appointment Overview', line(wd, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']), 'lg:col-span-2')}
                ${box('Upcoming Appointments',
                up.length
                    ? up.map(a =>
                        `<div class="flex justify-between items-center py-2 border-b border-slate-300/40 text-sm">
                                <div>
                                    <b>${esc(a.patientName)}</b>
                                    <div class="text-xs" style="color:var(--mut)">${esc(a.date)} · ${tm(a.time)}</div>
                                </div>
                                ${chip(a.status)}
                            </div>`
                    ).join('')
                    : '<p class="text-sm">No upcoming appointments.</p>'
            )}
            </div>
            <div class="grid lg:grid-cols-3 gap-4">
                ${box('Recent Appointments', tbl(AH, rows(A.slice(0, 5), true)), 'lg:col-span-2')}
                ${box('Quick Actions',
                `<div class="grid grid-cols-2 gap-3">
                        <button class="btn" data-a="new">Add Appointment</button>
                        <button class="btn" data-go="patients">View Patients</button>
                        <button class="btn" data-go="clinic">Clinic Info</button>
                        <button class="btn" data-a="csv">Copy CSV</button>
                    </div>
                    <div class="mt-4 text-sm">
                        Clinic efficiency
                        <b class="text-2xl block">${Math.round((c.Completed + c.Confirmed) / (A.length || 1) * 100)}%</b>
                    </div>`
            )}
            </div>`;
    },

    appointments() {
        const c = cnt();
        return head('Appointments', 'Manage and track all appointments.', NB) +
            `<div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
                ${card('appointments', A.length, 'Total', '#1fa0c8')}
                ${card('ok', c.Completed, 'Completed', '#1fa66a')}
                ${card('no', c.Pending, 'Pending', '#f0922b')}
                ${card('trash', c.Cancelled, 'Cancelled', '#d0394b')}
            </div>` +
            box('Appointments List',
                `<div class="mb-3 max-w-[200px]">
                    <select id="flt">
                        ${['All', ...ST].map(s => `<option ${s === F ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                </div>` +
                tbl(AH, rows(fl(), true))
            );
    },

    patients() {
        const p = pats().filter(x => m(x.n + x.p));
        return head('Patients', 'Manage patient records.', NB) +
            `<div class="grid grid-cols-2 xl:grid-cols-3 gap-4">
                ${card('patients', pats().length, 'Total Patients', '#1fa0c8')}
                ${card('appointments', A.filter(a => a.date === dt(0)).length, "Today's Patients", '#f0922b')}
                ${card('ok', pats().filter(x => x.c > 1).length, 'Returning', '#1fa66a')}
            </div>` +
            box('Patient List',
                tbl(
                    ['Name', 'Phone', 'Visits', 'Last Visit'],
                    p.slice(0, S.per).map(x =>
                        `<tr>
                            <td>${esc(x.n)}</td>
                            <td>${esc(x.p)}</td>
                            <td>${x.c}</td>
                            <td>${esc(x.l)}</td>
                        </tr>`
                    ).join('') || '<tr><td>None</td></tr>'
                )
            );
    },

    doctors() {
        const d = DR.filter(x => m(x[0] + x[1]));
        return head('Doctors', 'Manage your clinic doctors.') +
            `<div class="grid grid-cols-2 xl:grid-cols-3 gap-4">
                ${card('doctors', DR.length, 'Total Doctors', '#1fa0c8')}
                ${card('ok', DR.filter(x => x[3] === 'Active').length, 'Active', '#1fa66a')}
                ${card('no', DR.filter(x => x[3] !== 'Active').length, 'On Leave', '#f0922b')}
            </div>` +
            box('Doctors List',
                tbl(
                    ['Name', 'Specialty', 'Phone', 'Appts', 'Status', 'Action'],
                    d.map(x =>
                        `<tr>
                            <td><b>${esc(x[0])}</b></td>
                            <td>${esc(x[1])}</td>
                            <td>${esc(x[2])}</td>
                            <td>${A.filter(a => a.doctor === x[0]).length}</td>
                            <td>${chip(x[3])}</td>
                            <td>
                                <button class="ib d" data-a="doctor-delete" data-id="${x[4]}" title="Delete Doctor">
                                    ${ic('trash')}
                                </button>
                            </td>
                        </tr>`
                    ).join('')
                )
            );
    },

    accounts() {
        return head(
            'Manage Accounts',
            'Create doctor accounts and manage access.',
            `<button class="btn pri" data-a="account-new">${ic('plus')}Create Doctor Account</button>`
        ) +
            box('Doctor Accounts',
                tbl(
                    ['Doctor', 'Email / Username', 'Specialty', 'Account Status'],
                    DR.map(d =>
                        `<tr>
                            <td><b>${esc(d[0])}</b></td>
                            <td>${esc(d[5])}</td>
                            <td>${esc(d[1])}</td>
                            <td>${chip(d[3] || 'Active')}</td>
                        </tr>`
                    ).join('') ||
                    '<tr><td colspan="4" style="color:var(--mut)">No doctor accounts created yet.</td></tr>'
                )
            );
    },

    clinic() {
        const f = (k, l) =>
            E
                ? `<label class="text-xs">${l}<input data-i="${k}" value="${esc(I[k])}"></label>`
                : `<div class="py-1">${esc(I[k])}</div>`;

        return head(
            'Clinic Info',
            'View and manage clinic information.',
            `<button class="btn pri" data-a="edit">${E ? 'Save' : 'Edit Information'}</button>`
        ) +
            `<div class="grid lg:grid-cols-3 gap-4">
                ${box(
                esc(S.name) + ' Overview',
                (E
                    ? `<textarea data-i="desc" rows="3">${esc(I.desc)}</textarea>`
                    : `<p class="text-sm mb-3">${esc(I.desc)}</p>`
                ) +
                f('phone', 'Phone') +
                f('email', 'Email') +
                f('addr', 'Address'),
                'lg:col-span-2'
            )}
                ${box(
                'Our Services',
                `<div class="grid grid-cols-2 gap-2">
                        ${SV.map(s => `<div class="btn justify-center">${s}</div>`).join('')}
                    </div>`
            )}
            </div>
            <div class="grid lg:grid-cols-2 gap-4">
                ${box(
                'Working Hours',
                I.hours.map((h, i) =>
                    E
                        ? `<input data-h="${i}" value="${esc(h)}" class="mb-2">`
                        : `<div class="py-1 text-sm">${esc(h)}</div>`
                ).join('') +
                '<div class="mt-2 text-sm">Emergency Service <span class="chip Active">24/7 Available</span></div>'
            )}
                ${box(
                'Location',
                `<div class="grid place-items-center h-32 rounded-xl text-sm" style="background:rgba(255,255,255,.5)">📍 ${esc(I.addr)}</div>`
            )}
            </div>`;
    },

    reports() {
        const c = cnt(), mo = [], lb = [];

        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const k = d.toISOString().slice(0, 7);
            mo.push(A.filter(a => a.date.startsWith(k)).length);
            lb.push(d.toLocaleString('en', { month: 'short' }));
        }

        const sv = {};
        A.forEach(a => {
            sv[a.doctor] = (sv[a.doctor] || 0) + 1;
        });

        return head(
            'Reports',
            'View detailed reports and analytics.',
            '<button class="btn" data-a="csv">Copy CSV</button>'
        ) +
            `<div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
                ${card('patients', pats().length, 'Total Patients', '#1fa0c8')}
                ${card('appointments', A.length, 'Appointments', '#2a7fd4')}
                ${card('doctors', DR.length, 'Doctors', '#1fa66a')}
                ${card('ok', c.Completed, 'Completed', '#f0922b')}
            </div>
            <div class="grid lg:grid-cols-2 gap-4">
                ${box('Appointments by Status', donut(c))}
                ${box('Monthly Overview', bars(mo, lb))}
            </div>` +
            box(
                'Appointments by Doctor',
                Object.entries(sv).map(([k, n]) =>
                    `<div class="flex items-center gap-3 text-sm py-1">
                        <span class="w-40">${esc(k)}</span>
                        <div class="flex-1 h-2 rounded bg-white/60">
                            <div class="h-2 rounded" style="width:${n / (A.length || 1) * 100}%;background:#0e8fb5"></div>
                        </div>
                        <b>${n}</b>
                    </div>`
                ).join('')
            );
    },

    settings() {
        return head('Settings', 'Manage your system settings.') +
            `<div class="grid lg:grid-cols-2 gap-4">
                ${box(
                'General Settings',
                `<label class="text-xs">Clinic Name<input data-s="name" value="${esc(S.name)}"></label>
                    <label class="text-xs block mt-2">Items Per Page
                        <select data-s="per">
                            ${[5, 10, 20].map(n => `<option ${n == S.per ? 'selected' : ''}>${n}</option>`).join('')}
                        </select>
                    </label>`
            )}
                ${box(
                'Notifications',
                [['email', 'Email Notifications'], ['sys', 'System Notifications'], ['rem', 'Appointment Reminders'], ['tfa', 'Two-Factor Authentication']].map(([k, l]) =>
                    `<div class="flex justify-between items-center py-2 text-sm">${l}${tog(k)}</div>`
                ).join('')
            )}
            </div>` +
            box(
                'System Information',
                `<div class="text-sm">Version v1.0.0 · Storage: Database · Status <span class="chip Active">Healthy</span></div>`
            );
    }
};

const KU = {
    'Dashboard': 'داشبۆرد',
    'Appointments': 'سەردان',
    'Patients': 'نەخۆش',
    'Doctors': 'دکتۆر',
    'Clinic Info': 'زانیاری',
    'Reports': 'راپۆرت',
    'Settings': 'رێکخستن',
    'Manage Accounts': 'بەڕێڤەبرنا هەژماران',
    'Logout': 'دەرکەفتن',
    'Welcome, Admin!': 'خێر هاتی، ئەدمین!',
    'Your clinic is running smoothly today.': 'کلینیکا تە ئەڤرۆ ب باشی کار دکەت.',
    'New Appointment': 'سەردانەکا نوی',
    'Total Appointments': 'کۆمێ سەردانان',
    'Registered Patients': 'نەخۆشێن تۆمارکری',
    'Active Doctors': 'دکتۆرێن چالاک',
    'Pending Approval': 'چاڤەرێی پەسەندکرنێ',
    'Appointment Overview': 'پوختەیا سەردانان',
    'Upcoming Appointments': 'سەردانێن بێت',
    'No upcoming appointments.': 'چ سەردانێن بێت نینن.',
    'Recent Appointments': 'سەردانێن دوماهیێ',
    'Quick Actions': 'کریارێن ب لەز',
    'Add Appointment': 'زێدەکرنا سەردانێ',
    'View Patients': 'بینینا نەخۆشان',
    'Copy CSV': 'کۆپیکرنا CSV',
    'Clinic efficiency': 'کارامەیا کلینیکێ',
    'ID': 'ژمارە',
    'Patient': 'نەخۆش',
    'Doctor': 'دکتۆر',
    'Date & Time': 'رۆژ و دەم',
    'Status': 'بار',
    'Action': 'کریار',
    'Confirmed': 'پشتڕاستکری',
    'Pending': 'چاڤەرێ',
    'Completed': 'ب دووماهی هات',
    'Cancelled': 'هەلوەشاندی',
    'No appointments found.': 'چ سەردان نەهاتنە دیتن.',
    'Manage and track all appointments.': 'بەڕێڤەبرنا هەمی سەردانان',
    'Total': 'کۆم',
    'Appointments List': 'لیستا سەردانان',
    'All': 'هەمی',
    'Manage patient records.': 'بەڕێڤەبرنا تۆمارێن نەخۆشان',
    'Total Patients': 'کۆمێ نەخۆشان',
    "Today's Patients": 'نەخۆشێن ئەڤرۆ',
    'Returning': 'نەخۆشێن زڤڕاى',
    'Patient List': 'لیستا نەخۆشان',
    'Name': 'ناڤ',
    'Phone': 'تەلەفۆن',
    'Visits': 'سەردان',
    'Last Visit': 'دوماهیک سەردان',
    'Manage your clinic doctors.': 'بەڕێڤەبرنا دکتۆرێن کلینیکێ',
    'Total Doctors': 'کۆمێ دکتۆران',
    'Active': 'چالاک',
    'On Leave': 'ل مۆلەتێ',
    'Doctors List': 'لیستا دکتۆران',
    'Specialty': 'پسپۆری',
    'Appts': 'سەردان',
    'General Medicine': 'پزیشکییا گشتی',
    'Cardiology': 'دڵ',
    'Pediatrics': 'زاروکان',
    'Dentistry': 'ددان',
    'Gynecology': 'ژنان',
    'Vaccination': 'ڤاکسین',
    'View and manage clinic information.': 'بینین و بەڕێڤەبرنا زانیاریێن کلینیکێ',
    'Edit Information': 'دەستکاریکرنا زانیاریان',
    'Save': 'پاراستن',
    'Cancel': 'هەلوەشاندن',
    'Our Services': 'خزمەتگوزارییێن مە',
    'Working Hours': 'دەمژمێرێن کاری',
    'Location': 'جهـ',
    'Email': 'ئیمەیل',
    'Emergency Service': 'خزمەتا لەزگین',
    '24/7 Available': '٢٤/٧ بەردەستە',
    'View detailed reports and analytics.': 'بینینا راپۆرتێن ب وردەکاری',
    'Appointments by Status': 'سەردان ب گۆرەی بارێ',
    'Monthly Overview': 'پوختەیا مانگانە',
    'Appointments by Doctor': 'سەردان ب گۆرەی دکتۆری',
    'Manage your system settings.': 'بەڕێڤەبرنا رێکخستنێن سیستەمی',
    'General Settings': 'رێکخستنێن گشتی',
    'Clinic Name': 'ناڤێ کلینیکێ',
    'Items Per Page': 'ژمارا بابەتان ل هەر لاپەرەکێ',
    'Notifications': 'ئاگەهداری',
    'Email Notifications': 'ئاگەهدارییێن ئیمەیلێ',
    'System Notifications': 'ئاگەهدارییێن سیستەمی',
    'Appointment Reminders': 'بیرئینانا سەردانان',
    'Two-Factor Authentication': 'پشتڕاستکرنا دوو پێنگاڤی',
    'System Information': 'زانیاریێن سیستەمی',
    'Healthy': 'ساخلەم',
    'Please fill name, valid phone, date and time.': 'ناڤ، ژمارەیەکا دروست، رۆژ و دەم بنڤیسە.',
    'Search patients, doctors, appointments...': 'بگەڕێ ل نەخۆش، دکتۆر، سەردانان...',
    'Patient name': 'ناڤێ نەخۆشی',
    'Notes': 'تێبینی'
};

function bi(r) {
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    const L = [];

    while (w.nextNode()) L.push(w.currentNode);

    L.forEach(n => {
        const p = n.parentElement;
        const t = n.nodeValue.trim();
        const k = KU[t];

        if (!k || !p || /^(SCRIPT|STYLE|TITLE|TEXTAREA)$/.test(p.tagName) || p.closest('svg') || (n.nextSibling && n.nextSibling.className === 'ku')) return;

        if (p.tagName === 'OPTION') {
            if (!p.dataset.en) {
                p.value = t;
                p.dataset.en = 1;
                n.nodeValue = t + ' | ' + k;
            }
            return;
        }

        const s = document.createElement('span');
        s.className = 'ku';
        s.dir = 'rtl';
        s.textContent = k;
        n.after(s);
    });

    (r.querySelectorAll ? r.querySelectorAll('[placeholder]') : []).forEach(e => {
        if (!e.dataset.en) {
            e.dataset.en = 1;
            const k = KU[e.placeholder];
            if (k) e.placeholder += ' | ' + k;
        }
    });
}

function render() {
    render0();
    bi(document.body);
}

function render0() {
    $('#nav').innerHTML = NAV.map(([k, l]) =>
        `<div class="nav ${k === V ? 'on' : ''}" data-go="${k}" tabindex="0">${ic(k)}${l}</div>`
    ).join('');

    $('#view').innerHTML = (V_[V] || V_.dashboard)();

    $('#now').textContent = new Date().toLocaleDateString('en', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

const go = v => {
    V = v;
    E = false;
    location.hash = v;
    render();
};

async function api(url, options = {}) {
    const response = await fetch(API + url, {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    if (response.status === 401 && window.showAdminLogin) {
        window.showAdminLogin();
    }

    if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed: ${response.status}`);
    }

    if (response.status === 204) return null;

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

async function loadAppointments() {
    try {
        const visits = await api('/visits');

        A = (Array.isArray(visits) ? visits : []).map(v => ({
            id: String(v.id),
            refId: 'CLN-' + v.id,
            patientName: v.patientName || '',
            phoneNumber: v.phoneNumber || '',
            date: String(v.appointmentDate || '').slice(0, 10),
            time: String(v.appointmentTime || '').slice(0, 5),
            notes: v.notes || '',
            status: v.status || 'Pending',

            // Doctor bilgisi API'den nesne olarak veya düz metin olarak gelebilir.
            doctor: typeof v.doctor === 'object' && v.doctor !== null
                ? (v.doctor.fullName || '')
                : (v.doctor || ''),

            doctorId: v.doctorId ?? v.doctor?.id ?? null
        }));

        render();
    } catch (error) {
        console.error('Appointment API error:', error);
        A = [];
        render();
    }
}

async function loadDoctors() {
    try {
        const doctors = await api('/doctors');

        DR = (Array.isArray(doctors) ? doctors : []).map(d => [
            d.fullName || '',
            d.specialty || '',
            d.phoneNumber || '',
            d.isAvailable ? 'Active' : 'OnLeave',
            d.id,
            d.email || ''
        ]);

        const select = $('#fdr');

        if (select) {
            select.innerHTML = DR.map(d =>
                `<option value="${esc(d[4])}">${esc(d[0])}</option>`
            ).join('');
        }

        render();
    } catch (error) {
        console.error('Doctor API error:', error);
        DR = [];
        render();
    }
}

document.addEventListener('click', async e => {
    const t = e.target.closest('[data-go],[data-a],[data-t]');
    if (!t) return;

    if (t.dataset.go) {
        go(t.dataset.go);
        return;
    }

    if (t.dataset.t) {
        S[t.dataset.t] = !S[t.dataset.t];
        wr(KS, S);
        render();
        return;
    }

    const a = t.dataset.a;
    const x = A.find(z => z.id === t.dataset.id);

    if (a === 'new') {
        $('#ferr').textContent = '';
        $('#dlg').showModal();
        return;
    }

    if (a === 'account-new') {
        $('#acError').textContent = '';
        $('#accountDlg').showModal();
        return;
    }

    if (a === 'doctor-delete') {
        if (!confirm('Are you sure you want to delete this doctor?')) return;

        try {
            await api('/doctors/' + t.dataset.id, { method: 'DELETE' });

            await loadDoctors();
            alert('Doctor deleted successfully.');
        } catch (error) {
            console.error(error);
            alert('Could not delete doctor.');
        }

        return;
    }

    if (a === 'ok' && x) {
        try {
            await api('/visits/' + x.id, {
                method: 'PUT',
                body: JSON.stringify({ status: 'Confirmed' })
            });

            await loadAppointments();
        } catch (error) {
            alert('Appointment update failed: ' + error.message);
        }
        return;
    }

    if (a === 'no' && x) {
        try {
            await api('/visits/' + x.id, {
                method: 'PUT',
                body: JSON.stringify({ status: 'Cancelled' })
            });

            await loadAppointments();
        } catch (error) {
            alert('Appointment update failed: ' + error.message);
        }
        return;
    }

    if (a === 'del' && x) {
        if (!confirm('Are you sure you want to delete this appointment?')) {
            return;
        }

        try {
            await api('/visits/' + x.id, {
                method: 'DELETE'
            });

            await loadAppointments();
            alert('Appointment deleted successfully.');
        } catch (error) {
            alert('Appointment deletion failed: ' + error.message);
        }

        return;
    }

    if (a === 'csv') {
        const csv = [
            ['ID', 'Patient', 'Phone', 'Doctor', 'Date', 'Time', 'Status'].join(','),
            ...A.map(z => [
                z.refId,
                z.patientName,
                z.phoneNumber,
                z.doctor,
                z.date,
                z.time,
                z.status
            ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        try {
            await navigator.clipboard.writeText(csv);
            alert('CSV copied!');
        } catch {
            alert('Could not copy CSV.');
        }

        return;
    }

    if (a === 'edit') {
        if (E) {
            document.querySelectorAll('[data-i]').forEach(i => {
                I[i.dataset.i] = i.value;
            });

            document.querySelectorAll('[data-h]').forEach(i => {
                I.hours[+i.dataset.h] = i.value;
            });

            wr(KI, I);
        }

        E = !E;
        render();
        return;
    }
});

document.addEventListener('input', e => {
    const t = e.target;

    if (t.id === 'q') {
        Q = t.value.toLowerCase();
        render();
    }
});

document.addEventListener('change', e => {
    const t = e.target;

    if (t.id === 'flt') {
        F = t.value;
        render();
    }

    if (t.dataset.s) {
        S[t.dataset.s] = t.dataset.s === 'per' ? +t.value : t.value;
        wr(KS, S);

        if (t.dataset.s === 'per') render();
    }
});

if ($('#fc')) {
    $('#fc').onclick = () => $('#dlg').close();
}

if ($('#acCancel')) {
    $('#acCancel').onclick = () => $('#accountDlg').close();
}

if ($('#acSave')) {
    $('#acSave').onclick = async () => {
        const name = $('#acName').value.trim();
        const email = $('#acEmail').value.trim();
        const specialty = $('#acSpecialty').value.trim();
        const phone = $('#acPhone').value.trim();
        const password = $('#acPassword').value;

        if (!name || !email || !specialty || password.length < 8) {
            $('#acError').textContent =
                'Complete all fields. Password must be at least 8 characters.';
            return;
        }

        try {
            await api('/doctors', {
                method: 'POST',
                body: JSON.stringify({
                    fullName: name,
                    email: email,
                    password: password,
                    phoneNumber: phone,
                    specialty: specialty,
                    description: '',
                    imageUrl: '',
                    isAvailable: true
                })
            });

            ['#acName', '#acEmail', '#acSpecialty', '#acPhone', '#acPassword']
                .forEach(id => {
                    if ($(id)) $(id).value = '';
                });

            $('#accountDlg').close();

            await loadDoctors();
            go('accounts');

            alert('Doctor account created successfully!');

        } catch (error) {
            console.error(error);
            $('#acError').textContent =
                'Could not create doctor account: ' + error.message;
        }
    };
}

if ($('#fs')) {
    $('#fs').onclick = async () => {
        const n = $('#fn').value.trim();
        const p = $('#fp').value.trim();
        const d = $('#fd').value;
        const t = $('#ft').value;
        const notes = $('#fnt').value.trim();

        // Seçilen doktorun veritabanındaki ID numarası.
        const doctorId = Number($('#fdr')?.value);

        if (!n || p.replace(/[^0-9+]/g, '').length < 6 || !d || !t) {
            $('#ferr').textContent = 'Please fill name, valid phone, date and time.';
            bi($('#ferr'));
            return;
        }

        if (!doctorId || !DR.some(doc => Number(doc[4]) === doctorId)) {
            $('#ferr').textContent = 'Please select a valid doctor.';
            return;
        }

        const button = $('#fs');
        button.disabled = true;

        try {
            await api('/visits', {
                method: 'POST',
                body: JSON.stringify({
                    patientName: n,
                    phoneNumber: p,
                    appointmentDate: d,
                    appointmentTime: t,
                    notes: notes,
                    doctorId: doctorId
                })
            });

            $('#dlg').close();

            ['#fn', '#fp', '#fd', '#ft', '#fnt'].forEach(s => {
                $(s).value = '';
            });

            await loadAppointments();
            go('appointments');

            alert('Appointment saved successfully!');

        } catch (error) {
            console.error(error);
            $('#ferr').textContent =
                'Could not save appointment: ' + error.message;
        } finally {
            button.disabled = false;
        }
    };
}

if ($('#out')) {
    $('#out').onclick = () => go('dashboard');
}

addEventListener('hashchange', () => {
    const h = location.hash.slice(1);

    if (V_[h] && h !== V) {
        V = h;
        render();
    }
});

render();
loadAppointments();
loadDoctors();