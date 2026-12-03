import { Injectable } from '@angular/core';
import { CData } from 'src/app/FxAPI/CData';
import { environment } from 'src/environments/environment';
import type { PlanAcademico } from './plan-academico';
import type { EstructuraInput } from '../../aca-planes-academicos/plan-estructura';

@Injectable({ providedIn: 'root' })
export class AcaPlanesAcademicosRepository {
    private readonly controller = 'ACA_PLANES_ACADEMICOS';
    constructor(private data: CData) {}
    catalogoCiclos() { return this.data.Get(this.controller, 'CatalogoCiclos', [], environment.UrlGENERALAPI); }
    listado() { return this.data.Get(this.controller, 'Listado', [], environment.UrlGENERALAPI); }
    carreras() { return this.data.Get(this.controller, 'Carreras', [], environment.UrlGENERALAPI); }
    estructura(plan:number) { return this.data.Get(this.controller, 'Estructura', [{Parameter:'CORR_PLAN_ACADEMICO',Value:plan}], environment.UrlGENERALAPI); }
    guardarEstructura(model:EstructuraInput) { return this.data.Put(model, this.controller, 'Estructura', [], environment.UrlGENERALAPI); }
    getAll(carrera: number) {
        return this.data.Get(this.controller, 'GetAll', [{ Parameter: 'CORR_CARRERA', Value: carrera }], environment.UrlGENERALAPI);
    }
    getModalidades(carrera: number) {
        return this.data.Get(this.controller, 'GetModalidades', [{ Parameter: 'CORR_CARRERA', Value: carrera }], environment.UrlGENERALAPI);
    }
    save(plan: PlanAcademico) {
        return plan.CORR_PLAN_ACADEMICO
            ? this.data.Put(plan, this.controller, '', [], environment.UrlGENERALAPI)
            : this.data.Post(plan, this.controller, '', environment.UrlGENERALAPI);
    }
    cambiarVigencia(plan: PlanAcademico) {
        return this.data.Put({ CORR_CARRERA: plan.CORR_CARRERA, CORR_PLAN_ACADEMICO: plan.CORR_PLAN_ACADEMICO },
            this.controller, 'CambiarVigencia', [], environment.UrlGENERALAPI);
    }
}
