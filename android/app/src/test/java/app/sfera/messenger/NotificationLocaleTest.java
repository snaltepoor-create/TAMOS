// Java, NotificationLocaleTest.java, actual typed Android formatter must preserve user data and hidden previews.
package app.sfera.messenger;
import org.json.JSONObject;
import org.junit.Test;
import java.util.*;
import java.util.function.Function;
import static org.junit.Assert.*;
public class NotificationLocaleTest {
 private final Function<String,String> english=value->Map.of("Фото","Photo","Новое сообщение","New message","Вход с нового устройства","New device sign-in","Примерно: ","Approximate location: ").getOrDefault(value,value);
 @Test public void labelsNeverTranslateTheActualMessageOrName()throws Exception {
  JSONObject data=new JSONObject().put("type","message").put("title","Настройки").put("body","Фото").put("body_key","");assertEquals("Настройки",NotificationLocale.title(data,english));assertEquals("Фото",NotificationLocale.body(data,english,Locale.ENGLISH));
  data.put("body_key","Фото").put("body_sender","Контакты");assertEquals("Контакты: Photo",NotificationLocale.body(data,english,Locale.ENGLISH));
  data.put("body_key","Новое сообщение");assertEquals("New message",NotificationLocale.body(data,english,Locale.ENGLISH));
  data.put("body_key","Настройки");assertEquals("Фото",NotificationLocale.body(data,english,Locale.ENGLISH));
 }
 @Test public void securityFormattingKeepsDeviceLocationAndUtc()throws Exception {
  JSONObject data=new JSONObject().put("type","security").put("title_key","Вход с нового устройства").put("security_device","Контакты").put("security_location","Настройки").put("created","1792350970000");assertEquals("New device sign-in",NotificationLocale.title(data,english));String body=NotificationLocale.body(data,english,Locale.ENGLISH);assertTrue(body.startsWith("Контакты · "));assertTrue(body.contains(" UTC · "));assertTrue(body.endsWith("Approximate location: Настройки"));
 }
}
