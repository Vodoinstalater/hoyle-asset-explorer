// Application event bindings and initialization.
$('choose').onclick = () => $('files').click();
$('folder').onclick = () => $('folders').click();
for (let id of ['files', 'folders'])
    $(id).onchange = e => {
        load(Array.from(e.target.files));
        e.target.value = '';
    };
document.ondragover = e => {
    e.preventDefault();
    $('drop').classList.add('hot');
};
document.ondragleave = () => $('drop').classList.remove('hot');
document.ondrop = e => {
    e.preventDefault();
    $('drop').classList.remove('hot');
    load(Array.from(e.dataTransfer.files));
};
$('search').oninput = list;
$('sort').onchange = $('filter').onchange = list;
$('check').onclick = () => {
    visible().forEach(a => a.checked = true);
    list();
};
$('uncheck').onclick = () => {
    assets.forEach(a => a.checked = false);
    list();
};
$('clear').onclick = () => {
    if (busy)
        return;
    assets.length = 0;
    active = null;
    list();
    detail();
};
$('all').onclick = () => exportAssets(assets.slice());
$('selected').onclick = () => exportAssets(assets.filter(a => a.checked));
list();
