class AppInstallee {
  const AppInstallee({
    required this.packageName,
    required this.versionCode,
    required this.versionName,
    required this.label,
  });

  final String packageName;
  final int versionCode;
  final String versionName;
  final String label;
}
