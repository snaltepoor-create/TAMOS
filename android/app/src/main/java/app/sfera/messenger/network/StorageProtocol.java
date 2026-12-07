package app.sfera.messenger.network;
import org.json.*;
final class StorageProtocol {
 static final long TTL=7*Peer.DAY;
 static String digest(JSONObject e)throws Exception{return Json.hash(Peer.wire(e));}
 static String grantText(String node,JSONObject g)throws Exception{return Json.encode(Json.array("sfera-storage-grant-v1",node,g.get("owner"),g.get("peer"),g.get("sid"),g.get("expires")));}
 static String putText(String node,JSONObject p)throws Exception{return Json.encode(Json.array("sfera-storage-put-v1",node,digest(p.getJSONObject("envelope")),p.get("created"),p.get("expires")));}
 static String commitText(String node,JSONObject p)throws Exception{return Json.encode(Json.array("sfera-storage-commit-v1",node,digest(p.getJSONObject("envelope")),p.get("textDigest"),p.get("expires")));}
 static String receiptText(JSONObject r)throws Exception{return Json.encode(Json.array("sfera-storage-receipt-v1",r.get("node"),r.get("from"),r.get("to"),r.get("sid"),r.get("id"),r.get("kind"),r.get("digest"),r.get("created"),r.get("expires")));}
}
