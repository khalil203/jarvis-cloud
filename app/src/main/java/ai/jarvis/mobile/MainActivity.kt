package ai.jarvis.mobile

import android.os.Bundle
import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.*
import android.view.View
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.app.ActivityCompat
import androidx.fragment.app.FragmentActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat

class MainActivity : FragmentActivity() {
    private lateinit var web: WebView
    private var authShowing = false
    private var lastBackground = 0L
    private var firstAuthDone = false
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var mediaPermissionRequest: PermissionRequest? = null
    private val fileRequest = 7001
    private val mediaRequest = 7002
    private val appUrl = "https://jarviscloud.pages.dev/"

    inner class JarvisBridge {
        @JavascriptInterface fun nativeAuth(): Boolean = true
        @JavascriptInterface fun requestUnlock() { runOnUiThread { authenticate() } }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                val internal = u.scheme == "https" && (u.host == "jarviscloud.pages.dev" || u.host?.endsWith(".pages.dev") == true)
                if (!internal) { try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: Exception) {} }
                return !internal
            }
            override fun onPageFinished(view: WebView, url: String) {
                if (!firstAuthDone) authenticate()
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                }
                return try { startActivityForResult(intent, fileRequest); true } catch (_: Exception) { fileCallback = null; false }
            }
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val wanted = request.resources.filter { it == PermissionRequest.RESOURCE_VIDEO_CAPTURE || it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }
                    val missing = mutableListOf<String>()
                    if (wanted.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) missing.add(Manifest.permission.CAMERA)
                    if (wanted.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) missing.add(Manifest.permission.RECORD_AUDIO)
                    if (missing.isEmpty()) request.grant(wanted.toTypedArray()) else {
                        mediaPermissionRequest = request
                        ActivityCompat.requestPermissions(this@MainActivity, missing.toTypedArray(), mediaRequest)
                    }
                }
            }
        }
        web.addJavascriptInterface(JarvisBridge(), "JarvisAndroid")
        setContentView(FrameLayout(this).apply { addView(web, FrameLayout.LayoutParams(-1, -1)) })
        web.loadUrl(appUrl)
    }

    private fun authenticate() {
        if (authShowing || isFinishing) return
        val manager = BiometricManager.from(this)
        val allowed = BiometricManager.Authenticators.BIOMETRIC_STRONG or BiometricManager.Authenticators.DEVICE_CREDENTIAL
        if (manager.canAuthenticate(allowed) != BiometricManager.BIOMETRIC_SUCCESS) {
            Toast.makeText(this, "Set up fingerprint, face unlock or screen PIN in Android settings first.", Toast.LENGTH_LONG).show()
            return
        }
        authShowing = true
        val prompt = BiometricPrompt(this, ContextCompat.getMainExecutor(this), object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                authShowing = false
                firstAuthDone = true
                web.evaluateJavascript("window.jarvisNativeUnlock && window.jarvisNativeUnlock()", null)
            }
            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                authShowing = false
                if (errorCode != BiometricPrompt.ERROR_USER_CANCELED && errorCode != BiometricPrompt.ERROR_NEGATIVE_BUTTON)
                    Toast.makeText(this@MainActivity, errString, Toast.LENGTH_SHORT).show()
                if (!firstAuthDone) finish()
            }
            override fun onAuthenticationFailed() { /* Android prompt remains open for retry */ }
        })
        prompt.authenticate(BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock JARVIS")
            .setSubtitle("Use your fingerprint, face or device PIN")
            .setAllowedAuthenticators(allowed)
            .build())
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == fileRequest) {
            val result = if (resultCode == RESULT_OK && data != null) {
                val clip = data.clipData
                if (clip != null) Array(clip.itemCount) { clip.getItemAt(it).uri }
                else data.data?.let { arrayOf(it) }
            } else null
            fileCallback?.onReceiveValue(result)
            fileCallback = null
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == mediaRequest) {
            val request = mediaPermissionRequest
            if (request != null && grantResults.isNotEmpty() && grantResults.all { it == PackageManager.PERMISSION_GRANTED }) request.grant(request.resources)
            else request?.deny()
            mediaPermissionRequest = null
        }
    }

    override fun onPause() {
        lastBackground = System.currentTimeMillis()
        super.onPause()
    }
    override fun onResume() {
        super.onResume()
        if (firstAuthDone && lastBackground > 0 && System.currentTimeMillis() - lastBackground > 15 * 60 * 1000L) {
            web.evaluateJavascript("window.jarvisNativeRelock && window.jarvisNativeRelock()", null)
            authenticate()
        }
    }
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() { if (web.canGoBack()) web.goBack() else super.onBackPressed() }
}
