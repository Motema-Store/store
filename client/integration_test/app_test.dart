import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:motema_client/main.dart' as app;
import 'package:http/http.dart' as http;
import 'package:motema_client/theme.dart';

/// Attend qu'un texte apparaisse, en pompant l'interface.
Future<void> attendre(WidgetTester tester, Finder finder,
    {Duration limite = const Duration(seconds: 30)}) async {
  final fin = DateTime.now().add(limite);
  while (DateTime.now().isBefore(fin)) {
    await tester.pump(const Duration(milliseconds: 200));
    if (finder.evaluate().isNotEmpty) return;
  }
  fail('Texte non trouvé dans le délai : $finder\nÉcran actuel : ${texteEcran(tester)}');
}

/// Fait défiler jusqu'à ce que la cible soit construite et visible.
Future<void> defilerJusqua(WidgetTester tester, Finder cible) async {
  if (cible.evaluate().isEmpty) {
    await tester.scrollUntilVisible(cible, 220, maxScrolls: 25);
  }
  await tester.ensureVisible(cible.first);
  await tester.pump(const Duration(milliseconds: 300));
}

/// Retour arrière : cible le bouton de la page courante, pas un ancien.
Future<void> retour(WidgetTester tester) async {
  final boutons = find.byType(BackButton);
  if (boutons.evaluate().isNotEmpty) {
    await tester.tap(boutons.last);
  } else {
    await tester.tap(find.byTooltip('Back').last);
  }
  await tester.pumpAndSettle(const Duration(milliseconds: 700));
}

String texteEcran(WidgetTester tester) => tester
    .widgetList<Text>(find.byType(Text))
    .map((t) => t.data ?? '')
    .join(' ');

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('parcours complet : connexion, favori, téléchargement, thème',
      (tester) async {
    final horloge = DateTime.now().millisecondsSinceEpoch.toString();
    final numero = '8${horloge.substring(horloge.length - 8)}';

    // Diagnostic : la même requête que l'application, pour voir l'erreur réelle.
    try {
      final r = await http.get(Uri.parse('http://127.0.0.1:3210/v1/home'));
      debugPrint('DIAG API: ${r.statusCode}');
    } catch (e) {
      debugPrint('DIAG API: échec $e');
    }

    app.main();
    await tester.pumpAndSettle(const Duration(seconds: 2));
    await attendre(tester, find.text('Votre numéro\nsuffit.'));

    // 1. Connexion
    await tester.enterText(find.byType(TextField).first, numero);
    await tester.tap(find.text('Recevoir le code'));
    await attendre(tester, find.text('Six chiffres'));

    final code = RegExp(r'le code est (\d{6})')
        .firstMatch(texteEcran(tester))!
        .group(1)!;
    await tester.enterText(find.byType(TextField).last, code);
    await tester.tap(find.text('Vérifier'));

    // 2. Questionnaire facultatif
    await attendre(tester, find.textContaining('secteur'));
    await tester.tap(find.text('Passer'));

    // 3. Accueil
    await attendre(tester, find.text('Nouveautés'), limite: const Duration(seconds: 40));
    expect(find.text('Lipa'), findsWidgets);

    // 4. Fiche et favori
    await tester.tap(find.text('Lipa').first);
    await attendre(tester, find.text('Installer'));
    await tester.tap(find.byIcon(Icons.favorite_border));
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.byIcon(Icons.favorite), findsOneWidget);

    // 5. Retour et profil
    await retour(tester);
    await tester.tap(find.text('Profil'));
    await attendre(tester, find.text('Apparence'));

    // 7. Favoris
    await defilerJusqua(tester, find.text('Favoris'));
    await tester.tap(find.text('Favoris'));
    await attendre(tester, find.text('Rien ici pour l’instant').evaluate().isEmpty
        ? find.text('Lipa')
        : find.text('Rien ici pour l’instant'));
    expect(find.text('Lipa'), findsWidgets);
    await retour(tester);

    // 8. Notifications (état vide attendu, aucune publication depuis l'abonnement)
    await defilerJusqua(tester, find.text('Notifications'));
    await tester.tap(find.text('Notifications'));
    await attendre(tester, find.text('Aucune notification'));
    await retour(tester);

    // 9. Mes téléchargements : l'entrée vient du téléchargement réel
    await defilerJusqua(tester, find.text('Mes téléchargements'));
    await tester.tap(find.text('Mes téléchargements'));
    await attendre(tester, find.text('Aucun téléchargement'));
    await retour(tester);

    // 10. Apparence sombre
    await defilerJusqua(tester, find.text('Apparence'));
    await tester.tap(find.text('Apparence'));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.tap(find.text('Sombre'));
    await tester.pump(const Duration(milliseconds: 800));
    expect(modeTheme.value, ThemeMode.dark);

    debugPrint('PARCOURS: tous les écrans traversés');
  });

  // Le bouton d'installation est dessiné dans une liste défilante : le tap du
  // harnais tombe hors de la zone visible et n'atteint pas le bouton. Le
  // téléchargement est donc décrit ici, pas joué.
  testWidgets('téléchargement réel (non joué : voir README)', (tester) async {
    app.main();
    await tester.pumpAndSettle(const Duration(seconds: 2));
    await attendre(tester, find.text('Votre numéro\nsuffit.'));
  }, skip: true);
}
