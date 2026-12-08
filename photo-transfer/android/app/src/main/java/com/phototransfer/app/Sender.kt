package com.phototransfer.app

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

/** 보내는 기기(산하): 등록, 예약, 새 사진 찾아 보내기 */
object Sender {

    /** 모체 QR(또는 주소) → 이 기기 등록. 성공하면 null, 실패하면 이유. 네트워크를 쓰니 백그라운드에서 부르기. */
    fun pair(ctx: Context, ownerUrl: String, name: String): String? {
        val u = try { Uri.parse(ownerUrl.trim()) } catch (_: Exception) { null }
        val t = u?.getQueryParameter("t")
        if (u == null || u.host.isNullOrEmpty() || t.isNullOrEmpty()) return "받는 기기 화면의 QR 코드(또는 주소)가 아니에요."
        val base = "http://${u.host}:${if (u.port > 0) u.port else PORT}"
        return try {
            val (code, body) = Net.request("$base/api/register?t=${Net.enc(t)}", "POST",
                JSONObject().put("name", name).put("kind", "android").toString())
            if (code != 200) return "받는 기기가 등록을 거절했어요 ($code)."
            val dev = JSONObject(body)
            val key = dev.getString("key")
            val info = JSONObject(Net.request("$base/api/info?k=${Net.enc(key)}").second)
            Prefs.savePairing(ctx, base, key, info.getString("server_id"), dev.getString("name"))
            // 등록할 때 이미 있던 사진은 보내지 않고, 이후 새로 생긴 것만
            val now = System.currentTimeMillis() / 1000
            Prefs.setMark(ctx, "image", now, Long.MAX_VALUE)
            Prefs.setMark(ctx, "video", now, Long.MAX_VALUE)
            schedule(ctx)
            null
        } catch (e: Exception) {
            "받는 기기에 연결할 수 없어요. 같은 Wi-Fi인지, 받는 기기에서 앱이 켜져 있는지 확인하세요."
        }
    }

    fun hasPermission(ctx: Context): Boolean {
        val perms = if (Build.VERSION.SDK_INT >= 33)
            listOf(Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO)
        else listOf(Manifest.permission.READ_EXTERNAL_STORAGE)
        return perms.all { ctx.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }
    }

    fun permissionsToAsk(): Array<String> = if (Build.VERSION.SDK_INT >= 33)
        arrayOf(Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO)
    else arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)

    /** 15분마다 + 새 사진이 생기면 곧바로(Wi-Fi일 때만) */
    fun schedule(ctx: Context) {
        val wm = WorkManager.getInstance(ctx)
        val wifi = Constraints.Builder().setRequiredNetworkType(NetworkType.UNMETERED).build()
        wm.enqueueUniquePeriodicWork("periodic", ExistingPeriodicWorkPolicy.UPDATE,
            PeriodicWorkRequestBuilder<SendWorker>(15, TimeUnit.MINUTES).setConstraints(wifi).build())
        watchNewPhotos(ctx)
    }

    fun watchNewPhotos(ctx: Context) {
        val c = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.UNMETERED)
            .addContentUriTrigger(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, true)
            .addContentUriTrigger(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, true)
            .setTriggerContentUpdateDelay(10, TimeUnit.SECONDS)
            .setTriggerContentMaxDelay(2, TimeUnit.MINUTES)
            .build()
        WorkManager.getInstance(ctx).enqueueUniqueWork("on-new-photo", ExistingWorkPolicy.APPEND_OR_REPLACE,
            OneTimeWorkRequestBuilder<SendWorker>().setConstraints(c).addTag("trigger").build())
    }

    fun sendNow(ctx: Context) {
        WorkManager.getInstance(ctx).enqueueUniqueWork("now", ExistingWorkPolicy.KEEP,
            OneTimeWorkRequestBuilder<SendWorker>().build())
    }

    fun unpair(ctx: Context) {
        WorkManager.getInstance(ctx).cancelAllWork()
        Prefs.clearPairing(ctx)
    }

    /** 모체에 닿는 주소. IP가 바뀌었으면 다시 찾아서 저장. */
    private fun reachableBase(ctx: Context): String? {
        val base = Prefs.server(ctx)
        val key = Prefs.key(ctx)
        try {
            val (code, _) = Net.request("$base/api/info?k=${Net.enc(key)}", timeoutMs = 5000)
            if (code == 200) return base
            if (code == 403) return null // 등록 해제됨
        } catch (_: Exception) {
        }
        val port = Uri.parse(base).port.takeIf { it > 0 } ?: PORT
        val found = Net.discover(Prefs.serverId(ctx), port) ?: return null
        Prefs.setServer(ctx, found)
        return found
    }

    /** 새 사진·동영상을 모두 보냄. 끝까지 보냈으면 true. */
    fun sendAll(ctx: Context): Boolean {
        if (Prefs.key(ctx).isEmpty() || !hasPermission(ctx)) return true
        val base = reachableBase(ctx) ?: return false
        return sendCollection(ctx, base, "image", MediaStore.Images.Media.EXTERNAL_CONTENT_URI) &&
            sendCollection(ctx, base, "video", MediaStore.Video.Media.EXTERNAL_CONTENT_URI)
    }

    private fun sendCollection(ctx: Context, base: String, kind: String, collection: Uri): Boolean {
        val (markAdded, markId) = Prefs.mark(ctx, kind)
        val cols = arrayOf(
            MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE,
            MediaStore.MediaColumns.DATE_ADDED, MediaStore.MediaColumns.DATE_TAKEN, MediaStore.MediaColumns.MIME_TYPE,
        )
        // 카메라(DCIM)와 스크린샷만. 내려받은 그림·메신저 사진 등은 보내지 않음
        val where = "(${MediaStore.MediaColumns.DATE_ADDED} > ? OR (${MediaStore.MediaColumns.DATE_ADDED} = ? AND ${MediaStore.MediaColumns._ID} > ?))" +
            " AND ${MediaStore.MediaColumns.IS_PENDING} = 0" +
            " AND (${MediaStore.MediaColumns.RELATIVE_PATH} LIKE 'DCIM/%' OR ${MediaStore.MediaColumns.RELATIVE_PATH} LIKE 'Pictures/Screenshots%')"
        val args = arrayOf(markAdded.toString(), markAdded.toString(), markId.toString())
        val order = "${MediaStore.MediaColumns.DATE_ADDED} ASC, ${MediaStore.MediaColumns._ID} ASC"
        ctx.contentResolver.query(collection, cols, where, args, order)?.use { c ->
            while (c.moveToNext()) {
                val id = c.getLong(0)
                val name = c.getString(1) ?: "photo"
                val added = c.getLong(3)
                val taken = if (c.isNull(4)) added * 1000 else c.getLong(4)
                val mime = c.getString(5) ?: "application/octet-stream"
                val uri = ContentUris.withAppendedId(collection, id)
                if (!upload(ctx, base, uri, name, mime, taken)) return false
                Prefs.setMark(ctx, kind, added, id)
            }
        }
        return true
    }

    private fun upload(ctx: Context, base: String, uri: Uri, name: String, mime: String, takenMs: Long): Boolean {
        return try {
            val afd = ctx.contentResolver.openAssetFileDescriptor(uri, "r") ?: return true // 사라진 파일은 건너뜀
            afd.use {
                val size = it.length
                val url = URL("$base/upload?k=${Net.enc(Prefs.key(ctx))}&name=${Net.enc(name)}")
                val c = url.openConnection() as HttpURLConnection
                try {
                    c.requestMethod = "POST"
                    c.doOutput = true
                    c.connectTimeout = 10_000
                    c.readTimeout = 120_000
                    c.setFixedLengthStreamingMode(size)
                    c.setRequestProperty("Content-Type", mime)
                    c.setRequestProperty("X-File-Mtime", (takenMs / 1000.0).toString())
                    c.outputStream.use { out -> it.createInputStream().use { inp -> inp.copyTo(out, 256 * 1024) } }
                    val ok = c.responseCode == 200
                    if (ok && JSONObject(c.inputStream.bufferedReader().readText()).optString("status") == "saved") Prefs.addSent(ctx)
                    ok
                } finally {
                    c.disconnect()
                }
            }
        } catch (_: java.io.FileNotFoundException) {
            true
        } catch (_: Exception) {
            false
        }
    }
}

class SendWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        val ok = try { Sender.sendAll(applicationContext) } catch (_: Exception) { false }
        // '새 사진 감지'는 한 번 쓰면 끝나서, 다음 새 사진을 위해 다시 걸어 둠
        // (실패했을 때 다시 시도하는 건 15분마다 도는 예약이 맡음)
        if (tags.contains("trigger")) {
            if (Prefs.key(applicationContext).isNotEmpty()) Sender.watchNewPhotos(applicationContext)
            return Result.success()
        }
        return if (ok) Result.success() else Result.retry()
    }
}
