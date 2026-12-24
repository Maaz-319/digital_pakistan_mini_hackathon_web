"use strict";
document.addEventListener("click",event=>{
    const button=event.target.closest("[data-print],button[data-confirm]");
    if(button?.hasAttribute("data-print")) window.print();
    if(button?.dataset.confirm && !confirm(button.dataset.confirm))event.preventDefault();
});
document.addEventListener("submit",event=>{
    const message=event.target.dataset.confirm;
    if(message && !confirm(message))event.preventDefault();
});
for(const node of document.querySelectorAll("[data-picker]")){
    const form=node.closest("form"),lat=form.elements.Latitude,lng=form.elements.Longitude;
    if(!window.L){node.textContent="Map unavailable. Enter latitude and longitude manually.";continue;}
    const map=L.map(node).setView([Number(node.dataset.lat||31.52),Number(node.dataset.lng||74.35)],node.dataset.lat?17:12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(map);
    let pin;
    function sync(){
        if(pin)pin.remove();
        if(!lat.value || !lng.value || Math.abs(lat.value)>90 || Math.abs(lng.value)>180)return;
        const point=[Number(lat.value),Number(lng.value)];
        pin=L.circleMarker(point,{color:"#103d35",fillColor:"#d3f479",fillOpacity:1,radius:10}).addTo(map);
        map.panTo(point);
    }
    map.on("click",e=>{
        lat.value=e.latlng.lat.toFixed(6);
        lng.value=e.latlng.lng.toFixed(6);
        lat.dispatchEvent(new Event("change",{bubbles:true}));
        lng.dispatchEvent(new Event("change",{bubbles:true}));
    });
    lat.addEventListener("change",sync);lng.addEventListener("change",sync);
    new ResizeObserver(()=>map.invalidateSize()).observe(node);
    sync();
}
const share=document.querySelector("#share");
if(share){
    share.hidden=false;
    const url=location.origin+location.pathname;
    const status=share.querySelector("[role=status]");
    share.querySelector("[data-whatsapp]").href="https://wa.me/?text="+encodeURIComponent(url);
    share.querySelector("[data-copy]").onclick=async()=>{
        try{await navigator.clipboard.writeText(url);status.textContent="Link copied.";}
        catch{status.textContent=url;}
    };
    if(navigator.share){
        const button=share.querySelector("[data-share]");
        button.hidden=false;
        button.onclick=()=>navigator.share({title:document.title,url}).catch(()=>{});
    }
}

const menu = document.querySelector('.mast .more');
if (menu) {
    document.addEventListener('click', event => {
        if (!menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.open) {
            menu.open = false;
            menu.querySelector('summary').focus();
        }
    });
}
