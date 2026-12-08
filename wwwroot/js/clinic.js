// JavaScript source code
/* ---- Integration points -------------------------------------------------
   1. Replace REQUESTS with data from your state/DB, then call render(data).
      Each item: { id, status: 'pending'|'accepted'|'rejected', date:'DD/MM/YYYY', time:'HH:mm' }
      Optional: message (overrides default text).
   2. Reselect action: listen for the 'clinic:reselect-slot' event (detail = request)
      or assign window.onReselectSlot = (request) => { ... open your slot picker ... }
   ------------------------------------------------------------------------ */
var STATUS = {
    pending: { label: 'ل هیڤیێ', msg: 'داخوازیا ته هاتیە هشتن. هێشتا کلینیکێ بەرسڤ نەدایە.' },
    accepted: { label: 'هاتە وەرگرتن', msg: 'مەوعدێ تە هاتە پەسەندکرن. ١٥ خولەکان بەری دەمی ل کلینیکێ بە.' },
    rejected: { label: 'نەهاتە وەرگرتن', msg: 'ئەڤ دەمە یێ گرتیە.', action: 'دەمەکێ دی هەلبژێرە' }
};
var REQUESTS = [
    { id: 1, status: 'pending', date: '02/12/2026', time: '10:30', doctor: 'Dr. Sara Ahmed' },
    { id: 2, status: 'accepted', date: '05/12/2026', time: '09:00', doctor: 'Dr. Ali Mohammed' },
    { id: 3, status: 'rejected', date: '01/12/2026', time: '16:00', doctor: 'Dr. Dilan Hama' }
];

function render(items) {
    var list = document.getElementById('list');
    list.textContent = '';
    if (!items || !items.length) {
        var e = document.createElement('div'); e.className = 'empty'; e.textContent = 'هیچ داخوازی نینن';
        list.appendChild(e); return;
    }
    items.forEach(function (r) {
        var s = STATUS[r.status]; if (!s) return;
        var card = document.createElement('article'); card.className = 'card';
        var row = document.createElement('div'); row.className = 'row';
        var pill = document.createElement('span'); pill.className = 'pill ' + r.status; pill.textContent = s.label;
        var stamp = document.createElement('span'); stamp.className = 'stamp'; stamp.textContent = r.date + ' \u2022 ' + r.time;
        row.appendChild(pill); row.appendChild(stamp);
        var p = document.createElement('p'); p.className = 'msg'; p.textContent = r.message || s.msg;
        var doctor = document.createElement('p'); doctor.className = 'stamp'; doctor.style.marginTop = '8px'; doctor.textContent = 'Doctor: ' + (r.doctor || 'Not assigned yet');
        card.appendChild(row); card.appendChild(p); card.appendChild(doctor);
        if (s.action) {
            var b = document.createElement('button'); b.type = 'button'; b.className = 'action'; b.textContent = s.action;
            b.addEventListener('click', function () {
                document.dispatchEvent(new CustomEvent('clinic:reselect-slot', { detail: r }));
                if (typeof window.onReselectSlot === 'function') window.onReselectSlot(r);
            });
            card.appendChild(b);
        }
        list.appendChild(card);
    });
}
render(REQUESTS);