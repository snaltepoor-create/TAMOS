// Java, NativeLocale.java, local-only notification and Android UI translations from bundled catalogues.
package app.sfera.messenger;
import android.content.Context;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

public final class NativeLocale {
 private static volatile Context context;
 private static final Set<String> LANGUAGES=new HashSet<>(Arrays.asList("ru","en","de","fr","es","it","pt","tr","pl","uk","kk","uz","zh","ja","ko","ar","fa","hi"));
 private static final Map<String,JSONObject> CACHE=new ConcurrentHashMap<>();
 public static void init(Context c){context=c.getApplicationContext();}
 public static String code(){Context c=context;String value=c==null?"ru":c.getSharedPreferences("sfera",0).getString("language","ru");return LANGUAGES.contains(value)?value:"ru";}
 public static java.util.Locale locale(){return java.util.Locale.forLanguageTag(code());}
 public static void set(Context c,String value){if(!LANGUAGES.contains(value))return;init(c);if(!c.getSharedPreferences("sfera",0).edit().putString("language",value).commit())throw new IllegalStateException("Language could not be saved");}
 private static JSONObject read(String file){try(InputStream in=context.getAssets().open("web/i18n/"+file);ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buffer=new byte[8192];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>1048576)throw new IOException();out.write(buffer,0,n);}return new JSONObject(out.toString(StandardCharsets.UTF_8.name()));}catch(Exception e){return new JSONObject();}}
 private static String brand(String value){return value.replaceAll("SFERIUM|Sferium|Сферой|Сферы|Сферу|Сфере|Сфера|СФЕРА|сферы|сферу|сфере|сфера|\\bSfera\\b|\\bSphere\\b","TAMOS");}
 public static String text(String source){String language=code();return brand(language.equals("ru")||context==null?source:CACHE.computeIfAbsent(language,k->read(k+".json")).optString(source,source));}
 public static String text(String source,String key){if(context==null)return brand(source);JSONObject rows=CACHE.computeIfAbsent("contexts",k->read("context-overrides.json")).optJSONObject(code());return rows==null?text(source):brand(rows.optString(key,text(source)));}
}
