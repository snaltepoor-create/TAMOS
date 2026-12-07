// sfera-i18n: coded literals only; user data remains unchanged.
'use strict';
var __sferaText=globalThis.__sferaText||((s,...a)=>s.replace(/\{p(\d+)\}/g,(_m,n)=>String(a[Number(n)]??"")));var __sferaError=globalThis.__sferaError||(s=>s);var __sferaLocaleTag=globalThis.__sferaLocaleTag||(()=>"ru");var __sferaContext=globalThis.__sferaContext||((id,s,...a)=>__sferaText(s,...a));
'use strict';

window.sferaTransfers = {
  async send(row, draw) {
    let remote;
    try {
      remote = await api('/transfers/' + row.id);
    } catch (e) {
      if (e.status !== 404) throw e;
      remote = await post('/transfers/' + row.id, {
        name: row.file.name,
        mime: row.file.type || 'application/octet-stream',
        size: row.file.size
      });
    }
    if (remote.size !== row.file.size) throw Error('Размер файла изменился. Выберите его заново.');
    while (remote.offset < row.file.size) {
      if (row.cancelled) throw Error('Отправка отменена');
      const offset = remote.offset,
        chunk = row.file.slice(offset, Math.min(row.file.size, offset + remote.chunkSize));
      remote = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        row.xhr = xhr;
        xhr.open('PUT', '/api/transfers/' + row.id);
        xhr.setRequestHeader('Authorization', 'Bearer ' + state.token);
        xhr.setRequestHeader('Upload-Offset', String(offset));
        xhr.setRequestHeader('Content-Type', 'application/octet-stream');
        xhr.timeout = 90000;
        xhr.upload.onprogress = e => {
          row.progress = (offset + e.loaded) / row.file.size;
          draw();
        };
        xhr.onload = () => {
          row.xhr = null;
          try {
            const result = JSON.parse(xhr.responseText);
            if (xhr.status !== 200) throw Error(result.error || __sferaText("\u041F\u0435\u0440\u0435\u0434\u0430\u0447\u0430 \u043F\u0440\u0435\u0440\u0432\u0430\u043D\u0430"));
            resolve(result);
          } catch (e) {
            reject(e);
          }
        };
        xhr.onerror = xhr.ontimeout = xhr.onabort = () => {
          row.xhr = null;
          reject(Error('Передача прервана. Можно продолжить с сохранённого места.'));
        };
        xhr.send(chunk);
      });
      row.progress = remote.offset / row.file.size;
      draw();
    }
    if (row.cancelled) throw Error('Отправка отменена');
    return post('/transfers/' + row.id + '/complete');
  },
  async cancel(id) {
    try {
      await api('/transfers/' + id, {
        method: 'DELETE'
      });
    } catch {}
  }
};
