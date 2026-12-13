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

# Play Billing and Google Mobile Ads ship their own consumer rules; the purchases plugin talks to
# Billing only through its public API. Readable crash reports in Play Console come from the
# uploaded mapping.txt; line numbers stay, source file names are hidden.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
