import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'api.dart';
import 'session.dart';
import 'theme.dart';
import 'screens/accueil.dart';
import 'widgets/coeur_chargement.dart';

final _chronoDemarrage = Stopwatch()..start();

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Sur le web, l'arbre d'accessibilité rend l'application pilotable par un
  // navigateur automatisé. Désactivé par défaut : les tests d'intégration
  // exigent que tout handle d'accessibilité soit libéré.
  const semanticsWeb = bool.fromEnvironment('SEMANTIQUE_WEB');
  if (kIsWeb && semanticsWeb) SemanticsBinding.instance.ensureSemantics();
  chargerModeTheme();
  final api = Api();
  final session = Session(api);
  runApp(Motema(session: session));
  WidgetsBinding.instance.addPostFrameCallback((_) {
    debugPrint('motema.perf demarrage_ms=${_chronoDemarrage.elapsedMilliseconds}');
  });
}

class Motema extends StatefulWidget {
  const Motema({super.key, required this.session});
  final Session session;

  @override
  State<Motema> createState() => _MotemaState();
}

class _MotemaState extends State<Motema> {
  bool _introTerminee = false;

  @override
  void initState() {
    super.initState();
    widget.session.restaurer();
    // Laisse le temps au M + cœur pendulaire d’être vu avant l’accueil.
    Future<void>.delayed(const Duration(milliseconds: 1200), () {
      if (mounted) setState(() => _introTerminee = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    return SessionScope(
      session: widget.session,
      child: ValueListenableBuilder<ThemeMode>(
        valueListenable: modeTheme,
        builder: (context, mode, _) => MaterialApp(
        title: 'Motema Store',
        debugShowCheckedModeBanner: false,
        theme: themeClair(),
        darkTheme: themeSombre(),
        themeMode: mode,
        home: AnimatedBuilder(
          animation: widget.session,
          builder: (context, _) {
            if (!widget.session.pret || !_introTerminee) {
              return const Scaffold(body: CoeurChargement(message: 'Ouverture du store…'));
            }
            return const Accueil();
          },
        ),
        ),
      ),
    );
  }
}

/// Accès à la session depuis n'importe quel écran, sans dépendance externe.
class SessionScope extends InheritedNotifier<Session> {
  const SessionScope({super.key, required Session session, required super.child})
      : super(notifier: session);

  static Session of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<SessionScope>()!.notifier!;
}
