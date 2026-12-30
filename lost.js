const match = location.pathname.match(/^\/(store|order)\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i);
if (match) location.replace(match[1] === 'store' ? '/?store=' + match[2] : '/orders/');
else if (location.pathname.startsWith('/control/')) location.replace('/control/');
