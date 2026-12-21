# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ---- Baggage Belt ----
# Capacitor's own rules (capacitor-android) keep every Plugin subclass with its @PluginMethod and
# @PermissionCallback methods, which covers BBNotifyPlugin and the npm plugins. The receiver and the
# activity are kept because the manifest names them. These rules only make that explicit, so a
# later change in a library's rules cannot strip the game's own classes.
-keep class com.sixfin.bagajbandi.BBNotifyPlugin { *; }
-keep class com.sixfin.bagajbandi.BBNotifyReceiver { *; }
-keep class com.sixfin.bagajbandi.BBAttrPlugin { *; }

# Play Billing and Google Mobile Ads ship their own consumer rules; the purchases plugin talks to
# Billing only through its public API. Readable crash reports in Play Console come from the
# uploaded mapping.txt; line numbers stay, source file names are hidden.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Mediation partners (docs/gelir/olcum.md section 6). The adapters and SDKs ship their own consumer
# rules. OkHttp 4.10 (pulled in by the Unity Ads and Liftoff/Vungle SDKs) refers to optional TLS providers that
# exist only when an app bundles them; OkHttp loads them by reflection and never on a plain Android
# device, so their absence is expected (these are the rules R8 itself proposes in missing_rules.txt).
-dontwarn org.bouncycastle.jsse.**
-dontwarn org.conscrypt.**
-dontwarn org.openjsse.**
