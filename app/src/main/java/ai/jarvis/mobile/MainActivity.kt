package ai.jarvis.mobile

import android.os.Bundle
import android.webkit.*
import android.view.View
import android.widget.FrameLayout
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {
    private lateinit var web: WebView
    private var authShowing = false
    private var lastBackground = 0L
    private var firstAuthDone = false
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
                return !(u.scheme == "https" && (u.host == "jarviscloud.pages.dev" || u.host?.endsWith(".pages.dev") == true))
            }
            override fun onPageFinished(view: WebView, url: String) {
                if (!firstAuthDone) authenticate()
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
