// Fixed-size preview and playback controls.

function stop() {
    if (timer !== null)
        clearInterval(timer);
    timer = null;
}

function detail() {
    stop();
    let root = $('detail');
    root.replaceChildren();
    let a = active;
    if (!a) {
        root.append(el('h2', 'Open your texture collection'));
        return;
    }
    root.append(el('h2', a.name));
    if (a.error) {
        root.append(el('p', a.error, 'status'));
        return;
    }
    root.append(el('p', `${a.signature} · ${a.file.size.toLocaleString()} bytes · ${a.frames.length} sprite slots · ${group(a)}`, 'muted'));
    if (a.frames.footer)
        root.append(el('p', 'Source: ' + a.frames.footer, 'tag'));
    let panel = el('div', undefined, 'panel'), bar = el('div', undefined, 'toolbar'), stage = el('div', undefined, 'stage checker'), preview = el('canvas'), info = el('small');
    stage.append(preview);
    let play = el('button', 'Play'), prev = el('button', '◀'), next = el('button', '▶'), range = el('input');
    range.type = 'range';
    range.id = 'frame';
    range.min = 1;
    range.max = a.frames.length;
    range.value = a.first;
    let fps = el('input');
    fps.type = 'number';
    fps.min = 1;
    fps.max = 60;
    fps.value = a.fps;
    fps.style.width = '70px';
    let first = el('input'), last = el('input');
    for (let [n, v] of [[first, a.first], [last, a.last]]) {
        n.type = 'number';
        n.min = 1;
        n.max = a.frames.length;
        n.value = v;
        n.style.width = '70px';
    }
    function label(t, n) {
        let l = el('label', t);
        l.append(n);
        return l;
    }
    const maxW = a.frames.reduce((m, f) => Math.max(m, f.w), 1), maxH = a.frames.reduce((m, f) => Math.max(m, f.h), 1);
    const scale = Math.min(5, 320 / Math.max(maxW, maxH));
    preview.width = maxW;
    preview.height = maxH;
    preview.style.width = maxW * scale + 'px';
    preview.style.height = maxH * scale + 'px';
    play.style.minWidth = '76px';
    function show(i) {
        range.value = i;
        let f = a.frames[i - 1], ctx = preview.getContext('2d');
        ctx.clearRect(0, 0, maxW, maxH);
        if (f.data)
            ctx.putImageData(f.data, 0, 0);
        info.textContent = `Frame ${i} / ${a.frames.length} · ${f.w} × ${f.h} · metadata: ${f.meta.join(', ')}`;
    }
    function pause() {
        stop();
        play.textContent = 'Play';
    }
    function start() {
        stop();
        play.textContent = 'Pause';
        timer = setInterval(() => show(+range.value >= a.last || +range.value < a.first ? a.first : +range.value + 1), 1000 / a.fps);
    }
    play.onclick = () => timer !== null ? pause() : start();
    prev.onclick = () => {
        pause();
        show(Math.max(1, +range.value - 1));
    };
    next.onclick = () => {
        pause();
        show(Math.min(a.frames.length, +range.value + 1));
    };
    range.oninput = () => {
        pause();
        show(+range.value);
    };
    fps.onchange = () => {
        a.fps = Math.max(1, Math.min(60, +fps.value || 12));
        fps.value = a.fps;
        if (timer !== null)
            start();
    };
    function limits() {
        a.first = Math.max(1, Math.min(a.frames.length, +first.value || 1));
        a.last = Math.max(a.first, Math.min(a.frames.length, +last.value || a.frames.length));
        first.value = a.first;
        last.value = a.last;
    }
    first.onchange = last.onchange = limits;
    bar.append(play, prev, next, range, label('FPS', fps), label('From', first), label('To', last));
    panel.append(bar, stage, info);
    let exportBtn = el('button', 'Export this asset');
    exportBtn.onclick = () => exportAssets([a]);
    panel.append(el('p', group(a) === 'sequence' ? 'Uniform dimensions: possible animation or UI states.' : 'Mixed sprites: preview is experimental; alignment and layering are not reconstructed.', 'muted'), exportBtn);
    root.append(panel);
    show(a.first);
    let grid = el('div', undefined, 'grid');
    a.frames.forEach((f, i) => {
        let tile = el('div', undefined, 'tile'), thumb = el('div', undefined, 'thumb checker');
        if (f.data) {
            let c = canvas(f);
            let scale = Math.min(3, Math.max(1, Math.floor(100 / Math.max(f.w, f.h))));
            c.style.width = f.w * scale + 'px';
            thumb.append(c);
        }
        else
            thumb.append(el('small', 'Empty slot'));
        tile.append(thumb, el('p', `${i + 1} · ${f.w} × ${f.h}`));
        let b = el('button', 'Preview');
        b.onclick = () => {
            pause();
            show(i + 1);
            panel.scrollIntoView({ block: 'nearest' });
        };
        tile.append(b);
        if (f.data) {
            let save = el('button', 'PNG');
            save.onclick = async () => download(await blob(canvas(f), 'image/png'), base(a) + '_' + (i + 1) + '.png');
            tile.append(save);
        }
        grid.append(tile);
    });
    root.append(el('h2', 'Sprite frames'), grid);
}
