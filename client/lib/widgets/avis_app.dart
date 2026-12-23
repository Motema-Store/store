import 'package:flutter/material.dart';

import '../api.dart';
import '../theme.dart';
import '../widgets/coeur_chargement.dart';
import '../reseau.dart';

const _rougeCoeur = Color(0xFFB83A3A);

class CoeursNote extends StatelessWidget {
  const CoeursNote({
    super.key,
    required this.note,
    this.nombre = 0,
    this.taille = 14,
    this.montrerNombre = true,
  });

  final double note;
  final int nombre;
  final double taille;
  final bool montrerNombre;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final pleins = note.floor().clamp(0, 5);
    return Row(mainAxisSize: MainAxisSize.min, children: [
      for (var i = 0; i < 5; i++)
        Icon(i < pleins ? Icons.favorite : Icons.favorite_border,
            size: taille,
            color: i < pleins ? _rougeCoeur : (sombre ? Encre.grisSombre : Encre.traitFort)),
      if (montrerNombre) ...[
        const SizedBox(width: 6),
        Text(note.toStringAsFixed(1).replaceAll('.', ','),
            style: corps(11, poids: FontWeight.w600,
                couleur: sombre ? Encre.texteSombre : Encre.nuit)),
        if (nombre > 0) ...[
          const SizedBox(width: 4),
          Text('($nombre)', style: corps(11, couleur: Encre.gris)),
        ],
      ],
    ]);
  }
}

class _CoeursChoix extends StatelessWidget {
  const _CoeursChoix({required this.note, required this.onChange});

  final int note;
  final ValueChanged<int> onChange;

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      for (var i = 1; i <= 5; i++)
        IconButton(
          tooltip: '$i cœur${i > 1 ? 's' : ''}',
          onPressed: () => onChange(i),
          padding: const EdgeInsets.only(right: 2),
          constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
          icon: Icon(i <= note ? Icons.favorite : Icons.favorite_border,
              size: 28, color: i <= note ? _rougeCoeur : Encre.traitFort),
        ),
      const SizedBox(width: 8),
      Text(note == 0 ? 'Touchez les cœurs' : '$note / 5',
          style: corps(11, couleur: Encre.gris)),
    ]);
  }
}

class AvisApp extends StatefulWidget {
  const AvisApp({
    super.key,
    required this.api,
    required this.appId,
    required this.connecte,
    required this.onConnexion,
    this.utilisateurId,
  });

  final Api api;
  final String appId;
  final bool connecte;
  final VoidCallback onConnexion;
  final String? utilisateurId;

  @override
  State<AvisApp> createState() => _AvisAppState();
}

class _AvisAppState extends State<AvisApp> {
  final _texte = TextEditingController();
  final _reponse = TextEditingController();
  final _editionTexte = TextEditingController();
  Map<String, dynamic>? _data;
  bool _charge = true;
  bool _envoi = false;
  bool _tout = false;
  String? _erreur;
  String? _repondreA;
  String _repondreNom = '';
  int _note = 0;
  Map<String, dynamic>? _edition;
  int _editionNote = 0;

  @override
  void initState() {
    super.initState();
    _charger();
  }

  @override
  void dispose() {
    _texte.dispose();
    _reponse.dispose();
    _editionTexte.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    try {
      final d = await widget.api.avis(widget.appId);
      if (mounted) setState(() { _data = d; _charge = false; });
    } catch (_) {
      if (mounted) setState(() { _charge = false; _erreur = 'Avis indisponibles.'; });
    }
  }

  Future<void> _publier({String? parentId}) async {
    if (_envoi) return;
    setState(() { _envoi = true; _erreur = null; });
    try {
      if (parentId == null) {
        await widget.api.poserAvis(widget.appId, note: _note, texte: _texte.text.trim());
        _note = 0;
        _texte.clear();
      } else {
        await widget.api.poserAvis(widget.appId,
            texte: _reponse.text.trim(), parentId: parentId);
        _reponse.clear();
        _repondreA = null;
      }
      await _charger();
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Envoi impossible. Réessayez.');
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  void _ouvrirEdition(Map<String, dynamic> noeud) {
    setState(() {
      _edition = noeud;
      _editionNote = ((noeud['note'] as num?) ?? 0).toInt();
      _editionTexte.text = noeud['texte'] as String? ?? '';
      _repondreA = null;
    });
  }

  Future<void> _enregistrerEdition() async {
    final n = _edition;
    if (n == null || _envoi) return;
    setState(() { _envoi = true; _erreur = null; });
    try {
      await widget.api.modifierAvis(widget.appId, n['id'] as String,
          note: n['parentId'] == null && _editionNote > 0 ? _editionNote : null,
          texte: _editionTexte.text.trim());
      _edition = null;
      await _charger();
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Modification impossible.');
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  Future<void> _supprimer(Map<String, dynamic> n) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Supprimer cet avis ?'),
        content: const Text('Les réponses attachées seront aussi supprimées.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Annuler')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Supprimer')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await widget.api.supprimerAvis(widget.appId, n['id'] as String);
      await _charger();
    } on ApiException catch (e) {
      if (mounted) setState(() => _erreur = e.message);
    }
  }

  String _quand(dynamic iso) {
    final d = DateTime.tryParse('$iso');
    if (d == null) return '';
    final diff = DateTime.now().difference(d);
    if (diff.inMinutes < 1) return 'à l’instant';
    if (diff.inMinutes < 60) return 'il y a ${diff.inMinutes} min';
    if (diff.inHours < 24) return 'il y a ${diff.inHours} h';
    return '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final nombre = (_data?['nombre'] as num?)?.toInt() ?? 0;
    final note = (_data?['note'] as num?)?.toDouble() ?? 0;
    final avis = (_data?['avis'] as List?) ?? const [];
    if (!Reseau.enLigne.value) {
      return Container(
        padding: const EdgeInsets.only(top: 24),
        decoration: BoxDecoration(border: Border(top: BorderSide(color: Encre.trait))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Avis et commentaires', style: titre(20, couleur: texte)),
          const SizedBox(height: 8),
          Row(children: [
            const Icon(Icons.cloud_off_rounded, size: 18),
            const SizedBox(width: 8),
            Expanded(
              child: Text('Les avis sont disponibles en ligne. Reconnectez-vous pour les lire et publier.',
                  style: corps(12, couleur: Encre.gris)),
            ),
          ]),
        ]),
      );
    }

    return Container(
      padding: const EdgeInsets.only(top: 24),
      decoration: BoxDecoration(border: Border(top: BorderSide(color: Encre.trait))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Text('Avis et commentaires', style: titre(20, couleur: texte)),
          const Spacer(),
          Text('$nombre avis', style: corps(11, couleur: Encre.gris)),
        ]),
        const SizedBox(height: 8),
        CoeursNote(note: note, nombre: nombre, taille: 16),
        const SizedBox(height: 18),
        if (widget.connecte)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Colors.white,
              border: Border.all(color: Encre.trait),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Laisser un avis', style: corps(13, poids: FontWeight.w600, couleur: texte)),
              const SizedBox(height: 4),
              _CoeursChoix(note: _note, onChange: (n) => setState(() => _note = n)),
              const SizedBox(height: 4),
              TextField(
                controller: _texte,
                minLines: 2,
                maxLines: 4,
                maxLength: 2000,
                style: corps(13, couleur: texte),
                decoration: const InputDecoration(
                  hintText: 'Qu’avez-vous pensé de l’application ? (facultatif)',
                  counterText: '',
                ),
              ),
              const SizedBox(height: 10),
              Align(
                alignment: Alignment.centerRight,
                child: FilledButton.icon(
                  onPressed: _note == 0 || _envoi ? null : () => _publier(),
                  style: FilledButton.styleFrom(
                    backgroundColor: texte,
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                    elevation: 1,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  icon: const Icon(Icons.send_rounded, size: 16),
                  label: Text(_envoi ? 'Publication…' : 'Publier mon avis',
                      style: corps(12, poids: FontWeight.w500,
                          couleur: sombre ? Encre.nuit : Colors.white)),
                ),
              ),
            ]),
          )
        else
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Encre.fond,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(children: [
              Expanded(
                child: Text('Connectez-vous pour noter et commenter.',
                    style: corps(12, couleur: Encre.gris)),
              ),
              TextButton(onPressed: widget.onConnexion, child: const Text('Se connecter')),
            ]),
          ),
        if (_erreur != null) ...[
          const SizedBox(height: 8),
          Text(_erreur!, style: corps(12, couleur: Encre.echec)),
        ],
        if (_edition != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Encre.fond,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Modifier mon avis',
                  style: corps(12, poids: FontWeight.w600, couleur: texte)),
              if (_edition!['parentId'] == null) ...[
                const SizedBox(height: 4),
                _CoeursChoix(note: _editionNote,
                    onChange: (n) => setState(() => _editionNote = n)),
              ],
              const SizedBox(height: 6),
              TextField(
                controller: _editionTexte,
                minLines: 2,
                maxLines: 4,
                style: corps(13, couleur: texte),
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(hintText: 'Votre avis…'),
              ),
              const SizedBox(height: 8),
              Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                TextButton(
                  onPressed: () => setState(() => _edition = null),
                  child: const Text('Annuler'),
                ),
                const SizedBox(width: 8),
                FilledButton.icon(
                  onPressed: _envoi ? null : _enregistrerEdition,
                  style: FilledButton.styleFrom(backgroundColor: texte),
                  icon: const Icon(Icons.check_rounded, size: 16),
                  label: Text(_envoi ? 'Enregistrement…' : 'Enregistrer',
                      style: corps(12, poids: FontWeight.w500,
                          couleur: sombre ? Encre.nuit : Colors.white)),
                ),
              ]),
            ]),
          ),
        ],
        if (_repondreA != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Encre.fond,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Répondre à $_repondreNom',
                  style: corps(12, poids: FontWeight.w600, couleur: texte)),
              const SizedBox(height: 6),
              TextField(
                controller: _reponse,
                minLines: 2,
                maxLines: 4,
                style: corps(13, couleur: texte),
                autofocus: true,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(hintText: 'Votre réponse…'),
              ),
              const SizedBox(height: 8),
              Row(mainAxisAlignment: MainAxisAlignment.end, children: [
                TextButton(
                  onPressed: () => setState(() { _repondreA = null; _reponse.clear(); }),
                  child: const Text('Annuler'),
                ),
                const SizedBox(width: 8),
                FilledButton.icon(
                  onPressed: _envoi || _reponse.text.trim().isEmpty
                      ? null
                      : () => _publier(parentId: _repondreA),
                  style: FilledButton.styleFrom(backgroundColor: texte),
                  icon: const Icon(Icons.reply_rounded, size: 16),
                  label: Text(_envoi ? 'Envoi…' : 'Répondre',
                      style: corps(12, poids: FontWeight.w500,
                          couleur: sombre ? Encre.nuit : Colors.white)),
                ),
              ]),
            ]),
          ),
        ],
        const SizedBox(height: 16),
        if (_charge)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 20),
            child: CoeurChargement(),
          )
        else if (avis.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 18),
            child: Text('Aucun avis pour l’instant. Soyez le premier.',
                style: corps(12, couleur: Encre.gris)),
          )
        else ...[
          for (final fil in (_tout ? avis : avis.take(3))) _FilAvis(
            noeud: fil as Map<String, dynamic>,
            niveau: 0,
            quand: _quand,
            connecte: widget.connecte,
            onConnexion: widget.onConnexion,
            onRepondre: (id, nom) => setState(() {
              _repondreA = id; _repondreNom = nom; _reponse.clear(); _edition = null;
            }),
            monId: widget.utilisateurId,
            onModifier: _ouvrirEdition,
            onSupprimer: _supprimer,
          ),
          if (avis.length > 3)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: () => setState(() => _tout = !_tout),
                icon: Icon(_tout ? Icons.expand_less : Icons.expand_more, size: 18),
                label: Text(_tout ? 'Voir moins' : 'Voir plus (${avis.length - 3})',
                    style: corps(12, poids: FontWeight.w500)),
              ),
            ),
        ],
      ]),
    );
  }
}

class _FilAvis extends StatelessWidget {
  const _FilAvis({
    required this.noeud,
    required this.niveau,
    required this.quand,
    required this.connecte,
    required this.onConnexion,
    required this.onRepondre,
    required this.monId,
    required this.onModifier,
    required this.onSupprimer,
  });

  final Map<String, dynamic> noeud;
  final int niveau;
  final String Function(dynamic) quand;
  final bool connecte;
  final VoidCallback onConnexion;
  final void Function(String id, String nom) onRepondre;
  final String? monId;
  final void Function(Map<String, dynamic> noeud) onModifier;
  final Future<void> Function(Map<String, dynamic> noeud) onSupprimer;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final auteur = noeud['auteur'] as String? ?? 'Utilisateur';
    final initiale = auteur.characters.first.toUpperCase();
    final reponses = (noeud['reponses'] as List?) ?? const [];
    final note = (noeud['note'] as num?)?.toDouble();
    final estMoi = connecte && monId != null && noeud['utilisateurId'] == monId;

    return Padding(
      padding: EdgeInsets.only(left: niveau == 0 ? 0 : 16, bottom: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: niveau == 0
                ? (sombre ? Encre.papierSombre : Colors.white)
                : Colors.transparent,
            border: Border.all(color: Encre.trait),
            borderRadius: BorderRadius.circular(10),
            boxShadow: niveau == 0 && !sombre ? Encre.ombreDouce : null,
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              CircleAvatar(
                radius: 14,
                backgroundColor: niveau == 0 ? Encre.nuit : Encre.trait,
                child: Text(initiale,
                    style: corps(11, poids: FontWeight.w600,
                        couleur: niveau == 0 ? Colors.white : Encre.nuit)),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(auteur,
                    style: corps(12, poids: FontWeight.w600, couleur: texte),
                    overflow: TextOverflow.ellipsis),
              ),
              Text(quand(noeud['creeLe']), style: corps(10.5, couleur: Encre.gris)),
            ]),
            if (note != null) ...[
              const SizedBox(height: 8),
              CoeursNote(note: note, taille: 12, montrerNombre: false),
            ],
            if ((noeud['texte'] as String?)?.isNotEmpty == true) ...[
              const SizedBox(height: 8),
              Text(noeud['texte'] as String,
                  style: corps(13, couleur: sombre ? Encre.encre2Sombre : Encre.encre2, h: 1.5)),
            ],
            const SizedBox(height: 4),
            Row(children: [
              TextButton(
                onPressed: connecte
                    ? () => onRepondre(noeud['id'] as String, auteur)
                    : onConnexion,
                style: TextButton.styleFrom(
                  padding: EdgeInsets.zero,
                  minimumSize: const Size(0, 28),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text('Répondre', style: corps(11, poids: FontWeight.w500)),
              ),
              if (estMoi) ...[
                const SizedBox(width: 14),
                TextButton(
                  onPressed: () => onModifier(noeud),
                  style: TextButton.styleFrom(
                    padding: EdgeInsets.zero,
                    minimumSize: const Size(0, 28),
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  child: Text('Modifier', style: corps(11, couleur: Encre.gris)),
                ),
                const SizedBox(width: 14),
                TextButton(
                  onPressed: () => onSupprimer(noeud),
                  style: TextButton.styleFrom(
                    padding: EdgeInsets.zero,
                    minimumSize: const Size(0, 28),
                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                  ),
                  child: Text('Supprimer', style: corps(11, couleur: Encre.echec)),
                ),
              ],
            ]),
          ]),
        ),
        for (final r in reponses)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: _FilAvis(
              noeud: r as Map<String, dynamic>,
              niveau: niveau + 1,
              quand: quand,
              connecte: connecte,
              onConnexion: onConnexion,
              onRepondre: onRepondre,
              monId: monId,
              onModifier: onModifier,
              onSupprimer: onSupprimer,
            ),
          ),
      ]),
    );
  }
}
