import 'dart:convert';
import 'dart:io' show HttpClient, SecurityContext;
import 'dart:typed_data';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import 'package:http/io_client.dart';

import 'certificat.dart';
import 'reseau.dart';
import 'cache_image.dart';

class ApiException implements Exception {
  ApiException(this.statut, this.message, {this.code});
  final int statut;
  final String message;
  final String? code;
  @override
  String toString() => message;
}

class Api {
  static const base = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://127.0.0.1:3210/v1',
  );

  String? jeton;

  /// Appelé par Session pour renouveler le jeton après un 401.
  Future<bool> Function()? renouveler;

  /// Résout un chemin d’asset renvoyé par l’API (`/v1/assets/...`).
  static String? assetUrl(String? chemin) {
    if (chemin == null || chemin.isEmpty) return null;
    if (chemin.startsWith('http://') || chemin.startsWith('https://')) return chemin;
    final origine = base.endsWith('/v1') ? base.substring(0, base.length - 3) : base;
    return chemin.startsWith('/') ? '$origine$chemin' : '$origine/$chemin';
  }

  static final Map<String, Future<Uint8List>> _images = {};

  /// Télécharge une image avec le client épinglé, pour que les visuels
  /// fonctionnent aussi avec le certificat auto-signé de l’APK.
  Future<Uint8List> image(String chemin) {
    final url = assetUrl(chemin)!;
    return _images.putIfAbsent(url, () async {
      final local = await CacheImage.lire(url);
      if (local != null) return local;
      final r = await _client.get(Uri.parse(url));
      if (r.statusCode != 200) throw ApiException(r.statusCode, 'Image indisponible');
      await CacheImage.sauver(url, r.bodyBytes);
      return r.bodyBytes;
    });
  }

  /// Client HTTP : sur mobile, il ne fait confiance qu'au certificat épinglé.
  /// Sur le web, le navigateur gère la confiance : on garde le client standard.
  late final http.Client _client = _construire();

  http.Client _construire() {
    if (kIsWeb) return http.Client();
    // Le certificat épinglé ne sert qu'aux serveurs de recette en IP.
    // En production, le domaine public utilise les autorités système
    // (Let's Encrypt) : épingler l'ancien certificat couperait l'API.
    final recette = base.contains('162.35.53.231') || base.contains('127.0.0.1');
    if (!recette) return IOClient(HttpClient());
    final contexte = SecurityContext()
      ..setTrustedCertificatesBytes(utf8.encode(certificatMotema));
    return IOClient(HttpClient(context: contexte));
  }

  Map<String, String> _entetes({bool json = false}) => {
        if (json) 'content-type': 'application/json',
        if (jeton != null) 'authorization': 'Bearer $jeton',
      };

  Future<dynamic> _lire(http.Response r) async {
    final texte = r.body;
    if (r.statusCode >= 400) {
      String message = 'Erreur ${r.statusCode}';
      String? code;
      try {
        final j = jsonDecode(texte) as Map<String, dynamic>;
        message = (j['detail'] ?? j['title'] ?? message).toString();
        code = j['code']?.toString();
      } catch (_) {}
      throw ApiException(r.statusCode, message, code: code);
    }
    if (texte.isEmpty) return null;
    return jsonDecode(texte);
  }

  Future<http.Response> _envoyer(Future<http.Response> Function() requete) async {
    try {
      final r = await requete();
      Reseau.marquerEnLigne();
      return r;
    } on ApiException {
      rethrow;
    } catch (_) {
      Reseau.marquerHorsLigne();
      throw ApiException(0, 'Pas de connexion. Vérifiez votre réseau, puis réessayez.',
          code: 'HORS_LIGNE');
    }
  }

  /// Vérifie le serveur et met à jour l’état réseau global.
  Future<bool> verifierConnexion() async {
    try {
      final r = await _client.get(Uri.parse('$base/health'));
      final ok = r.statusCode == 200;
      if (ok) {
        Reseau.marquerEnLigne();
      } else {
        Reseau.marquerHorsLigne();
      }
      return ok;
    } catch (_) {
      Reseau.marquerHorsLigne();
      return false;
    }
  }

  /// Envoie une requête avec le client épinglé (téléchargement de paquets).
  Future<http.StreamedResponse> envoyer(http.BaseRequest requete) async {
    try {
      final r = await _client.send(requete);
      Reseau.marquerEnLigne();
      return r;
    } catch (_) {
      Reseau.marquerHorsLigne();
      throw ApiException(0, 'Pas de connexion. Vérifiez votre réseau, puis réessayez.',
          code: 'HORS_LIGNE');
    }
  }

  Future<dynamic> _requete(
    Future<http.Response> Function() envoi, {
    required String chemin,
  }) async {
    var r = await _envoyer(envoi);
    if (r.statusCode == 401 &&
        renouveler != null &&
        !chemin.startsWith('/auth/')) {
      if (await renouveler!()) {
        r = await _envoyer(envoi);
      }
    }
    return _lire(r);
  }

  Future<dynamic> get(String chemin) async => _requete(
        () => _client.get(Uri.parse('$base$chemin'), headers: _entetes()),
        chemin: chemin,
      );

  Future<dynamic> post(String chemin, [Map<String, dynamic>? corps]) async => _requete(
        () => _client.post(
          Uri.parse('$base$chemin'),
          headers: _entetes(json: corps != null),
          body: corps == null ? null : jsonEncode(corps),
        ),
        chemin: chemin,
      );

  Future<dynamic> patch(String chemin, Map<String, dynamic> corps) async => _requete(
        () => _client.patch(
          Uri.parse('$base$chemin'),
          headers: _entetes(json: true),
          body: jsonEncode(corps),
        ),
        chemin: chemin,
      );

  Future<dynamic> delete(String chemin) async => _requete(
        () => _client.delete(Uri.parse('$base$chemin'), headers: _entetes()),
        chemin: chemin,
      );

  Future<dynamic> put(String chemin, Map<String, dynamic> corps) async => _requete(
        () => _client.put(
          Uri.parse('$base$chemin'),
          headers: _entetes(json: true),
          body: jsonEncode(corps),
        ),
        chemin: chemin,
      );

  // ------------------------------------------------------------------ appels
  Future<Map<String, dynamic>> demanderCode(String telephone) async =>
      await post('/auth/otp/request', {'telephone': telephone}) as Map<String, dynamic>;

  Future<Map<String, dynamic>> verifierCode(
    String challengeId,
    String code, {
    String modele = 'Telephone Android',
    int niveauApi = 33,
    String abi = 'arm64-v8a',
  }) async =>
      await post('/auth/otp/verify', {
        'challengeId': challengeId,
        'code': code,
        'appareil': {
          'modele': modele,
          'niveauApi': niveauApi,
          'abi': abi,
          'langue': 'fr',
        },
      }) as Map<String, dynamic>;

  Future<Map<String, dynamic>> moi() async => await get('/me') as Map<String, dynamic>;
  Future<Map<String, dynamic>> profil() async => await get('/me/profile') as Map<String, dynamic>;

  Future<Map<String, dynamic>> modifierNom(String nom) async =>
      await patch('/me', {'nom': nom}) as Map<String, dynamic>;
  Future<Map<String, dynamic>> majProfil(Map<String, dynamic> corps) async =>
      await put('/me/profile', corps) as Map<String, dynamic>;

  Future<List<Map<String, dynamic>>> secteurs() async {
    final r = await get('/sectors') as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> accueil({String? rubrique}) async =>
      await get(rubrique == null ? '/home' : '/home?rubrique=$rubrique')
          as Map<String, dynamic>;

  /// Dernière version publiée d'un paquet (mise à jour de l'application).
  Future<Map<String, dynamic>> versionMobile(String paquet) async =>
      await get('/mobile/version?paquet=${Uri.encodeQueryComponent(paquet)}')
          as Map<String, dynamic>;

  Future<Map<String, dynamic>> rechercherPage(String q,
          {String? rubrique, String? cursor}) async {
    final params = [
      'q=${Uri.encodeQueryComponent(q)}',
      if (rubrique != null) 'rubrique=$rubrique',
      if (cursor != null) 'cursor=${Uri.encodeQueryComponent(cursor)}',
    ].join('&');
    return await get('/search?$params') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> rechercher(String q, {String? rubrique}) async {
    final r = await rechercherPage(q, rubrique: rubrique);
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> applications({String? rubrique, String? categorie}) async {
    final r = await get(
            '/apps?limit=40${rubrique != null ? '&rubrique=$rubrique' : ''}${categorie != null ? '&categorie=$categorie' : ''}')
        as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> fiche(String slug) async =>
      await get('/apps/$slug') as Map<String, dynamic>;

  Future<List<Map<String, dynamic>>> versions(String appId) async {
    final r = await get('/apps/$appId/versions') as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> avis(String appId) async =>
      await get('/apps/$appId/avis') as Map<String, dynamic>;

  Future<Map<String, dynamic>> poserAvis(String appId,
          {int? note, String? texte, String? parentId}) async =>
      await post('/apps/$appId/avis', {
        if (note != null) 'note': note,
        if (texte != null && texte.isNotEmpty) 'texte': texte,
        if (parentId != null) 'parentId': parentId,
      }) as Map<String, dynamic>;

  Future<Map<String, dynamic>> modifierAvis(String appId, String avisId,
          {int? note, String? texte}) async =>
      await patch('/apps/$appId/avis/$avisId', {
        if (note != null) 'note': note,
        if (texte != null) 'texte': texte,
      }) as Map<String, dynamic>;

  Future<void> supprimerAvis(String appId, String avisId) async {
    await delete('/apps/$appId/avis/$avisId');
  }

  Future<List<Map<String, dynamic>>> favoris() async {
    final r = await get('/me/favorites') as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<void> poserFavori(String applicationId, bool favori) async {
    await put('/me/favorites', {'applicationId': applicationId, 'favori': favori});
  }

  Future<List<Map<String, dynamic>>> notifications() async {
    final r = await get('/me/notifications') as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> telechargements() async {
    final r = await get('/me/downloads') as Map<String, dynamic>;
    return (r['data'] as List).cast<Map<String, dynamic>>();
  }

  Future<String> declarerAppareil() async {
    final r = await post('/auth/device', {
      'appareil': {
        'modele': 'Motema Flutter',
        'niveauApi': 33,
        'abi': 'arm64-v8a',
        'langue': 'fr',
      },
    }) as Map<String, dynamic>;
    return r['appareilId'] as String;
  }

  Future<void> enregistrerTelechargement(
      String versionId, String appareilId, int octets) async {
    await post('/downloads', {
      'versionId': versionId,
      'appareilId': appareilId,
      'octets': octets,
    });
  }

  Future<Map<String, dynamic>> billet(String appId, String versionId) async =>
      await get('/apps/$appId/versions/$versionId/artifact?abi=arm64-v8a')
          as Map<String, dynamic>;
}
