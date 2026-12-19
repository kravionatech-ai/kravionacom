package com.kraviona.admin;

import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;
import java.util.*;

final class Documents {
    private static final int PICK = 11, SAVE = 12;
    private final Activity activity;
    private ValueCallback<Uri[]> pending;
    private String csv;

    Documents(Activity activity) {
        this.activity = activity;
    }

    void cancel() {
        if (pending != null) pending.onReceiveValue(null);
        pending = null;
        csv = null;
    }

    boolean choose(WebChromeClient.FileChooserParams params, ValueCallback<Uri[]> callback) {
        if (pending != null || csv != null) return false;
        Set<String> types = new LinkedHashSet<>();
        for (String accept : params.getAcceptTypes()) {
            for (String value : accept.split(",")) {
                String type = value.trim().toLowerCase(Locale.ROOT);
                if (type.startsWith(".")) {
                    type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(type.substring(1));
                }
                if (type != null && type.contains("/")) types.add(type);
            }
        }
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType(types.size() == 1 ? types.iterator().next() : "*/*");
        if (types.size() > 1) pick.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
        pending = callback;
        try {
            activity.startActivityForResult(pick, PICK);
        } catch (ActivityNotFoundException e) {
            cancel();
            toast("No file picker available.");
        }
        return true;
    }

    void export(String name, String encoded) {
        if (csv != null || pending != null || encoded.length() > 5600000) return;
        if (!"kraviona-leads.csv".equals(name) && !"kraviona-newsletter-subscribers.csv".equals(name)) return;
        csv = encoded;
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("text/csv").putExtra(Intent.EXTRA_TITLE, name);
        try {
            activity.startActivityForResult(save, SAVE);
        } catch (ActivityNotFoundException e) {
            cancel();
            toast("No document provider available.");
        }
    }

    void result(int request, int result, Intent data) {
        boolean ok = result == Activity.RESULT_OK && data != null;
        if (request == PICK && pending != null) {
            List<Uri> files = new ArrayList<>();
            if (ok && data.getClipData() != null) {
                ClipData items = data.getClipData();
                for (int i = 0; i < items.getItemCount(); i++) files.add(items.getItemAt(i).getUri());
            } else if (ok) files.add(data.getData());
            files.removeIf(uri -> uri == null || !"content".equals(uri.getScheme()));
            pending.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
            pending = null;
        } else if (request == SAVE && csv != null) {
            String payload = csv;
            csv = null;
            if (!ok || data.getData() == null || !"content".equals(data.getData().getScheme())) return;
            Uri target = data.getData();
            new Thread(() -> {
                try (OutputStream output = activity.getContentResolver().openOutputStream(target, "wt")) {
                    if (output == null) throw new IOException();
                    output.write(Base64.decode(payload, Base64.DEFAULT));
                } catch (IOException | RuntimeException e) {
                    activity.runOnUiThread(() -> toast("Could not save this CSV."));
                    return;
                }
                activity.runOnUiThread(() -> toast("CSV saved."));
            }, "csv-export").start();
        }
    }

    private void toast(String message) {
        Toast.makeText(activity, message, Toast.LENGTH_SHORT).show();
    }
}
