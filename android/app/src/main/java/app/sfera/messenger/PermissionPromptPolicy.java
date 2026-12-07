// Java, PermissionPromptPolicy.java, a permission prompt is claimed once per installation.
package app.sfera.messenger;

final class PermissionPromptPolicy {
 static boolean mayAsk(boolean granted,boolean asked,boolean previouslyDenied){return !granted&&!asked&&!previouslyDenied;}
}
