package com.kraviona.admin;

import android.app.Activity;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Consumer;
import static android.view.ViewGroup.LayoutParams.*;

final class Workspace {
    private static final int TEAL = 0xff0f5e63, INK = 0xff17211f, GRAY = 0xff5c6865;
    private static final int MINT = 0xffe6f3f1, PAPER = 0xfff7f8f7, WHITE = 0xffffffff;
    private final Activity context;
    private final Consumer<String> open;
    private final LinearLayout list, bar;
    final ScrollView menu;
    private final Map<String, TextView> tabs = new HashMap<>();
    private final Map<String, TextView> badges = new HashMap<>();
    private String path = "", name = "", role = "";
    private boolean keyboard;
    private LinearLayout group;

    Workspace(Activity context, LinearLayout root, FrameLayout content, Consumer<String> open) {
        this.context = context;
        this.open = open;
        menu = new ScrollView(context);
        menu.setBackgroundColor(PAPER);
        menu.setVisibility(View.GONE);
        list = column();
        list.setPadding(dp(16), dp(16), dp(16), dp(24));
        menu.addView(list);
        content.addView(menu, new FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT));
        bar = new LinearLayout(context);
        bar.setBackgroundColor(WHITE);
        bar.setElevation(dp(6));
        bar.setPadding(dp(4), dp(5), dp(4), dp(5));
        root.addView(bar, MATCH_PARENT, WRAP_CONTENT);
        tab("Home", "/dashboard", R.drawable.home);
        tab("Posts", "/blog", R.drawable.posts);
        tab("Write", "/blog/new", R.drawable.write);
        tab("Media", "/media", R.drawable.media);
        tab("More", "menu", R.drawable.menu);
        update();
    }

    int dp(int n) { return Math.round(context.getResources().getDisplayMetrics().density * n); }

    private LinearLayout column() {
        LinearLayout view = new LinearLayout(context);
        view.setOrientation(LinearLayout.VERTICAL);
        return view;
    }

    private GradientDrawable rounded(int color, int radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(dp(radius));
        return shape;
    }

    private TextView text(String label, int size, int color, boolean bold) {
        TextView view = new TextView(context);
        view.setText(label);
        view.setTextSize(size);
        view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return view;
    }

    private Drawable icon(int resource) {
        Drawable image = context.getDrawable(resource).mutate();
        image.setBounds(0, 0, dp(22), dp(22));
        return image;
    }

    private void tab(String title, String destination, int image) {
        TextView item = text(title, 12, GRAY, true);
        item.setGravity(Gravity.CENTER);
        item.setMinHeight(dp(54));
        item.setCompoundDrawables(null, icon(image), null, null);
        item.setCompoundDrawablePadding(dp(3));
        item.setOnClickListener(v -> {
            if (destination.equals("menu")) {
                if (!close()) {
                    menu.setVisibility(View.VISIBLE);
                    menu.scrollTo(0, 0);
                    update();
                    open.accept("sync");
                }
            } else if (destination.equals(path)) close();
            else open.accept(destination);
        });
        tabs.put(destination, item);
        bar.addView(item, new LinearLayout.LayoutParams(0, WRAP_CONTENT, 1));
    }

    void keyboard(boolean visible) {
        if (keyboard != visible) {
            keyboard = visible;
            update();
        }
    }

    void route(String newPath) {
        if (!newPath.equals(path)) close();
        path = newPath;
        update();
    }

    boolean close() {
        if (menu.getVisibility() != View.VISIBLE) return false;
        menu.setVisibility(View.GONE);
        update();
        return true;
    }

    private void update() {
        bar.setVisibility(role.isEmpty() || keyboard ? View.GONE : View.VISIBLE);
        String active = menu.getVisibility() == View.VISIBLE ? "menu"
            : path.startsWith("/media") ? "/media"
            : path.startsWith("/blog/") && !path.equals("/blog/new") ? "/blog" : path;
        tabs.forEach((key, item) -> {
            boolean selected = key.equals(active);
            int color = selected ? TEAL : GRAY;
            item.setSelected(selected);
            item.setTextColor(color);
            item.getCompoundDrawables()[1].setTint(color);
            item.setBackground(rounded(selected ? MINT : WHITE, 14));
        });
    }

    void reset() {
        role = name = "";
        badges.clear();
        list.removeAllViews();
        close();
        update();
    }

    private void section(String title) {
        TextView heading = text(title, 12, GRAY, true);
        heading.setLetterSpacing(.08f);
        heading.setPadding(dp(4), dp(22), 0, dp(8));
        list.addView(heading);
        group = column();
        group.setBackground(rounded(WHITE, 14));
        list.addView(group, MATCH_PARENT, WRAP_CONTENT);
    }

    private void link(String title, String destination) {
        LinearLayout row = new LinearLayout(context);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setMinimumHeight(dp(50));
        row.setPadding(dp(16), dp(6), dp(12), dp(6));
        row.addView(text(title, 15, INK, false), new LinearLayout.LayoutParams(0, WRAP_CONTENT, 1));
        TextView count = text("", 13, TEAL, true);
        count.setBackground(rounded(MINT, 12));
        count.setPadding(dp(9), dp(3), dp(9), dp(3));
        count.setVisibility(View.GONE);
        row.addView(count);
        badges.put(destination, count);
        ImageView arrow = new ImageView(context);
        arrow.setImageDrawable(icon(R.drawable.next));
        row.addView(arrow, dp(20), dp(20));
        row.setBackgroundResource(android.R.drawable.list_selector_background);
        row.setOnClickListener(v -> open.accept(destination));
        group.addView(row, MATCH_PARENT, WRAP_CONTENT);
    }

    void count(String destination, int value) {
        TextView badge = badges.get(destination);
        if (badge == null) return;
        badge.setText(Integer.toString(value));
        badge.setVisibility(value > 0 ? View.VISIBLE : View.GONE);
    }

    private ImageButton button(String title, int image, Runnable action) {
        ImageButton button = new ImageButton(context);
        button.setContentDescription(title);
        button.setImageDrawable(icon(image));
        button.setBackground(rounded(MINT, 24));
        button.setOnClickListener(v -> action.run());
        return button;
    }

    void account(String displayName, String newRole) {
        if (!"super_admin".equals(newRole) && !"admin".equals(newRole) && !"editor".equals(newRole)) {
            reset();
            return;
        }
        if (displayName.equals(name) && newRole.equals(role)) return;
        reset();
        name = displayName;
        role = newRole;
        boolean full = role.equals("super_admin");
        LinearLayout header = new LinearLayout(context);
        header.setGravity(Gravity.CENTER_VERTICAL);
        LinearLayout identity = column();
        identity.addView(text(name, 22, INK, true));
        identity.addView(text(full ? "Super admin" : role.equals("editor") ? "Editor" : "Admin", 14, TEAL, true));
        header.addView(identity, new LinearLayout.LayoutParams(0, WRAP_CONTENT, 1));
        header.addView(button("Reload page", R.drawable.refresh, () -> open.accept("reload")), dp(48), dp(48));
        header.addView(new Space(context), dp(8), 1);
        header.addView(button("Close menu", R.drawable.close, this::close), dp(48), dp(48));
        list.addView(header);

        section("INBOX & AUDIENCE");
        if (full) {
            link("Sales leads", "/leads");
            link("Email & inbox", "/messages");
            link("Comments", "/comments");
            link("Subscribers", "/newsletters");
        }
        link("Chat transcripts", "/chatbot-logs");

        section("CONTENT");
        link("Dashboard", "/dashboard");
        link("Content planner", "/planner");
        link("All posts", "/blog");
        link("Write post", "/blog/new");
        if (full) link("Categories", "/category");
        link("Media library", "/media");
        link("Content refresh", "/content-decay");

        section("WEBSITE");
        link("Website pages", "/pages");
        if (full) link("SEO & analytics", "/settings/seo");
        link("Events & offers", "/events");
        link("Services", "/services");
        link("Case studies", "/portfolio");
        link("Careers", "/careers");
        if (full) link("Team members", "/team");

        section("ADMINISTRATION");
        if (full) {
            link("Admin users", "/users");
            link("General settings", "/settings");
            link("URL redirects", "/settings/redirects");
        }
        link("Login activity", "/login-history");
        link("My profile", "/account");
        link("Sign out", "logout");
        update();
    }
}
