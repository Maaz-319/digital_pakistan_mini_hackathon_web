(() => {
    const count = document.getElementById("draft-count");
    const user = count.dataset.owner;
    try {
        const request = indexedDB.open("FixMyAreaDrafts");
        request.onupgradeneeded = () => {
            request.transaction.abort();
            count.textContent = "0";
        };
        request.onsuccess = () => {
            const db = request.result;
            const store = db.transaction("reports").objectStore("reports");
            const total = store.count(IDBKeyRange.bound([user, ""], [user, "\uffff"]));
            total.onsuccess = () => count.textContent = total.result;
            db.close();
        };
    } catch {
        count.textContent = "Unavailable";
    }
})();
