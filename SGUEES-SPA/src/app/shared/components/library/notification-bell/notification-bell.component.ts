import { CommonModule } from '@angular/common';
import { Component, NgModule, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DxButtonModule } from 'devextreme-angular/ui/button';
import { DxLoadIndicatorModule } from 'devextreme-angular/ui/load-indicator';
import { DxPopoverModule } from 'devextreme-angular/ui/popover';
import { DxScrollViewModule } from 'devextreme-angular/ui/scroll-view';
import { Subject, take, takeUntil } from 'rxjs';
import { GenNotificacionService, GenNotificacionItem } from 'src/app/services/gen-notificacion.service';
import {
  NotificationMessageDto,
  NotificationSignalRService,
} from 'src/app/services/notification-signalr.service';

@Component({
  standalone: false,
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.component.html',
  styleUrls: ['./notification-bell.component.scss'],
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  items: GenNotificacionItem[] = [];
  pendientes = 0;
  loading = false;
  errorMsg = '';
  panelVisible = false;

  private readonly destroy$ = new Subject<void>();
  private readonly pageSize = 20;
  private syncInFlight = false;
  private esUsuarioThCache: Promise<boolean> | null = null;

  constructor(
    private api: GenNotificacionService,
    private signalR: NotificationSignalRService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sincronizarDesdeApi();

    this.signalR.notifications$
      .pipe(takeUntil(this.destroy$))
      .subscribe((n) => this.onSignalRNotification(n));

    this.signalR.reconnected$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.sincronizarDesdeApi());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get badgeText(): string {
    if (this.pendientes <= 0) {
      return '';
    }
    return this.pendientes > 99 ? '99+' : String(this.pendientes);
  }

  togglePanel(): void {
    this.panelVisible = !this.panelVisible;
    if (this.panelVisible) {
      this.sincronizarDesdeApi();
    }
  }

  onPanelHiding(): void {
    this.panelVisible = false;
  }

  async onItemClick(item: GenNotificacionItem): Promise<void> {
    if (!item) {
      return;
    }

    if (!item.LEIDA && item.CORR_NOTIFICACION) {
      await this.marcarLeidaLocal(item);
    }

    const url = (item.URL_DESTINO || '').trim();
    const destino = await this.resolverDestinoClick(item, url);
    if (this.esUrlInternaValida(destino)) {
      this.panelVisible = false;
      void this.router.navigateByUrl(destino);
    }
  }

  // Qué hace: Envía al usuario de Talento Humano a la bandeja TH con la requisición seleccionada.
  // Cómo lo hace: Si el aviso es de requisición y la sesión pertenece a TH o a una unidad hija, arma /sc-bandeja-th?corr=&tipo=REQUISICION. El resto conserva URL_DESTINO.
  private async resolverDestinoClick(item: GenNotificacionItem, url: string): Promise<string> {
    const corr = this.corrRequisicionNotificacion(url, item);
    if (!corr || !(await this.consultarEsUsuarioTh())) {
      return url;
    }

    return `/sc-bandeja-th?corr=${corr}&tipo=REQUISICION`;
  }

  private consultarEsUsuarioTh(): Promise<boolean> {
    if (!this.esUsuarioThCache) {
      this.esUsuarioThCache = new Promise((resolve) => {
        this.api
          .esUsuarioTh()
          .pipe(take(1))
          .subscribe({
            next: (res) => resolve(!!res?.Result && (res.Data === true || res.Data === 1)),
            error: () => {
              this.esUsuarioThCache = null;
              resolve(false);
            },
          });
      });
    }

    return this.esUsuarioThCache;
  }

  // Qué hace: Obtiene el correlativo solo cuando el aviso corresponde a una requisición de personal.
  // Cómo lo hace: Lee REQ-{corr}, /sc-requisicion-personal?corr= o tipo=REQUISICION, y descarta movimientos, candidatos, dictámenes y expedientes.
  private corrRequisicionNotificacion(url: string, item: GenNotificacionItem): number {
    if (!url) {
      return 0;
    }

    const titulo = (item?.TITULO || '').toLowerCase();
    const separador = url.indexOf('?');
    const path = (separador >= 0 ? url.slice(0, separador) : url).replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(separador >= 0 ? url.slice(separador + 1) : '');
    const tipo = (params.get('tipo') || '').trim().toUpperCase();
    const corrQuery = Number(params.get('corr') || 0);
    const segmento = (path.split('/').pop() || '').toUpperCase();

    if (
      tipo === 'MOVIMIENTO' ||
      tipo === 'MOVIMIENTOS' ||
      tipo === 'CANDIDATO' ||
      tipo === 'CANDIDATOS' ||
      tipo === 'EXPEDIENTE' ||
      segmento.startsWith('MOV-') ||
      segmento.startsWith('CAN-') ||
      segmento.startsWith('SOL-')
    ) {
      return 0;
    }

    if (titulo.includes('dictamen') || (titulo.includes('expediente') && !path.endsWith('/sc-requisicion-personal'))) {
      return 0;
    }

    if (segmento.startsWith('REQ-')) {
      const corr = Number(segmento.slice(4));
      return corr > 0 ? corr : 0;
    }

    if (
      corrQuery > 0 &&
      (path.endsWith('/sc-requisicion-personal') ||
        tipo === 'REQUISICION' ||
        tipo === 'REQUISICIONES')
    ) {
      return corrQuery;
    }

    return 0;
  }

  trackByNotif(_: number, item: GenNotificacionItem): string {
    return `${item.CORR_EMPRESA ?? 0}-${item.CORR_NOTIFICACION ?? 0}`;
  }

  private sincronizarDesdeApi(): void {
    if (this.syncInFlight) {
      return;
    }
    this.syncInFlight = true;
    this.loading = true;
    this.errorMsg = '';

    let pendingDone = false;
    let listDone = false;
    const finish = () => {
      if (pendingDone && listDone) {
        this.syncInFlight = false;
        this.loading = false;
      }
    };

    this.api
      .countPendientes()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.Result) {
            this.pendientes = Number(res.Data ?? 0) || 0;
          }
          pendingDone = true;
          finish();
        },
        error: () => {
          this.errorMsg = 'No se pudo actualizar el contador.';
          pendingDone = true;
          finish();
        },
      });

    this.api
      .getRecientes(this.pageSize, false)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res?.Result && Array.isArray(res.Data)) {
            this.items = res.Data as GenNotificacionItem[];
            if (!this.errorMsg) {
              this.errorMsg = '';
            }
          } else {
            this.errorMsg = res?.ErrorMessage || 'No se pudieron cargar las notificaciones.';
          }
          listDone = true;
          finish();
        },
        error: () => {
          this.errorMsg = 'Error al cargar notificaciones.';
          listDone = true;
          finish();
        },
      });
  }

  private onSignalRNotification(n: NotificationMessageDto): void {
    const corrEmpresa = Number(n?.CORR_EMPRESA);
    const corrNotif = Number(n?.CORR_NOTIFICACION);
    if (!Number.isFinite(corrEmpresa) || corrEmpresa <= 0 || !Number.isFinite(corrNotif) || corrNotif <= 0) {
      return;
    }

    const normalized: GenNotificacionItem = {
      ...n,
      CORR_EMPRESA: corrEmpresa,
      CORR_NOTIFICACION: corrNotif,
      LEIDA: !!n.LEIDA,
    };

    const idx = this.items.findIndex(
      (x) => Number(x.CORR_EMPRESA) === corrEmpresa && Number(x.CORR_NOTIFICACION) === corrNotif
    );

    const wasNew = idx < 0;
    if (idx >= 0) {
      this.items[idx] = { ...this.items[idx], ...normalized };
    } else {
      this.items = [normalized, ...this.items].slice(0, this.pageSize);
    }

    if (wasNew && !normalized.LEIDA) {
      this.pendientes += 1;
    }
  }

  private marcarLeidaLocal(item: GenNotificacionItem): Promise<void> {
    const corr = Number(item.CORR_NOTIFICACION);
    if (!corr) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.api
        .marcarLeida(corr)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            if (res?.Result) {
              const updated = (res.Data as GenNotificacionItem) || { ...item, LEIDA: true };
              const idx = this.items.findIndex(
                (x) =>
                  x.CORR_EMPRESA === (updated.CORR_EMPRESA ?? item.CORR_EMPRESA) &&
                  x.CORR_NOTIFICACION === (updated.CORR_NOTIFICACION ?? item.CORR_NOTIFICACION)
              );
              if (idx >= 0) {
                const eraNoLeida = !this.items[idx].LEIDA;
                this.items[idx] = { ...this.items[idx], ...updated, LEIDA: true };
                if (eraNoLeida && this.pendientes > 0) {
                  this.pendientes -= 1;
                }
              }
              // Contador real desde API tras marcar leída.
              this.api
                .countPendientes()
                .pipe(takeUntil(this.destroy$))
                .subscribe({
                  next: (c) => {
                    if (c?.Result) {
                      this.pendientes = Number(c.Data ?? 0) || 0;
                    }
                  },
                });
            } else {
              this.sincronizarDesdeApi();
            }
            resolve();
          },
          error: () => {
            this.sincronizarDesdeApi();
            resolve();
          },
        });
    });
  }

  private esUrlInternaValida(url: string): boolean {
    if (!url) {
      return false;
    }
    const lower = url.toLowerCase();
    if (
      lower.startsWith('http:') ||
      lower.startsWith('https:') ||
      lower.startsWith('javascript:') ||
      lower.startsWith('//')
    ) {
      return false;
    }
    return url.startsWith('/');
  }
}

@NgModule({
  imports: [CommonModule, DxButtonModule, DxPopoverModule, DxScrollViewModule, DxLoadIndicatorModule],
  declarations: [NotificationBellComponent],
  exports: [NotificationBellComponent],
})
export class NotificationBellModule {}
