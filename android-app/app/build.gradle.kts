// DEBASER's Android shell: one small app whose screen is the real site (docs/android/STAGE-1.md).

plugins {
    alias(libs.plugins.android.application)
}

// THE APP'S PERMANENT ID, Luke's choice (2026-12-01, question 14: "site.debaser.os"). It can never change once
// anyone has installed the real app. The TEST build adds ".debug", so it is a different app that sits beside it.
val appId = "site.debaser.os"
val testTarget: String = providers.gradleProperty("debaserTarget").orNull ?: "local"

val liveOrigin = "https://debaser.site"
val testOrigin = when (testTarget) {
    "live" -> liveOrigin
    "selftest" -> "https://appassets.androidplatform.net"
    else -> "http://localhost:3000"
}
val testStart = if (testTarget == "selftest") "/assets/selftest/index.html" else "/m"

// THE GOOGLE ACCOUNT SHEET (docs/android/SIGN-IN.md). Off by default: then src/nogoogle/kotlin's stand-in is built,
// `hello` does not offer "google-proof", and none of Google's sign-in library is fetched. -PdebaserGoogle=on builds
// src/google/kotlin with the library instead (needs Luke's yes to that download first).
val googleSheet = providers.gradleProperty("debaserGoogle").orNull == "on"
// The site's Google WEB client id: public (it is in the address bar of every Google sign-in on the site), read from
// the live sign-in server's own redirect on 2026-12-02. The ID token the sheet gets is made out to it.
val googleWebClient = "728153822970-404m31lqp3qv7lh1hlpdjq8srmvljdpi.apps.googleusercontent.com"

android {
    namespace = "debaser.shell"
    compileSdk = 36

    defaultConfig {
        applicationId = appId
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"

        buildConfigField("String", "SITE_ORIGIN", "\"$liveOrigin\"")
        buildConfigField("String", "LIVE_ORIGIN", "\"$liveOrigin\"")
        buildConfigField("String", "START_PATH", "\"/m\"")
        buildConfigField("boolean", "SELF_TEST", "false")
        buildConfigField("String", "GOOGLE_WEB_CLIENT", "\"$googleWebClient\"")
    }

    buildFeatures {
        buildConfig = true
    }

    sourceSets {
        getByName("main") {
            kotlin.directories.add(if (googleSheet) "src/google/kotlin" else "src/nogoogle/kotlin")
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-test"
            buildConfigField("String", "SITE_ORIGIN", "\"$testOrigin\"")
            buildConfigField("String", "START_PATH", "\"$testStart\"")
            buildConfigField("boolean", "SELF_TEST", (testTarget == "selftest").toString())
        }
        release {
            // Never signed here. The real key is Luke's and stays on SERVER (question 5, 2026-12-01); no key ever goes
            // to the build machine, so the real build comes out unsigned and is signed on SERVER by his own hand.
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(libs.androidx.webkit)
    implementation(libs.androidx.media3.common)
    implementation(libs.androidx.media3.session)
    if (googleSheet) {
        implementation(libs.androidx.credentials)
        implementation(libs.androidx.credentials.play)
        implementation(libs.google.googleid)
    }
}

// THE PC-SIDE GUARD (STAGE-1.md 6.1). The coordinator's ruling, 2026-12-01: "NO JUnit. The plain check program with
// no test library." `gradle checkRules` compiles the app and src/test/kotlin/debaser/shell/RulesCheck.kt, then runs
// that program on the build machine's own Java against the compiled Rules.kt. Nothing new is fetched: the Kotlin
// library it needs is the one the app already uses (in gradle/verification-metadata.xml).
val rulesRuntime = configurations.detachedConfiguration(dependencies.create("org.jetbrains.kotlin:kotlin-stdlib:2.2.10"))
tasks.register<JavaExec>("checkRules") {
    group = "verification"
    description = "Runs the shell's rule checks (no phone, no test library)."
    val compiled = listOf("compileDebugKotlin", "compileDebugUnitTestKotlin")
    dependsOn(compiled)
    classpath(compiled.map { name -> tasks.named(name).map { t -> t.outputs.files.filter { it.isDirectory } } }, rulesRuntime)
    mainClass.set("debaser.shell.RulesCheckKt")
}
