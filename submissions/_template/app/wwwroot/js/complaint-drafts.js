(() => {
    const { user, submitted, resume } = document.currentScript.dataset;
    const $ = id => document.getElementById(id);
    const tell = message => { if ($('feedback')) $('feedback').textContent = message; };
    const node = (tag, text, className = '') => {
        const el = document.createElement(tag);
        el.textContent = text;
        el.className = className;
        return el;
    };
    const photo = src => {
        const img = new Image();
        img.src = src;
        img.alt = 'Issue photo';
        img.style.cssText = 'width:100%;max-height:12rem;object-fit:contain';
        return img;
    };

    // Store fields and the original File atomically, scoped to this signed-in account.
    const storage = new Promise((resolve, reject) => {
        const request = indexedDB.open('FixMyAreaDrafts', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('reports');
        request.onsuccess = () => resolve(request.result);
        request.onerror = reject;
    });
    async function access(operation) {
        const db = await storage;
        return new Promise((resolve, reject) => {
            const tx = db.transaction('reports', 'readwrite');
            const result = operation(tx.objectStore('reports'));
            tx.oncomplete = () => resolve(result.result);
            tx.onabort = reject;
        });
    }
    const unavailable = () => tell('Could not access local drafts. Check browser storage and available space.');
    if (submitted) {
        access(store => store.delete([user, submitted])).catch(() => {
            const warning = node('p', 'Report submitted. Delete the saved copy manually in Drafts.');
            document.querySelector('article')?.prepend(warning);
        });
        return;
    }

    const connection = () => {
        $('connection').textContent = navigator.onLine ? 'Online · Ready to submit' : 'Offline · You can still save drafts here.';
        if ($('send')) $('send').disabled = !navigator.onLine;
    };
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    connection();

    async function list() {
        const reports = await access(s => s.getAll(IDBKeyRange.bound([user, ''], [user, '\uffff'])));
        const container = $('drafts');
        container.replaceChildren();
        if (!reports.length) container.append(node('p', 'No saved drafts yet.', 'panel'));
        for (const d of reports.sort((a, b) => b.saved - a.saved)) {
            const card = node('article', '', 'panel stack');
            if (d.file) card.append(photo(URL.createObjectURL(d.file)));
            card.append(node('h2', [d.category, d.Subcategory].filter(Boolean).join(' · ') || 'Untitled issue'),
                node('p', d.Description.slice(0, 150)), node('p', [d.area, d.Latitude, d.Longitude].filter(Boolean).join(' · ')),
                node('small', 'Saved ' + new Date(d.saved).toLocaleString()));
            if (d.missing.length) card.append(node('p', 'Still needed · ' + d.missing.join(', ')));
            const link = node('a', 'Resume', 'btn');
            link.href = '/Complaints/Create?draft=' + encodeURIComponent(d.DraftId);
            const remove = node('button', 'Delete');
            remove.onclick = () => {
                if (confirm('Permanently delete this draft and its photo?'))
                    access(s => s.delete([user, d.DraftId])).then(list).catch(unavailable);
            };
            card.append(link, remove);
            container.append(card);
        }
    }
    if ($('drafts')) {
        list().catch(unavailable);
        return;
    }

    const form = $('report');
    const steps = [...form.querySelectorAll('[data-step]')];
    const file = $('Photo'), category = $('CategoryId'), sub = $('Subcategory');
    const selected = el => el.selectedOptions[0]?.textContent || '';
    const fields = ['DraftId', 'AreaId', 'CategoryId', 'Latitude', 'Longitude', 'Address', 'Description', 'Subcategory', 'PreviousComplaintId'];
    let step = 0, previewUrl;
    function preview() {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        const image = file.files[0];
        file.setCustomValidity(image && image.size > 8388608 ? 'Choose a photo up to 8 MB.' : '');
        $('preview').hidden = $('remove').hidden = !image;
        if (image) {
            previewUrl = URL.createObjectURL(image);
            $('preview').src = $('reviewPhoto').src = previewUrl;
        }
    }
    file.onchange = preview;
    $('remove').onclick = () => { file.value = ''; preview(); };
    function severity() {
        const level = $('Hazard').checked ? '4' : category.selectedOptions[0]?.dataset.severity;
        const name = selected(category);
        const advice = /electric|light|wire/i.test(name) ? 'Stay away from cables and equipment.'
            : /drain|water|sewer/i.test(name) ? 'Keep clear of flooded areas and open drains.'
            : /road|traffic|pothole/i.test(name) ? 'Stay out of traffic.'
            : /waste|garbage/i.test(name) ? 'Do not handle hazardous waste.'
            : 'Stay clear of the hazard.';
        $('severity').textContent = level === '4'
            ? 'Critical · ' + advice + ' Contact emergency services immediately. This report does not dispatch help.'
            : level ? 'Default severity ' + level + '/4' : '';
    }
    function options(value) {
        const items = (category.selectedOptions[0]?.dataset.subs || '').split(',').map(s => s.trim()).filter(Boolean);
        sub.replaceChildren(new Option(items.length ? 'Select a subcategory' : 'None', ''), ...items.map(s => new Option(s, s)));
        sub.required = !!items.length;
        sub.value = items.includes(value) ? value : '';
        severity();
    }
    category.onchange = () => options('');
    $('Hazard').onchange = severity;
    preview();
    options(sub.dataset.current);
    const key = [user, $('DraftId').value];
    access(s => s.get(key)).then(d => {
        if (!d) return;
        if (resume !== 'yes') {
            tell('Please reselect the photo before resubmitting. Your saved draft is unchanged.');
            return;
        }
        for (const field of fields) $(field).value = d[field];
        $('Hazard').checked = d.Hazard;
        $('Anonymous').checked = d.Anonymous;
        options(d.Subcategory);
        if (d.file) {
            const transfer = new DataTransfer();
            transfer.items.add(d.file);
            file.files = transfer.files;
            preview();
        }
        $('Latitude').dispatchEvent(new Event('change', { bubbles: true }));
        tell('Draft restored. Check your location before submitting.');
    }).catch(unavailable);

    $('save').onclick = () => {
        const draft = Object.fromEntries(fields.map(f => [f, $(f).value]));
        Object.assign(draft, {
            file: file.files[0], saved: Date.now(), Hazard: $('Hazard').checked, Anonymous: $('Anonymous').checked,
            category: category.value && selected(category), area: $('AreaId').value && selected($('AreaId')),
            missing: [...form.querySelectorAll('[required]')].filter(el => !el.validity.valid).map(el => el.name.replace('Id', ''))
        });
        access(s => s.put(draft, key)).then(() => tell('Draft saved on this device.')).catch(unavailable);
    };

    let search;
    async function nearby() {
        search?.abort();
        search = new AbortController();
        const target = $('nearby'), prior = $('PreviousComplaintId');
        const previous = prior.value;
        prior.value = $('linked').textContent = '';
        target.replaceChildren(node('p', 'Checking nearby reports…'));
        const query = new URLSearchParams();
        for (const field of ['AreaId', 'CategoryId', 'Latitude', 'Longitude']) query.set(field, $(field).value);
        const link = c => {
            prior.value = c ? c.id : '';
            $('linked').textContent = c ? 'Linked to ' + c.trackingId : 'Continuing as a separate report';
        };
        try {
            const response = await fetch('/Complaints/Nearby?' + query, { signal: search.signal });
            if (!response.ok) throw new Error();
            const matches = await response.json();
            target.replaceChildren();
            if (!matches.length) target.append(node('p', 'No similar reports found nearby.'));
            for (const c of matches) {
                const card = node('article', '', 'panel stack');
                const view = node('a', 'View or support existing report');
                view.href = '/Complaints/Details/' + c.id;
                view.target = '_blank';
                view.rel = 'noopener';
                card.append(photo('/Media/' + encodeURIComponent(c.photo)),
                    node('strong', selected(category) + ' · ' + c.trackingId + ' · ' + Math.round(c.distance) + ' m'),
                    node('p', c.status + ' · ' + c.supportCount + ' supporters · ' + c.confirmationCount + ' confirmations'), view);
                if (c.status === 'VerifiedResolved') {
                    const recurring = node('button', 'Link as recurring');
                    recurring.type = 'button';
                    recurring.onclick = () => link(c);
                    card.append(recurring);
                    if (String(c.id) === previous) link(c);
                }
                target.append(card);
            }
            if (matches.length) {
                const separate = node('button', 'Continue as separate report');
                separate.type = 'button';
                separate.onclick = () => link(null);
                target.append(separate);
            }
        } catch (error) {
            if (error.name !== 'AbortError') target.textContent = 'Nearby check unavailable. Go back and retry or continue separately.';
        }
    }
    function show(index) {
        step = index;
        steps.forEach((section, i) => section.style.display = i === step ? '' : 'none');
        $('progress').value = step + 1;
        $('back').style.display = step ? '' : 'none';
        $('next').style.display = step === 3 ? 'none' : '';
        $('send').style.display = step === 3 ? '' : 'none';
        if (step === 1) window.dispatchEvent(new Event('resize'));
        if (step === 3) {
            $('summary').textContent = [selected(category), sub.value, selected($('AreaId')), $('Address').value,
                $('Latitude').value + ', ' + $('Longitude').value, $('Anonymous').checked ? 'Anonymous' : 'Name visible',
                $('severity').textContent].filter(Boolean).join(' · ');
            $('description').textContent = $('Description').value;
            nearby();
        }
    }
    $('back').onclick = () => show(step - 1);
    $('next').onclick = () => {
        for (const el of steps[step].querySelectorAll('input,select,textarea')) if (!el.reportValidity()) return;
        show(step + 1);
    };
    form.noValidate = true;
    form.onsubmit = event => {
        if (step !== 3 || !navigator.onLine) {
            event.preventDefault();
            if (step !== 3) $('next').click();
            return;
        }
        for (const el of form.elements) {
            if (el.willValidate && !el.validity.valid) {
                event.preventDefault();
                show(steps.indexOf(el.closest('[data-step]')));
                el.reportValidity();
                return;
            }
        }
        $('send').disabled = true;
        tell('Submitting report…');
    };
    show(0);
})();
