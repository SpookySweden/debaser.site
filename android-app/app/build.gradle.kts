// DEBASER's Android shell: one small app whose screen is the real site (docs/android/STAGE-1.md).

plugins {
    alias(libs.plugins.android.application)
}

// THE APP'S PERMANENT ID IS LUKE'S TO CHOOSE (SPEC-android-master.md, question 14) and is not written here.
// It arrives as a build setting (-PdebaserAppId=...) once he has answered. Until then only the TEST build can be
// made, under a throwaway id that ends in ".debug", so nothing built before his answer can ever be mistaken for,
// or get in the way of, the real app.
val chosenAppId: String? = providers.gradleProperty("debaserAppId").orNull
val testTarget: String = providers.gradleProperty("debaserTarget").orNull ?: "local"

val liveOrigin = "https://debaser.site"
val testOrigin = when (testTarget) {
    "live" -> liveOrigin
    "selftest" -> "https://appassets.androidplatform.net"
    else -> "http://localhost:3000"
}
val testStart = if (testTarget == "selftest") "/assets/selftest/index.html" else "/m"

android {
    namespace = "debaser.shell"
    compileSdk = 36

    defaultConfig {
        applicationId = chosenAppId ?: "site.debaser.unnamed"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"

        buildConfigField("String", "SITE_ORIGIN", "\"$liveOrigin\"")
        buildConfigField("String", "LIVE_ORIGIN", "\"$liveOrigin\"")
        buildConfigField("String", "START_PATH", "\"/m\"")
        buildConfigField("boolean", "SELF_TEST", "false")
    }

    buildFeatures {
        buildConfig = true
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
            // No signing is set up: the real key is Luke's (question 5) and no file here knows where it lives.
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// A real build without his chosen id is a mistake, not a default.
gradle.taskGraph.whenReady {
    if (chosenAppId == null && allTasks.any { it.path.contains("Release") }) {
        throw GradleException("The real build needs the app's permanent id (question 14): pass -PdebaserAppId=<id>.")
    }
}

dependencies {
    implementation(libs.androidx.webkit)
    implementation(libs.androidx.media3.common)
    implementation(libs.androidx.media3.session)
}
