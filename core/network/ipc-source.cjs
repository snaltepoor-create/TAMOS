'use strict';
function requireMainFrame(event,win,origin){let same=false;try{same=new URL(event?.senderFrame?.url).origin===origin;}catch{}
  if(!win||event?.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||!same)throw Error('Недоверенный запрос');
}
module.exports={requireMainFrame};
