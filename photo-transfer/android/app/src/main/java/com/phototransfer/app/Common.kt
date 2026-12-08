package com.phototransfer.app

import android.content.Context
import android.content.SharedPreferences
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface
import java.net.URL
import java.net.URLEncoder

const val PORT = 8000
val DISCOVER_ASK = "PHOTOSYNC?".toByteArray()
val DISCOVER_REPLY = "PHOTOSYNC!".toByteArray()

/** 이 기기의 역할과 설정. 역할: "" (아직 안 정함) / "hub" (받는 기기) / "sender" (보내는 기기) */
object Prefs {
    private fun p(ctx: Context): SharedPreferences =
        ctx.getSharedPreferences("settings", Context.MODE_PRIVATE)

    fun role(ctx: Context): String = p(ctx).getString("role", "") ?: ""
    fun setRole(ctx: Context, role: String) = p(ctx).edit().putString("role", role).apply()

    // 보내는 기기 설정
    fun server(ctx: Context): String = p(ctx).getString("server", "") ?: ""
    fun key(ctx: Context): String = p(ctx).getString("key", "") ?: ""
    fun serverId(ctx: Context): String = p(ctx).getString("server_id", "") ?: ""
    fun deviceName(ctx: Context): String = p(ctx).getString("device_name", "") ?: ""

    fun savePairing(ctx: Context, server: String, key: String, serverId: String, name: String) {
        p(ctx).edit()
            .putString("server", server).putString("key", key)
            .putString("server_id", serverId).putString("device_name", name)
            .apply()
    }

    fun setServer(ctx: Context, server: String) = p(ctx).edit().putString("server", server).apply()

    /** 어디까지 보냈는지: 사진·동영상 각각 (추가된 시각 초, ID) */
    fun mark(ctx: Context, kind: String): Pair<Long, Long> =
        Pair(p(ctx).getLong("${kind}_added", 0L), p(ctx).getLong("${kind}_id", 0L))

    fun setMark(ctx: Context, kind: String, added: Long, id: Long) =
        p(ctx).edit().putLong("${kind}_added", added).putLong("${kind}_id", id).apply()

    fun lastSent(ctx: Context): Long = p(ctx).getLong("last_sent", 0L)
    fun sentCount(ctx: Context): Long = p(ctx).getLong("sent_count", 0L)
    fun addSent(ctx: Context) = p(ctx).edit()
        .putLong("last_sent", System.currentTimeMillis())
        .putLong("sent_count", sentCount(ctx) + 1).apply()

    fun clearPairing(ctx: Context) = p(ctx).edit()
        .remove("server").remove("key").remove("server_id").remove("device_name")
        .remove("image_added").remove("image_id").remove("video_added").remove("video_id")
        .remove("last_sent").remove("sent_count").apply()
}

object Net {
    /** 같은 Wi-Fi의 다른 기기가 접속할 수 있는 이 기기의 IP */
    fun lanIp(): String {
        try {
            val candidates = NetworkInterface.getNetworkInterfaces().toList()
                .filter { it.isUp && !it.isLoopback }
                .sortedBy { if (it.name.startsWith("wlan")) 0 else 1 }
            for (nif in candidates) {
                for (addr in nif.inetAddresses) {
                    if (addr is Inet4Address && addr.isSiteLocalAddress) return addr.hostAddress ?: continue
                }
            }
        } catch (_: Exception) {
        }
        return "127.0.0.1"
    }

    fun enc(s: String): String = URLEncoder.encode(s, "UTF-8")

    /** 간단한 GET/POST. (응답코드, 본문) */
    fun request(url: String, method: String = "GET", body: String? = null, timeoutMs: Int = 8000): Pair<Int, String> {
        val c = URL(url).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method
            c.connectTimeout = timeoutMs
            c.readTimeout = timeoutMs
            if (body != null) {
                c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                c.outputStream.use { it.write(body.toByteArray()) }
            }
            val code = c.responseCode
            val text = (if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            return Pair(code, text)
        } finally {
            c.disconnect()
        }
    }

    /** 모체 IP가 바뀌었을 때 같은 네트워크에서 다시 찾기 */
    fun discover(serverId: String, port: Int): String? {
        if (serverId.isEmpty()) return null
        return try {
            DatagramSocket().use { s ->
                s.broadcast = true
                s.soTimeout = 2500
                val msg = DISCOVER_ASK + serverId.toByteArray()
                s.send(DatagramPacket(msg, msg.size, InetAddress.getByName("255.255.255.255"), port))
                val buf = ByteArray(256)
                val pkt = DatagramPacket(buf, buf.size)
                s.receive(pkt)
                val data = String(pkt.data, 0, pkt.length)
                if (data.startsWith("PHOTOSYNC!")) {
                    "http://${pkt.address.hostAddress}:${data.removePrefix("PHOTOSYNC!").trim().toInt()}"
                } else null
            }
        } catch (_: Exception) {
            null
        }
    }
}
