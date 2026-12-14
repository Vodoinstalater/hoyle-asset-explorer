// Asset classification, sorting, filtering, import and library rendering.

function group(a) {
    if (a.error)
        return 'error';
    let fs = a.frames.filter(f => f.data);
    return fs.length <= 1 ? 'single' : fs.every(f => f.w === fs[0].w && f.h === fs[0].h) ? 'sequence' : 'mixed';
}

function visible() {
    let q = $('search').value.toLowerCase(), f = $('filter').value, s = $('sort').value;
    return assets.filter(a => (a.name + ' ' + (a.frames?.footer || '')).toLowerCase().includes(q) && (f === 'all' || group(a) === f)).sort((a, b) => s === 'count' ? (b.frames?.length || 0) - (a.frames?.length || 0) : s === 'size' ? b.file.size - a.file.size : s === 'source' ? (a.frames?.footer || '').localeCompare(b.frames?.footer || '') : s === 'type' ? group(a).localeCompare(group(b)) : a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function list() {
    let root = $('library');
    root.replaceChildren();
    $('stats').textContent = `${assets.length} files · ${assets.filter(a => a.checked).length} checked · ${assets.reduce((n, a) => n + (a.frames?.filter(f => f.data).length || 0), 0)} images`;
    for (let a of visible()) {
        let row = el('div', undefined, 'item' + (a === active ? ' active' : '')), ck = el('input');
        ck.type = 'checkbox';
        ck.checked = a.checked;
        ck.onclick = e => e.stopPropagation();
        ck.onchange = () => {
            a.checked = ck.checked;
            list();
        };
        row.append(ck);
        let f = a.frames?.find(f => f.data);
        if (f) {
            let c = canvas(f);
            c.className = 'checker';
            row.append(c);
        }
        let t = el('div');
        t.append(el('strong', a.name), el('br'), el('small', a.error ? 'Decode error' : `${a.frames.length} slots · ${group(a)}`));
        row.append(t);
        row.onclick = () => {
            active = a;
            list();
            detail();
        };
        root.append(row);
    }
}

async function load(files) {
    if (busy)
        return;
    busy = true;
    for (let file of files) {
        if (!/\.tex$/i.test(file.name))
            continue;
        let a = {
            id: ++serial, name: file.webkitRelativePath || file.name, file, checked: true, fps: 12, first: 1, last: 1
        };
        try {
            let buf = await file.arrayBuffer();
            a.signature = new TextDecoder().decode(buf.slice(0, 8));
            a.frames = decode(buf);
            a.last = a.frames.length;
        }
        catch (e) {
            a.error = e.message;
        }
        assets.push(a);
        if (!active)
            active = a;
        $('progress').textContent = 'Reading ' + a.name;
        await new Promise(r => setTimeout(r, 0));
    }
    busy = false;
    $('progress').textContent = '';
    list();
    detail();
}
