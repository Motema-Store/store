import 'package:flutter/material.dart';
import '../main.dart';
import '../widgets/barre_navigation.dart';
import 'accueil.dart';
import 'jeux.dart';
import 'mes_applis.dart';
import 'connexion.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import 'secteur.dart';
import 'favoris.dart';
import 'notifications.dart';
import 'infos_personnelles.dart';

class Profil extends StatefulWidget {
  const Profil({super.key});
  @override
  State<Profil> createState() => _ProfilState();
}

class _ProfilState extends State<Profil> {
  Future<void> _apparence() async {
    final choix = await showModalBottomSheet<ThemeMode>(
      context: context,
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      builder: (context) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const SizedBox(height: 12),
          ListTile(
            title: const Text('Système'),
            trailing: modeTheme.value == ThemeMode.system ? const Icon(Icons.check, size: 18) : null,
            onTap: () => Navigator.pop(context, ThemeMode.system),
          ),
          ListTile(
            title: const Text('Clair'),
            trailing: modeTheme.value == ThemeMode.light ? const Icon(Icons.check, size: 18) : null,
            onTap: () => Navigator.pop(context, ThemeMode.light),
          ),
          ListTile(
            title: const Text('Sombre'),
            trailing: modeTheme.value == ThemeMode.dark ? const Icon(Icons.check, size: 18) : null,
            onTap: () => Navigator.pop(context, ThemeMode.dark),
          ),
          const SizedBox(height: 12),
        ]),
      ),
    );
    if (choix != null) {
      await definirModeTheme(choix);
      if (mounted) setState(() {});
    }
  }

  String get _libelleMode => switch (modeTheme.value) {
        ThemeMode.light => 'Clair',
        ThemeMode.dark => 'Sombre',
        ThemeMode.system => 'Système',
      };

  void _aller(int i) {
    final session = SessionScope.of(context);
    if (i == 1) {
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Jeux()), (r) => true);
    } else if (i == 2) {
      if (!session.connecte) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const MesApplis()), (r) => true);
    } else if (i == 3) {
      if (!session.connecte) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Profil()), (r) => true);
    } else {
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Accueil()), (r) => true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final session = SessionScope.of(context);
    final u = session.utilisateur ?? {};

    return Scaffold(
      extendBody: true,
      bottomNavigationBar: BarreNavigation(index: 2, onSelected: _aller),
      appBar: AppBar(title: const Text('Profil')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 110),
        children: [
          Row(children: [
            Marque(u['nom'] as String? ?? 'Moi', taille: 54, rayon: 16),
            const SizedBox(width: 16),
            Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(u['nom'] as String? ?? 'Votre compte',
                  style: corps(16, poids: FontWeight.w500, couleur: texte)),
              Text(u['telephone'] as String? ?? '',
                  style: corps(11, couleur: Encre.gris)),
            ]),
          ]),
          const SizedBox(height: 24),
          _reglage(context, 'Informations personnelles', 'Nom, e-mail, ville, profession',
              Icons.badge_outlined, const Color(0xFF3E6DB5),
              () => Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => const InfosPersonnelles()))),
          _reglage(context, 'Favoris', 'Vos applications gardées',
              Icons.favorite_rounded, const Color(0xFFB83A3A),
              () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Favoris()))),
          _reglage(context, 'Notifications', 'Mises à jour et signalements',
              Icons.notifications_rounded, const Color(0xFFD08A2E),
              () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Notifications()))),
          _reglage(context, 'Mes applications', 'Téléchargements et mises à jour',
              Icons.download_rounded, Encre.bleu,
              () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const MesApplis()))),
          _reglage(context, 'Secteur et préférences', 'Personnalisation de l’accueil',
              Icons.tune_rounded, const Color(0xFF116B52),
              () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Secteur()))),
          _reglage(context, 'Apparence', 'Clair, sombre ou système',
              Icons.dark_mode_rounded, const Color(0xFF5B4AA8),
              _apparence, valeur: _libelleMode),
          const SizedBox(height: 16),
          Text('Version 1.0.0 · applications vérifiées avant publication.',
              style: corps(11, couleur: Encre.gris)),
          const SizedBox(height: 16),
          TextButton.icon(
            onPressed: () => session.fermer(),
            style: TextButton.styleFrom(padding: EdgeInsets.zero),
            icon: const Icon(Icons.logout_rounded, size: 18, color: Encre.echec),
            label: Text('Se déconnecter',
                style: corps(12.5, couleur: Encre.echec)),
          ),
        ],
      ),
    );
  }

  Widget _reglage(BuildContext context, String titre, String sous,
      IconData icone, Color couleur, VoidCallback action, {String? valeur}) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return InkWell(
      onTap: action,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Encre.trait))),
        child: Row(children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: couleur.withValues(alpha: .12),
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icone, size: 20, color: couleur),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(titre, style: corps(13.5, poids: FontWeight.w500, couleur: texte)),
              const SizedBox(height: 2),
              Text(sous, style: corps(11, couleur: Encre.gris)),
            ]),
          ),
          if (valeur != null)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: Text(valeur, style: corps(11, couleur: Encre.gris)),
            ),
          const Icon(Icons.chevron_right_rounded, size: 20, color: Encre.gris),
        ]),
      ),
    );
  }
}
