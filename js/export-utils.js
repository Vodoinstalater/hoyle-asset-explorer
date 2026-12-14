// Filename, image encoding, download and frame alignment helpers.

function base(a) {
    return a.name.replace(/\.tex$/i, '').replace(/[^a-zA-Z0-9_.-]+/g, '_');
}

function blob(c, type) {
    return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(Error('Image encoding failed')), type, 1));
}

function download(b, name) {
    let url = URL.createObjectURL(b), a = el('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function frames(a) {
    return a.frames.slice(a.first - 1, a.last);
}

function uniform(fs, bg) {
    let w = Math.max(1, ...fs.map(f => f.w)), h = Math.max(1, ...fs.map(f => f.h));
    if (w * h > 16000000)
        throw Error('Canvas too large');
    return fs.map(f => {
        let c = el('canvas');
        c.width = w;
        c.height = h;
        let ctx = c.getContext('2d');
        if (bg) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
        }
        if (f.data)
            ctx.drawImage(canvas(f), 0, 0);
        return c;
    });
}
