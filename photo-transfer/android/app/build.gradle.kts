plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.phototransfer.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phototransfer.app"
        minSdk = 29
        targetSdk = 35
        // GitHub에서 빌드할 때마다 번호가 올라가서, 새 버전을 덮어 설치할 수 있음
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        create("release") {
            // 업데이트를 덮어 설치하려면 늘 같은 키로 서명해야 해서 저장소에 함께 둠
            storeFile = file("release.keystore")
            storePassword = "phototransfer"
            keyAlias = "phototransfer"
            keyPassword = "phototransfer"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
    implementation("org.nanohttpd:nanohttpd:2.3.1")
    implementation("com.google.zxing:core:3.5.3")
    implementation("com.google.android.gms:play-services-code-scanner:16.1.0")
}
