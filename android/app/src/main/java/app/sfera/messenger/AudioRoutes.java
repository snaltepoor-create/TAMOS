package app.sfera.messenger;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

final class AudioRoutes {
 private static boolean bluetoothAllowed(Context context) { return Build.VERSION.SDK_INT < 31 || context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED; }
 private static boolean supported(AudioDeviceInfo device) { int t=device.getType();return t==AudioDeviceInfo.TYPE_BUILTIN_EARPIECE||t==AudioDeviceInfo.TYPE_BUILTIN_SPEAKER||t==AudioDeviceInfo.TYPE_WIRED_HEADSET||t==AudioDeviceInfo.TYPE_WIRED_HEADPHONES||t==AudioDeviceInfo.TYPE_BLUETOOTH_SCO||t==AudioDeviceInfo.TYPE_USB_HEADSET||(Build.VERSION.SDK_INT>=31&&t==AudioDeviceInfo.TYPE_BLE_HEADSET); }
 private static String label(AudioDeviceInfo device) { switch(device.getType()){case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE:return NativeLocale.text("Разговорный динамик");case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:return NativeLocale.text("Громкая связь");case AudioDeviceInfo.TYPE_WIRED_HEADSET:case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:return NativeLocale.text("Проводные наушники");case AudioDeviceInfo.TYPE_USB_HEADSET:return NativeLocale.text("USB-гарнитура");default:return "Bluetooth · "+device.getProductName();} }
 static String list(Context context) { try { AudioManager manager=context.getSystemService(AudioManager.class);JSONArray devices=new JSONArray();int current=-1;
   if(Build.VERSION.SDK_INT>=31){AudioDeviceInfo selected=manager.getCommunicationDevice();if(selected!=null)current=selected.getId();for(AudioDeviceInfo device:manager.getAvailableCommunicationDevices())if(supported(device))devices.put(new JSONObject().put("id",String.valueOf(device.getId())).put("label",label(device)));}
   else {AudioDeviceInfo[] available=manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS);int selectedType=manager.isBluetoothScoOn()?AudioDeviceInfo.TYPE_BLUETOOTH_SCO:manager.isSpeakerphoneOn()?AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:manager.isWiredHeadsetOn()?AudioDeviceInfo.TYPE_WIRED_HEADSET:AudioDeviceInfo.TYPE_BUILTIN_EARPIECE;for(AudioDeviceInfo device:available)if(supported(device)){devices.put(new JSONObject().put("id",String.valueOf(device.getId())).put("label",label(device)));if(device.getType()==selectedType)current=device.getId();}}
   return new JSONObject().put("devices",devices).put("current",String.valueOf(current)).put("permissionRequired",!bluetoothAllowed(context)).toString();
  }catch(Exception error){return "{\"devices\":[],\"permissionRequired\":true,\"error\":\"Не удалось получить устройства звука\"}";} }
 static String select(Context context,String id) {try{AudioManager manager=context.getSystemService(AudioManager.class);manager.setMode(AudioManager.MODE_IN_COMMUNICATION);AudioDeviceInfo target=null;
   if(Build.VERSION.SDK_INT>=31){for(AudioDeviceInfo device:manager.getAvailableCommunicationDevices())if(String.valueOf(device.getId()).equals(id))target=device;if(target==null||!supported(target)||!manager.setCommunicationDevice(target))throw new Exception();}
   else {for(AudioDeviceInfo device:manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS))if(String.valueOf(device.getId()).equals(id))target=device;if(target==null||!supported(target))throw new Exception();if(target.getType()==AudioDeviceInfo.TYPE_BLUETOOTH_SCO){manager.setSpeakerphoneOn(false);manager.startBluetoothSco();}else{manager.stopBluetoothSco();manager.setBluetoothScoOn(false);manager.setSpeakerphoneOn(target.getType()==AudioDeviceInfo.TYPE_BUILTIN_SPEAKER);}}
   return "{\"ok\":true}";
  }catch(Exception error){return "{\"ok\":false,\"error\":\"Не удалось переключить звук. Проверьте подключение гарнитуры и разрешения.\"}";} }
}
