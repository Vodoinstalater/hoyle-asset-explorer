// Browser-native WebM recorder.

async function video(cs, fps) {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream)
        throw Error('WebM recording unavailable in this browser');
    let c = el('canvas');
    c.width = cs[0].width;
    c.height = cs[0].height;
    let ctx = c.getContext('2d');
    ctx.drawImage(cs[0], 0, 0);
    let stream = c.captureStream(fps), chunks = [];
    let mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
    if (!mime) {
        stream.getTracks().forEach(t => t.stop());
        throw Error('WebM codec unavailable');
    }
    let rec = new MediaRecorder(stream, { mimeType: mime });
    let done = new Promise((resolve, reject) => {
        rec.ondataavailable = e => chunks.push(e.data);
        rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
        rec.onerror = e => reject(e.error);
    });
    try {
        rec.start();
        for (let f of cs) {
            ctx.drawImage(f, 0, 0);
            await new Promise(r => setTimeout(r, 1000 / fps));
        }
        rec.stop();
        return await done;
    }
    finally {
        stream.getTracks().forEach(t => t.stop());
    }
}
