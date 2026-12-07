package app.sfera.messenger;

import android.app.PendingIntent;
import android.app.PictureInPictureParams;
import android.app.RemoteAction;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.util.Rational;
import java.util.Collections;

final class VideoPictureInPicture {
    private final MainActivity activity;
    private boolean playing;
    private boolean ownsWindow;
    private Rational aspect = new Rational(16, 9);

    VideoPictureInPicture(MainActivity activity) {
        this.activity = activity;
    }

    void update(boolean playing, int width, int height) {
        this.playing = playing;
        if (width > 0 && height > 0) {
            int scaled = Math.round(1000 * Math.max(0.42f, Math.min(2.38f, (float) width / height)));
            aspect = new Rational(scaled, 1000);
        }
    }

    boolean enter() {
        if (!playing || activity.privacy == null || activity.privacy.locked() || CallService.active
            || !activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)) return false;
        if (activity.isInPictureInPictureMode()) return ownsWindow;

        Intent intent = new Intent(activity, CallPipReceiver.class).setAction("media-play");
        String label = NativeLocale.text("Воспроизведение / пауза");
        PendingIntent pending = PendingIntent.getBroadcast(activity, 93, intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        RemoteAction playPause = new RemoteAction(
            Icon.createWithResource(activity, android.R.drawable.ic_media_play), label, label, pending);
        PictureInPictureParams params = new PictureInPictureParams.Builder()
            .setAspectRatio(aspect)
            .setActions(Collections.singletonList(playPause))
            .build();
        ownsWindow = true;
        try {
            if (activity.enterPictureInPictureMode(params)) {
                activity.prepareVideoPictureInPictureSurface();
                return true;
            }
        } catch (IllegalStateException | IllegalArgumentException ignored) {
        }
        ownsWindow = false;
        return false;
    }

    boolean ownsWindow() { return ownsWindow; }

    void leave() { ownsWindow = false; }
}
