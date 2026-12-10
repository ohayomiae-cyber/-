package com.remotecontrol.link;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.Context;
import android.graphics.Path;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import org.json.JSONArray;

/**
 * 접근성 서비스: 원격에서 받은 명령을 실제 터치·버튼·글자 입력으로 실행한다.
 * 안드로이드에서 다른 앱을 조작하려면 이 방법밖에 없다 (루트 권한 없이).
 */
public class ControlService extends AccessibilityService {
    private static volatile ControlService instance;

    public static ControlService get() { return instance; }

    public static boolean isEnabled() { return instance != null; }

    /** 시스템이 제스처를 취소하면 호출됨 (재설치 후 '제한된 설정'으로 제스처가 막힌 경우 등). */
    public interface GestureWatcher { void onGestureCancelled(); }
    public static volatile GestureWatcher watcher;

    private final GestureResultCallback gestureCb = new GestureResultCallback() {
        @Override public void onCancelled(GestureDescription g) {
            GestureWatcher w = watcher;
            if (w != null) w.onGestureCancelled();
        }
    };

    @Override
    protected void onServiceConnected() {
        instance = this;
    }

    @Override
    public boolean onUnbind(android.content.Intent intent) {
        instance = null;
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) { }

    @Override
    public void onInterrupt() { }

    // ------------------------------------------------------------ 좌표

    private Point screenSize() {
        DisplayManager dm = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        Display d = dm.getDisplay(Display.DEFAULT_DISPLAY);
        Point p = new Point();
        d.getRealSize(p);
        return p;
    }

    private static float clamp01(double v) {
        return (float) Math.max(0, Math.min(1, v));
    }

    // ------------------------------------------------------------ 터치

    /**
     * 손가락 여러 개의 움직임을 그대로 재현한다.
     * strokes: [[ [x, y, t], [x, y, t], ... ], ...]  (x, y는 0~1, t는 제스처 시작부터 ms)
     */
    public boolean gesture(JSONArray strokes) {
        Point size = screenSize();
        GestureDescription.Builder builder = new GestureDescription.Builder();
        int maxStrokes = GestureDescription.getMaxStrokeCount();
        long maxDuration = GestureDescription.getMaxGestureDuration();
        int added = 0;
        for (int s = 0; s < strokes.length() && added < maxStrokes; s++) {
            JSONArray pts = strokes.optJSONArray(s);
            if (pts == null || pts.length() == 0) continue;
            Path path = new Path();
            long start = -1, end = 0;
            for (int i = 0; i < pts.length(); i++) {
                JSONArray p = pts.optJSONArray(i);
                if (p == null || p.length() < 2) continue;
                float x = clamp01(p.optDouble(0)) * (size.x - 1);
                float y = clamp01(p.optDouble(1)) * (size.y - 1);
                long t = Math.max(0, p.optLong(2, 0));
                if (start < 0) {
                    path.moveTo(x, y);
                    start = t;
                } else {
                    path.lineTo(x, y);
                }
                end = Math.max(end, t);
            }
            if (start < 0) continue;
            start = Math.min(start, maxDuration - 1);
            long duration = Math.max(1, Math.min(end - start, maxDuration - start));
            builder.addStroke(new GestureDescription.StrokeDescription(path, start, duration));
            added++;
        }
        if (added == 0) return false;
        return dispatchGesture(builder.build(), gestureCb, null);
    }

    /** 한 점에서 다른 점으로 손가락을 끈다 (마우스 휠 스크롤용). */
    public boolean swipe(double x1, double y1, double x2, double y2, long durationMs) {
        Point size = screenSize();
        Path path = new Path();
        path.moveTo(clamp01(x1) * (size.x - 1), clamp01(y1) * (size.y - 1));
        path.lineTo(clamp01(x2) * (size.x - 1), clamp01(y2) * (size.y - 1));
        GestureDescription g = new GestureDescription.Builder()
                .addStroke(new GestureDescription.StrokeDescription(path, 0, Math.max(1, durationMs)))
                .build();
        return dispatchGesture(g, gestureCb, null);
    }

    // ------------------------------------------------------------ 버튼

    public boolean globalAction(String name) {
        int action;
        switch (name) {
            case "back": action = GLOBAL_ACTION_BACK; break;
            case "home": action = GLOBAL_ACTION_HOME; break;
            case "recents": action = GLOBAL_ACTION_RECENTS; break;
            case "notifications": action = GLOBAL_ACTION_NOTIFICATIONS; break;
            case "quick_settings": action = GLOBAL_ACTION_QUICK_SETTINGS; break;
            case "power": action = GLOBAL_ACTION_POWER_DIALOG; break;
            case "lock":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false;
                action = GLOBAL_ACTION_LOCK_SCREEN; break;
            case "screenshot":
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false;
                action = GLOBAL_ACTION_TAKE_SCREENSHOT; break;
            default: return false;
        }
        return performGlobalAction(action);
    }

    // ------------------------------------------------------------ 글자 입력

    /** 지금 글자를 입력받고 있는 칸을 찾는다. */
    private AccessibilityNodeInfo focusedInput() {
        AccessibilityNodeInfo node = findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (node != null && node.isEditable()) return node;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return null;
        AccessibilityNodeInfo f = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        return f != null && f.isEditable() ? f : null;
    }

    private static CharSequence currentText(AccessibilityNodeInfo node) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && node.isShowingHintText()) return "";
        CharSequence t = node.getText();
        return t == null ? "" : t;
    }

    private static boolean setText(AccessibilityNodeInfo node, String text, int cursor) {
        Bundle args = new Bundle();
        args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        boolean ok = node.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
        if (ok) {
            Bundle sel = new Bundle();
            sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, cursor);
            sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, cursor);
            node.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, sel);
        }
        return ok;
    }

    /** 커서 위치에 글자를 끼워 넣는다 (선택된 부분이 있으면 바꾼다). */
    public boolean typeText(String insert) {
        AccessibilityNodeInfo node = focusedInput();
        if (node == null) return false;
        String cur = currentText(node).toString();
        int[] sel = selection(node, cur.length());
        String next = cur.substring(0, sel[0]) + insert + cur.substring(sel[1]);
        return setText(node, next, sel[0] + insert.length());
    }

    /** 커서 앞 글자 하나(또는 선택 영역)를 지운다. */
    public boolean backspace() {
        AccessibilityNodeInfo node = focusedInput();
        if (node == null) return false;
        String cur = currentText(node).toString();
        int[] sel = selection(node, cur.length());
        int start = sel[0], end = sel[1];
        if (start == end) {
            if (start == 0) return true;
            start = cur.offsetByCodePoints(start, -1);  // 이모지 같은 2칸짜리 글자도 한 번에
        }
        return setText(node, cur.substring(0, start) + cur.substring(end), start);
    }

    /** 엔터: 검색·전송 같은 키보드 동작을 실행하고, 안 되면 줄바꿈을 넣는다. */
    public boolean enter() {
        AccessibilityNodeInfo node = focusedInput();
        if (node == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            int imeEnter = AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId();
            if (node.performAction(imeEnter)) return true;
        }
        if (node.isMultiLine()) return typeText("\n");
        return false;
    }

    public boolean selectAll() {
        AccessibilityNodeInfo node = focusedInput();
        if (node == null) return false;
        Bundle sel = new Bundle();
        sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, 0);
        sel.putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, currentText(node).length());
        return node.performAction(AccessibilityNodeInfo.ACTION_SET_SELECTION, sel);
    }

    private static int[] selection(AccessibilityNodeInfo node, int length) {
        int s = node.getTextSelectionStart();
        int e = node.getTextSelectionEnd();
        if (s < 0 || e < 0 || s > length || e > length) return new int[]{length, length};
        return new int[]{Math.min(s, e), Math.max(s, e)};
    }
}
