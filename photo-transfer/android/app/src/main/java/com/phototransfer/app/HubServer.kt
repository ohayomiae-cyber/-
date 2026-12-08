package com.phototransfer.app

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.provider.MediaStore
import android.webkit.MimeTypeMap
import fi.iki.elonen.NanoHTTPD
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 받는 기기(모체)의 작은 웹 서버. photo_hub.py와 같은 주소·방식을 씀:
 *   GET  /                 등록·관리 웹 페이지 (t=주인코드 또는 k=기기키)
 *   POST /upload           사진 받기 (본문 = 파일 그대로)
 *   GET  /api/info, /api/has, /api/files, /api/devices, /files/<id>, /client.py
 *   POST /api/register, /api/devices/delete
 * 받은 사진은 갤러리의 Pictures/사진전송기/<기기 이름> 앨범에 저장됨.
 */
class HubServer(private val ctx: Context) : NanoHTTPD(PORT) {

    private val st = HubState.get(ctx)
    var onReceived: ((String) -> Unit)? = null

    private fun text(code: Response.Status, s: String, mime: String = "text/plain; charset=utf-8"): Response =
        newFixedLengthResponse(code, mime, s).also { it.addHeader("Cache-Control", "no-store") }

    private fun json(obj: Any): Response = text(Response.Status.OK, obj.toString(), "application/json; charset=utf-8")

    override fun serve(session: IHTTPSession): Response {
        return try {
            route(session)
        } catch (e: Exception) {
            text(Response.Status.INTERNAL_ERROR, "error: ${e.message}")
        }
    }

    private fun param(s: IHTTPSession, name: String): String = s.parameters[name]?.firstOrNull() ?: ""

    private fun route(s: IHTTPSession): Response {
        val path = s.uri ?: "/"
        val t = param(s, "t")
        val owner = t.isNotEmpty() && MessageDigest.isEqual(t.toByteArray(), st.owner.toByteArray())
        val dev = st.deviceByKey(param(s, "k").ifEmpty { s.headers["x-device-key"] ?: "" })
        dev?.let { st.touch(it) }
        val authed = owner || dev != null

        if (s.method == Method.POST) {
            if (!authed) return text(Response.Status.FORBIDDEN, "forbidden")
            return when {
                path == "/upload" -> upload(s, dev)
                path == "/api/register" && owner -> register(s)
                path == "/api/devices/delete" && owner -> { st.removeDevice(param(s, "id")); json(JSONObject().put("ok", true)) }
                else -> text(Response.Status.NOT_FOUND, "not found")
            }
        }

        if (path == "/") {
            if (!authed) return text(Response.Status.FORBIDDEN, "접속 주소의 코드가 맞지 않아요. 받는 기기에 표시된 주소를 그대로 열어 주세요.")
            return text(Response.Status.OK, asset("page.html"), "text/html; charset=utf-8")
        }
        if (!authed) return text(Response.Status.FORBIDDEN, "forbidden")

        return when {
            path == "/api/info" -> {
                val info = JSONObject().put("role", if (owner) "owner" else "device").put("server_id", st.serverId)
                if (owner) info.put("owner_url", "http://${Net.lanIp()}:$PORT/?t=${st.owner}") else info.put("device", dev)
                json(info)
            }
            path == "/api/has" && dev != null -> json(JSONObject().put("has", existing(param(s, "sha")) != null))
            path == "/api/devices" && owner -> json(st.deviceList())
            path == "/api/files" -> {
                val arr = JSONArray()
                for ((sha, f) in st.fileList()) {
                    val name = f.getString("name")
                    arr.put(JSONObject().put("path", sha).put("name", name).put("size", f.optLong("size"))
                        .put("mtime", f.optDouble("mtime")).put("kind", kindOf(f.optString("mime")))
                        .put("from", st.label(f.optString("from"))))
                }
                json(arr)
            }
            path == "/client.py" -> newFixedLengthResponse(Response.Status.OK, "text/x-python", asset("photo_sender.py")).also {
                it.addHeader("Content-Disposition", "attachment; filename=photo_sender.py")
            }
            path.startsWith("/files/") -> serveFile(path.removePrefix("/files/"), s.parameters.containsKey("dl"))
            else -> text(Response.Status.NOT_FOUND, "not found")
        }
    }

    private fun asset(name: String): String = ctx.assets.open(name).bufferedReader().use { it.readText() }

    private fun kindOf(mime: String) = when {
        mime.startsWith("image/") -> "image"
        mime.startsWith("video/") -> "video"
        else -> "file"
    }

    /** 같은 내용의 파일이 이미 있으면 그 기록. 갤러리에서 지워졌으면 기록도 지움. */
    private fun existing(sha: String): JSONObject? {
        val f = st.fileBySha(sha) ?: return null
        return try {
            ctx.contentResolver.openAssetFileDescriptor(Uri.parse(f.getString("uri")), "r")?.close()
            f
        } catch (_: Exception) {
            st.removeFile(sha)
            null
        }
    }

    private fun serveFile(sha: String, download: Boolean): Response {
        val f = existing(sha) ?: return text(Response.Status.NOT_FOUND, "not found")
        val afd = ctx.contentResolver.openAssetFileDescriptor(Uri.parse(f.getString("uri")), "r")
            ?: return text(Response.Status.NOT_FOUND, "not found")
        val r = newFixedLengthResponse(Response.Status.OK, f.optString("mime", "application/octet-stream"),
            afd.createInputStream(), afd.length)
        val disp = if (download) "attachment" else "inline"
        r.addHeader("Content-Disposition", "$disp; filename*=UTF-8''${Net.enc(f.getString("name")).replace("+", "%20")}")
        return r
    }

    private fun register(s: IHTTPSession): Response {
        val len = (s.headers["content-length"] ?: "0").toIntOrNull()?.coerceAtMost(10000) ?: 0
        val buf = ByteArray(len)
        var read = 0
        while (read < len) {
            val n = s.inputStream.read(buf, read, len - read)
            if (n < 0) break
            read += n
        }
        val body = try { JSONObject(String(buf, 0, read)) } catch (_: Exception) { JSONObject() }
        val dev = st.register(body.optString("name"), body.optString("kind"))
        return json(dev)
    }

    private fun upload(s: IHTTPSession, dev: JSONObject?): Response {
        val length = (s.headers["content-length"] ?: "").toLongOrNull()
            ?: return text(Response.Status.BAD_REQUEST, "length required")

        // 1) 임시 파일로 받으면서 지문(sha256) 계산
        val tmp = File.createTempFile("upload", ".part", ctx.cacheDir)
        val md = MessageDigest.getInstance("SHA-256")
        var head = ByteArray(0)
        try {
            tmp.outputStream().use { out ->
                val buf = ByteArray(256 * 1024)
                var remaining = length
                val input: InputStream = s.inputStream
                while (remaining > 0) {
                    val n = input.read(buf, 0, minOf(buf.size.toLong(), remaining).toInt())
                    if (n < 0) throw java.io.IOException("업로드 중 연결이 끊김")
                    if (head.isEmpty()) head = buf.copyOf(minOf(n, 32))
                    md.update(buf, 0, n)
                    out.write(buf, 0, n)
                    remaining -= n
                }
            }
            val sha = md.digest().joinToString("") { "%02x".format(it) }

            // 2) 똑같은 사진이 이미 있으면 하나만 남김
            existing(sha)?.let {
                return json(JSONObject().put("status", "exists").put("saved", it.getString("name")))
            }

            // 3) 이름·종류 정하기
            val given = HubState.cleanName(param(s, "name"))
            val mime = guessMime(given, head, s.headers["content-type"] ?: "")
            val name = given.ifEmpty {
                "IMG_" + SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date()) + "." + extFor(mime)
            }
            val mtime = s.headers["x-file-mtime"]?.toDoubleOrNull()?.takeIf { it > 0 } ?: (System.currentTimeMillis() / 1000.0)
            val folder = dev?.getString("folder")

            // 4) 갤러리에 저장
            val uri = saveToGallery(tmp, name, mime, folder, (mtime * 1000).toLong())
            st.addFile(sha, JSONObject().put("name", name).put("mime", mime).put("size", length)
                .put("mtime", mtime).put("from", dev?.getString("id") ?: "computer")
                .put("added", System.currentTimeMillis() / 1000.0).put("uri", uri.toString()))
            onReceived?.invoke("$name ← ${dev?.getString("name") ?: "브라우저"}")
            return json(JSONObject().put("status", "saved").put("saved", name))
        } finally {
            tmp.delete()
        }
    }

    private fun saveToGallery(src: File, name: String, mime: String, folder: String?, takenMs: Long): Uri {
        val isImage = mime.startsWith("image/")
        val isVideo = mime.startsWith("video/")
        val collection = when {
            isImage -> MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            isVideo -> MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
            else -> MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        }
        val base = if (isImage || isVideo) "Pictures/사진전송기" else "Download/사진전송기"
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, if (folder != null) "$base/$folder" else base)
            put(MediaStore.MediaColumns.IS_PENDING, 1)
            if (isImage || isVideo) put(MediaStore.MediaColumns.DATE_TAKEN, takenMs)
        }
        val cr = ctx.contentResolver
        val uri = cr.insert(collection, values) ?: throw java.io.IOException("갤러리에 저장할 수 없어요")
        try {
            cr.openOutputStream(uri)!!.use { out -> src.inputStream().use { it.copyTo(out, 256 * 1024) } }
            cr.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
        } catch (e: Exception) {
            cr.delete(uri, null, null)
            throw e
        }
        return uri
    }

    private fun guessMime(name: String, head: ByteArray, ctype: String): String {
        val ext = name.substringAfterLast('.', "").lowercase()
        if (ext.isNotEmpty()) {
            when (ext) {
                "heic", "heif" -> return "image/heic"
                "dng" -> return "image/x-adobe-dng"
            }
            MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)?.let { return it }
        }
        fun at(i: Int) = if (head.size > i) head[i].toInt() and 0xff else -1
        if (at(0) == 0xff && at(1) == 0xd8) return "image/jpeg"
        if (at(0) == 0x89 && at(1) == 0x50) return "image/png"
        if (head.size >= 12 && String(head, 4, 4) == "ftyp") {
            val brand = String(head, 8, 4)
            return when (brand) {
                "heic", "heix", "mif1", "msf1", "heim", "heis" -> "image/heic"
                "qt  " -> "video/quicktime"
                else -> "video/mp4"
            }
        }
        if (head.size >= 4 && String(head, 0, 4) == "GIF8") return "image/gif"
        val c = ctype.substringBefore(';').trim()
        return if (c.isNotEmpty() && c != "application/octet-stream") c else "application/octet-stream"
    }

    private fun extFor(mime: String): String = when (mime) {
        "image/heic" -> "heic"
        "video/quicktime" -> "mov"
        else -> MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "bin"
    }
}
