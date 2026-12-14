// DOM and canvas helpers.

function el(tag, text, cls) {
    let n = document.createElement(tag);
    if (text !== undefined)
        n.textContent = text;
    if (cls)
        n.className = cls;
    return n;
}

function canvas(f) {
    let c = el('canvas');
    c.width = f.w;
    c.height = f.h;
    c.getContext('2d').putImageData(f.data, 0, 0);
    return c;
}
