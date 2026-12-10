import { Injectable, inject } from '@angular/core'
import { Params, Router } from '@angular/router'
import { ToastService } from '@app/shared/toast/toast.service'
import { TranslocoService } from '@jsverse/transloco'

export function computationRouteCommands(pluginId: string, correlationUuid: string): string[] {
    return ['/dashboard/plugin', pluginId, 'computation', correlationUuid]
}

@Injectable({
    providedIn: 'root'
})
export class ShareService {
    private router = inject(Router)
    private toast = inject(ToastService)
    private translocoService = inject(TranslocoService)

    getShareUrl(pluginId: string, correlationUuid: string, artifactFilename?: string, tag?: string): string {
        const queryParams: Params = {}
        if (artifactFilename) queryParams['artifact'] = artifactFilename
        if (tag) queryParams['tag'] = tag

        const tree = this.router.createUrlTree(computationRouteCommands(pluginId, correlationUuid), { queryParams })
        return window.location.origin + this.router.serializeUrl(tree)
    }

    copyShareLink(pluginId: string, correlationUuid: string, artifactFilename?: string, tag?: string): void {
        navigator.clipboard.writeText(this.getShareUrl(pluginId, correlationUuid, artifactFilename, tag))
        this.toast.info(this.translocoService.translate('computationDetail.linkCopied'), '', { timeOut: 4000 })
    }
}
