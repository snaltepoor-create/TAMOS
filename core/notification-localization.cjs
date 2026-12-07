// JavaScript, core/notification-localization.cjs, translate typed server labels; never translate names, message text or legacy payload bodies.
'use strict';
const bodies=new Set(['Стикер','Файл','Фото','Видео','Голосовое сообщение','Опрос','Вложение','Новое сообщение','Это событие пришло с сервера через Firebase.']);
const titles=new Set(['Вход с нового устройства','Необычный вход','Подтвердите новый вход','Вход разрешён','Вход отклонён','Пароль изменён','Защита входа обновлена','Доступ восстановлен','Сеанс завершён','Выход из аккаунта','Несколько неудачных попыток входа','Безопасность Сферы','Проверка уведомлений Сферы']);
function notificationText(data,locale){
 const title=titles.has(data.title_key)?locale.text(data.title_key):data.title||locale.text('Сфера');let body=data.body||locale.text('Входящий звонок');
 if(bodies.has(data.body_key))body=(data.body_key==='Новое сообщение'?'':data.body_sender?data.body_sender+': ':'')+locale.text(data.body_key);
 if(data.type==='security'&&titles.has(data.title_key)&&Number.isFinite(Number(data.created))){const date=new Date(Number(data.created));if(!Number.isNaN(date.getTime()))body=[data.security_device||'',date.toLocaleString(locale.code||'ru',{timeZone:'UTC'})+' UTC',data.security_location?locale.text('Примерно: ')+data.security_location:locale.text('Место входа не определено')].filter(Boolean).join(' · ');}
 return {title,body};
}
module.exports={notificationText};
