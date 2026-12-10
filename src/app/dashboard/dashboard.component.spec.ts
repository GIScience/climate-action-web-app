import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterModule } from '@angular/router'
import { ToastService } from '@app/shared/toast/toast.service'
import { popperVariation, provideTippyConfig, provideTippyLoader, tooltipVariation } from '@ngneat/helipopper/config'
import { getTranslocoTestingModule, MockToastService } from '../../testing/test-helpers'
import { ArtifactComponent } from './artifact/artifact.component'
import { ComputationComponent } from './computation/computation.component'
import { DashboardComponent } from './dashboard.component'
import { MapService } from './map/map.service'

describe('DashboardComponent', () => {
    let component: DashboardComponent
    let fixture: ComponentFixture<DashboardComponent>
    let mockMapService: Partial<MapService>

    beforeEach(() => {
        mockMapService = {
            initMap: vi.fn(() => Promise.resolve()),
            highlightAoI: vi.fn(),
            removeFocusedLayer: vi.fn()
        }

        TestBed.configureTestingModule({
            imports: [
                ComputationComponent,
                DashboardComponent,
                ArtifactComponent,
                RouterModule.forRoot([]),
                getTranslocoTestingModule()
            ],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: MapService, useValue: mockMapService },
                { provide: ToastService, useClass: MockToastService },
                provideTippyLoader(() => import('tippy.js')),
                provideTippyConfig({
                    defaultVariation: 'tooltip',
                    variations: {
                        tooltip: tooltipVariation,
                        popper: popperVariation
                    }
                })
            ]
        })
        fixture = TestBed.createComponent(DashboardComponent)
        component = fixture.componentInstance
        fixture.detectChanges()
    })

    it('should create', () => {
        expect(component).toBeTruthy()
    })
})
