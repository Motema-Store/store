import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:motema_client/screens/connexion.dart';

void main() {
  testWidgets('la connexion affiche le numéro et refuse un champ vide', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Connexion()));

    expect(find.text('Votre numéro\nsuffit.'), findsOneWidget);
    expect(find.text('Recevoir le code'), findsOneWidget);

    await tester.tap(find.text('Recevoir le code'));
    await tester.pump();

    expect(find.textContaining('Entrez un numéro complet'), findsOneWidget);
  });
}
