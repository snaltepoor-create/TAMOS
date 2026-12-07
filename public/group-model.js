// JavaScript, group-model.js, shared labels and closed sets for server group permissions.
'use strict';
((root,factory)=>{const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;else root.TamosGroupModel=value;})(globalThis,()=>{
 const permissions={send_text:'Отправка сообщений',send_photos:'Фотографии',send_videos:'Видео',send_files:'Файлы',send_audio:'Музыка',send_voice:'Голосовые сообщения',send_video_notes:'Видеосообщения',send_stickers:'Стикеры',send_gifs:'GIF',send_polls:'Опросы',embed_links:'Ссылки',invite_users:'Добавление участников',pin_messages:'Закрепление сообщений',change_info:'Изменение информации',manage_topics:'Создание и управление темами'};
 const adminRights={change_info:'Изменение информации',delete_messages:'Удаление сообщений',ban_users:'Ограничение и блокировка участников',invite_users:'Приглашения и заявки',pin_messages:'Закрепление сообщений',manage_topics:'Управление темами',manage_calls:'Управление видеочатом',add_admins:'Назначение администраторов',manage_workspace:'Управление сообществом'};
 const defaults=Object.fromEntries(Object.keys(permissions).map(key=>[key,!['invite_users','pin_messages','change_info','manage_topics'].includes(key)]));
 const reactions=['👍','❤️','🔥','😂','😮','😢','🎉','👎','😁','🤔','👏','🥰','🤩','🙏','👌','💯'];
 return Object.freeze({permissions,adminRights,defaults,reactions});
});
