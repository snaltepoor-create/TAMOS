// JavaScript, channel-model.js, channel-scoped rights; subscribers never receive publication or platform administration rights.
'use strict';
((root,factory)=>{const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.TamosChannelModel=model;})(globalThis,()=>{
 const adminRights={change_info:'Изменение информации',post_messages:'Публикация сообщений',edit_messages:'Изменение публикаций',delete_messages:'Удаление публикаций',invite_users:'Приглашения и заявки',ban_users:'Управление подписчиками',post_stories:'Публикация историй',manage_calls:'Управление трансляциями',manage_direct:'Ответы на сообщения каналу',manage_discussion:'Управление обсуждением',view_stats:'Просмотр статистики',view_log:'Просмотр недавних действий',add_admins:'Назначение администраторов',manage_workspace:'Управление сообществом'};
 const permissions={post_messages:'Публикация сообщений',invite_users:'Приглашения',change_info:'Изменение информации'};
 return Object.freeze({adminRights,permissions,defaults:Object.fromEntries(Object.keys(permissions).map(k=>[k,false])),reactions:['👍','❤️','🔥','😂','😮','😢','🎉','👎','😁','🤔','👏','🥰','🤩','🙏','👌','💯'],accents:['lavender','rose','blue','green','amber'],backgrounds:['plain','soft','night']});
});
