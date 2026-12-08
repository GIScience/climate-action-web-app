import { AfterViewInit, ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { MapService } from './map.service'

@Component({
    selector: 'app-map',
    templateUrl: './map.component.html',
    styleUrls: ['./map.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: true
})
export class MapComponent implements AfterViewInit {
    private mapService = inject(MapService)

    ngAfterViewInit(): void {
        this.mapService.initMap('main-map').catch(error => console.error('Failed to initialize map:', error))
    }
}
