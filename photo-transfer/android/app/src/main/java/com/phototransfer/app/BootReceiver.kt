package com.phototransfer.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** 기기를 켜거나 앱을 업데이트하면 하던 일을 자동으로 다시 시작 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        when (Prefs.role(ctx)) {
            "hub" -> try { HubService.start(ctx) } catch (_: Exception) {}
            "sender" -> if (Prefs.key(ctx).isNotEmpty()) Sender.schedule(ctx)
        }
    }
}
