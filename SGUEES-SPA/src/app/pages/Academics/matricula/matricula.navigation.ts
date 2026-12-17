import type { BecasMenuItem as MenuItem } from '../becas-convenios/becas-convenios.navigation';

// Agrupa únicamente opciones autorizadas por el servidor; no agrega rutas ni permisos.
export function agruparMenuMatricula(items: readonly MenuItem[]): MenuItem[] {
    const rutas = [
        '/aca-documento-admision',
        '/aca-periodos-academicos',
        '/aca-oferta-nuevo-ingreso',
        '/aca-planes-academicos',
        '/aca-oferta-academica',
        '/aca-asignaturas',
        '/aca-asignaturas-comunes',
    ];
    const ruta = (item: MenuItem): string => '/' + String(item.path ?? '').replace(/^\/+|\/+$/g, '');
    return items.map(sistema => {
        if (sistema['code'] !== 'ACADEMICS' || !sistema.items) return sistema;
        const anterior = sistema.items.flatMap(menu => menu.items ?? []).find(menu => menu['code'] === 'MATRICULA');
        const opciones = new Map<string, MenuItem>();
        const extraer = (nodos: readonly MenuItem[]): MenuItem[] => nodos.flatMap(nodo => {
            if (nodo.items?.length) {
                const hijos = extraer(nodo.items);
                return hijos.length ? [{ ...nodo, items: hijos }] : [];
            }
            const path = ruta(nodo);
            if (!rutas.includes(path)) return [nodo];
            if (!opciones.has(path)) opciones.set(path, nodo);
            return [];
        });
        const menus = extraer(sistema.items);
        if (!opciones.size) return sistema;
        const grupo: MenuItem = {
            code: 'MATRICULA', codeSistema: 'ACADEMICS', codeMenu: 'GENERAL',
            text: 'Matrícula', icon: 'education', path: '',
            order: anterior?.['order'] ?? Math.min(...Array.from(opciones.values(), item => Number(item['order']) || 0)),
            items: rutas.filter(path => opciones.has(path)).map((path, order) => ({ ...opciones.get(path)!, order })),
        };
        const general = menus.find(menu => menu['code'] === 'GENERAL');
        if (general) general.items = [...(general.items ?? []), grupo];
        else menus.push({
            code: 'GENERAL', codeSistema: 'ACADEMICS', codeMenu: 'GENERAL',
            text: 'Opciones Generales', icon: 'tableproperties', path: '', order: 1, items: [grupo],
        });
        return { ...sistema, items: menus };
    });
}
