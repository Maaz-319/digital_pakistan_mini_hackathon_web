document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("#explore");
    if (form) {
        const category = form.elements.CategoryId, sub = form.elements.Subcategory;
        function update() {
            const allowed = category.selectedOptions[0]?.dataset.sub?.split(",").map(s => s.trim()) || [];
            for (const option of sub.options) {
                option.hidden = option.disabled = !!(category.value && option.value && !allowed.includes(option.value));
            }
            if (sub.selectedOptions[0]?.disabled) sub.value = "";
        }
        category.addEventListener("change", update);
        update();
        form.addEventListener("submit", () => document.querySelector("#loading").textContent = "Loading…");
    }
    const host = document.querySelector("#issue-map");
    if (!host) return;
    if (!window.L) {
        host.textContent = "Map unavailable. Browse the report list instead.";
        return;
    }
    const colors = {Reported:"#2355be", Acknowledged:"#137ba3", InProgress:"#087669",
        AwaitingVerification:"#7840ad", VerifiedResolved:"#337918", Reopened:"#b84224"};
    const label = s => s.replace(/([a-z])([A-Z])/g, "$1 $2");
    host.replaceChildren();
    const map = L.map(host,{scrollWheelZoom:!!form}).setView([31.52,74.35],11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    for (const [status, color] of Object.entries(colors)) {
        const item = document.createElement("span");
        item.style.color = color;
        item.textContent = "● " + label(status);
        document.querySelector("#legend").append(item);
    }
    const points = JSON.parse(document.querySelector("#pins").textContent);
    const bounds = L.latLngBounds([]);
    const ageToggle=document.getElementById("ages");
    const markers=[];
    ageToggle?.addEventListener("change",()=>{
        document.getElementById("age-key").hidden=!ageToggle.checked;
        for(const [marker,p] of markers){
            const age=(Date.now()-Date.parse(p.createdAt.replace(/Z?$/,"Z")))/86400000;
            const color=p.status==="VerifiedResolved"?"#626964":age>=30?"#ac2117":age>=7?"#c46500":"#087559";
            marker.setStyle({fillColor:ageToggle.checked?color:colors[p.status]});
        }
    });
    for (const p of points) {
        const xy = [p.latitude, p.longitude];
        bounds.extend(xy);
        const marker=L.circleMarker(xy, {radius: 9, color: "white", weight: 2, fillColor: colors[p.status], fillOpacity: 1})
            .addTo(map).bindPopup(() => {
                const card = document.createElement("div");
                if (p.photo) {
                    const photo = new Image(160, 96);
                    photo.src = "/Media/" + encodeURIComponent(p.photo);
                    photo.style.objectFit = "cover";
                    photo.alt = p.category;
                    card.append(photo);
                }
                for (const line of [p.trackingId, p.category + " · " + p.area, label(p.status),
                    "Severity " + p.severity + "/4 · " + p.supportCount + " supports"]) {
                    const row = document.createElement("div");
                    row.textContent = line;
                    card.append(row);
                }
                const link = document.createElement("a");
                link.href = "/Complaints/Details/" + p.id;
                link.textContent = "View details →";
                card.append(link);
                return card;
            });
        markers.push([marker,p]);
    }
    if (bounds.isValid()) map.fitBounds(bounds, {padding:[24,24], maxZoom:16});
});
