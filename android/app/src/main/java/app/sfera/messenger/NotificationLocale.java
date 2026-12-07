// Java, NotificationLocale.java, typed push labels only; retain message bodies and names verbatim.
package app.sfera.messenger;
import org.json.JSONObject;
import java.util.*;
final class NotificationLocale {
 private static final Set<String> BODIES=new HashSet<>(Arrays.asList("Стикер","Файл","Фото","Видео","Голосовое сообщение","Опрос","Вложение","Новое сообщение","Это событие пришло с сервера через Firebase."));
 private static final Set<String> TITLES=new HashSet<>(Arrays.asList("Вход с нового устройства","Необычный вход","Подтвердите новый вход","Вход разрешён","Вход отклонён","Пароль изменён","Защита входа обновлена","Доступ восстановлен","Сеанс завершён","Выход из аккаунта","Несколько неудачных попыток входа","Безопасность Сферы","Проверка уведомлений Сферы"));
 static String title(JSONObject data){return title(data,NativeLocale::text);}
 static String body(JSONObject data){return body(data,NativeLocale::text,NativeLocale.locale());}
 static String title(JSONObject data,java.util.function.Function<String,String> text){String key=data.optString("title_key");return TITLES.contains(key)?text.apply(key):data.optString("title",text.apply("Сфера"));}
 static String body(JSONObject data,java.util.function.Function<String,String> text,Locale locale){String key=data.optString("body_key"),body=data.optString("body",text.apply("Новое сообщение"));if(BODIES.contains(key))body=(key.equals("Новое сообщение")||data.optString("body_sender").isEmpty()?"":data.optString("body_sender")+": ")+text.apply(key);
  if(data.optString("type").equals("security")&&TITLES.contains(data.optString("title_key"))&&data.optLong("created",-1)>=0){java.text.DateFormat date=java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT,java.text.DateFormat.MEDIUM,locale);date.setTimeZone(TimeZone.getTimeZone("UTC"));String device=data.optString("security_device"),location=data.optString("security_location");body=(device.isEmpty()?"":device+" · ")+date.format(new Date(data.optLong("created")))+" UTC · "+(location.isEmpty()?text.apply("Место входа не определено"):text.apply("Примерно: ")+location);}
  return body;
 }
}
