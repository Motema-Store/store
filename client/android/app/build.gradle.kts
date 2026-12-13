import java.util.Properties
import java.io.FileInputStream

// Signature de recette : clé stable, sans quoi une mise à jour de l'APK exige
// une désinstallation. Le fichier key.properties n'est jamais versionné.
val proprietesSignature = Properties().apply {
    val fichier = rootProject.file("../../deploy/keystore/key.properties")
    if (fichier.exists()) FileInputStream(fichier).use { load(it) }
}

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "cd.motema.motema_client"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_11.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "cd.motema.motema_client"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("recette") {
            if (proprietesSignature.getProperty("storeFile") != null) {
                storeFile = file(proprietesSignature.getProperty("storeFile"))
                storePassword = proprietesSignature.getProperty("storePassword")
                keyAlias = proprietesSignature.getProperty("keyAlias")
                keyPassword = proprietesSignature.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Repli sur la clé de débogage si key.properties est absent, pour que
            // le dépôt reste compilable sans secret.
            signingConfig = if (proprietesSignature.getProperty("storeFile") != null) {
                signingConfigs.getByName("recette")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }
}

flutter {
    source = "../.."
}
