// DEBASER's Android shell (R1201-21). Two stores only, on purpose: Google's Maven and Maven Central.
// No plugin portal, no other store: a library that is in neither fails the build and comes back to Luke first.

pluginManagement {
    repositories {
        google()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "debaser-shell"
include(":app")
