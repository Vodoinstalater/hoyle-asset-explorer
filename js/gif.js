// GIF89a: fixed 6x6x6 RGB cube plus transparent index; simple valid LZW with periodic clear codes.

function gif(cs, fps) {
    let w = cs[0].width, h = cs[0].height, parts = [], buf = [];
    let byte = (...v) => buf.push(...v), word = v => byte(v & 255, v >> 8 & 255), str = s => byte(...encoder.encode(s));
    str('GIF89a');
    word(w);
    word(h);
    byte(0xf7, 0, 0);
    for (let i = 0; i < 256; i++) {
        let j = Math.max(0, i - 1);
        byte(Math.floor(j / 36) % 6 * 51, Math.floor(j / 6) % 6 * 51, j % 6 * 51);
    }
    byte(0x21, 0xff, 11);
    str('NETSCAPE2.0');
    byte(3, 1, 0, 0, 0);
    for (let c of cs) {
        byte(0x21, 0xf9, 4, 9);
        word(Math.max(2, Math.round(100 / fps)));
        byte(0, 0, 0x2c);
        word(0);
        word(0);
        word(w);
        word(h);
        byte(0, 8);
        let rgba = c.getContext('2d').getImageData(0, 0, w, h).data, packed = [], acc = 0, bits = 0;
        function code(v) {
            acc |= v << bits;
            bits += 9;
            while (bits >= 8) {
                packed.push(acc & 255);
                acc >>>= 8;
                bits -= 8;
            }
        }
        for (let i = 0; i < rgba.length; i += 4) {
            if (i / 4 % 200 === 0)
                code(256);
            code(rgba[i + 3] < 128 ? 0 : 1 + Math.round(rgba[i] / 51) * 36 + Math.round(rgba[i + 1] / 51) * 6 + Math.round(rgba[i + 2] / 51));
        }
        code(257);
        if (bits)
            packed.push(acc & 255);
        for (let j = 0; j < packed.length; j += 255) {
            let chunk = packed.slice(j, j + 255);
            byte(chunk.length, ...chunk);
        }
        byte(0);
        parts.push(Uint8Array.from(buf));
        buf = [];
    }
    byte(0x3b);
    parts.push(Uint8Array.from(buf));
    return new Blob(parts, { type: 'image/gif' });
}
