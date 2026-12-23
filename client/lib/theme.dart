import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Charte Motema Store : bleu nuit, bleu électrique et azur du logo.
abstract class Encre {
  static const nuit = Color(0xFF07256B);
  static const bleu = Color(0xFF016BC1);
  static const azur = Color(0xFF00A5FF);
  static const encre2 = Color(0xFF2E446F);
  static const gris = Color(0xFF5E6F8C);
  static const trait = Color(0xFFE8F0FA);
  static const ombreDouce = <BoxShadow>[
    BoxShadow(color: Color(0x0C07256B), blurRadius: 18, offset: Offset(0, 6)),
    BoxShadow(color: Color(0x0807256B), blurRadius: 3, offset: Offset(0, 1)),
  ];
  // 3,4:1 sur blanc : une bordure de champ doit rester visible (WCAG 1.4.11).
  static const traitFort = Color(0xFF7A89A6);
  static const fond = Color(0xFFF4F8FE);
  static const papier = Color(0xFFFFFFFF);
  static const ok = Color(0xFF116B52);
  static const attente = Color(0xFF7D540F);
  static const echec = Color(0xFF9E3023);

  static const nuitSombre = Color(0xFF04122C);
  static const papierSombre = Color(0xFF081B3E);
  static const traitSombre = Color(0xFF17305A);
  static const grisSombre = Color(0xFF9AAAC4);
  static const texteSombre = Color(0xFFF4F8FF);
  static const encre2Sombre = Color(0xFFC6D4EA);
}

ThemeData themeClair() => _base(
      fond: Encre.fond,
      papier: Encre.papier,
      texte: Encre.nuit,
      texte2: Encre.encre2,
      gris: Encre.gris,
      trait: Encre.trait,
      traitFort: Encre.traitFort,
    );

ThemeData themeSombre() => _base(
      fond: Encre.nuitSombre,
      papier: Encre.papierSombre,
      texte: Encre.texteSombre,
      texte2: Encre.encre2Sombre,
      gris: Encre.grisSombre,
      trait: Encre.traitSombre,
      traitFort: const Color(0xFF5B6A82),
    );

ThemeData _base({
  required Color fond,
  required Color papier,
  required Color texte,
  required Color texte2,
  required Color gris,
  required Color trait,
  required Color traitFort,
}) {
  final base = ThemeData(
    useMaterial3: true,
    brightness: texte == Encre.nuit ? Brightness.light : Brightness.dark,
    scaffoldBackgroundColor: fond,
    colorScheme: ColorScheme.fromSeed(
      seedColor: Encre.nuit,
      brightness: texte == Encre.nuit ? Brightness.light : Brightness.dark,
      surface: papier,
    ).copyWith(
      primary: texte == Encre.nuit ? Encre.bleu : Encre.azur,
      secondary: Encre.azur,
    ),
    fontFamily: 'Archivo',
  );

  return base.copyWith(
    textTheme: base.textTheme.apply(
      bodyColor: texte2,
      displayColor: texte,
      fontFamily: 'Archivo',
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: fond,
      elevation: 0,
      scrolledUnderElevation: 0,
      foregroundColor: texte,
      titleTextStyle: TextStyle(
        fontFamily: 'Archivo', fontSize: 15, fontWeight: FontWeight.w500, color: texte,
      ),
    ),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {
      TargetPlatform.android: TransitionDouce(),
      TargetPlatform.iOS: TransitionDouce(),
      TargetPlatform.linux: TransitionDouce(),
      TargetPlatform.macOS: TransitionDouce(),
      TargetPlatform.windows: TransitionDouce(),
      TargetPlatform.fuchsia: TransitionDouce(),
    }),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: texte,
      elevation: 6,
      insetPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      contentTextStyle: TextStyle(
        fontFamily: 'Archivo', fontSize: 12.5, color: papier, height: 1.3,
      ),
      actionTextColor: Encre.azur,
    ),
    dividerColor: trait,
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: fond,
      isDense: false,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: traitFort),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: traitFort),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: texte, width: 1.6),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: Encre.echec),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: BorderSide(color: Encre.echec, width: 1.6),
      ),
      hintStyle: TextStyle(color: gris),
      labelStyle: TextStyle(color: gris),
      floatingLabelStyle: TextStyle(color: texte),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: texte),
    ),
  );
}

// Une seule échelle : 11 / 12 / 14 / 16 / 20 / 26 / 32.
// Les écrans continuent d'appeler titre(26) ou corps(13.5) ; la valeur est
// ramenée au palier le plus proche, ce qui empêche les demi-pixels de revenir.
const List<double> _echelle = [11, 12, 14, 16, 20, 26, 32];

double _palier(double taille) {
  var meilleur = _echelle.first;
  for (final v in _echelle) {
    if ((v - taille).abs() < (meilleur - taille).abs()) meilleur = v;
  }
  return meilleur;
}

TextStyle titre(double taille, {FontWeight poids = FontWeight.w400, Color? couleur}) {
  final t = _palier(taille);
  return TextStyle(
    fontFamily: 'Fraunces',
    fontSize: t,
    fontWeight: poids,
    height: t >= 26 ? 1.08 : 1.2,
    letterSpacing: t >= 26 ? -0.4 : 0,
    color: couleur,
  );
}

TextStyle corps(double taille, {Color? couleur, FontWeight poids = FontWeight.w400, double h = 1.5}) =>
    TextStyle(fontFamily: 'Archivo', fontSize: _palier(taille), height: h, color: couleur, fontWeight: poids);

const etichete = TextStyle(
  fontFamily: 'Archivo', fontSize: 11, letterSpacing: 1.2,
  fontWeight: FontWeight.w500,
);


/// Mode d'apparence choisi par l'utilisateur : système, clair ou sombre.
final modeTheme = ValueNotifier<ThemeMode>(ThemeMode.system);

Future<void> chargerModeTheme() async {
  final prefs = await SharedPreferences.getInstance();
  switch (prefs.getString('motema.theme')) {
    case 'clair':
      modeTheme.value = ThemeMode.light;
      break;
    case 'sombre':
      modeTheme.value = ThemeMode.dark;
      break;
    default:
      modeTheme.value = ThemeMode.system;
  }
}

Future<void> definirModeTheme(ThemeMode mode) async {
  modeTheme.value = mode;
  final prefs = await SharedPreferences.getInstance();
  await prefs.setString(
    'motema.theme',
    mode == ThemeMode.light ? 'clair' : (mode == ThemeMode.dark ? 'sombre' : 'systeme'),
  );
}


/// Affiche une taille lisible : Ko en dessous d'un mégaoctet, Mo ensuite.
String poids(num? octets) {
  final o = (octets ?? 0).toDouble();
  if (o < 1024 * 1024) return '${(o / 1024).ceil()} Ko';
  return '${(o / (1024 * 1024)).toStringAsFixed(1).replaceAll('.0', '')} Mo';
}


/// Durées et courbes communes. Une intention, une durée.
abstract class Mouvement {
  static const instant = Duration(milliseconds: 80);
  static const rapide = Duration(milliseconds: 140);
  static const standard = Duration(milliseconds: 220);
  static const lent = Duration(milliseconds: 320);
  static const celebration = Duration(milliseconds: 420);
  static const emphasized = Cubic(0.2, 0, 0, 1);
}

/// Transition douce : fondu et léger glissement de 12 px.
class TransitionDouce extends PageTransitionsBuilder {
  const TransitionDouce();
  @override
  Widget buildTransitions<T>(PageRoute<T> route, BuildContext context,
      Animation<double> animation, Animation<double> secondaryAnimation, Widget child) {
    if (MediaQuery.of(context).disableAnimations) return child;
    final courbe = CurvedAnimation(parent: animation, curve: Curves.easeOutCubic);
    return FadeTransition(
      opacity: courbe,
      child: SlideTransition(
        position: Tween(begin: const Offset(0, .015), end: Offset.zero).animate(courbe),
        child: child,
      ),
    );
  }
}
