// Bulk export and metadata sidecars.

async function exportAssets(items) {
    if (busy || !items.length)
        return;
    busy = true;
    let fmt = $('format').value, entries = [], errors = [];
    for (let id of ['all', 'selected', 'clear'])
        $(id).disabled = true;
    try {
        for (let a of items) {
            $('progress').textContent = 'Exporting ' + a.name + ' (' + fmt + ')';
            let prefix = base(a) + '_' + a.id + '/';
            try {
                if (fmt === 'tex') {
                    entries.push([prefix + a.file.name, a.file]);
                    continue;
                }
                if (a.error)
                    throw Error(a.error);
                let fs = frames(a);
                if (!fs.some(f => f.data))
                    throw Error('No image data in selected range');
                entries.push([prefix + 'metadata.json', new Blob([JSON.stringify({
                            filename: a.name, signature: a.signature, source: a.frames.footer || null, fps: a.fps, range: [a.first, a.last], frames: a.frames.map((f, i) => ({
                                index: i + 1, width: f.w, height: f.h, metadata: f.meta, empty: !f.data
                            }))
                        }, null, 2)])]);
                if (fmt === 'png' || fmt === 'webp') {
                    for (let [i, f] of fs.entries())
                        if (f.data) {
                            let b = await blob(canvas(f), 'image/' + fmt);
                            if (b.type !== 'image/' + fmt)
                                throw Error('Requested format unavailable');
                            entries.push([prefix + String(i + a.first).padStart(4, '0') + '.' + fmt, b]);
                        }
                }
                else if (fmt === 'sheet') {
                    let cs = uniform(fs), w = cs[0].width, h = cs[0].height, cols = Math.ceil(Math.sqrt(cs.length)), rows = Math.ceil(cs.length / cols), c = el('canvas');
                    if (w * cols * h * rows > 64000000 || w * cols > 16384 || h * rows > 16384)
                        throw Error('Sprite sheet too large');
                    c.width = w * cols;
                    c.height = h * rows;
                    cs.forEach((f, i) => c.getContext('2d').drawImage(f, i % cols * w, Math.floor(i / cols) * h));
                    entries.push([prefix + 'sheet.png', await blob(c, 'image/png')], [prefix + 'sheet-layout.json', new Blob([JSON.stringify({
                                columns: cols, rows, cellWidth: w, cellHeight: h, firstFrame: a.first
                            }, null, 2)])]);
                }
                else if (fmt === 'gif')
                    entries.push([prefix + 'animation.gif', gif(uniform(fs), a.fps)]);
                else if (fmt === 'webm')
                    entries.push([prefix + 'animation.webm', await video(uniform(fs, '#11151b'), a.fps)]);
            }
            catch (e) {
                errors.push(a.name + ': ' + e.message);
            }
            await new Promise(r => setTimeout(r, 0));
        }
        if (errors.length)
            entries.push(['export-errors.txt', new Blob([errors.join('\n')])]);
        if (entries.length)
            download(await zip(entries), 'Hoyle_' + fmt + '_export.zip');
        $('progress').textContent = errors.length ? 'Export completed with errors:\n' + errors.join('\n') : 'Export ready: ' + entries.length + ' ZIP entries';
    }
    catch (e) {
        $('progress').textContent = 'Export failed: ' + e.message;
    }
    finally {
        busy = false;
        for (let id of ['all', 'selected', 'clear'])
            $(id).disabled = false;
    }
}
