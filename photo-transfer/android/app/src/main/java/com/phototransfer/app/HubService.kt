package com.phototransfer.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress

/** 받는 기기(모체): 앱을 열지 않아도, 화면이 꺼져도 계속 사진을 받음 */
class HubService : Service() {

    private var server: HubServer? = null
    private var udp: DatagramSocket? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var wifiLock: WifiManager.WifiLock? = null
    private var multicastLock: WifiManager.MulticastLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        startAsForeground()
        try {
            server = HubServer(this).also {
                it.onReceived = { msg -> lastEvent = msg; listener?.invoke() }
                it.start(60_000, false)
            }
            error = null
        } catch (e: Exception) {
            error = "포트 $PORT 을(를) 열 수 없어요. Termux에서 photo_hub.py가 켜져 있다면 꺼 주세요."
        }
        startDiscovery()
        val wifi = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
        @Suppress("DEPRECATION")
        wifiLock = wifi.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "phototransfer:wifi").apply { acquire() }
        multicastLock = wifi.createMulticastLock("phototransfer:mc").apply { setReferenceCounted(false); acquire() }
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "phototransfer:hub").apply { acquire() }
        running = true
        listener?.invoke()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    override fun onDestroy() {
        running = false
        server?.stop()
        udp?.close()
        wakeLock?.let { if (it.isHeld) it.release() }
        wifiLock?.let { if (it.isHeld) it.release() }
        multicastLock?.let { if (it.isHeld) it.release() }
        listener?.invoke()
        super.onDestroy()
    }

    private fun startAsForeground() {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("hub", "사진 받기", NotificationManager.IMPORTANCE_MIN).apply {
            setShowBadge(false)
        })
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, "hub")
            .setSmallIcon(android.R.drawable.ic_menu_gallery)
            .setContentTitle("사진 받는 중")
            .setContentIntent(open)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(1, n)
        }
    }

    /** 보내는 기기가 모체 IP를 잃어버렸을 때 찾을 수 있게 응답 */
    private fun startDiscovery() {
        val ask = DISCOVER_ASK + HubState.get(this).serverId.toByteArray()
        Thread {
            try {
                val s = DatagramSocket(null as java.net.SocketAddress?).apply { reuseAddress = true; bind(InetSocketAddress(PORT)) }
                udp = s
                val buf = ByteArray(256)
                while (!s.isClosed) {
                    val pkt = DatagramPacket(buf, buf.size)
                    s.receive(pkt)
                    if (buf.copyOf(pkt.length).contentEquals(ask)) {
                        val reply = DISCOVER_REPLY + PORT.toString().toByteArray()
                        s.send(DatagramPacket(reply, reply.size, pkt.socketAddress))
                    }
                }
            } catch (_: Exception) {
            }
        }.apply { isDaemon = true }.start()
    }

    companion object {
        @Volatile var running = false
        @Volatile var error: String? = null
        @Volatile var lastEvent: String? = null
        var listener: (() -> Unit)? = null

        fun start(ctx: Context) {
            ctx.startForegroundService(Intent(ctx, HubService::class.java))
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, HubService::class.java))
        }
    }
}
