// Java, IpAddress.java, classify literal addresses without a DNS lookup or Android runtime dependency.
package app.sfera.messenger.network;
public final class IpAddress {
 public static boolean literal(String host){if(host==null)return false;host=host.replace("[","").replace("]","");if(host.contains(":")){if(!host.matches("[a-fA-F0-9:]{2,39}"))return false;try{return java.net.InetAddress.getByName(host) instanceof java.net.Inet6Address;}catch(Exception e){return false;}}String[] parts=host.split("\\.",-1);if(parts.length!=4)return false;for(String part:parts)if(!part.matches("[0-9]{1,3}")||Integer.parseInt(part)>255)return false;return true;}
 private IpAddress(){}
}
