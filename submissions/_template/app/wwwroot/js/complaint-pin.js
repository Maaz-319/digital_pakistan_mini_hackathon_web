document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('report-pin');
    if (!host || !window.L) return;
    host.hidden = false;
    const pin = host.dataset.pin.split(',').map(Number);
    const map = L.map(host, { scrollWheelZoom: false }).setView(pin, 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    L.circleMarker(pin, { radius: 9, fillOpacity: 1, color: '#165c52' }).addTo(map);
});
