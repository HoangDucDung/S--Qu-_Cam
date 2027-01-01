# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# Room (WorkManager dùng): AGP 9 bật strict full mode, luật '-keep class * extends RoomDatabase' của Room 2.5
# không còn giữ hàm khởi tạo -> R8 xoá <init>() của WorkDatabase_Impl -> app crash (InstantiationException) lúc mở.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
