package app.sfera.messenger.network;
import org.json.*;
import java.util.*;
// Reconstruct the exact full roster before the existing signature/chain check.
final class RosterPatches {
 static JSONObject pack(JSONObject g,JSONObject old,String user)throws Exception {
  if(old==null||Communities.member(old,user)==null||!Json.encode(Authority.authorityBody(Authority.chain(old))).equals(Json.encode(Authority.authorityBody(Authority.chain(g)))))return Json.obj("base",0,"card",g);
  JSONObject card=Json.copy(g);card.remove("members");JSONArray changes=new JSONArray(),members=g.getJSONArray("members");
  for(int i=0;i<members.length();i++){JSONObject m=members.getJSONObject(i),prior=Communities.member(old,m.getString("user"));if(prior==null||!Communities.stable(prior).equals(Communities.stable(m)))changes.put(m);}
  return Json.obj("base",old.getInt("version"),"card",card,"changes",changes);
 }
 static JSONObject unpack(Communities c,JSONObject p)throws Exception {
  Json.fields(p,"base","card","changes");int base=p.getInt("base");JSONObject card=p.getJSONObject("card");if(base==0)return card;
  JSONObject old=c.store.object("community-version:"+card.getString("id")+":"+base);JSONArray changes=p.getJSONArray("changes");
  if(base<0||old==null||card.has("members")||card.getInt("version")!=base+1||changes.length()>64)throw new NetworkError("COMMUNITY_CHAIN");
  Set<String> seen=new HashSet<>();List<JSONObject> members=new ArrayList<>();JSONArray previous=old.getJSONArray("members");for(int i=0;i<previous.length();i++)members.add(previous.getJSONObject(i));
  for(int i=0;i<changes.length();i++){JSONObject m=changes.getJSONObject(i);if(!seen.add(m.getString("user")))throw new NetworkError("COMMUNITY_CHAIN");members.removeIf(x->x.optString("user").equals(m.optString("user")));members.add(m);}
  members.sort(Comparator.comparing(x->x.optString("user")));return Json.copy(card).put("members",new JSONArray(members));
 }
}
