import type { BecasMenuItem as MenuItem } from '../becas-convenios/becas-convenios.navigation';

// Agrupa únicamente opciones autorizadas por el servidor; no agrega rutas ni permisos.
export function agruparMenuMatricula(items: readonly MenuItem[]): MenuItem[] {
    const rutas = ['/aca-periodos-academicos', '/aca-oferta-academica'];
    const ruta = (item: MenuItem): string => '/' + String(item.path ?? '').replace(/^\/+|\/+$/g, '');
    return items.map(sistema => {
        if (sistema['code'] !== 'ACADEMICS' || !sistema.items) return sistema;
        const anterior = sistema.items.find(menu => menu['code'] === 'MATRICULA');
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
            order: anterior?.['order'] ?? Number(sistema.items.find(menu => menu['code'] === 'GENERAL')?.['order'] ?? 1) + 1,
            items: rutas.filter(path => opciones.has(path)).map((path, order) => ({ ...opciones.get(path)!, text: path === '/aca-periodos-academicos' ? 'Ciclos académicos por área' : 'Oferta académica', order })),
        };
        menus.push(grupo);
        return { ...sistema, items: menus };
    });
}
