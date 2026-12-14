// Uncompressed ZIP (CRC32, UTF-8 filenames, central directory).
const crcTable = Array.from({ length: 256 }, (_, i) => {
    for (let j = 0; j < 8; j++)
        i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1;
    return i >>> 0;
});

function crc(b) {
    let c = 0xffffffff;
    for (let x of b)
        c = crcTable[(c ^ x) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function hdr(n) {
    let b = new Uint8Array(n), v = new DataView(b.buffer);
    return { b, w: (p, x) => v.setUint16(p, x, true), d: (p, x) => v.setUint32(p, x, true) };
}

async function zip(entries) {
    if (entries.length > 65535)
        throw Error('Too many ZIP entries');
    let parts = [], central = [], offset = 0, cs = 0;
    for (let [name, data] of entries) {
        let n = encoder.encode(name), b = new Uint8Array(await data.arrayBuffer()), c = crc(b), h = hdr(30), z = hdr(46);
        if (offset + b.length > 0xffffffff)
            throw Error('ZIP exceeds 4GB');
        h.d(0, 0x04034b50);
        h.w(4, 20);
        h.w(6, 0x800);
        h.w(12, 33);
        h.d(14, c);
        h.d(18, b.length);
        h.d(22, b.length);
        h.w(26, n.length);
        z.d(0, 0x02014b50);
        z.w(4, 20);
        z.w(6, 20);
        z.w(8, 0x800);
        z.w(14, 33);
        z.d(16, c);
        z.d(20, b.length);
        z.d(24, b.length);
        z.w(28, n.length);
        z.d(42, offset);
        parts.push(h.b, n, b);
        central.push(z.b, n);
        offset += 30 + n.length + b.length;
        cs += 46 + n.length;
    }
    let end = hdr(22);
    end.d(0, 0x06054b50);
    end.w(8, entries.length);
    end.w(10, entries.length);
    end.d(12, cs);
    end.d(16, offset);
    return new Blob([...parts, ...central, end.b], { type: 'application/zip' });
}
