package app.sfera.messenger;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.TextView;

/** Notification entry over keyguard; this activity never contains private application content. */
public final class P2PCallEntryActivity extends Activity {
 @Override public void onCreate(Bundle state){
  super.onCreate(state);getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  TextView shield=new TextView(this);shield.setBackgroundColor(Color.rgb(21,21,29));shield.setTextColor(Color.WHITE);shield.setGravity(android.view.Gravity.CENTER);shield.setText(NativeLocale.text("Сфера · входящий звонок"));setContentView(shield);
  String id=getIntent().getStringExtra("p2pCallId");if(id==null||!id.matches("[A-Za-z0-9_-]{16,80}")){finish();return;}
  Intent call=new Intent(this,MainActivity.class).setData(getIntent().getData()).putExtra("p2pCallId",id).putExtra("p2pAnswer",getIntent().getBooleanExtra("p2pAnswer",false)).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
  // Hide the retained WebView and prepare its call-only window BEFORE bringing it to the front.
  MainActivity current=MainActivity.instance.get();if(current!=null){current.setIntent(call);current.ackIntent();}
  startActivity(call);finish();
 }
}
