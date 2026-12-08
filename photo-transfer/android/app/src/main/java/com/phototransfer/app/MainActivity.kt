package com.phototransfer.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.text.format.DateFormat
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import java.util.Date

/**
 * 처음 설정할 때만 보는 화면. 설정이 끝나면 앱을 열지 않아도 뒤에서 알아서 동작함.
 *  - 받는 기기(모체): 다른 기기 사진을 받아 갤러리에 저장
 *  - 보내는 기기(산하): 새로 찍은 사진을 모체로 보냄
 */
class MainActivity : Activity() {

    private lateinit var box: LinearLayout
    private val dp get() = resources.displayMetrics.density

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding((24 * dp).toInt(), (28 * dp).toInt(), (24 * dp).toInt(), (40 * dp).toInt())
        }
        setContentView(ScrollView(this).apply { addView(box) })
    }

    override fun onResume() {
        super.onResume()
        HubService.listener = { runOnUiThread { if (Prefs.role(this) == "hub") render() } }
        render()
    }

    override fun onPause() {
        HubService.listener = null
        super.onPause()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (Sender.hasPermission(this)) Sender.sendNow(this)
        render()
    }

    // ------------------------------------------------------------ 화면 조각
    private fun bigTitle(s: String) = add(TextView(this).apply {
        text = s; textSize = 24f; setTypeface(typeface, Typeface.BOLD); setPadding(0, 0, 0, (6 * dp).toInt())
    })

    private fun heading(s: String) = add(TextView(this).apply {
        text = s; textSize = 17f; setTypeface(typeface, Typeface.BOLD); setPadding(0, (22 * dp).toInt(), 0, (6 * dp).toInt())
    })

    private fun para(s: String, small: Boolean = false, color: Int? = null) = add(TextView(this).apply {
        text = s; textSize = if (small) 13f else 15f; setLineSpacing(0f, 1.25f)
        color?.let { setTextColor(it) }
        setPadding(0, (4 * dp).toInt(), 0, (4 * dp).toInt())
    })

    private fun button(s: String, primary: Boolean = true, onClick: () -> Unit) = add(Button(this).apply {
        text = s; textSize = 16f; isAllCaps = false
        if (!primary) alpha = 0.85f
        setOnClickListener { onClick() }
    })

    private fun add(v: View): View {
        box.addView(v, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
            topMargin = (4 * dp).toInt()
        })
        return v
    }

    private fun render() {
        box.removeAllViews()
        when (Prefs.role(this)) {
            "hub" -> renderHub()
            "sender" -> if (Prefs.key(this).isEmpty()) renderPairing() else renderSender()
            else -> renderChoose()
        }
    }

    // ------------------------------------------------------------ 1. 역할 고르기
    private fun renderChoose() {
        bigTitle("📷 사진 전송기")
        para("내 기기들의 사진을 한 기기로 자동으로 모아요. 이 기기를 어떻게 쓸지 골라 주세요.")
        heading("사진을 모을 기기 (예: 메인 탭)")
        button("📥 이 기기로 받기") {
            Prefs.setRole(this, "hub")
            HubService.start(this)
            render()
        }
        heading("사진을 보낼 기기 (예: 폰, 서브 탭)")
        button("📤 이 기기에서 보내기") {
            Prefs.setRole(this, "sender")
            render()
        }
        para("받는 기기를 먼저 설정해 두면, 보내는 기기에서 그 화면의 QR 코드를 찍어 연결해요.", small = true)
    }

    // ------------------------------------------------------------ 2. 받는 기기
    private fun renderHub() {
        val st = HubState.get(this)
        val url = "http://${Net.lanIp()}:$PORT/?t=${st.owner}"
        bigTitle("📥 받는 기기")
        val err = HubService.error
        when {
            err != null -> para("⚠ $err", color = Color.rgb(220, 38, 38))
            HubService.running -> para("● 사진을 받을 준비가 됐어요. 앱을 닫아도 계속 받아요.", color = Color.rgb(22, 163, 74))
            else -> { para("시작하는 중…"); HubService.start(this) }
        }
        para("받은 사진: ${st.fileCount()}장 · 갤러리의 ‘사진전송기’ 앨범", small = true)
        HubService.lastEvent?.let { para("최근: $it", small = true) }

        heading("보낼 기기 연결하기")
        para("• 안드로이드 폰·탭: 그 기기에도 이 앱을 설치 → ‘이 기기에서 보내기’ → 아래 QR 찍기\n" +
            "• 아이폰·아이패드·컴퓨터: 카메라로 아래 QR을 찍어 열리는 페이지에서 등록")
        // QR은 화면 폭에 맞춰 늘이지 않고 작게(160dp) 가운데에
        val qrSize = (160 * dp).toInt()
        box.addView(ImageView(this).apply { setImageBitmap(qr(url, qrSize)) },
            LinearLayout.LayoutParams(qrSize, qrSize).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                topMargin = (8 * dp).toInt()
                bottomMargin = (4 * dp).toInt()
            })
        para(url, small = true)
        para("이 QR로 기기를 등록할 수 있으니 남에게 보여 주지 마세요.", small = true)

        val names = st.deviceNames()
        para("연결된 기기: " + (if (names.isEmpty()) "아직 없음" else names.joinToString(", ")), small = true)

        batterySection()
        hideIconSection()

        heading("")
        button("역할 다시 고르기", primary = false) {
            confirm("받기를 멈추고 처음 화면으로 갈까요? 받은 사진과 연결된 기기 정보는 남아 있어요.") {
                HubService.stop(this)
                Prefs.setRole(this, "")
                render()
            }
        }
    }

    // ------------------------------------------------------------ 3. 보내는 기기: 연결
    private fun renderPairing() {
        bigTitle("📤 보내는 기기")
        para("받는 기기(메인 탭)에서 이 앱의 ‘받는 기기’ 화면을 띄우고, 거기 나온 QR 코드를 찍어 주세요.")
        val nameBox = EditText(this).apply {
            setText(Settings.Global.getString(contentResolver, "device_name") ?: android.os.Build.MODEL)
            hint = "이 기기 이름 (예: 서브 탭)"
            setSingleLine()
        }
        heading("이 기기 이름")
        add(nameBox)
        heading("연결")
        button("📷 QR 코드 찍기") {
            val opts = GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()
            GmsBarcodeScanning.getClient(this, opts).startScan()
                .addOnSuccessListener { b -> b.rawValue?.let { pair(it, nameBox.text.toString()) } }
                .addOnFailureListener { toast("QR을 찍지 못했어요. 아래에 주소를 직접 입력해 보세요.") }
        }
        para("QR이 안 되면 받는 기기 화면의 주소(http://…)를 입력하세요.", small = true)
        val urlBox = EditText(this).apply { hint = "http://192.168.0.23:8000/?t=…"; setSingleLine() }
        add(urlBox)
        button("주소로 연결", primary = false) { pair(urlBox.text.toString(), nameBox.text.toString()) }

        heading("")
        button("역할 다시 고르기", primary = false) { Prefs.setRole(this, ""); render() }
    }

    private fun pair(url: String, name: String) {
        toast("연결하는 중…")
        Thread {
            val err = Sender.pair(this, url, name.trim().ifEmpty { android.os.Build.MODEL })
            runOnUiThread {
                if (err != null) toast(err) else {
                    toast("연결됐어요!")
                    if (!Sender.hasPermission(this)) requestPermissions(Sender.permissionsToAsk(), 1)
                    render()
                }
            }
        }.start()
    }

    // ------------------------------------------------------------ 4. 보내는 기기: 동작 중
    private fun renderSender() {
        bigTitle("📤 보내는 기기")
        if (!Sender.hasPermission(this)) {
            para("⚠ 사진을 읽을 수 있게 허용해 주세요. 묻는 창에서 ‘모두 허용’을 골라야 새 사진을 보낼 수 있어요.",
                color = Color.rgb(220, 38, 38))
            button("사진 접근 허용하기") { requestPermissions(Sender.permissionsToAsk(), 1) }
            button("설정에서 직접 허용하기", primary = false) {
                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
            }
        } else {
            para("● ‘${Prefs.deviceName(this)}’(으)로 연결됐어요. 새로 찍은 사진과 스크린샷을 Wi-Fi에서 자동으로 보내요. 앱을 열 필요 없고 알림도 뜨지 않아요.",
                color = Color.rgb(22, 163, 74))
        }
        val last = Prefs.lastSent(this)
        para("보낸 사진: ${Prefs.sentCount(this)}장" +
            (if (last > 0) " · 마지막 ${DateFormat.getDateFormat(this).format(Date(last))} ${DateFormat.getTimeFormat(this).format(Date(last))}" else ""),
            small = true)
        para("받는 기기: ${Prefs.server(this)}", small = true)
        button("지금 바로 보내기", primary = false) { Sender.sendNow(this); toast("보내는 중이에요. 받는 기기 갤러리를 확인해 보세요.") }

        batterySection()
        hideIconSection()

        heading("")
        button("연결 끊기", primary = false) {
            confirm("더 이상 사진을 보내지 않을까요?") {
                Sender.unpair(this)
                Prefs.setRole(this, "")
                render()
            }
        }
    }

    // ------------------------------------------------------------ 공통
    private fun batterySection() {
        val pm = getSystemService(PowerManager::class.java)
        if (pm.isIgnoringBatteryOptimizations(packageName)) return
        heading("배터리 제한 풀기 (권장)")
        para("배터리 절약 때문에 가끔 멈추지 않도록 제한을 풀어 주세요.", small = true)
        button("배터리 제한 풀기") {
            try {
                startActivity(Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName")))
            } catch (_: Exception) {
                startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
            }
        }
    }

    private fun hideIconSection() {
        heading("앱 아이콘 숨기기")
        para("설정이 끝났으면 아이콘을 숨겨도 계속 동작해요.\n" +
            "1. 홈 화면 빈 곳을 길게 누르기 → 설정\n" +
            "2. ‘홈 화면 및 앱스 화면에서 앱 숨기기’\n" +
            "3. ‘사진 전송기’ 선택 → 완료\n" +
            "다시 열고 싶으면 앱스 화면 위 검색창에 ‘사진 전송기’를 검색하세요.", small = true)
    }

    private fun confirm(msg: String, yes: () -> Unit) {
        AlertDialog.Builder(this).setMessage(msg)
            .setPositiveButton("예") { _, _ -> yes() }
            .setNegativeButton("아니요", null).show()
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    private fun qr(text: String, size: Int): Bitmap {
        val m = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, size, size, mapOf(EncodeHintType.MARGIN to 1))
        val px = IntArray(size * size) { i -> if (m.get(i % size, i / size)) Color.BLACK else Color.WHITE }
        return Bitmap.createBitmap(px, size, size, Bitmap.Config.ARGB_8888)
    }
}
