// TEX binary decoder (three signatures; five run types).

function decode(buf) {
    let b = new Uint8Array(buf), v = new DataView(buf), p = 8;
    function u8() {
        if (p >= b.length)
            throw Error('Unexpected end of file');
        return b[p++];
    }

    function u16() {
        let x = v.getUint16(p, true);
        p += 2;
        return x;
    }

    if (!['tex 1001', 'tex L001', 'tex 0001'].includes(new TextDecoder().decode(b.slice(0, 8))))
        throw Error('Unsupported signature');
    let pal = [];
    for (let i = 0; i < 256; i++)
        pal.push([u8(), u8(), u8()]);
    let version = u16(), count = u16();
    if (version !== 1 || count < 1 || count > 4096)
        throw Error('Unsupported header');
    let result = [];
    for (let j = 0; j < count; j++) {
        let w = u16(), h = u16(), meta = [u16(), u16(), u16(), u16()];
        if (w === 0 && h === 0 && meta.every(x => x === 0)) {
            result.push({
                w, h, meta, data: null
            });
            continue;
        }
        if (!w || !h || w * h > 16000000)
            throw Error('Invalid dimensions');
        let data = new ImageData(w, h);
        for (let y = 0; y < h; y++) {
            let n = u16(), end = p + n, x = 0;
            if (end > b.length)
                throw Error('Invalid row length');
            while (p < end) {
                let t = u8(), k = u16();
                if (x + k > w)
                    throw Error('Invalid run width');
                if (t === 1) {
                    x += k;
                    continue;
                }
                if (t === 8) {
                    let color = pal[u8()];
                    for (let i = 0; i < k; i++)
                        data.data.set([...color, 255], 4 * (y * w + x++));
                    continue;
                }
                if (t !== 2 && t !== 4 && t !== 16)
                    throw Error('Unsupported run type ' + t);
                for (let i = 0; i < k; i++) {
                    let color = pal[u8()], a = t === 4 ? u8() : 255;
                    data.data.set([...color, a], 4 * (y * w + x++));
                }
            }
            if (p !== end || x !== w)
                throw Error('Invalid row');
        }
        result.push({
            w, h, meta, data
        });
    }
    if (p !== b.length) {
        let tail = b.slice(p), text = new TextDecoder().decode(tail.slice(0, -1));
        if (new TextDecoder().decode(b.slice(0, 8)) !== 'tex L001' || tail[tail.length - 1] !== tail.length - 1 || !/^[A-Za-z]+ [0-9]+ [\x20-\x7e]+$/.test(text))
            throw Error('Unexpected trailing data at ' + p);
        result.footer = text;
    }
    return result;
}
