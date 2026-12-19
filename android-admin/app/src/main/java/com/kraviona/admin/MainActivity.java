package com.kraviona.admin;

import android.annotation.SuppressLint;
import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import static android.view.ViewGroup.LayoutParams.*;

public final class MainActivity extends Activity {
    private static final String ADMIN = "https://admin.kraviona.com";
    private WebView web;
    private Workspace workspace;
    private Documents documents;
    private ProgressBar progress;
    private View error;
    private TextView errorText;
    private WebMessagePort channel;
    private String script, retry = ADMIN + "/", path = "";
    private boolean failed, attached, authenticated;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        documents = new Documents(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            if (Build.VERSION.SDK_INT >= 30) workspace.keyboard(insets.isVisible(WindowInsets.Type.ime()));
            return insets.consumeSystemWindowInsets();
        });
        FrameLayout content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(MATCH_PARENT, 0, 1));
        web = new WebView(this);
        web.setBackgroundColor(0xfff7f8f7);
        content.addView(web, MATCH_PARENT, MATCH_PARENT);
        workspace = new Workspace(this, root, content, this::action);
        makeErrorScreen(content);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        content.addView(progress, MATCH_PARENT, workspace.dp(4));
        try (InputStream input = getAssets().open("panel.js");
             BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
            script = reader.lines().collect(java.util.stream.Collectors.joining("\n"));
        } catch (IOException e) {
            throw new IllegalStateException("Missing bundled panel integration", e);
        }
        configureWeb();
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        web.loadUrl(retry);
    }

    private void makeErrorScreen(FrameLayout content) {
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(48, 32, 48, 32);
        panel.setBackgroundColor(0xfff7f8f7);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.brand);
        panel.addView(logo, workspace.dp(110), workspace.dp(110));
        TextView title = new TextView(this);
        title.setText("Kraviona Admin");
        title.setTextSize(23);
        title.setTextColor(0xff17211f);
        panel.addView(title);
        errorText = new TextView(this);
        errorText.setTextSize(16);
        errorText.setTextColor(0xff5c6865);
        errorText.setGravity(Gravity.CENTER);
        errorText.setPadding(0, 32, 0, 48);
        panel.addView(errorText);
        Button again = new Button(this);
        again.setText("Try again");
        again.setAllCaps(false);
        again.setOnClickListener(v -> web.loadUrl(retry));
        panel.addView(again);
        error = panel;
        error.setVisibility(View.GONE);
        content.addView(error, MATCH_PARENT, MATCH_PARENT);
    }

    private static boolean trusted(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && "admin.kraviona.com".equals(uri.getEncodedAuthority());
    }

    private boolean inPanel() {
        return !failed && web.getUrl() != null && trusted(Uri.parse(web.getUrl()));
    }

    private void external(Uri uri) {
        if (!"https".equals(uri.getScheme()) && !"mailto".equals(uri.getScheme()) && !"tel".equals(uri.getScheme())) {
            toast("Unsupported link.");
            return;
        }
        try {
            startActivity(new Intent("tel".equals(uri.getScheme()) ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, uri)
                    .addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException ex) {
            toast("No app available for this link.");
        }
    }

    private void disconnect() {
        if (channel != null) channel.close();
        channel = null;
        attached = false;
    }

    private void clearAccount() {
        authenticated = false;
        workspace.reset();
        documents.cancel();
    }

    private void showFailure(String message) {
        failed = true;
        disconnect();
        clearAccount();
        web.setVisibility(View.INVISIBLE);
        progress.setVisibility(View.GONE);
        errorText.setText(message);
        error.setVisibility(View.VISIBLE);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWeb() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value < 100 && !failed ? View.VISIBLE : View.GONE);
            }

            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                return authenticated && inPanel() && documents.choose(params, callback);
            }
        });
        web.setDownloadListener((url, userAgent, disposition, mime, size) -> external(Uri.parse(url)));
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!request.isForMainFrame() || trusted(uri)) return false;
                external(uri);
                return true;
            }

            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                disconnect();
                if (!trusted(Uri.parse(url))) {
                    view.stopLoading();
                    showFailure("This page is outside the admin workspace.");
                    return;
                }
                retry = url;
                failed = false;
                error.setVisibility(View.GONE);
                view.setVisibility(View.VISIBLE);
                workspace.close();
            }

            @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
                if (!failed && trusted(Uri.parse(url))) route(url);
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (!inPanel() || !url.equals(view.getUrl())) return;
                route(url);
                if (!attached) connect();
                CookieManager.getInstance().flush();
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError issue) {
                if (request.isForMainFrame()) showFailure("Couldn’t reach the admin panel. Check your connection and retry.");
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) showFailure("The admin server returned HTTP " + response.getStatusCode() + ".");
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                disconnect();
                recreate();
                return true;
            }
        });
    }

    private void route(String url) {
        Uri location = Uri.parse(url);
        String next = location.getPath();
        if (next == null || next.equals(path)) return;
        path = next;
        retry = url;
        workspace.route(path);
        if (path.startsWith("/auth")) {
            clearAccount();
            web.clearHistory();
        }
        if (attached) {
            web.evaluateJavascript("window.kravionaHasEdits = false", null);
            sync();
        }
    }

    // Transfer a single port to the trusted top frame. No Java object is exposed to JS.
    private void connect() {
        attached = true;
        WebMessagePort[] pair = web.createWebMessageChannel();
        channel = pair[0];
        channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort from, WebMessage message) {
                if (channel != pair[0] || !inPanel() || path.startsWith("/auth")) return;
                try {
                    receive(new JSONObject(message.getData()));
                } catch (JSONException ignored) {
                    // Discard invalid messages from outdated documents.
                }
            }
        });
        web.evaluateJavascript(script, result -> {
            if (channel == pair[0] && inPanel()) {
                web.postWebMessage(new WebMessage("kraviona-android", new WebMessagePort[]{pair[1]}),
                        Uri.parse(ADMIN));
            }
        });
    }

    private void sync() {
        if (channel != null && inPanel()) channel.postMessage(new WebMessage("sync"));
    }

    private void receive(JSONObject event) {
        String type = event.optString("type");
        if ("account".equals(type)) {
            String role = event.optString("role");
            workspace.account(event.optString("name", "Admin"), role);
            authenticated = "super_admin".equals(role) || "admin".equals(role) || "editor".equals(role);
        } else if (authenticated) {
            switch (type) {
                case "signedOut":
                    finishLogout();
                    break;
                case "counts":
                    workspace.count("/leads", event.optInt("leads"));
                    workspace.count("/messages", event.optInt("messages"));
                    workspace.count("/comments", event.optInt("comments"));
                    break;
                case "csv":
                    documents.export(event.optString("name"), event.optString("data"));
                    break;
                case "exportError":
                    toast("CSV export failed. Try a smaller selection (up to 4 MB).");
                    break;
                case "print":
                    PrintManager printer = getSystemService(PrintManager.class);
                    if (printer != null) printer.print("Kraviona", web.createPrintDocumentAdapter("Kraviona"), null);
                    else toast("Print service unavailable.");
                    break;
            }
        }
    }

    private void confirm(String title, String message, String label, Runnable proceed) {
        new AlertDialog.Builder(this).setTitle(title).setMessage(message)
                .setNegativeButton("Cancel", null)
                .setPositiveButton(label, (dialog, button) -> proceed.run()).show();
    }

    private void leave(Runnable proceed) {
        if (!inPanel() || !authenticated) {
            proceed.run();
            return;
        }
        web.evaluateJavascript("!!window.kravionaHasEdits", result -> {
            if (isFinishing() || isDestroyed()) return;
            if ("true".equals(result)) {
                confirm("Leave this page?", "Any unsaved changes will be lost.", "Leave", proceed);
            } else proceed.run();
        });
    }

    private void action(String destination) {
        if (destination.equals("sync")) {
            sync();
            return;
        }
        if (destination.equals("logout")) {
            confirm("Sign out?", "Any unsaved changes will be lost.", "Sign out", this::logout);
            return;
        }
        leave(() -> {
            workspace.close();
            if (destination.equals("reload")) web.reload();
            else web.loadUrl(ADMIN + destination);
        });
    }

    private void logout() {
        // Match the web logout action and also clear the app's private WebView data offline.
        if (channel != null) channel.postMessage(new WebMessage("logout"));
        web.postDelayed(signOut, 2500);
    }

    private final Runnable signOut = this::finishLogout;
    private void finishLogout() {
        web.removeCallbacks(signOut);
        if (isDestroyed() || !authenticated) return;
        disconnect();
        clearAccount();
        web.clearCache(true);
        web.clearHistory();
        web.setVisibility(View.INVISIBLE);
        WebStorage.getInstance().deleteAllData();
        CookieManager.getInstance().removeAllCookies(removed -> {
            if (!isDestroyed()) web.loadUrl(ADMIN + "/auth");
        });
    }

    private void back() {
        if (workspace.close()) return;
        if (failed || path.startsWith("/auth")) finish();
        else if (web.canGoBack()) leave(web::goBack);
        else leave(this::finish);
    }

    private void toast(String message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    @Override public void onBackPressed() { back(); }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        documents.result(request, result, data);
    }

    @Override protected void onPause() {
        web.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
        sync();
    }

    @Override protected void onDestroy() {
        web.removeCallbacks(signOut);
        disconnect();
        documents.cancel();
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
