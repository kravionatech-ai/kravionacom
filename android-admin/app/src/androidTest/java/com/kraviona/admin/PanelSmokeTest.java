package com.kraviona.admin;

import android.app.*;
import android.content.Intent;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.BooleanSupplier;

// Isolated .debug app. Only the test APK supplies the HTML and API fixtures.
public final class PanelSmokeTest extends Instrumentation {
    private MainActivity activity;
    private WebView web;
    private volatile String role = "super_admin";

    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    @Override public void onStart() {
        Bundle report = new Bundle();
        try {
            Intent launch = new Intent(getTargetContext(), MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            activity = (MainActivity) startActivitySync(launch);
            runOnMainSync(() -> {
                web = findWeb(activity.getWindow().getDecorView());
                web.stopLoading();
                WebViewClient real = web.getWebViewClient();
                web.setWebViewClient(new WebViewClient() {
                    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                        String html = "<html><head><meta name='viewport' content='width=device-width'></head>"
                            + "<body>Test workspace<script>const originalFetch = window.fetch;"
                            + "window.fetch = async (url,opts) => url.startsWith('blob:') ? originalFetch(url,opts) : "
                            + "new Response(JSON.stringify({data:{name:'Sample',role:'" + role + "',"
                            + "summary:{unreadMessages:3,unreadEmails:4,newLeads:10,pendingComments:2}}}));"
                            + "</script></body></html>";
                        return new WebResourceResponse("text/html", "UTF-8",
                                new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
                    }
                    @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
                        real.onPageStarted(v, url, icon);
                    }
                    @Override public void onPageFinished(WebView v, String url) { real.onPageFinished(v, url); }
                    @Override public void doUpdateVisitedHistory(WebView v, String url, boolean reload) {
                        real.doUpdateVisitedHistory(v, url, reload);
                    }
                });
                web.loadUrl("https://admin.kraviona.com/auth");
            });
            waitFor("login fixture", () -> web.getProgress() == 100 && web.getUrl().endsWith("/auth"));
            SystemClock.sleep(500);
            runOnMainSync(() -> web.evaluateJavascript("history.replaceState({},'', '/dashboard')", null));
            waitFor("SPA sign in", () -> visible("More"));
            click("More");
            waitFor("super admin counts", () -> visible("7") && visible("10") && visible("2") && visible("Admin users"));
            click("Sales leads");
            waitFor("lead navigation", () -> web.getUrl().endsWith("/leads") && web.getProgress() == 100);
            click("More");
            waitFor("lead page controls", () -> visible("Email & inbox"));
            click("More");
            ActivityMonitor save = picker(Intent.ACTION_CREATE_DOCUMENT, "text/csv");
            runOnMainSync(() -> web.evaluateJavascript("const a=document.createElement('a');"
                    + "a.href=URL.createObjectURL(new Blob(['first,last'], {type:'text/csv'}));"
                    + "a.download='kraviona-leads.csv'; a.click();URL.revokeObjectURL(a.href)", null));
            waitFor("CSV picker", () -> save.getHits() == 1);
            removeMonitor(save);
            ActivityMonitor upload = picker(Intent.ACTION_OPEN_DOCUMENT, "image/*");
            runOnMainSync(() -> web.evaluateJavascript(
                    "const f=document.createElement('input');f.type='file';f.accept='image/*';"
                    + "f.style='position:fixed;inset:0;width:100%;height:100%';document.body.appendChild(f)", null));
            // WebView requires a real touch to launch the upload picker.
            SystemClock.sleep(700);
            int[] point = new int[2];
            runOnMainSync(() -> {
                web.getLocationOnScreen(point);
                point[0] += web.getWidth() / 2;
                point[1] += web.getHeight() / 2;
            });
            long down = SystemClock.uptimeMillis();
            sendPointerSync(MotionEvent.obtain(down, down, MotionEvent.ACTION_DOWN, point[0], point[1], 0));
            sendPointerSync(MotionEvent.obtain(down, SystemClock.uptimeMillis(), MotionEvent.ACTION_UP, point[0], point[1], 0));
            waitFor("upload picker", () -> upload.getHits() == 1);
            removeMonitor(upload);
            role = "editor";
            click("Posts");
            waitFor("post navigation", () -> web.getUrl().endsWith("/blog") && web.getProgress() == 100);
            SystemClock.sleep(500);
            click("More");
            waitFor("editor restrictions", () -> visible("Editor") && !visible("Admin users") && !visible("Sales leads"));
            click("Sign out");
            waitFor("sign out confirmation", () -> activity.getWindow().getDecorView().hasWindowFocus() == false);
            report.putString("stream", "PASS: SPA login, super admin counts, leads, CSV, uploads, posts, editor permissions, logout confirmation");
            finish(Activity.RESULT_OK, report);
        } catch (Throwable error) {
            report.putString("stream", "FAIL: " + android.util.Log.getStackTraceString(error));
            finish(Activity.RESULT_CANCELED, report);
        }
    }

    private ActivityMonitor picker(String action, String type) throws Exception {
        android.content.IntentFilter filter = new android.content.IntentFilter(action);
        filter.addDataType(type);
        filter.addCategory(Intent.CATEGORY_OPENABLE);
        return addMonitor(filter, new ActivityResult(Activity.RESULT_CANCELED, null), true);
    }

    private void waitFor(String step, BooleanSupplier check) {
        AtomicBoolean ok = new AtomicBoolean();
        for (int i = 0; i < 120; i++) {
            runOnMainSync(() -> ok.set(check.getAsBoolean()));
            if (ok.get()) return;
            SystemClock.sleep(100);
        }
        throw new AssertionError(step);
    }

    private void click(String label) {
        waitFor(label, () -> visible(label));
        runOnMainSync(() -> {
            View target = findText(activity.getWindow().getDecorView(), label);
            while (!target.isClickable() && target.getParent() instanceof View parent) target = parent;
            target.performClick();
        });
    }

    private boolean visible(String label) {
        return findText(activity.getWindow().getDecorView(), label) != null;
    }

    private TextView findText(View v, String label) {
        if (v.getVisibility() != View.VISIBLE) return null;
        if (v instanceof TextView && label.contentEquals(((TextView) v).getText())) return (TextView) v;
        if (v instanceof ViewGroup group) {
            for (int i = 0; i < group.getChildCount(); i++) {
                TextView match = findText(group.getChildAt(i), label);
                if (match != null) return match;
            }
        }
        return null;
    }

    private WebView findWeb(View v) {
        if (v instanceof WebView) return (WebView) v;
        if (v instanceof ViewGroup group) {
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView match = findWeb(group.getChildAt(i));
                if (match != null) return match;
            }
        }
        return null;
    }
}
