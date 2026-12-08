package com.phototransfer.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.SecureRandom

/**
 * 받는 기기(모체)의 기록: 주인 코드, 등록된 기기, 받은 파일 목록.
 * photo_hub.py와 같은 방식이라 아이폰 단축어·컴퓨터 산하 프로그램도 그대로 쓸 수 있음.
 */
class HubState private constructor(private val file: File, private val root: JSONObject) {

    val owner: String get() = root.getString("owner")
    val serverId: String get() = root.getString("server_id")
    private val devices: JSONObject get() = root.getJSONObject("devices")   // 기기키 → 기기정보
    private val files: JSONObject get() = root.getJSONObject("files")       // sha256 → 파일정보

    @Synchronized
    fun save() {
        val tmp = File(file.path + ".tmp")
        tmp.writeText(root.toString())
        tmp.renameTo(file)
    }

    @Synchronized
    fun deviceByKey(key: String): JSONObject? = if (key.isNotEmpty() && devices.has(key)) devices.getJSONObject(key) else null

    @Synchronized
    fun deviceList(): JSONArray {
        val out = JSONArray()
        for (k in devices.keys()) {
            val d = JSONObject(devices.getJSONObject(k).toString())
            d.remove("key")
            out.put(d)
        }
        return out
    }

    @Synchronized
    fun deviceNames(): List<String> = devices.keys().asSequence().map { devices.getJSONObject(it).getString("name") }.toList()

    @Synchronized
    fun register(nameIn: String, kindIn: String): JSONObject {
        val name = cleanName(nameIn).take(40).ifEmpty { "내 기기" }
        val kind = if (kindIn in listOf("ios", "android", "pc")) kindIn else "pc"
        val used = devices.keys().asSequence().map { devices.getJSONObject(it).getString("folder") }.toSet()
        var folder = name
        var n = 2
        while (folder in used || folder.equals("computer", true)) { folder = "$name $n"; n++ }
        val now = System.currentTimeMillis() / 1000.0
        val dev = JSONObject()
            .put("id", token(4, hex = true)).put("key", token(16)).put("name", name).put("kind", kind)
            .put("folder", folder).put("registered", now).put("last_seen", now)
        devices.put(dev.getString("key"), dev)
        save()
        return dev
    }

    @Synchronized
    fun removeDevice(id: String) {
        for (k in devices.keys().asSequence().toList()) {
            if (devices.getJSONObject(k).getString("id") == id) devices.remove(k)
        }
        save()
    }

    @Synchronized
    fun touch(dev: JSONObject) { dev.put("last_seen", System.currentTimeMillis() / 1000.0) }

    @Synchronized
    fun label(from: String): String {
        if (from == "computer") return "직접 올림"
        for (k in devices.keys()) {
            val d = devices.getJSONObject(k)
            if (d.getString("id") == from) return d.getString("name")
        }
        return "삭제된 기기"
    }

    // ---- 받은 파일
    @Synchronized
    fun fileBySha(sha: String): JSONObject? = if (files.has(sha)) files.getJSONObject(sha) else null

    @Synchronized
    fun addFile(sha: String, info: JSONObject) { files.put(sha, info); save() }

    @Synchronized
    fun removeFile(sha: String) { files.remove(sha); save() }

    @Synchronized
    fun fileCount(): Int = files.length()

    @Synchronized
    fun fileList(): List<Pair<String, JSONObject>> =
        files.keys().asSequence().map { Pair(it, files.getJSONObject(it)) }
            .sortedByDescending { it.second.optDouble("mtime", 0.0) }.toList()

    companion object {
        private var instance: HubState? = null

        @Synchronized
        fun get(ctx: Context): HubState {
            instance?.let { return it }
            val f = File(ctx.filesDir, "hub_state.json")
            val root = try { JSONObject(f.readText()) } catch (_: Exception) { JSONObject() }
            if (!root.has("owner")) root.put("owner", token(9))
            if (!root.has("server_id")) root.put("server_id", token(4, hex = true))
            if (!root.has("devices")) root.put("devices", JSONObject())
            if (!root.has("files")) root.put("files", JSONObject())
            return HubState(f, root).also { it.save(); instance = it }
        }

        private val rnd = SecureRandom()
        private const val URLSAFE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"

        fun token(bytes: Int, hex: Boolean = false): String =
            if (hex) (1..bytes).joinToString("") { "%02x".format(rnd.nextInt(256)) }
            else (1..(bytes * 4 / 3 + 1)).map { URLSAFE[rnd.nextInt(64)] }.joinToString("")

        fun cleanName(s: String): String {
            var n = s.replace("\\", "/").substringAfterLast("/").trim()
            n = n.filter { it !in "<>:\"|?*" && it.code >= 32 }
            if (n == "." || n == "..") n = ""
            return n.trimStart('.').take(200)
        }
    }
}
