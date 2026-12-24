
document.addEventListener("DOMContentLoaded", () => {
    if (!window.L) { document.getElementById("venue").hidden = true; return; }
    const point = JSON.parse(document.getElementById("venue").dataset.point);
    const map = L.map("venue").setView(point,16);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    L.circleMarker(point,{color:"#b84224",fillOpacity:1}).addTo(map);
});

