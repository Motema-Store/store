import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

import 'installation_model.dart';

class Installation {
  static const _canal = MethodChannel('motema/installation');
  static String? derniereErreur;

  static Future<bool> disponible() async {
    if (!Platform.isAndroid) return false;
    try {
      await _canal.invokeMethod<List<dynamic>>('installed');
      return true;
    } catch (_) {
      return false;
    }
  }

  static Future<List<AppInstallee>> installed() async {
    if (!Platform.isAndroid) return const [];
    try {
      final brut = await _canal.invokeMethod<List<dynamic>>('installed') ?? const [];
      return brut.map((e) {
        final m = (e as Map).cast<String, dynamic>();
        return AppInstallee(
          packageName: m['packageName'] as String? ?? '',
          versionCode: (m['versionCode'] as num?)?.toInt() ?? 0,
          versionName: m['versionName'] as String? ?? '',
          label: m['label'] as String? ?? '',
        );
      }).toList();
    } catch (_) {
      return const [];
    }
  }

  static Future<bool> uninstall(String packageName) async {
    if (!Platform.isAndroid) return false;
    try {
      return await _canal.invokeMethod<bool>('uninstall', {'package': packageName}) ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> open(String packageName) async {
    if (!Platform.isAndroid) return false;
    try {
      return await _canal.invokeMethod<bool>('open', {'package': packageName}) ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<int> versionInstallee(String packageName) async {
    if (!Platform.isAndroid) return 0;
    try {
      return (await _canal.invokeMethod<num>('versionInstallee', {'package': packageName}))?.toInt() ?? 0;
    } catch (_) {
      return 0;
    }
  }

  static Future<bool> peutInstaller() async {
    if (!Platform.isAndroid) return false;
    try {
      return await _canal.invokeMethod<bool>('peutInstaller') ?? false;
    } catch (_) {
      return true;
    }
  }

  static Future<bool> autoriserInstallation() async {
    if (!Platform.isAndroid) return false;
    try {
      return await _canal.invokeMethod<bool>('autoriserInstallation') ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<bool> install(String chemin) async {
    derniereErreur = null;
    if (!Platform.isAndroid) return false;
    try {
      return await _canal.invokeMethod<bool>('install', {'path': chemin}) ?? false;
    } on PlatformException catch (e) {
      derniereErreur = e.message ?? e.code;
      return false;
    } catch (e) {
      derniereErreur = e.toString();
      return false;
    }
  }

  static Future<String?> sauver(String nom, List<int> octets) async {
    if (!Platform.isAndroid) return null;
    try {
      final base = await getTemporaryDirectory();
      final dossier = Directory('${base.path}/motema');
      await dossier.create(recursive: true);
      final propre = nom.replaceAll(RegExp(r'[^a-zA-Z0-9._-]'), '_');
      final fichier = File('${dossier.path}/$propre.apk');
      await fichier.writeAsBytes(octets);
      return fichier.path;
    } catch (_) {
      return null;
    }
  }
}
