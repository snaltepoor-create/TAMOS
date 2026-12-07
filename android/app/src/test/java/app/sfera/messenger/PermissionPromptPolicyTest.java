package app.sfera.messenger;
import org.junit.Test;
import static org.junit.Assert.*;
public class PermissionPromptPolicyTest {
 @Test public void firstUseCanAsk(){assertTrue(PermissionPromptPolicy.mayAsk(false,false,false));}
 @Test public void denialIsNotAskedAgain(){assertFalse(PermissionPromptPolicy.mayAsk(false,true,false));assertFalse(PermissionPromptPolicy.mayAsk(false,true,true));}
 @Test public void oldDenialIsRespectedWithoutNewHistory(){assertFalse(PermissionPromptPolicy.mayAsk(false,false,true));}
 @Test public void grantedAndLaterRevokedPermissionIsNotReprompted(){assertFalse(PermissionPromptPolicy.mayAsk(true,false,false));assertFalse(PermissionPromptPolicy.mayAsk(false,true,false));}
}
