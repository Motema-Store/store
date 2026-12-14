package cd.motema.motema_client

import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    private val canal = "motema/installation"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, canal).setMethodCallHandler { appel, resultat ->
            when (appel.method) {
                "installed" -> {
                    try {
                        val liste = packageManager.getInstalledPackages(0).mapNotNull { info ->
                            val app = info.applicationInfo ?: return@mapNotNull null
                            val systeme = (app.flags and android.content.pm.ApplicationInfo.FLAG_SYSTEM) != 0
                            if (systeme) return@mapNotNull null
                            val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
                            mapOf(
                                "packageName" to info.packageName,
                                "versionCode" to code,
                                "versionName" to (info.versionName ?: ""),
                                "label" to packageManager.getApplicationLabel(app).toString()
                            )
                        }
                        resultat.success(liste)
                    } catch (e: Exception) {
                        resultat.error("INSTALLED", e.message, null)
                    }
                }
                "uninstall" -> {
                    val paquet = appel.argument<String>("package")
                    if (paquet == null) { resultat.error("PACKAGE", "Paquet absent", null); return@setMethodCallHandler }
                    try {
                        val intent = Intent(Intent.ACTION_DELETE, Uri.parse("package:$paquet"))
                        startActivity(intent)
                        resultat.success(true)
                    } catch (e: Exception) { resultat.error("UNINSTALL", e.message, null) }
                }
                "open" -> {
                    val paquet = appel.argument<String>("package")
                    val intent = paquet?.let { packageManager.getLaunchIntentForPackage(it) }
                    if (intent == null) { resultat.success(false); return@setMethodCallHandler }
                    try { startActivity(intent); resultat.success(true) }
                    catch (e: Exception) { resultat.error("OPEN", e.message, null) }
                }
                "versionInstallee" -> {
                    val paquet = appel.argument<String>("package")
                    if (paquet == null) { resultat.success(0); return@setMethodCallHandler }
                    try {
                        val info = packageManager.getPackageInfo(paquet, 0)
                        val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
                        resultat.success(code)
                    } catch (e: Exception) { resultat.success(0) }
                }
                "peutInstaller" -> {
                    val ok = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                        packageManager.canRequestPackageInstalls() else true
                    resultat.success(ok)
                }
                "autoriserInstallation" -> {
                    try {
                        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:$packageName"))
                        startActivity(intent)
                        resultat.success(true)
                    } catch (e: Exception) { resultat.error("SETTINGS", e.message, null) }
                }
                "install" -> {
                    val chemin = appel.argument<String>("path")
                    if (chemin == null) { resultat.error("PATH", "Chemin absent", null); return@setMethodCallHandler }
                    try {
                        val fichier = File(chemin)
                        if (!fichier.exists()) { resultat.error("PATH", "Fichier absent", null); return@setMethodCallHandler }
                        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", fichier)
                        val intent = Intent(Intent.ACTION_INSTALL_PACKAGE)
                            .setData(uri)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        intent.clipData = ClipData.newRawUri("", uri)
                        intent.putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true)
                        try {
                            startActivity(intent)
                        } catch (e: Exception) {
                            val secours = Intent(Intent.ACTION_VIEW)
                                .setDataAndType(uri, "application/vnd.android.package-archive")
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            secours.clipData = ClipData.newRawUri("", uri)
                            startActivity(secours)
                        }
                        resultat.success(true)
                    } catch (e: Exception) { resultat.error("INSTALL", e.message, null) }
                }
                else -> resultat.notImplemented()
            }
        }
    }
}
