// Demo uyarı şeridi: tüm sayfaların altında görünür, kapatılabilir.
(function () {
    'use strict';

    if (document.getElementById('demoBanner')) return;

    var bar = document.createElement('div');
    bar.id = 'demoBanner';
    bar.setAttribute('role', 'note');
    bar.style.cssText =
        'position:fixed;left:0;right:0;bottom:0;z-index:9999;' +
        'background:#16324a;color:#fff;font:13px/1.4 Inter,Arial,sans-serif;' +
        'padding:8px 40px 8px 14px;text-align:center;box-shadow:0 -2px 8px rgba(0,0,0,.2)';
    bar.textContent =
        'DEMO: This is a demo application. Do not enter real names, phone numbers or medical information.';

    var close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '\u00D7';
    close.style.cssText =
        'position:absolute;right:10px;top:50%;transform:translateY(-50%);' +
        'background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1';
    close.onclick = function () { bar.remove(); };

    bar.appendChild(close);

    function add() { document.body.appendChild(bar); }
    if (document.body) add();
    else document.addEventListener('DOMContentLoaded', add);
})();
