import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('home')
  accueil(@Query('secteur') secteur?: string, @Query('rubrique') rubrique?: string) {
    return this.catalog.accueil(secteur, rubrique === 'JEU' ? 'JEU' : 'APPLICATION');
  }

  @Get('apps')
  lister(@Query() q: Record<string, string>) {
    return this.catalog.lister({
      rubrique: q.rubrique as any,
      categorie: q.categorie,
      secteur: q.secteur,
      tri: q.tri as any,
      cursor: q.cursor,
      limit: q.limit as any,
    });
  }

  @Get('search')
  rechercher(@Query() q: Record<string, string>) {
    return this.catalog.rechercher(q.q, {
      rubrique: q.rubrique, secteur: q.secteur, cursor: q.cursor, limit: q.limit,
    });
  }

  @Get('apps/:slug')
  fiche(@Param('slug') slug: string) {
    return this.catalog.fiche(slug);
  }

  @Get('apps/:appId/versions')
  versions(@Param('appId') appId: string) {
    return this.catalog.versions(appId);
  }

  @Get('mobile/version')
  versionMobile(@Query('paquet') paquet?: string) {
    return this.catalog.versionMobile(paquet ?? '');
  }

  @Get('publishers/:publisherId')
  editeur(@Param('publisherId') id: string) {
    return this.catalog.editeur(id);
  }

  @Get('categories')
  categories(@Query('rubrique') rubrique?: string) {
    return this.catalog.categories(rubrique);
  }

  @Get('sectors')
  secteurs() {
    return this.catalog.secteurs();
  }
}
