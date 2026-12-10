import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop'
import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { TooltipDirective } from '@app/shared/tooltip/tooltip.directive'
import { TranslocoModule } from '@jsverse/transloco'
import { LucideGripHorizontal, LucideX } from '@lucide/angular'
import { ArtifactComponent } from '../artifact/artifact.component'
import { ArtifactService } from '../artifact/artifact.service'
import { ArtifactViewerService } from './artifact-viewer.service'

@Component({
    selector: 'app-artifact-viewer',
    imports: [
        CdkDrag,
        CdkDragHandle,
        LucideGripHorizontal,
        LucideX,
        TooltipDirective,
        ArtifactComponent,
        TranslocoModule
    ],
    templateUrl: './artifact-viewer.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './artifact-viewer.component.scss'
})
export class ArtifactViewerComponent {
    artifactViewerService = inject(ArtifactViewerService)
    artifactService = inject(ArtifactService)
    private destroyRef = inject(DestroyRef)

    dragPosition = { x: 0, y: 0 }

    constructor() {
        this.artifactViewerService.isViewerVisible$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(isVisible => {
            if (!isVisible) this.dragPosition = { x: 0, y: 0 }
        })
    }

    closeArtifactViewer(): void {
        this.artifactViewerService.closeArtifactViewer()
    }
}
