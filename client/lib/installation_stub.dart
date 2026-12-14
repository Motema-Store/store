import 'installation_model.dart';

class Installation {
  static String? derniereErreur;
  static Future<List<AppInstallee>> installed() async => const [];
  static Future<bool> uninstall(String packageName) async => false;
  static Future<bool> open(String packageName) async => false;
  static Future<bool> install(String chemin) async => false;
  static Future<int> versionInstallee(String packageName) async => 0;
  static Future<bool> peutInstaller() async => false;
  static Future<bool> autoriserInstallation() async => false;
  static Future<String?> sauver(String nom, List<int> octets) async => null;
  static Future<bool> disponible() async => false;
}
