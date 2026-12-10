import { provideHttpClient } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterModule } from '@angular/router'
import { ToastService } from '@app/shared/toast/toast.service'
import { getTranslocoTestingModule, MockToastService } from '../../../testing/test-helpers'
import { StorageService } from '../../storage.service'
import { LandingComponent } from './landing.component'

describe('LandingComponent', () => {
    let component: LandingComponent
    let fixture: ComponentFixture<LandingComponent>

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [LandingComponent, RouterModule.forRoot([]), getTranslocoTestingModule()],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: ToastService, useClass: MockToastService }
            ]
        }).compileComponents()

        fixture = TestBed.createComponent(LandingComponent)
        component = fixture.componentInstance
        fixture.detectChanges()
        await TestBed.inject(StorageService).ready
        await new Promise(resolve => setTimeout(resolve))
    })

    it('should create', () => {
        expect(component).toBeTruthy()
    })
})
