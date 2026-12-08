// Admin sayfası kilidi.
// Sunucuda AdminProtection.Enabled=false ise hiçbir şey göstermez.
// Enabled=true ise şifre ekranı çıkar.
(function () {
    'use strict';

    function showLogin() {
        if (document.getElementById('adminGuard')) return;

        var overlay = document.createElement('div');
        overlay.id = 'adminGuard';
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:10000;background:#eaf4f8;' +
            'display:flex;align-items:center;justify-content:center;' +
            'font-family:Inter,Arial,sans-serif;color:#16324a';

        overlay.innerHTML =
            '<div style="width:100%;max-width:380px;margin:16px;padding:28px;background:#fff;' +
            'border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.12)">' +
            '<h2 style="font-size:24px;font-weight:700;margin:0 0 6px">Admin Login</h2>' +
            '<p style="margin:0 0 18px;font-size:14px;color:#5b7488">Enter the admin password to continue.</p>' +
            '<input id="adminGuardPw" type="password" autocomplete="current-password" placeholder="Password" ' +
            'style="width:100%;padding:12px;border:1px solid #ccc;border-radius:8px;margin-bottom:10px;box-sizing:border-box">' +
            '<p id="adminGuardErr" style="color:#b32035;font-size:14px;min-height:20px;margin:0 0 8px"></p>' +
            '<button id="adminGuardBtn" type="button" style="width:100%;padding:12px;background:#0e8fb5;' +
            'color:#fff;border:0;border-radius:8px;font-weight:600;cursor:pointer">Login</button>' +
            '</div>';

        document.body.appendChild(overlay);

        var pw = document.getElementById('adminGuardPw');
        var err = document.getElementById('adminGuardErr');
        var btn = document.getElementById('adminGuardBtn');

        async function submit() {
            err.textContent = '';
            btn.disabled = true;

            try {
                var r = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password: pw.value })
                });

                if (r.ok) {
                    location.reload();
                    return;
                }

                err.textContent = 'Wrong password.';
            } catch (e) {
                err.textContent = 'Could not reach the server.';
            }

            btn.disabled = false;
        }

        btn.onclick = submit;
        pw.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') submit();
        });
        pw.focus();
    }

    // admin.js bir istek 401 alırsa bunu çağırır
    window.showAdminLogin = showLogin;

    async function check() {
        try {
            var r = await fetch('/api/admin/status');
            var s = await r.json();
            if (s.protectionEnabled && !s.isAdmin) showLogin();
        } catch (e) { /* sunucu yoksa sessiz geç */ }
    }

    if (document.body) check();
    else document.addEventListener('DOMContentLoaded', check);
})();
