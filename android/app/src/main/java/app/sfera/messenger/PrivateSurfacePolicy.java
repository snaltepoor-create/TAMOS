package app.sfera.messenger;

/** Evaluate live keyguard state; accepting a call must never grant private access. */
final class PrivateSurfacePolicy {
 final boolean hidePrivate,showCallOverLock;
 PrivateSurfacePolicy(boolean keyguardLocked,boolean deviceLocked,boolean paused,boolean call){
  this(keyguardLocked,deviceLocked,paused,call,false);
 }
 PrivateSurfacePolicy(boolean keyguardLocked,boolean deviceLocked,boolean paused,boolean call,boolean mediaOnlyPip){
  boolean locked=keyguardLocked||deviceLocked;
  hidePrivate=locked||(paused&&!mediaOnlyPip);
  showCallOverLock=locked&&call;
 }
}
